function doPost(event) {
  const reply = (ok) => ContentService.createTextOutput(JSON.stringify({ok}))
    .setMimeType(ContentService.MimeType.JSON);
  const settings = PropertiesService.getScriptProperties();
  const secret = settings.getProperty('CONTACT_SECRET');
  const recipient = settings.getProperty('CONTACT_RECIPIENT');
  if (!secret || !recipient || !event || !event.postData || event.postData.contents.length > 32768) return reply(false);

  let payload;
  let publicRequest = false;
  try {
    const envelope = JSON.parse(event.postData.contents);
    if (envelope.kind === 'public-contact') {
      publicRequest = true;
      const request = PortfolioPublicForm.readPublicSubmission(envelope);
      if (!request) return reply(false);
      payload = {...request, kind:'contact', timestamp:Date.now()};
    } else {
      if (typeof envelope.data !== 'string' || typeof envelope.signature !== 'string') return reply(false);
      const signature = Utilities.base64EncodeWebSafe(
        Utilities.computeHmacSha256Signature(envelope.data, secret, Utilities.Charset.UTF_8),
      ).replace(/=+$/, '');
      if (signature.length !== envelope.signature.length) return reply(false);
      let difference = 0;
      for (let i = 0; i < signature.length; i++) difference |= signature.charCodeAt(i) ^ envelope.signature.charCodeAt(i);
      if (difference) return reply(false);
      payload = JSON.parse(envelope.data);
    }
  } catch {
    return reply(false);
  }
  if (!payload || !Number.isSafeInteger(payload.timestamp) || Math.abs(Date.now() - payload.timestamp) > 5 * 60 * 1000) {
    return reply(false);
  }
  if (payload.kind === 'verify') return reply(MailApp.getRemainingDailyQuota() > 0);
  if (payload.kind !== 'contact' || typeof payload.id !== 'string' ||
      !/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(payload.id) ||
      typeof payload.replyTo !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.replyTo) ||
      typeof payload.text !== 'string' || payload.text.length > 10000) return reply(false);

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return reply(false);
  try {
    const delivered = JSON.parse(settings.getProperty('CONTACT_RECEIPTS') || '[]');
    if (delivered.includes(payload.id)) return reply(true);
    const now = Date.now();
    const stored = JSON.parse(settings.getProperty('PUBLIC_SUBMISSIONS') || 'null');
    const activity = stored && now - stored.start < 60000 ? stored : {start:now,count:0};
    if (publicRequest && activity.count >= 8) return reply(false);
    MailApp.sendEmail({to:recipient, replyTo:payload.replyTo, subject:'Новая заявка с сайта AB / DEV',
      body:payload.text, name:'AB / DEV'});
    if (publicRequest) settings.setProperty('PUBLIC_SUBMISSIONS', JSON.stringify({...activity,count:activity.count+1}));
    settings.setProperty('CONTACT_RECEIPTS', JSON.stringify([...delivered.slice(-149), payload.id]));
    return reply(true);
  } catch {
    return reply(false);
  } finally {
    lock.releaseLock();
  }
}
