import assert from 'node:assert/strict';
import { createHmac, randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { createGoogleMail } from '../scripts/google-mail.mjs';
import { readPublicSubmission } from '../scripts/google-public-form.ts';

test('Google relay signs requests, verifies them and sends each request once', async () => {
  const key = 'fixture-signing-key-never-used-outside-tests';
  const properties = new Map([['CONTACT_SECRET', key], ['CONTACT_RECIPIENT', 'owner@example.test']]);
  const inbox = [];
  const context = {
    PortfolioPublicForm: {readPublicSubmission},
    PropertiesService: {getScriptProperties: () => ({ getProperty: id => properties.get(id), setProperty: (id, value) => properties.set(id,value) })},
    ContentService: {MimeType:{JSON:'application/json'}, createTextOutput: text => ({setMimeType: () => text})},
    Utilities: {Charset:{UTF_8:'utf8'}, computeHmacSha256Signature: (data, secret) => createHmac('sha256', secret).update(data).digest(),
      base64EncodeWebSafe: bytes => Buffer.from(bytes).toString('base64url')},
    MailApp: {getRemainingDailyQuota: () => 10, sendEmail: mail => inbox.push(mail)},
    LockService: {getScriptLock: () => ({tryLock: () => true, releaseLock: () => {}})},
  };
  runInNewContext(await readFile(new URL('../scripts/google-mail.gs', import.meta.url), 'utf8'), context);
  const request = async (_url, options) => new Response(context.doPost({postData: {contents: options.body}}));
  const url = 'https://script.google.com/macros/s/test-fixture/exec';
  const transport = createGoogleMail({url, secret:key, request});
  await transport.verify();
  const id = randomUUID();
  await transport.sendMail(id,'guest@example.test','Расчёт: 390 BYN');
  await transport.sendMail(id,'guest@example.test','Расчёт: 390 BYN');
  assert.equal(inbox.length,1);
  assert.equal(inbox[0].to,'owner@example.test');
  assert.equal(inbox[0].replyTo,'guest@example.test');
  assert.equal(inbox[0].body,'Расчёт: 390 BYN');
  await assert.rejects(createGoogleMail({url, secret:'different-fixture-signing-key-0000', request}).verify(), /Google Mail request failed/);
  assert.throws(() => createGoogleMail({url:'https://example.test/exec',secret:key}), /Google Apps Script/);

  const publicLead = {kind:'public-contact', requestId:randomUUID(), name:'Проверка формы', telegram:'@test_portfolio',
    email:'guest@example.test', phone:'+375291234567', service:'Лендинг', budget:'100–300 BYN',
    deadline:'В течение недели', description:'Тестовая заявка портфолио.', consent:true,
    calculation:{selections:[{id:'landing',options:['seo'],hours:1}],urgent:false}};
  const submitPublic = body => JSON.parse(context.doPost({postData:{contents:JSON.stringify(body)}}));
  assert.equal(submitPublic({...publicLead,website:'spam'}).ok,false);
  assert.equal(submitPublic(publicLead).ok,true);
  assert.equal(submitPublic(publicLead).ok,true);
  assert.equal(inbox.length,2);
  assert.match(inbox[1].body,/Базовое SEO/);
  assert.match(inbox[1].body,/250 BYN/);
});
