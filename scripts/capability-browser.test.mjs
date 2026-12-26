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
const base=`http://127.0.0.1:${server.address().port}/`;
const output=process.env.CAPABILITY_SCREENSHOT||'capability-webgl-preview.png';
const browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const errors=[];
try {
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(base);
  assert.equal(await page.locator('[data-capability-explorer]').count(),0);
  const hero=page.frameLocator('iframe[title="Explore the Skunkworks network"]');
  const headline=await hero.locator('h1').boundingBox();
  const signal=hero.getByRole('button',{name:'Explore Cloud signal'});
  await page.mouse.move(headline.x+headline.width*.05,headline.y+headline.height*.5);
  await page.waitForTimeout(900);
  const before=await signal.boundingBox();
  await page.mouse.move(headline.x+headline.width*.95,headline.y+headline.height*.5,{steps:12});
  await page.waitForTimeout(900);
  assert.ok(Math.abs((await signal.boundingBox()).x-before.x)>10,'Pointer movement must move the sphere');
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.reload();
  for(const [name,href] of [['Cloud','https://skunkworks.africa/cloud-assessment/'],['Technology','https://skunkworks.africa/technology-assessment/'],['Academy','https://www.skunkworksacademy.com/']]){
    const button=hero.getByRole('button',{name:`Explore ${name} signal`});
    await button.click();
    assert.equal(await button.getAttribute('aria-pressed'),'true');
    assert.equal(await hero.locator('nav button[aria-pressed="true"]').innerText(),name);
    assert.equal(await hero.locator('#link').getAttribute('href'),href);
  }
  for(const [width,height] of [[320,568],[390,844]]){
    const mobile=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
    await mobile.goto(base);
    const mobileHero=mobile.frameLocator('iframe[title="Explore the Skunkworks network"]');
    const titleBox=await mobileHero.locator('h1').boundingBox();
    const sceneBox=await mobileHero.locator('.stage').boundingBox();
    assert.ok(titleBox.y>=0 && titleBox.y+titleBox.height<=height,'Hero headline must fit on the first mobile screen');
    assert.ok(sceneBox.y>=0 && sceneBox.y+sceneBox.height<=height,'Sphere must fit on the first mobile screen');
    const play=mobileHero.getByRole('button',{name:'Play animation'});
    assert.equal(await play.isVisible(),true);
    await play.click();
    const mobileSignal=mobileHero.locator('.marker').first();
    const still=await mobileSignal.boundingBox();
    await mobile.waitForTimeout(1200);
    const moving=await mobileSignal.boundingBox();
    assert.ok(Math.abs(still.x-moving.x)+Math.abs(still.y-moving.y)>5,'Play animation must start the sphere');
    assert.equal(await play.isVisible(),false);
    await mobile.getByRole('button',{name:'Open navigation'}).click();
    for(const label of ['Explore','Tools and resources','Accounts']){
      const group=mobile.locator('#sk-navigation summary').filter({hasText:label});
      await group.click();
      assert.equal(await group.locator('..').getAttribute('open'),'');
    }
    assert.ok(await mobile.locator('#sk-navigation nav a').count()>=20,'Mobile navigation must retain its links');
    await mobile.close();
  }
  assert.equal(await page.locator('a[href="/academy-campus/"]').count(),1);
  const fallback=await browser.newPage();
  await fallback.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return String(type).startsWith('webgl')?null:get.call(this,type,...args);};});
  const nojs=await browser.newPage({javaScriptEnabled:false});
  const campus = await browser.newPage({viewport:{width:390,height:844}, hasTouch:true, reducedMotion:'reduce'});
  campus.on('pageerror', error => errors.push(error.message));
  await campus.goto(base+'academy-campus/courtyard.html');
  await campus.locator('#entrance').tap();
  await campus.locator('#leave').waitFor();
  assert.equal(await campus.locator('.hall-links a').count(), 3);
  for (const link of await campus.locator('.hall-links a').all()) {
    const rect = await link.boundingBox();
    assert.ok(rect && rect.x >= 0 && rect.x + rect.width <= 391 && rect.height >= 44);
  }
  await campus.reload();
  await campus.locator('#leave').waitFor();
  await campus.keyboard.press('Escape');
  await campus.locator('#entrance').waitFor();
  await campus.locator('#entrance').focus();
  await campus.keyboard.press('Enter');
  await campus.locator('#leave').waitFor();
  assert.equal(await campus.evaluate(() => document.activeElement.textContent), 'Courses');
  await campus.goBack();
  await campus.locator('#entrance').waitFor();
  await fallback.goto(base+'academy-campus/courtyard.html');
  await fallback.locator('.hall-links a').first().waitFor();
  assert.equal(await fallback.locator('#entrance').isVisible(), false);
  await nojs.goto(base+'academy-campus/courtyard.html');
  assert.equal(await nojs.locator('.hall-links a:visible').count(),3);
  // V3 is the default campus; keep all classic Three.js assertions above.
  const v3 = await browser.newPage({viewport:{width:1440,height:1000}, reducedMotion:'reduce'});
  v3.on('pageerror', error => errors.push(error.message));
  await v3.goto(base+'academy-campus/#hall');
  const campusRoot=v3.locator('main[data-campus-version="3"]');
  await v3.waitForFunction(()=>document.querySelector('main').dataset.renderer==='webgl',{timeout:45000});
  assert.equal(await campusRoot.getAttribute('data-room'),'courses');
  assert.equal(await v3.locator('.sk-global-header').count(),1);
  assert.equal(await v3.locator('#resource').getAttribute('href'),'https://www.skunkworksacademy.com/courses');
  await v3.locator('#scene-exit').click();
  assert.equal(new URL(v3.url()).hash,'');
  for(const zone of ['reception','courses','labs','certification','library','services']){
    await v3.locator('.destination[data-zone="'+zone+'"]').click();
    assert.equal(await campusRoot.getAttribute('data-selected'),zone);
    await v3.locator('#scene-enter').click();
    assert.equal(await campusRoot.getAttribute('data-room'),zone);
    assert.match(await v3.locator('#resource').getAttribute('href'),/^https:\/\//);
    await v3.locator('#scene-exit').click();
  }
  await v3.locator('[data-guide="labs"]').click();
  await v3.locator('#guide-go').click();
  assert.equal(await campusRoot.getAttribute('data-selected'),'labs');
  await v3.locator('#home').click();
  assert.equal(await v3.evaluate(()=>document.querySelector('#scene').getContext('webgl').getError()),0);
  await v3.screenshot({path:output.replace('.png','-virtual-campus.png')});
  for(const width of [390,320]){
    await v3.setViewportSize({width,height:844});
    await v3.waitForTimeout(250);
    const overflow=await v3.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,body:document.body.scrollWidth,offenders:[...document.querySelectorAll('body *')].filter(n=>{const r=n.getBoundingClientRect();return r.width&&r.right>innerWidth+1&&!n.closest('.stage');}).map(n=>({tag:n.tagName,id:n.id,className:String(n.className),right:n.getBoundingClientRect().right})).slice(0,12)}));
    await v3.screenshot({path:output.replace('.png','-virtual-campus-'+width+'.png'),fullPage:true});
    assert.ok(overflow.scroll<=width,'V3 mobile overflow: '+JSON.stringify(overflow));
  }
  await v3.locator('.destination[data-zone="labs"]').click();
  await v3.locator('#enter').click();
  assert.equal(await campusRoot.getAttribute('data-room'),'labs');
  await v3.reload();
  await v3.waitForFunction(()=>document.querySelector('main').dataset.room==='labs');
  await v3.keyboard.press('Escape');
  assert.equal(await campusRoot.getAttribute('data-room'),'');
  // Exercise real touch input on the complete V3 WebGL scene, not just viewport resizing.
  const touchPage=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2,reducedMotion:'reduce'});
  touchPage.on('pageerror',error=>errors.push(error.message));
  await touchPage.goto(base+'academy-campus/#hall');
  await touchPage.waitForFunction(()=>document.querySelector('main').dataset.renderer==='webgl',{timeout:45000});
  await touchPage.bringToFront();
  const cdp=await touchPage.context().newCDPSession(touchPage);
  const scene=touchPage.locator('#scene');
  const read=()=>touchPage.evaluate(()=>({mode:state.mode,room:state.room,roomYaw:state.roomYaw,roomPitch:state.roomPitch,yaw:state.walk.yaw,pitch:state.walk.pitch,elevation:state.orbitElevation,distance:state.orbitDist,keys:[...state.keys],drag:!!state.drag,scroll:scrollY,target:camera().t,dirty,renderer:document.querySelector('main').dataset.renderer,hash:location.hash}));
  const send=(type,points=[])=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points});
  // Keep button taps and swipes on the same CDP touch input session.
  async function tapControl(selector){
    const control=touchPage.locator(selector);
    await control.scrollIntoViewIfNeeded();
    // Exercise the next real touch immediately: navigation must work even when
    // Chromium suppresses a compatibility click after a canvas swipe.
    const point=await control.evaluate(el=>{
      const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
      const hit=document.elementFromPoint(x,y);
      return {x,y,id:1,hit:!!hit&&(el===hit||el.contains(hit)),target:hit?.id||hit?.tagName};
    });
    assert.ok(point.hit,'Touch control must be unobstructed: '+JSON.stringify({selector,point}));
    const {x,y,id}=point;
    await send('touchStart',[{x,y,id}]);await send('touchEnd');
  }
  async function transition(selector,mode){
    const before=await read();
    await tapControl(selector);
    try{
      await touchPage.waitForFunction(mode=>state.mode===mode&&!state.room,mode);
      assert.equal((await read()).hash,'','Leaving a room must clear its deep link');
      await touchPage.waitForFunction(()=>!dirty&&document.querySelector('main').dataset.renderer==='webgl');
    }catch(error){
      await touchPage.screenshot({path:output.replace('.png','-touch-transition-'+mode+'.png')}).catch(()=>{});
      throw Error('Touch transition failed: '+JSON.stringify({selector,mode,before,after:await read()})+'; '+error.message);
    }
  }
  async function freePoint(dx,dy){
    await scene.scrollIntoViewIfNeeded();
    // Destination labels are repositioned on the next rendered frame after a
    // mode transition. Do not choose a hit-test point using stale positions.
    await touchPage.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    await touchPage.waitForFunction(()=>!dirty);
    return touchPage.evaluate(({dx,dy})=>{
      const c=document.querySelector('#scene'),r=c.getBoundingClientRect();
      for(let y=Math.ceil(Math.max(r.top+24,24));y<Math.min(r.bottom-24,innerHeight-24);y+=12)for(let x=Math.ceil(Math.max(r.left+24,24));x<Math.min(r.right-24,innerWidth-24);x+=12){
        if(x+dx>r.left+8&&x+dx<r.right-8&&y+dy>r.top+8&&y+dy<r.bottom-8&&x+dx>0&&x+dx<innerWidth&&y+dy>0&&y+dy<innerHeight&&[-10,0,10].every(ox=>[-10,0,10].every(oy=>document.elementFromPoint(x+ox,y+oy)===c)))return {x,y,id:1};
      }
      throw Error('No unobstructed canvas touch origin');
    },{dx,dy});
  }
  async function swipe(dx,dy){
    const p=await freePoint(dx,dy),before=await read();
    await send('touchStart',[p]);
    assert.equal((await read()).drag,true,'Touch must start on the camera canvas: '+JSON.stringify({point:p,before}));
    for(let step=1;step<=4;step++)await send('touchMove',[{...p,x:p.x+dx*step/4,y:p.y+dy*step/4}]);
    await send('touchEnd');
    const after=await read();assert.equal(after.scroll,before.scroll,'Canvas drag must not scroll document');assert.equal(after.drag,false);return after;
  }
  await map.screenshot({path:output.replace('.png','-mobile.png')});
  await page.emulateMedia({colorScheme:'dark'});await page.setViewportSize({width:1440,height:1000});await map.scrollIntoViewIfNeeded();await page.waitForTimeout(300);await contained(page);await map.screenshot({path:output.replace('.png','-dark.png')});
  await page.locator('[data-capability-node="academy"]').click();await page.waitForTimeout(250);const reduced=await page.evaluate(()=>window.__draws);await page.waitForTimeout(300);assert.equal(await page.evaluate(()=>window.__draws),reduced,'Reduced motion must stop automatic animation');
  assert.equal(await page.locator('[data-capability-motion]').isDisabled(),true);
  const fallback=await browser.newPage();await fallback.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return String(type).startsWith('webgl')?null:get.call(this,type,...args);};});await fallback.goto(base);await fallback.locator('[data-capability-node="academy"]').click();assert.equal(await fallback.locator('[data-capability-action]').getAttribute('href'),'https://www.skunkworksacademy.com/');
  const nojs=await browser.newPage({javaScriptEnabled:false});await nojs.goto(base);assert.equal(await nojs.locator('[data-capability-explorer] noscript a').count(),3);
  const campus = await browser.newPage({viewport:{width:390,height:844}, hasTouch:true, reducedMotion:'reduce'});
  campus.on('pageerror', error => errors.push(error.message));
  await campus.goto(base+'academy-campus/');
  await campus.locator('#entrance').tap();
  await campus.locator('#leave').waitFor();
  assert.equal(await campus.locator('.hall-links a').count(), 3);
  for (const link of await campus.locator('.hall-links a').all()) {
    const rect = await link.boundingBox();
    assert.ok(rect && rect.x >= 0 && rect.x + rect.width <= 391 && rect.height >= 44);
  }
  await campus.reload();
  await campus.locator('#leave').waitFor();
  await campus.keyboard.press('Escape');
  await campus.locator('#entrance').waitFor();
  await campus.locator('#entrance').focus();
  await campus.keyboard.press('Enter');
  await campus.locator('#leave').waitFor();
  assert.equal(await campus.evaluate(() => document.activeElement.textContent), 'Courses');
  await campus.goBack();
  await campus.locator('#entrance').waitFor();
  await fallback.goto(base+'academy-campus/');
  await fallback.locator('.hall-links a').first().waitFor();
  assert.equal(await fallback.locator('#entrance').isVisible(), false);
  await nojs.goto(base+'academy-campus/');
  assert.equal(await nojs.locator('.hall-links a:visible').count(),3);
  assert.equal(errors.length,0,errors.join('\n'));
  console.log('Passed: interactive hero, route selections, pointer motion and Academy campus.');
} finally { await browser.close(); await new Promise(r=>server.close(r)); }
