import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import nodemailer from 'nodemailer';
import { formatLead, normalizeLead, validateLead } from '../src/utils/lead.ts';
import { prices } from '../src/config/prices.ts';
import { readEstimate } from '../src/utils/estimate.ts';
import { createMailOutbox } from './mail-outbox.mjs';
import { createGoogleMail } from './google-mail.mjs';

const env = process.env;
const mailEnv = env.PORTFOLIO_MAIL_ENV_FILE || fileURLToPath(new URL('../.env.mail',import.meta.url));
if (existsSync(mailEnv)) process.loadEnvFile(mailEnv);
const google = env.PORTFOLIO_GOOGLE_MAIL_URL ? createGoogleMail({
  url: env.PORTFOLIO_GOOGLE_MAIL_URL,
  secret: env.PORTFOLIO_GOOGLE_MAIL_SECRET,
}) : null;
const host = env.PORTFOLIO_SMTP_HOST;
const port = Number(env.PORTFOLIO_SMTP_PORT || '587');
const user = env.PORTFOLIO_SMTP_USER;
const pass = env.PORTFOLIO_SMTP_PASSWORD;
const recipient = env.PORTFOLIO_MAIL_TO;
const smtp = !google && host && user && pass && recipient ? nodemailer.createTransport({
  host, port, secure: port === 465, requireTLS: port !== 465, auth: { user, pass },
  connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 12000,
}) : null;

if (process.argv.includes('--verify')) {
  try {
    if (google) await google.verify();
    else if (smtp) await smtp.verify();
    else throw new Error('MAIL_NOT_CONFIGURED');
    console.log(google ? 'Google Mail authentication verified.' : 'SMTP TLS and authentication verified.');
  } catch (error) {
    console.error('Mail verification failed:', error.code || error.message, error.command || '', error.responseCode || '');
    process.exitCode = 1;
  }
} else {
  const retryMs = Number(env.PORTFOLIO_SMTP_RETRY_MS || 120000);
  const outbox = createMailOutbox({
    path: env.PORTFOLIO_MAIL_OUTBOX || '.cache/mail-outbox.sqlite',
    retryMs: Number.isSafeInteger(retryMs) && retryMs > 0 ? retryMs : 120000,
    sendMail: google ? (lead, id) => google.sendMail(id, lead.email, formatLead(lead)) : smtp ? async (lead, id) => {
      const mail = await smtp.sendMail({
        from: { name: 'AB / DEV', address: user }, to: recipient, replyTo: lead.email,
        messageId: `<${id}@${user.split('@').at(-1)}>`,
        subject: 'Новая заявка с сайта AB / DEV', text: formatLead(lead),
      });
      if (!mail.accepted.length) throw new Error('SMTP recipient not accepted');
    } : null,
  });
  const allowedOrigins = new Set((env.PORTFOLIO_ALLOWED_ORIGIN || 'http://127.0.0.1:4173,http://localhost:4173').split(',').map(origin => origin.trim()));
  const allowedServices = new Set([...Object.values(prices).map(item => item.label), 'Другая задача']);
  const attempts = new Map();
  const maxBytes = 32 * 1024;
  const maxRequests = 12;
  const windowMs = 60 * 1000;
  const isReceiptId = (id) => typeof id === 'string' && /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(id);
  const cleanup = setInterval(() => {
    for (const [ip, entry] of attempts) if (Date.now() >= entry.expires) attempts.delete(ip);
  }, windowMs);
  cleanup.unref();

  const api = createServer({ headersTimeout: 10000, requestTimeout: 15000 }, async (request, response) => {
    function send(code, message) {
      response.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      const payload = code === 200 ? {ok:true, delivery:'sent'} :
        code === 202 ? {ok:true, delivery:'queued'} : {ok:false, message};
      response.end(JSON.stringify(payload));
    }
    const statusRequest = request.url === '/api/contact/status';
    if (!statusRequest && request.url !== '/api/contact') return send(404, 'Страница не найдена.');
    const origin = request.headers.origin;
    if (!origin || !allowedOrigins.has(origin)) return send(403, 'Не удалось отправить заявку с этого адреса.');
    response.setHeader('Access-Control-Allow-Origin', origin);
    response.setHeader('Vary', 'Origin');
    if (request.method === 'OPTIONS') {
      response.writeHead(204, { 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' });
      return response.end();
    }
    if (request.method !== 'POST') return send(405, 'Используйте форму на сайте.');
    if (!request.headers['content-type']?.toLowerCase().startsWith('application/json')) return send(415, 'Ожидаются данные формы.');
    if (!statusRequest) {
      const ip = request.socket.remoteAddress || 'unknown';
      const now = Date.now();
      const previous = attempts.get(ip);
      const attempt = previous && previous.expires > now ? previous : { count:0, expires:now + windowMs };
      if (attempt.count >= maxRequests) return send(429, 'Слишком много попыток. Попробуйте через минуту.');
      attempt.count += 1;
      attempts.set(ip, attempt);
    }
    const limit = statusRequest ? 1024 : maxBytes;
    if (Number(request.headers['content-length']) > limit) return send(413, 'Запрос слишком большой.');
    let body;
    try {
      const chunks = [];
      let size = 0;
      for await (const chunk of request.iterator({destroyOnReturn:false})) {
        size += chunk.length;
        if (size > limit) {
          response.setHeader('Connection', 'close');
          return send(413, 'Запрос слишком большой.');
        }
        chunks.push(chunk);
      }
      body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    } catch { return send(400, 'Не удалось прочитать заявку.'); }
    if (statusRequest) {
      if (!isReceiptId(body?.requestId)) return send(400, 'Не удалось проверить номер заявки.');
      const delivery = outbox.status(body.requestId);
      if (delivery === null) return send(404, 'Заявка не найдена.');
      return send(delivery === 'sent' ? 200 : 202);
    }
    const lead = normalizeLead(body);
    const calculation = readEstimate(body?.calculation);
    if (calculation) {
      lead.service = calculation.lines.map(line => line.label).join(', ');
      lead.estimate = calculation.summary;
    }
    if (!body || body.website || Object.keys(validateLead(lead, body.consent === true)).length ||
        (body.calculation !== undefined ? !calculation : !allowedServices.has(lead.service))) {
      return send(422, 'Не удалось проверить заявку. Заполните все поля и попробуйте ещё раз.');
    }
    const id = body.requestId ?? randomUUID();
    if (!isReceiptId(id)) {
      return send(400, 'Не удалось проверить номер заявки.');
    }
    try {
      const delivery = await outbox.submit(id, lead);
      return send(delivery === 'sent' ? 200 : 202);
    } catch (error) {
      console.error('Mail queue write failed:', error.code || 'OUTBOX_ERROR');
      return send(503, 'Не удалось сохранить заявку. Попробуйте ещё раз.');
    }
  });
  api.listen(Number(env.PORTFOLIO_API_PORT || env.PORT || '4174'), env.PORTFOLIO_BIND || '127.0.0.1', () => {
    console.log('Portfolio contact API is ready.');
  });
}
