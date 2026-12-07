import { mkdir } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const output = '.cache/layout';
await mkdir(output,{recursive:true});
const baseURL = process.env.PORTFOLIO_PREVIEW_URL || 'http://127.0.0.1:4173/';
const browser = await chromium.launch({channel:'chrome'});
const sizes = [320,375,390,430,768,1024,1280,1440,1512,1920,2560];
const errors = [];
for (const width of sizes) {
  const page = await browser.newPage({viewport:{width,height:width < 700 ? 844 : 1000},baseURL,reducedMotion:'reduce'});
  page.on('pageerror', error => errors.push(`${width}: ${error.message}`));
  page.on('console', message => { if (message.type() === 'error') errors.push(`${width}: ${message.text()}`); });
  await page.goto(baseURL,{waitUntil:'networkidle'});
  await page.evaluate(() => document.fonts.ready);
  const bad = await page.locator('main').evaluate(main => {
    const root = document.documentElement;
    const overflowing = [...main.querySelectorAll('h1,h2,.project-card,.estimate-config,.estimate-total,.contact-form')].filter(el => {
      const rect = el.getBoundingClientRect();
      return rect.left < -1 || rect.right > root.clientWidth + 1 || el.scrollWidth > el.clientWidth + 2;
    });
    return { viewport:root.clientWidth, document:root.scrollWidth, overflowing:overflowing.map(el => el.className || el.textContent) };
  });
  if (bad.viewport < bad.document || bad.overflowing.length) errors.push(`${width}: ${JSON.stringify(bad)}`);
  if ([320,390,768,1440,1920].includes(width)) await page.screenshot({path:`${output}/${width}.png`});
  if ([390,1440].includes(width)) {
    for (const id of ['works','estimate','contact']) {
      await page.locator(`#${id}`).scrollIntoViewIfNeeded();
      await page.locator(`#${id}`).locator('img').evaluateAll(async images => { await Promise.all(images.map(image => { image.loading = 'eager'; return image.decode(); })); });
      await page.locator(`#${id}`).screenshot({path:`${output}/${id}-${width}.png`,style:'.header,.floating,.skip-link{visibility:hidden!important}'});
    }
    await page.goto(new URL('#project/well-event',baseURL).href);
    await page.getByRole('dialog',{name:'Well Event'}).waitFor({state:'visible'});
    await page.getByRole('button',{name:'Полноэкранный просмотр',exact:true}).click();
    await page.getByRole('button',{name:'Выйти из полноэкранного режима'}).waitFor({state:'visible'});
    await page.screenshot({path:`${output}/gallery-${width}.png`});
  }
  await page.close();
  console.log(`${width}px checked`);
}
await browser.close();
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
}
