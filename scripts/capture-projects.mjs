import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
const out = '.cache/captures';
await mkdir(out, { recursive: true });
const browser = await chromium.launch({channel: 'chrome', headless:true});
async function capture(name, url, viewport = {width: 1440, height: 900}, setup) {
  const page = await browser.newPage({viewport, deviceScaleFactor:1});
  try {
    const response = await page.goto(url, {waitUntil:'domcontentloaded', timeout:25000});
    if (!response?.ok()) throw Error(`HTTP ${response?.status()}`);
    if (setup) await setup(page);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1000);
    await page.screenshot({path:`${out}/${name}.png`, animations:'disabled', timeout:12000});
    console.log(name, await page.title());
  } catch (error) { console.error(name, error.message); }
  finally { await page.close(); }
}
const shop='http://127.0.0.1:8121';
const well='https://wellevent.ru';
const mobile={width:390,height:844};
await Promise.all([
  capture('reference', 'https://kirioa.github.io/zelenysvet-site/'),
  capture('well-home', well), capture('well-mobile', well, mobile),
  capture('well-catalog', `${well}/mobile-buffet/`),
  capture('well-product', `${well}/mobile-buffet/`, undefined, async page => {
    const link=page.getByRole('link',{name:/Замечательный набор/}).first();
    await link.click();
    await page.waitForLoadState('domcontentloaded');
  }),
  capture('atelier-home', shop), capture('atelier-mobile', shop, mobile),
  capture('atelier-catalog', `${shop}/catalog/`), capture('atelier-builder', `${shop}/builder/`),
  capture('atelier-assistant', `${shop}/assistant/`),
  capture('atelier-product', `${shop}/catalog/`, undefined, async page => {
    await page.getByRole('link',{name:/Ryzen 5 7600/}).first().click();
    await page.waitForLoadState('domcontentloaded');
  }),
  capture('telegram', 'https://t.me/s/blrnewsdigest', {width:1220,height:950}, async page => {
    await page.locator('.tgme_widget_message').first().waitFor({timeout:8000});
    await page.evaluate(() => window.scrollTo(0,0));
  })
]);
await browser.close();
