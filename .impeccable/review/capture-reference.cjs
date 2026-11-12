const { chromium } = require(process.env.LOCALAPPDATA + '/npm-cache/_npx/420ff84f11983ee5/node_modules/playwright');
const fs = require('node:fs');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
  await page.goto('https://hanssen-template.framer.website/', { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(async () => { for (let y=0;y<document.body.scrollHeight;y+=700) { window.scrollTo(0,y); await new Promise(r=>setTimeout(r,180)); } window.scrollTo(0,0); });
  await page.waitForTimeout(700);
  await page.screenshot({ path: '.impeccable/review/reference-desktop-top.png' });
  await page.screenshot({ path: '.impeccable/review/reference-desktop.png', fullPage: true });
  const evidence = await page.evaluate(() => {
    const named = [...document.querySelectorAll('[data-framer-name]')].filter(el => el.getBoundingClientRect().width > 0);
    return named.map(el => { const s = getComputedStyle(el), r = el.getBoundingClientRect(); return { name: el.dataset.framerName, tag: el.tagName, text: el.innerText?.slice(0, 100), x:r.x,y:r.y,w:r.width,h:r.height, gap:s.gap,padding:s.padding,font:s.font,background:s.backgroundColor,columns:s.gridTemplateColumns }; }).filter(x=> x.w > 200 || x.name.match(/Nav|Logo|Title|Arrow|Link/));
  });
  fs.writeFileSync('.impeccable/review/reference-dom.json', JSON.stringify(evidence,null,2));
  console.log(JSON.stringify(evidence.filter(x=>x.w>1000 || x.name.match(/Title|Header/)).slice(0,65)));
  await page.setViewportSize({width:390,height:844});
  await page.reload({waitUntil:'networkidle'});
  await page.evaluate(async () => { for (let y=0;y<document.body.scrollHeight;y+=600) { window.scrollTo(0,y); await new Promise(r=>setTimeout(r,150)); } window.scrollTo(0,0); });
  await page.waitForTimeout(700);
  await page.screenshot({path:'.impeccable/review/reference-mobile-top.png'});
  await page.screenshot({path:'.impeccable/review/reference-mobile.png',fullPage:true});
  const buttons = await page.getByRole('button').allTextContents();
  console.log('Buttons:',buttons);
  console.log('Links:', await page.locator('a:visible').evaluateAll(es=>es.map(e=>({text:e.textContent,href:e.getAttribute('href')}))));
  await browser.close();
})();
