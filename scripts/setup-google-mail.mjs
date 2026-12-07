import { randomBytes } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createGoogleMail } from './google-mail.mjs';

const secret = randomBytes(32).toString('base64url');
const path = `/${randomBytes(20).toString('hex')}`;
const page = `<!doctype html><html lang="ru"><meta charset="utf-8"><title>Настройка почты AB / DEV</title>
<main><h1>Подключение Google Apps Script</h1>
<p>В свойствах сценария укажи этот ключ в CONTACT_SECRET и адрес получателя в CONTACT_RECIPIENT.</p>
<label>Ключ сценария <input type="password" value="${secret}" readonly autocomplete="off"></label>
<button type="button" onclick="navigator.clipboard.writeText(document.querySelector('input[type=password]').value)">Скопировать ключ</button>
<form method="post"><label>URL веб-приложения <input type="url" name="url" required></label>
<button>Проверить и подключить</button></form></main></html>`;
const server = createServer(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'no-referrer');
  if (req.url !== path) { res.writeHead(404); res.end(); return; }
  if (req.method === 'GET') { res.setHeader('Content-Type','text/html; charset=utf-8'); res.end(page); return; }
  if (req.method !== 'POST' || req.headers.origin !== `http://127.0.0.1:${server.address().port}`) { res.writeHead(403); res.end(); return; }
  res.setHeader('Content-Type','text/plain; charset=utf-8');
  try {
    let raw = '';
    for await (const chunk of req) {
      raw += chunk.toString();
      if (raw.length > 2000) throw new Error('URL too long');
    }
    const url = new URLSearchParams(raw).get('url')?.trim() || '';
    await createGoogleMail({url, secret}).verify();
    await writeFile(new URL('../.env.mail',import.meta.url),`PORTFOLIO_GOOGLE_MAIL_URL=${url}\nPORTFOLIO_GOOGLE_MAIL_SECRET=${secret}\n`,{mode:0o600,flag:'wx'});
    res.end('Google Apps Script подтверждён. Настройки почтового сервера сохранены.');
    server.close();
  } catch (error) {
    res.statusCode = error.code === 'EEXIST' ? 409 : 400;
    res.end(error.code === 'EEXIST' ? 'Почта уже настроена, файл сохранён.' : 'Google не подтвердил подключение. Проверь URL, свойства и разрешение на отправку.');
  }
});
server.listen(0,'127.0.0.1',() => console.log(`http://127.0.0.1:${server.address().port}${path}`));
