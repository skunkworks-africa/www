import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE?resolve(process.env.PLAYWRIGHT_MODULE):'playwright');
const root=resolve('.'),server=createServer(async(req,res)=>{try{const pathname=new URL(req.url,'http://localhost').pathname;let file=resolve(root,'.'+decodeURIComponent(pathname));if(file!==root&&!file.startsWith(root+sep)){res.writeHead(403).end();return;}if(pathname.endsWith('/'))file=resolve(file,'index.html');res.setHeader('Content-Type',({'.html':'text/html','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.svg':'image/svg+xml','.png':'image/png'})[extname(file)]||'application/octet-stream');res.end(await readFile(file));}catch{res.writeHead(404).end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true}),errors=[];await mkdir('test-results',{recursive:true});
try{
 for(const colorScheme of ['light','dark'])for(const width of [320,390,1440]){
  const page=await browser.newPage({viewport:{width,height:1000},colorScheme,reducedMotion:'reduce'});page.on('pageerror',e=>errors.push(e.message));
  for(const path of ['/account/?destination=employee','/resellers/','/resellers/privacy.html','/cookie-policy.html']){
   await page.goto(base+path);await page.waitForSelector('.swa-global-footer');
   assert.equal(await page.locator('.sk-global-header').count(),1);assert.equal(await page.locator('.swa-global-footer').count(),1);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`${path}: ${width}px overflow`);
   await page.getByRole('button',{name:'Search Skunkworks',exact:true}).click();await page.locator('#sk-search-input').fill('Licensing');assert.ok(await page.locator('#sk-search nav a:visible').count()>0);await page.keyboard.press('Escape');assert.equal(await page.locator('#sk-search').isVisible(),false);
   const h1Size=await page.locator('h1').evaluate(n=>parseFloat(getComputedStyle(n).fontSize));assert.ok(h1Size<=56,`${path}: heading scale`);
   if(path.startsWith('/account/')){assert.equal(await page.locator('[data-account-action]').getAttribute('href'),'https://myapps.microsoft.com/');await page.locator('[data-account-choice="academy"]').click();assert.equal(await page.locator('[data-account-action]').getAttribute('href'),'https://portal.skunkworksacademy.com/');assert.equal(await page.locator('[data-account-choice][aria-current="page"]').count(),1);}
   if(path==='/resellers/'){assert.equal(await page.locator('#application-review').isDisabled(),false);assert.equal(await page.locator('#portal-signin').isVisible(),false);}
   if(width===390&&path.startsWith('/account/'))await page.screenshot({path:`test-results/account-${colorScheme}.png`,fullPage:true});
  }
  await page.close();
 }
 const mobile=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 await mobile.goto(base+'/');
 const menu=mobile.getByRole('button',{name:'Open navigation'}),drawer=mobile.locator('#sk-navigation');
 await menu.click();
 await mobile.touchscreen.tap(385,300);
 assert.equal(await drawer.isVisible(),false,'Tapping outside closes the drawer');
 await mobile.waitForFunction(()=>document.activeElement?.getAttribute('data-sk-open')==='sk-navigation');
 await menu.click();
 const client=await mobile.context().newCDPSession(mobile);
 await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:260,y:300}]});
 await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:130,y:300}]});
 await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 assert.equal(await drawer.isVisible(),false,'Swiping left closes the drawer');
 await mobile.waitForFunction(()=>document.activeElement?.getAttribute('data-sk-open')==='sk-navigation');
 await menu.click();
 await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:200,y:400}]});
 await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:195,y:250}]});
 await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 assert.equal(await drawer.isVisible(),true,'Vertical scrolling keeps the drawer open');
 await mobile.close();
 assert.deepEqual(errors,[]);console.log('Portal browser gate passed: four shared-shell pages, search, identity destinations, both themes, 320/390/1440px and closed reseller intake.');
}finally{await browser.close();await new Promise(r=>server.close(r));}
