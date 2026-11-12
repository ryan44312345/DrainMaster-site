const { chromium } = require(process.env.LOCALAPPDATA + '/npm-cache/_npx/420ff84f11983ee5/node_modules/playwright');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch(); const page=await browser.newPage({viewport:{width:1440,height:1000}});
 await page.goto('http://127.0.0.1:5173'); await page.waitForTimeout(2200); await page.screenshot({path:'.impeccable/review/home-desktop.png'});
 await page.setContent('<body style="margin:0;display:grid;grid-template-columns:repeat(3,1fr);gap:8px">'+['camiseta','bolsa','garrafa','caneca','caderno','bone'].map(n=>`<div><img src="http://127.0.0.1:5173/shop/${n}.jpg" style="width:100%;height:430px;object-fit:cover"><p>${n}</p></div>`).join('')+'</body>');
 await page.waitForTimeout(1200); await page.screenshot({path:'.impeccable/review/assets.png'});
 await page.goto('https://hanssen-template.framer.website/',{waitUntil:'networkidle'});
 const controls=await page.locator('button, [role="button"], [aria-label]').evaluateAll(es=>es.map(e=>({tag:e.tagName,label:e.getAttribute('aria-label'),role:e.getAttribute('role'),text:e.innerText,html:e.outerHTML.slice(0,250)})));
 fs.writeFileSync('.impeccable/review/reference-controls.json',JSON.stringify(controls,null,2)); console.log(controls.slice(0,12));
 const next=page.locator('button[aria-label*="Next"],button[aria-label*="next"]'); if(await next.count()) {await next.first().click();await page.waitForTimeout(700);await page.screenshot({path:'.impeccable/review/reference-slide.png'});}
 await page.setViewportSize({width:390,height:844}); await page.reload({waitUntil:'networkidle'}); await page.getByText('Menu',{exact:true}).first().click(); await page.waitForTimeout(700);await page.screenshot({path:'.impeccable/review/reference-menu.png'});
 await browser.close();
})();
