import { createHmac } from 'node:crypto';

export function createGoogleMail({ url, secret, request = globalThis.fetch }) {
  const endpoint = new URL(url);
  if (endpoint.origin !== 'https://script.google.com' ||
      !/^\/macros\/s\/[\w-]+\/exec$/.test(endpoint.pathname) ||
      endpoint.search || endpoint.hash || endpoint.username || endpoint.password) {
    throw new Error('Expected a Google Apps Script deployment URL ending in /exec.');
  }
  if (!secret || secret.length < 32) throw new Error('Google Mail requires a shared secret of at least 32 characters.');

  async function send(payload) {
    const data = JSON.stringify({ ...payload, timestamp: Date.now() });
    const signature = createHmac('sha256', secret).update(data).digest('base64url');
    let response;
    try {
      response = await request(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({data, signature}), signal: AbortSignal.timeout(14000) });
      if (!response.ok || (await response.json()).ok !== true) throw new Error('Mail service did not confirm delivery.');
    } catch {
      throw Object.assign(new Error('Google Mail request failed.'), {code:'GOOGLE_MAIL_FAILED', responseCode:response?.status});
    }
  }

  return {
    verify: () => send({ kind:'verify' }),
    sendMail: (id, replyTo, text) => send({ kind:'contact', id, replyTo, text }),
  };
}
