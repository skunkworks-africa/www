// Run via the dedicated CI workflow with Playwright installed.
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';
import { verifyResellerPreview } from '../resellers/browser-checks.mjs';

const root=process.cwd();
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.ico':'image/x-icon'};
const server=http.createServer(async(req,res)=>{
  try{
    let filename=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
    if(!filename.startsWith(root+path.sep)&&filename!==root){res.writeHead(403);res.end();return;}
    if((await fs.stat(filename)).isDirectory())filename=path.join(filename,'index.html');
    const body=await fs.readFile(filename);
    res.writeHead(200,{'Content-Type':mime[path.extname(filename)]||'application/octet-stream'});res.end(body);
  }catch{res.writeHead(404);res.end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url='http://127.0.0.1:'+server.address().port+'/global-presence/';
let browser;
try{
  browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  for(const viewport of [{width:1440,height:900},{width:390,height:844},{width:320,height:700}]){
    const page=await browser.newPage({viewport,deviceScaleFactor:1});
    const errors=[];page.on('pageerror',error=>errors.push(error.message));
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await page.locator('#gp-map-toolbar').waitFor({state:'visible'});
    await page.waitForFunction(()=>document.querySelectorAll('.gp-pin:not([hidden])').length>0);
    assert.equal(await page.locator('#gp-count').textContent(),'31 of 31 markets');
    assert.equal(await page.locator('#gp-globe-mode').getAttribute('aria-pressed'),'true','WebGL globe should render with software GPU');
    const size=await page.locator('#gp-viewport').boundingBox();assert.ok(size.width<=viewport.width&&size.height>=300);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Page must not overflow horizontally');
    await page.locator('#gp-zoom-in').click();
    await page.locator('#gp-home-view').click();
    await page.locator('#gp-flat-mode').click();
    assert.equal(await page.locator('#gp-flat-mode').getAttribute('aria-pressed'),'true');
    await page.waitForFunction(()=>document.querySelector('#gp-visible-count').textContent==='31 of 31 matching markets in view');
    await page.locator('#gp-region').selectOption('Southern Africa');
    assert.equal(await page.locator('.gp-table tbody tr:not([hidden])').count(),10);
    await page.locator('#gp-search').fill('Namibia');
    assert.equal(await page.locator('.gp-table tbody tr:not([hidden])').count(),1);
    assert.match(await page.locator('#gp-detail').textContent(),/Namibia/);
    await page.locator('#gp-reset').click();
    assert.equal(await page.locator('.gp-table tbody tr:not([hidden])').count(),31);
    await page.getByRole('button',{name:'View Australia market details',exact:true}).click();
    assert.match(await page.locator('#gp-detail').textContent(),/Australia/);
    await page.locator('#gp-globe-mode').click();
    assert.match(await page.locator('#gp-detail').textContent(),/Australia/);
    await page.waitForFunction(()=>[...document.querySelectorAll('.gp-pin:not([hidden])')].some(b=>b.getAttribute('aria-label').includes('Australia')));
    assert.deepEqual(errors,[]);
    await page.close();
  }
  // Exercise the live WebGL context, not synthetic DOM events or startup fallback.
  for(const scenario of ['successful','failed','flat-before-loss','flat-during-loss']){
    const failRecovery=scenario==='failed';
    const keepFlat=scenario.startsWith('flat-');
    const recovery=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1});
    try{
      const errors=[],warnings=[];
      recovery.on('pageerror',error=>errors.push(error.message));
      recovery.on('console',msg=>{if(msg.type()==='warning')warnings.push(msg.text());});
      await recovery.goto(url,{waitUntil:'domcontentloaded'});
      await recovery.locator('#gp-map-toolbar').waitFor({state:'visible'});
      assert.equal(await recovery.locator('#gp-globe-mode').getAttribute('aria-pressed'),'true');
      await recovery.locator('#gp-search').fill('Australia');
      const selectedMarket=async country=>{
        const button=recovery.getByRole('button',{name:`View ${country} market details`,exact:true});
        await recovery.waitForFunction(name=>[...document.querySelectorAll('.gp-pin:not([hidden])[aria-pressed="true"]')].some(b=>b.getAttribute('aria-label').startsWith(name+' — ')),country);
        assert.equal(await button.getAttribute('aria-pressed'),'true');
        assert.ok((await recovery.locator('#gp-detail').textContent()).startsWith(country+' — '));
        assert.equal(await recovery.locator('.gp-table tbody tr:not([hidden])').count(),1);
        assert.equal(await recovery.locator('#gp-visible-count').textContent(),'1 of 1 matching markets in view');
      };
      await selectedMarket('Australia');
      const notice=recovery.locator('#gp-recovery-status');
      assert.equal(await notice.getAttribute('role'),'status');
      assert.equal(await notice.getAttribute('aria-atomic'),'true');
      if(scenario==='flat-before-loss'){
        await recovery.locator('#gp-flat-mode').click();
        await selectedMarket('Australia');
      }else{
        await recovery.locator('#gp-globe-mode').focus();
      }
      assert.equal(await recovery.evaluate(fail=>{
        const canvas=document.querySelector('#gp-globe-canvas');
        const gl=canvas.getContext('webgl');
        const extension=gl?.getExtension('WEBGL_lose_context');
        if(!extension||gl.isContextLost())return false;
        const state=window.__gpRecoveryTest={extension,gl,lost:0,restored:0,prevented:false,flatDraws:0,globeDraws:0,failedAttempts:0};
        const draw=gl.drawArrays.bind(gl);
        gl.drawArrays=(...args)=>{
          draw(...args);
          if(state.restored&&!gl.isContextLost()){
            const pixel=new Uint8Array(4);
            gl.readPixels(Math.floor(gl.drawingBufferWidth/2),Math.floor(gl.drawingBufferHeight/2),1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
            if(pixel[3]>0)state.globeDraws++;
          }
        };
        const flat=document.querySelector('#gp-flat-canvas').getContext('2d');
        const drawImage=flat.drawImage.bind(flat);
        flat.drawImage=(...args)=>{drawImage(...args);if(state.lost)state.flatDraws++;};
        canvas.addEventListener('webglcontextlost',event=>{
          if(event.isTrusted)state.lost++;
          state.prevented=event.defaultPrevented;
          if(fail){
            const getContext=canvas.getContext.bind(canvas);
            canvas.getContext=(type,...args)=>{
              if(type==='webgl'){state.failedAttempts++;throw new Error('Injected WebGL recovery failure');}
              return getContext(type,...args);
            };
          }
        },{once:true});
        canvas.addEventListener('webglcontextrestored',event=>{if(event.isTrusted)state.restored++;},{once:true});
        extension.loseContext();
        return true;
      },failRecovery),true,'Software WebGL must support WEBGL_lose_context');
      const assertMode=async mode=>{
        const globe=mode==='globe';
        assert.equal(await recovery.locator('#gp-globe-mode').getAttribute('aria-pressed'),String(globe));
        assert.equal(await recovery.locator('#gp-flat-mode').getAttribute('aria-pressed'),String(!globe));
        assert.equal(await recovery.locator('#gp-globe-canvas').evaluate(c=>c.hidden),!globe);
        assert.equal(await recovery.locator('#gp-flat-canvas').evaluate(c=>c.hidden),globe);
        assert.equal(await recovery.locator('#gp-map-mode-label').textContent(),globe?'GEOGRAPHIC GLOBE':'WORLD MAP');
      };
      await recovery.waitForFunction(()=>{const s=window.__gpRecoveryTest;return s.lost===1&&s.flatDraws>0;});
      assert.equal(await recovery.evaluate(()=>window.__gpRecoveryTest.prevented),true);
      assert.equal(await recovery.evaluate(()=>window.__gpRecoveryTest.gl.isContextLost()),true);
      assert.equal(await recovery.locator('#gp-globe-mode').isDisabled(),true);
      await assertMode('flat');
      assert.match(await notice.textContent(),/temporarily unavailable/);
      assert.equal(await recovery.locator('#gp-globe-mode').getAttribute('title'),'3D globe temporarily unavailable.');
      assert.equal(await recovery.evaluate(()=>document.activeElement.id),'gp-flat-mode');
      await selectedMarket('Australia');
      if(scenario==='flat-during-loss'){
        await recovery.keyboard.press('Enter');
        await selectedMarket('Australia');
      }
      await recovery.evaluate(()=>window.__gpRecoveryTest.extension.restoreContext());
      await recovery.waitForFunction(()=>window.__gpRecoveryTest.restored===1);
      assert.equal(await recovery.evaluate(()=>window.__gpRecoveryTest.gl.isContextLost()),false);
      if(failRecovery){
        assert.equal(await recovery.evaluate(()=>window.__gpRecoveryTest.failedAttempts),1);
        assert.equal(await recovery.locator('#gp-globe-mode').isDisabled(),true);
        await assertMode('flat');
        await selectedMarket('Australia');
        assert.ok(warnings.some(w=>w.includes('Globe recovery failed; using world map.')));
        assert.match(await notice.textContent(),/could not be restored/);
        assert.match(await recovery.locator('#gp-globe-mode').getAttribute('title'),/world map still works/);
        const before=await recovery.evaluate(()=>window.__gpRecoveryTest.flatDraws);
        await recovery.locator('#gp-search').fill('Namibia');
        await selectedMarket('Namibia');
        await recovery.waitForFunction(n=>window.__gpRecoveryTest.flatDraws>n,before);
        await assertMode('flat');
      }else{
        if(keepFlat){
          await assertMode('flat');
          assert.equal(await recovery.locator('#gp-globe-mode').isDisabled(),false);
          assert.match(await notice.textContent(),/available again/);
          await selectedMarket('Australia');
          assert.equal(await recovery.evaluate(()=>window.__gpRecoveryTest.globeDraws),0);
          await recovery.locator('#gp-globe-mode').focus();
          await recovery.keyboard.press('Enter');
        }else{
          assert.match(await notice.textContent(),/3D globe restored/);
        }
        await recovery.waitForFunction(()=>window.__gpRecoveryTest.globeDraws>0);
        assert.equal(await recovery.locator('#gp-globe-mode').isDisabled(),false);
        assert.equal(await recovery.locator('#gp-globe-mode').getAttribute('title'),null);
        await assertMode('globe');
        await selectedMarket('Australia');
        const before=await recovery.evaluate(()=>window.__gpRecoveryTest.globeDraws);
        await recovery.locator('#gp-viewport').focus();
        await recovery.keyboard.press('Equal');
        await recovery.waitForFunction(n=>window.__gpRecoveryTest.globeDraws>n,before);
        await selectedMarket('Australia');
      }
      assert.deepEqual(errors,[]);
      console.log(`Global presence WebGL ${scenario} recovery and usability checks passed.`);
    }finally{await recovery.close();}
  }
  // Shared links restore validated state and browser history without private data.
  const links=await browser.newPage({viewport:{width:1440,height:900}});
  try{
    const errors=[];links.on('pageerror',error=>errors.push(error.message));
    await links.addInitScript(()=>{
      Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async value=>{window.__copiedMarketLink=value;}}});
    });
    await links.goto(url+'?market=aus&view=flat&ref=qa#main',{waitUntil:'domcontentloaded'});
    await links.locator('#gp-map-toolbar').waitFor({state:'visible'});
    const selected=async(country,code,mode)=>{
      assert.match(await links.locator('#gp-detail').textContent(),new RegExp('^'+country+' — '));
      assert.equal(await links.getByRole('button',{name:'View '+country+' market details',exact:true}).getAttribute('aria-pressed'),'true');
      assert.equal(await links.locator('#gp-'+mode+'-mode').getAttribute('aria-pressed'),'true');
      assert.equal(await links.locator('#gp-share-link').getAttribute('href'),url+'?market='+code+'&view='+mode);
      assert.equal(new URL(links.url()).searchParams.get('market'),code);
      assert.equal(new URL(links.url()).searchParams.get('view'),mode);
      const countrySite = links.locator('#gp-market-site');
      const marketSites = {
        AUS: 'https://skunkworksau.com/',
        NAM: 'https://www.skunkworksna.com/',
        PRT: 'https://skunkworks.pt/',
        QAT: 'https://skunkworksqatar.com/',
        SWZ: 'https://skunkworkssz.com/',
        MWI: 'https://skunkworks.mw/',
        USA: 'https://skunkworksus.com/',
        ZAF: 'https://www.skunkworks.africa/'
      };
      const expectedSite = marketSites[code] || null;
      assert.equal(await countrySite.isVisible(), Boolean(expectedSite));
      assert.equal(await countrySite.getAttribute('href'), expectedSite);
      const enquiry=links.locator('#gp-market-enquiry');
      const destination=new URL(await enquiry.getAttribute('href'));
      assert.equal(destination.pathname,'sales@skunkworks.africa');
      assert.equal(destination.searchParams.get('subject'),'Market enquiry — '+country+' ('+code+')');
      assert.ok(destination.searchParams.get('body').startsWith('Market: '+country+' ('+code+')'));
      assert.ok((await enquiry.textContent()).includes('Email sales about '+country));
      assert.deepEqual(await links.locator('[data-gp-reseller]').evaluateAll(nodes=>nodes.map(a=>a.getAttribute('href'))),Array(2).fill('/resellers/?market='+code));
    };
    await selected('Australia','AUS','flat');
    await links.waitForFunction(()=>[...document.querySelectorAll('.gp-pin:not([hidden])')].some(b=>b.getAttribute('aria-label').includes('Australia')));
    assert.equal(new URL(links.url()).searchParams.get('ref'),'qa');
    assert.equal(new URL(links.url()).hash,'#main');
    assert.equal(await links.locator('link[rel="canonical"]').getAttribute('href'),'https://www.skunkworks.africa/global-presence/');
    await links.locator('#gp-copy-link').click();
    await links.waitForFunction(()=>document.querySelector('#gp-share-status').textContent==='Market link copied.');
    assert.equal(await links.evaluate(()=>window.__copiedMarketLink),url+'?market=AUS&view=flat');
    await links.evaluate(()=>{navigator.clipboard.writeText=async()=>{throw Error('Clipboard denied');};});
    await links.locator('#gp-copy-link').click();
    await links.waitForFunction(()=>document.querySelector('#gp-share-status').textContent.includes('browser’s link menu'));
    await links.locator('#gp-globe-mode').click();
    await selected('Australia','AUS','globe');
    await links.getByRole('button',{name:'View Namibia market details',exact:true}).click();
    await selected('Namibia','NAM','globe');
    await links.goBack();
    await selected('Australia','AUS','globe');
    await links.goBack();
    await selected('Australia','AUS','flat');
    await links.goForward();
    await selected('Australia','AUS','globe');
    await links.goForward();
    await selected('Namibia','NAM','globe');
    await links.reload({waitUntil:'domcontentloaded'});
    await links.locator('#gp-map-toolbar').waitFor({state:'visible'});
    await selected('Namibia','NAM','globe');
    await links.locator('#gp-search').fill('no such market exists');
    assert.equal(await links.locator('#gp-share').isHidden(),true);
    assert.equal(await links.locator('#gp-market-site').isHidden(),true);
    assert.equal(await links.locator('#gp-market-site').getAttribute('href'),null);
    assert.equal(await links.locator('#gp-market-enquiry').getAttribute('href'),'/#contact');
    assert.deepEqual(await links.locator('[data-gp-reseller]').evaluateAll(nodes=>nodes.map(a=>a.getAttribute('href'))),Array(2).fill('/resellers/'));
    assert.equal(new URL(links.url()).searchParams.has('market'),false);
    await links.locator('#gp-reset').click();
    assert.equal(await links.locator('.gp-table tbody tr:not([hidden])').count(),31);
    assert.deepEqual(await links.locator('[data-gp-reseller]').evaluateAll(nodes=>nodes.map(a=>a.getAttribute('href'))),Array(2).fill('/resellers/'));
    await links.goto(url+'?market=AUS&market=NAM&view=%3Cscript%3E&ref=qa',{waitUntil:'domcontentloaded'});
    await links.locator('#gp-map-toolbar').waitFor({state:'visible'});
    assert.equal(await links.locator('#gp-share').isHidden(),true);
    assert.equal(new URL(links.url()).searchParams.has('market'),false);
    assert.equal(new URL(links.url()).searchParams.has('view'),false);
    assert.equal(new URL(links.url()).searchParams.get('ref'),'qa');
    assert.deepEqual(errors,[]);
    console.log('Global presence market links, clipboard fallback and browser history checks passed.');
  }finally{await links.close();}
  await verifyResellerPreview(browser,url);
  const languages=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  try{
    const errors=[];languages.on('pageerror',error=>errors.push(error.message));
    await languages.goto(url+'?market=NAM&view=flat',{waitUntil:'domcontentloaded'});
    await languages.locator('#gp-map-toolbar').waitFor({state:'visible'});
    const picker=languages.locator('#gp-panel-language'),topic=languages.locator('#gp-service-topic');
    const email=languages.locator('#gp-service-enquiry'),cards=languages.locator('#gp-compare-results .gp-compare-card');
    await topic.selectOption('security');
    await languages.locator('#gp-compare-selected').click();
    await picker.selectOption('fr');
    assert.equal(await languages.locator('#gp-services').getAttribute('lang'),'fr');
    assert.equal(await languages.locator('#gp-compare').getAttribute('lang'),'fr');
    assert.equal(await languages.locator('#gp-services-title').textContent(),'Découvrir les services de Skunkworks');
    assert.equal(await topic.locator('option[value="security"]').textContent(),'Cybersécurité');
    assert.equal(await topic.inputValue(),'security');
    assert.match(await languages.locator('#gp-service-context').textContent(),/Cybersécurité.*Namibia/);
    assert.match(await cards.first().textContent(),/Afrique australe.*Développement/);
    assert.equal(new URL(await email.getAttribute('href')).searchParams.get('subject'),'Service enquiry — Cybersecurity — Namibia (NAM)');
    await picker.selectOption('pt-PT');
    assert.equal(await languages.locator('#gp-compare-title').textContent(),'Comparar mercados');
    assert.equal(await topic.locator('option[value="security"]').textContent(),'Cibersegurança');
    assert.equal(await cards.count(),1);
    assert.equal(await languages.locator('html').getAttribute('lang'),'en-ZA');
    assert.equal(new URL(languages.url()).searchParams.has('lang'),false);
    assert.equal(await languages.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
    await languages.reload({waitUntil:'domcontentloaded'});
    await languages.locator('#gp-map-toolbar').waitFor({state:'visible'});
    assert.equal(await picker.inputValue(),'pt-PT');
    assert.equal(await cards.count(),0);
    await picker.selectOption('en-ZA');
    assert.equal(await languages.locator('#gp-services-title').textContent(),'Explore Skunkworks services');
    assert.deepEqual(errors,[]);
    console.log('Global presence panel language selection, state, English email and mobile checks passed.');
  }finally{await languages.close();}
  const services=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  try{
    const errors=[];services.on('pageerror',error=>errors.push(error.message));
    await services.goto(url+'?market=NAM&view=flat',{waitUntil:'domcontentloaded'});
    await services.locator('#gp-map-toolbar').waitFor({state:'visible'});
    const pick=services.getByLabel('Service interest',{exact:true});
    const email=services.locator('#gp-service-enquiry');
    const context=services.locator('#gp-service-context');
    assert.equal(await pick.locator('option').count(),8);
    assert.equal(await email.isHidden(),true);
    await pick.selectOption('cloud');
    const check=async(country,code,topic)=>{
      assert.equal(await email.isVisible(),true);
      const u=new URL(await email.getAttribute('href'));
      assert.equal(u.pathname,'sales@skunkworks.africa');
      assert.equal(u.searchParams.get('subject'),'Service enquiry — '+topic+' — '+country+' ('+code+')');
      assert.ok(u.searchParams.get('body').includes('Service interest: '+topic));
      assert.ok((await context.textContent()).includes(country));
      assert.ok((await context.textContent()).includes('Availability to be confirmed.'));
      assert.equal(new URL(services.url()).searchParams.has('service'),false);
    };
    await check('Namibia','NAM','Cloud and Microsoft 365');
    await services.getByRole('button',{name:'View Australia market details',exact:true}).click();
    await check('Australia','AUS','Cloud and Microsoft 365');
    await pick.selectOption('security');
    await check('Australia','AUS','Cybersecurity');
    await services.locator('#gp-flat-mode').click();
    await check('Australia','AUS','Cybersecurity');
    await services.locator('#gp-search').fill('no such market exists');
    assert.equal(await email.isHidden(),true);
    assert.equal(await email.getAttribute('href'),null);
    await services.locator('#gp-reset').click();
    assert.equal(await email.isHidden(),true);
    await services.getByRole('button',{name:'View Côte d’Ivoire market details',exact:true}).click();
    await check('Côte d’Ivoire','CIV','Cybersecurity');
    await pick.selectOption('');
    assert.equal(await email.isHidden(),true);
    assert.equal(await email.getAttribute('href'),null);
    assert.equal(await services.locator('#gp-services a[data-service]').count(),7);
    assert.equal(await services.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
    assert.deepEqual(errors,[]);
    console.log('Global presence service discovery, enquiry context, selection and mobile checks passed.');
  }finally{await services.close();}
  const compare=await browser.newPage({viewport:{width:320,height:700},isMobile:true,hasTouch:true});
  try{
    const errors=[];compare.on('pageerror',error=>errors.push(error.message));
    await compare.goto(url+'?market=NAM&view=flat',{waitUntil:'domcontentloaded'});
    await compare.locator('#gp-map-toolbar').waitFor({state:'visible'});
    const panel=compare.locator('#gp-compare'),picker=compare.locator('#gp-compare-pick');
    const add=compare.locator('#gp-compare-add'),clear=compare.locator('#gp-compare-clear');
    const cards=panel.locator('.gp-compare-card'),selectedButton=compare.locator('#gp-compare-selected');
    assert.equal(await panel.isVisible(),true);
    assert.equal(await picker.locator('option').count(),32);
    assert.equal(await add.isDisabled(),true);
    assert.equal(await clear.isDisabled(),true);
    await selectedButton.click();
    assert.equal(await selectedButton.isDisabled(),true);
    assert.equal(await picker.locator('option[value="NAM"]').isDisabled(),true);
    assert.equal(await compare.evaluate(()=>document.activeElement.id),'gp-compare-pick');
    await picker.selectOption('AUS');await add.click();
    await picker.selectOption('CIV');await add.click();
    assert.deepEqual(await cards.evaluateAll(nodes=>nodes.map(node=>node.dataset.market)),['NAM','AUS','CIV']);
    assert.match(await panel.locator('#gp-compare-status').textContent(),/^3 of 3 markets selected/);
    assert.equal(await add.isDisabled(),true);
    await picker.selectOption('ZAF');
    assert.equal(await add.isDisabled(),true);
    assert.match(await cards.nth(0).textContent(),/Southern Africa.*Development/);
    assert.match(await cards.nth(1).textContent(),/Asia-Pacific.*Commercial engagement/);
    assert.equal(await cards.nth(2).locator('h4').textContent(),'Côte d’Ivoire');
    const email=new URL(await cards.nth(2).getByRole('link',{name:'Email sales about Côte d’Ivoire from comparison'}).getAttribute('href'));
    assert.equal(email.searchParams.get('subject'),'Market enquiry — Côte d’Ivoire (CIV)');
    await compare.locator('#gp-search').fill('no such market');
    assert.equal(await cards.count(),3);
    await panel.getByRole('button',{name:'Show Australia on the map or directory',exact:true}).click();
    assert.match(await compare.locator('#gp-detail').textContent(),/^Australia — /);
    assert.equal(await compare.locator('#gp-search').inputValue(),'');
    assert.equal(new URL(compare.url()).searchParams.get('market'),'AUS');
    assert.equal(await cards.count(),3);
    await panel.getByRole('button',{name:'Remove Namibia from comparison',exact:true}).click();
    assert.equal(await cards.count(),2);
    assert.equal(await picker.locator('option[value="NAM"]').isDisabled(),false);
    assert.equal(await compare.evaluate(()=>document.activeElement.id),'gp-compare-pick');
    await clear.click();
    assert.equal(await cards.count(),0);
    assert.equal(await clear.isDisabled(),true);
    assert.equal(await compare.evaluate(()=>document.activeElement.id),'gp-compare-pick');
    assert.equal(await compare.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true);
    assert.deepEqual(errors,[]);
    console.log('Global presence comparison limit, duplicate prevention, mobile layout and market actions passed.');
  }finally{await compare.close();}
  const touch=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  await touch.goto(url,{waitUntil:'domcontentloaded'});
  await touch.locator('#gp-map-toolbar').waitFor({state:'visible'});
  assert.equal(await touch.locator('#gp-viewport').evaluate(e=>getComputedStyle(e).touchAction),'pan-y');
  await touch.locator('#gp-touch-mode').click();
  assert.equal(await touch.locator('#gp-viewport').evaluate(e=>getComputedStyle(e).touchAction),'none');
  await touch.locator('#gp-touch-mode').click();
  assert.equal(await touch.locator('#gp-viewport').evaluate(e=>getComputedStyle(e).touchAction),'pan-y');
  await touch.close();
  const failed=await browser.newPage();
  await failed.route('**/global-presence/world-geography.json',route=>route.abort());
  await failed.goto(url+'?market=AUS&view=flat',{waitUntil:'domcontentloaded'});
  await failed.waitForFunction(()=>document.querySelector('#gp-map-message').textContent.includes('map is unavailable'));
  assert.match(await failed.locator('#gp-detail').textContent(),/^Australia — /);
  assert.equal(await failed.locator('#gp-share-link').getAttribute('href'),url+'?market=AUS&view=flat');
  await failed.locator('#gp-search').fill('Namibia');
  assert.match(await failed.locator('#gp-detail').textContent(),/^Namibia — /);
  assert.equal(new URL(await failed.locator('#gp-market-enquiry').getAttribute('href')).searchParams.get('subject'),'Market enquiry — Namibia (NAM)');
  assert.equal(await failed.locator('#gp-share-link').getAttribute('href'),url+'?market=NAM&view=flat');
  assert.deepEqual(await failed.locator('[data-gp-reseller]').evaluateAll(nodes=>nodes.map(a=>a.getAttribute('href'))),Array(2).fill('/resellers/?market=NAM'));
  assert.equal(await failed.locator('.gp-table tbody tr:not([hidden])').count(),1);
  assert.equal(await failed.locator('#gp-market-site').getAttribute('href'), 'https://www.skunkworksna.com/');
  await failed.locator('#gp-compare-selected').click();
  const namibiaCard = failed.locator('.gp-compare-card[data-market="NAM"]');
  assert.equal(await namibiaCard.getByRole('link', {name: 'Visit Skunkworks Namibia'}).getAttribute('href'), 'https://www.skunkworksna.com/');
  await failed.locator('#gp-compare-pick').selectOption('AUS');
  await failed.locator('#gp-compare-add').click();
  assert.equal(await failed.locator('#gp-compare-results .gp-compare-card').count(),2);
  await failed.getByRole('button',{name:'Show Australia on the map or directory',exact:true}).click();
  assert.match(await failed.locator('#gp-detail').textContent(),/^Australia — /);
  assert.equal(await failed.locator('#gp-compare-results .gp-compare-card').count(),2);
  await failed.locator('#gp-service-topic').selectOption('training');
  const fallbackService=new URL(await failed.locator('#gp-service-enquiry').getAttribute('href'));
  assert.equal(fallbackService.searchParams.get('subject'),'Service enquiry — Training and certification — Australia (AUS)');
  await failed.locator('#gp-panel-language').selectOption('fr');
  assert.equal(await failed.locator('#gp-compare-title').textContent(),'Comparer les marchés');
  assert.match(await failed.locator('#gp-service-context').textContent(),/Australia/);
  await failed.close();
  const nojs=await browser.newPage({javaScriptEnabled:false});
  await nojs.goto(url);
  assert.equal(await nojs.locator('.gp-table tbody tr').count(),31);
  const regionalSite = nojs.getByRole('row').filter({hasText: 'Namibia'}).getByRole('link', {name: 'Visit Skunkworks Namibia'});
  assert.equal(await regionalSite.isVisible(), true);
  assert.equal(await regionalSite.getAttribute('href'), 'https://www.skunkworksna.com/');
  assert.equal(await nojs.locator('#gp-compare').isHidden(),true);
  assert.equal(await nojs.locator('#gp-services').isVisible(),true);
  assert.equal(await nojs.locator('#gp-service-controls').isHidden(),true);
  assert.equal(await nojs.locator('#gp-panel-language').count(),0);
  assert.equal(await nojs.locator('#gp-services a[data-service]').count(),7);
  assert.deepEqual(await nojs.locator('[data-gp-reseller]').evaluateAll(nodes=>nodes.map(a=>a.getAttribute('href'))),Array(2).fill('/resellers/'));
  const staticLinks=await nojs.locator('.gp-table tbody a[href^="mailto:"]').evaluateAll(links=>links.map(a=>({href:a.getAttribute('href'),label:a.getAttribute('aria-label')})));
  assert.equal(staticLinks.length,31);
  assert.equal(new Set(staticLinks.map(a=>a.href)).size,31);
  for(const {href,label} of staticLinks){const u=new URL(href);assert.equal(u.pathname,'sales@skunkworks.africa');assert.ok(label.startsWith('Email sales about '));}
  assert.equal(new URL(await nojs.getByRole('link',{name:'Email sales about Côte d’Ivoire',exact:true}).getAttribute('href')).searchParams.get('subject'),'Market enquiry — Côte d’Ivoire (CIV)');
  console.log('Global presence central sales enquiry routing and static directory links passed.');
  await nojs.close();
  await browser.close();browser=null;
  browser=await chromium.launch({headless:true,args:['--disable-webgl']});
  const page=await browser.newPage({viewport:{width:390,height:844}});
  await page.goto(url+'?market=AUS&view=globe',{waitUntil:'domcontentloaded'});
  await page.locator('#gp-map-toolbar').waitFor({state:'visible'});
  assert.equal(await page.locator('#gp-globe-mode').isDisabled(),true);
  assert.equal(await page.locator('#gp-flat-mode').getAttribute('aria-pressed'),'true');
  await page.waitForFunction(()=>document.querySelectorAll('.gp-pin:not([hidden])').length>0);
  assert.equal(await page.locator('.gp-table tbody tr').count(),31);
  assert.match(await page.locator('#gp-detail').textContent(),/^Australia — /);
  assert.equal(await page.locator('#gp-share-link').getAttribute('href'),url+'?market=AUS&view=globe');
  await page.close();
  console.log('Global presence desktop, mobile, globe and no-WebGL fallback checks passed.');
}finally{
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
}
