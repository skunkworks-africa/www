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
  // The homepage retains an accessible native fallback and progressively enhances with WebGL.
  const assetResponses=new Map();
  page.on('response',response=>{const path=new URL(response.url()).pathname;if(['/capability-explorer.css','/capability-explorer.js','/capability-scene.js'].includes(path))assetResponses.set(path,response.status());});
  await page.goto(base+'/?capability=products');
  const map=page.locator('[data-capability-explorer]');
  await page.waitForFunction(()=>['webgl','fallback'].includes(document.querySelector('[data-capability-explorer]')?.dataset.renderer));
  for(const asset of ['/capability-explorer.css','/capability-explorer.js','/capability-scene.js'])assert.equal(assetResponses.get(asset),200,asset);
  assert.equal(await map.getAttribute('data-active'),'products');
  assert.equal(await page.locator('[data-capability-node="products"]').getAttribute('aria-pressed'),'true');
  assert.equal(await page.locator('[data-capability-action]').getAttribute('href'),'https://store.skunkworks.africa/');
  assert.equal(await page.locator('.map-frame').evaluate(n=>getComputedStyle(n).display),'grid');
  assert.equal(await page.locator('#map-title').count(),1);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`Homepage capability map: ${width}px overflow`);
  if(await map.getAttribute('data-renderer')==='webgl')assert.equal(await page.locator('.capability-explorer__canvas').isVisible(),true);
  await page.locator('[data-capability-node="products"]').focus();
  await page.keyboard.press('ArrowRight');
  assert.equal(await map.getAttribute('data-active'),'solutions');
  assert.equal(new URL(page.url()).searchParams.get('capability'),'solutions');
  await page.keyboard.press('Escape');
  assert.equal(await map.getAttribute('data-active'),'overview');
  assert.equal(new URL(page.url()).searchParams.get('capability'),null);
  await page.close();
 }
 assert.deepEqual(errors,[]);console.log('Portal browser gate passed: four shared-shell pages, search, identity destinations, both themes, 320/390/1440px, closed reseller intake, and homepage capability-map assets and keyboard navigation.');
}finally{await browser.close();await new Promise(r=>server.close(r));}
