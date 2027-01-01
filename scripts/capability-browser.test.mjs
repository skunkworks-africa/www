import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);
const { chromium }=require(process.env.PLAYWRIGHT_MODULE?resolve(process.env.PLAYWRIGHT_MODULE):'playwright');
const root=resolve('.');
const server=createServer(async(req,res)=>{
  try{
    const path=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
    if(path!==root&&!path.startsWith(root+sep)){res.writeHead(403).end();return;}
    const file=path===root||req.url.split('?')[0].endsWith('/')?resolve(path,'index.html'):path;
    const data=await readFile(file);
    res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png'})[extname(file)]||'application/octet-stream');res.end(data);
  }catch{res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url=`http://127.0.0.1:${server.address().port}/`;
const browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const errors=[];
async function ready(page){await page.goto(url);await page.locator('[data-capability-explorer]').scrollIntoViewIfNeeded();await page.waitForFunction(()=>document.querySelector('[data-capability-explorer]').dataset.renderer==='webgl');await page.waitForTimeout(500);}
async function contained(page){
  const boxes=await page.evaluate(()=>{const s=document.querySelector('[data-capability-scene]').getBoundingClientRect();return [...document.querySelectorAll('[data-capability-node]')].map(n=>{const r=n.getBoundingClientRect();return {name:n.dataset.capabilityNode,x:r.x-s.x,y:r.y-s.y,w:r.width,h:r.height,sw:s.width,sh:s.height};});});
  for(const b of boxes){assert.ok(b.w>=44&&b.h>=44,JSON.stringify(b));assert.ok(b.x>=0&&b.y>=0&&b.x+b.w<=b.sw&&b.y+b.h<=b.sh,JSON.stringify(b));}
  for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){const a=boxes[i],b=boxes[j];assert.ok(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y,'Card hit targets overlap: '+JSON.stringify([a,b]));}
  return boxes;
}
try{
  const page=await browser.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:2});
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{window.__draws=0;const draw=WebGLRenderingContext.prototype.drawArrays;WebGLRenderingContext.prototype.drawArrays=function(...args){window.__draws++;return draw.apply(this,args);};});
  await ready(page);console.log('Desktop projected targets',await contained(page));
  assert.equal(await page.evaluate(()=>document.querySelector('.capability-explorer__canvas').getContext('webgl').getError()),0,'No WebGL errors');
  assert.ok(await page.locator('.capability-explorer__canvas').evaluate(c=>c.width*c.height<=1600000),'Canvas pixel budget');
  const map=page.locator('[data-capability-explorer]');
  await map.screenshot({path:process.env.CAPABILITY_SCREENSHOT||'capability-webgl-preview.png'});
  for(const [key,href] of [['products','https://store.skunkworks.africa/'],['solutions','#contact'],['academy','https://www.skunkworksacademy.com/']]){
    await page.locator(`[data-capability-node="${key}"]`).click();
    assert.equal(await page.locator('[data-capability-action]').getAttribute('href'),href);
    assert.equal(await map.getAttribute('data-active'),key);
  }
  await page.locator('[data-capability-node="products"]').focus();await page.keyboard.press('ArrowRight');
  assert.equal(await map.getAttribute('data-active'),'solutions');
  await page.keyboard.press('Escape');assert.equal(await map.getAttribute('data-active'),'overview');
  await page.waitForTimeout(700);
  const before=await page.locator('[data-capability-node="products"]').getAttribute('style');
  const s=await page.locator('[data-capability-scene]').boundingBox();
  await page.mouse.move(s.x+15,s.y+15);await page.mouse.down();await page.mouse.move(s.x+125,s.y+40,{steps:12});await page.mouse.up();await page.waitForTimeout(600);
  assert.notEqual(await page.locator('[data-capability-node="products"]').getAttribute('style'),before,'Dragging must alter 3D projection');
  await page.locator('[data-capability-reset]').click();await page.waitForTimeout(700);
  const count=await page.evaluate(()=>window.__draws);await page.waitForTimeout(350);assert.equal(await page.evaluate(()=>window.__draws),count,'No continuous idle GPU loop');
  await page.evaluate(()=>window.scrollTo({top:document.body.scrollHeight,behavior:'instant'}));await page.waitForTimeout(200);
  const hiddenCount=await page.evaluate(()=>window.__draws);
  await page.evaluate(()=>document.querySelector('[data-capability-node="products"]').click());await page.waitForTimeout(200);
  assert.equal(await page.evaluate(()=>window.__draws),hiddenCount,'Offscreen state changes must not render');
  await map.scrollIntoViewIfNeeded();await page.waitForTimeout(700);
  await page.evaluate(()=>{document.documentElement.dataset.theme='dark';});await page.waitForTimeout(250);
  await map.screenshot({path:(process.env.CAPABILITY_SCREENSHOT||'capability-webgl-preview.png').replace('.png','-dark.png')});
  await page.evaluate(()=>{const gl=document.querySelector('.capability-explorer__canvas').getContext('webgl');window.__contextControl=gl.getExtension('WEBGL_lose_context');window.__contextControl.loseContext();});
  await page.waitForFunction(()=>document.querySelector('[data-capability-explorer]').dataset.renderer==='fallback');
  assert.equal(await page.locator('[data-capability-node="products"]').evaluate(n=>n.style.transform),'');
  await page.locator('[data-capability-node="products"]').click();assert.equal(await map.getAttribute('data-active'),'products');
  await page.evaluate(()=>window.__contextControl.restoreContext());await page.waitForFunction(()=>document.querySelector('[data-capability-explorer]').dataset.renderer==='webgl');
  assert.equal(await page.evaluate(()=>document.querySelector('.capability-explorer__canvas').getContext('webgl').getError()),0,'No WebGL errors after context restoration');
  await page.setViewportSize({width:390,height:844});await page.locator('[data-capability-scene]').scrollIntoViewIfNeeded();await page.waitForTimeout(600);
  console.log('Mobile projected targets',await contained(page));
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'No mobile page overflow');
  await map.screenshot({path:(process.env.CAPABILITY_SCREENSHOT||'capability-webgl-preview.png').replace('.png','-mobile.png')});
  await page.setViewportSize({width:320,height:740});await page.waitForTimeout(200);await contained(page);
  await page.emulateMedia({reducedMotion:'reduce'});await page.locator('[data-capability-node="academy"]').click();await page.waitForTimeout(200);
  const reduced=await page.evaluate(()=>window.__draws);await page.waitForTimeout(250);assert.equal(await page.evaluate(()=>window.__draws),reduced);
  await page.locator('.tour-preview__entrance').click();
  await page.waitForSelector('#status', {state:'hidden'});
  assert.equal(new URL(page.url()).pathname,'/capability-map/');
  assert.equal(await page.locator('#world').evaluate(canvas => canvas.getContext('webgl2').getError()), 0);
  assert.equal(await page.locator('#chapters button').count(), 6);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Tour fits at 320px');
  await page.locator('#chapters button').nth(2).click();
  await page.locator('#info').click();
  assert.equal(await page.locator('#heading').textContent(), 'AI & Automation');
  await page.keyboard.press('Escape');
  await page.setViewportSize({width:1440,height:900});
  await page.locator('#toggle').click();
  await page.waitForFunction(() => document.querySelector('#timeline').valueAsNumber > 12.4);
  await page.locator('#toggle').click();
  assert.equal(await page.locator('#world').evaluate(canvas => canvas.getContext('webgl2').getError()), 0);
  assert.equal(errors.length,0,errors.join('\n'));
  const fallback=await browser.newPage({viewport:{width:390,height:844}});
  await fallback.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return String(type).startsWith('webgl')?null:get.call(this,type,...args);};});
  await fallback.goto(url);await fallback.locator('[data-capability-node="academy"]').click();assert.equal(await fallback.locator('[data-capability-action]').getAttribute('href'),'https://www.skunkworksacademy.com/');
  await fallback.locator('.tour-preview__entrance').click();
  await fallback.waitForSelector('#watch');
  assert.equal(await fallback.locator('#watch').getAttribute('href'), './tour.mp4');
  await fallback.locator('#chapters button').last().click();
  assert.equal(await fallback.locator('#action').getAttribute('href'), 'https://www.skunkworksacademy.com/');
  const nojs=await browser.newPage({javaScriptEnabled:false});await nojs.goto(url);assert.equal(await nojs.locator('[data-capability-explorer] noscript a').count(),3);
  await nojs.locator('.tour-preview__entrance').click();
  assert.equal(await nojs.locator('noscript a').count(),6);
  console.log('Passed: WebGL, card hit targets, routes, keyboard, dragging, idle stop, themes, context loss/restoration, mobile, reduced motion, no-WebGL and no-JavaScript fallbacks.');
}finally{await browser.close();await new Promise(r=>server.close(r));}
