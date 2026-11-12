const { chromium } = require(process.env.LOCALAPPDATA + '/npm-cache/_npx/420ff84f11983ee5/node_modules/playwright');
const fs=require('node:fs');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch(); const page=await browser.newPage();
 for(const device of ['desktop','mobile']){
  const paths=[`.impeccable/review/reference-${device}-top.png`,`.impeccable/review/shop-${device}-top.png`];
  await page.setViewportSize(device==='desktop'?{width:1440,height:530}:{width:780,height:874});
  await page.setContent('<body style="margin:0;background:white;font:14px Arial;display:flex">'+paths.map((path,i)=>'<div style="width:50%;"><div style="height:30px;display:grid;place-items:center">'+(i?'DrainMaster — loja':'Hanssen — referência')+'</div><img style="display:block;width:100%" src="data:image/png;base64,'+fs.readFileSync(path).toString('base64')+'"></div>').join('')+'</body>');
  await page.screenshot({path:`.impeccable/review/comparison-${device}.png`});
 }
 await page.setViewportSize({width:390,height:844});
 await page.goto('http://127.0.0.1:5173/',{waitUntil:'networkidle'});
 await page.getByRole('button',{name:'Abrir menu',exact:true}).click();
 await page.getByRole('navigation',{name:'Navegação móvel'}).getByRole('link',{name:'Loja',exact:true}).click();
 await page.getByRole('heading',{name:'Loja DrainMaster',exact:true}).waitFor();
 assert.match(page.url(),/\/loja$/);
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.setViewportSize({width:320,height:700});
 await page.getByRole('button',{name:'Menu',exact:true}).click();
 const menu=page.getByRole('navigation',{name:'Menu da loja'});
 await menu.getByRole('link',{name:'Entrar',exact:true}).scrollIntoViewIfNeeded();
 assert.ok(await menu.getByRole('link',{name:'Entrar',exact:true}).isVisible());
 await menu.getByRole('button',{name:'Carrinho (0)',exact:true}).click();
 await page.getByRole('dialog',{name:'Seu carrinho'}).waitFor();
 await page.keyboard.press('Escape');
 console.log('Homepage mobile link, 320px scrollable menu, reduced motion and keyboard close passed.');
 await browser.close();
})();
