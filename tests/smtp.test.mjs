import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SMTPServer } from 'smtp-server';

const certPath = process.env.PORTFOLIO_TEST_CERT || '.cache/smtp-fixture/server.crt';
const keyPath = process.env.PORTFOLIO_TEST_KEY || '.cache/smtp-fixture/server.key';
const [cert, key] = await Promise.all([readFile(certPath), readFile(keyPath)]);

test('contact API validates leads and sends a real SMTP message over TLS', {timeout:20000}, async (t) => {
  const inbox = [];
  let temporaryFailure = false;
  const fakeMail = new SMTPServer({
    cert, key, hideSTARTTLS:false, authMethods:['PLAIN'],
    onAuth(auth, _session, callback) {
      if (auth.username !== 'mailbox@example.test' || auth.password !== 'fixture-password') return callback(new Error('Invalid credentials'));
      callback(null,{user:auth.username});
    },
    onData(stream, session, callback) {
      let raw = '';
      stream.setEncoding('utf8');
      stream.on('data', chunk => { raw += chunk; });
      stream.on('end', () => {
        if (temporaryFailure) return callback(Object.assign(new Error('Retry later'), {responseCode:451}));
        inbox.push({raw, to:session.envelope.rcptTo[0].address, encrypted:session.secure});
        callback();
      });
    },
  });
  await new Promise(resolve => fakeMail.listen(0,'127.0.0.1',resolve));
  t.after(() => fakeMail.close());
  const temp = createServer().listen(0,'127.0.0.1');
  await once(temp,'listening');
  const apiPort = temp.address().port;
  await new Promise(resolve => temp.close(resolve));
  const smtpPort = fakeMail.server.address().port;
  const proc = spawn(process.execPath,['scripts/contact-server.mjs'], {stdio:['ignore','pipe','inherit'],
    env:{...process.env, NODE_EXTRA_CA_CERTS:certPath, PORTFOLIO_SMTP_HOST:'localhost', PORTFOLIO_SMTP_PORT:String(smtpPort),
      PORTFOLIO_SMTP_USER:'mailbox@example.test', PORTFOLIO_SMTP_PASSWORD:'fixture-password',
      PORTFOLIO_MAIL_TO:'owner@example.test', PORTFOLIO_API_PORT:String(apiPort), PORTFOLIO_ALLOWED_ORIGIN:'http://127.0.0.1:4173',
      PORTFOLIO_MAIL_OUTBOX:`.cache/smtp-fixture/${randomUUID()}.sqlite`, PORTFOLIO_SMTP_RETRY_MS:'600',
      PORTFOLIO_MAIL_ENV_FILE:'.cache/smtp-fixture/test-only.env', PORTFOLIO_GOOGLE_MAIL_URL:'',
    },
  });
  t.after(() => proc.kill());
  assert.match(String((await once(proc.stdout,'data'))[0]),/contact API is ready/);
  const endpoint = `http://127.0.0.1:${apiPort}/api/contact`;
  const post = (body, origin = 'http://127.0.0.1:4173') => fetch(endpoint, {method:'POST',
    headers:{origin,'Content-Type':'application/json'}, body:JSON.stringify(body),
  });
  const checkStatus = (requestId) => fetch(`${endpoint}/status`, {method:'POST',
    headers:{origin:'http://127.0.0.1:4173','Content-Type':'application/json'},
    body:JSON.stringify({requestId}),
  });
  const lead = { name:'QA contact', telegram:'@fixture_user', email:'lead@example.test', phone:'+375290000000',
    service:'Лендинг', budget:'100–300 BYN', deadline:'В течение недели', description:'Test SMTP submission.',
    estimate:'Estimate: 200 BYN', consent:true,
  };
  assert.equal((await post(lead,'https://unrelated.example')).status,403);
  assert.equal((await post({...lead,telegram:''})).status,422);
  assert.equal((await post({...lead,website:'autofill'})).status,422);
  assert.equal(inbox.length,0);
  const response = await post(lead);
  assert.equal(response.status,200);
  assert.deepEqual(await response.json(),{ok:true, delivery:'sent'});
  assert.equal(inbox.length,1);
  assert.equal(inbox[0].to,'owner@example.test');
  assert.equal(inbox[0].encrypted,true);
  assert.match(inbox[0].raw,/Reply-To: lead@example.test/);
  const [headers, text] = inbox[0].raw.split('\r\n\r\n');
  const decoded = /Content-Transfer-Encoding: base64/i.test(headers) ? Buffer.from(text, 'base64').toString('utf8') : text;
  assert.match(decoded,/@fixture_user/);
  assert.match(decoded,/\+375290000000/);
  assert.match(decoded,/Estimate: 200 BYN/);

  temporaryFailure = true;
  const secondLead = {...lead, requestId:randomUUID()};
  const deferred = await post(secondLead);
  assert.equal(deferred.status,202);
  assert.deepEqual(await deferred.json(), {ok:true, delivery:'queued'});
  const queuedStatus = await checkStatus(secondLead.requestId);
  assert.equal(queuedStatus.status,202);
  assert.deepEqual(await queuedStatus.json(), {ok:true, delivery:'queued'});
  assert.equal((await checkStatus(randomUUID())).status,404);
  assert.equal(inbox.length,1);
  temporaryFailure = false;
  for (let i = 0; i < 30 && inbox.length < 2; i++) await new Promise(resolve => setTimeout(resolve,100));
  assert.equal(inbox.length,2);
  const sentStatus = await checkStatus(secondLead.requestId);
  assert.equal(sentStatus.status,200);
  assert.deepEqual(await sentStatus.json(), {ok:true, delivery:'sent'});
  const repeated = await post(secondLead);
  assert.deepEqual(await repeated.json(), {ok:true, delivery:'sent'});
  assert.equal(inbox.length,2);
});
