import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const base = process.env.BUSINESS_BOX_TEST_URL || 'http://127.0.0.1:4173';
const screenshotDir = process.env.BUSINESS_BOX_SCREENSHOT_DIR;
if (screenshotDir) await mkdir(screenshotDir, {recursive:true});
const browser = await chromium.launch({headless:true, ...(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH} : {})});
const errors=[];
async function checkImages(page, label) {
  const images=page.locator('main img');
  for(const image of await images.all()) {
    if(!await image.isVisible()) continue;
    await image.scrollIntoViewIfNeeded();
    const handle=await image.elementHandle();
    await page.waitForFunction(element=>element.complete,handle,{timeout:10000});
    await image.evaluate(element=>element.decode());
    const state=await image.evaluate(element=>({
      src:element.getAttribute('src'),
      loaded:element.complete && element.naturalWidth>0 && element.naturalHeight>0,
      alt:element.getAttribute('alt'),
      width:Number(element.getAttribute('width')),
      height:Number(element.getAttribute('height'))
    }));
    assert.ok(state.loaded,label+' image loads: '+state.src);
    assert.notEqual(state.alt,null,label+' image has alt text or an explicit decorative alt: '+state.src);
    assert.ok(state.alt.length<100,label+' concise image alternative: '+state.src);
    assert.ok(state.width>0 && state.height>0,label+' image reserves its dimensions: '+state.src);
  }
  await page.evaluate(()=>window.scrollTo(0,0));
}
async function checkPlatformChoices(page,label) {
  const cards=page.locator('.bib-platform-card');
  const total=await cards.count();
  assert.ok(total>0,label+' platform gallery has choices');
  for(const button of await page.locator('[data-platform-filter]').all()) {
    const filter=await button.getAttribute('data-platform-filter');
    await button.click();
    assert.equal(await button.getAttribute('aria-pressed'),'true',label+' active category '+filter);
    assert.equal(await page.locator('[data-platform-filter][aria-pressed="true"]').count(),1,label+' one active filter');
    const state=await cards.evaluateAll(elements=>elements.map(element=>({
      categories:element.dataset.platformCategories.split(/\s+/),
      hidden:element.hidden,
      visible:element.getClientRects().length>0
    })));
    assert.ok(state.some(card=>card.visible),label+' category has visible products: '+filter);
    for(const card of state) {
      const expected=filter==='all'||card.categories.includes(filter);
      assert.equal(card.visible,expected,label+' visible category membership: '+filter);
      assert.equal(card.hidden,!expected,label+' hidden products removed from layout: '+filter);
    }
    assert.ok((await page.locator('#platform-status').textContent()).trim(),label+' category change announces status');
  }
  await page.locator('[data-platform-filter="all"]').click();
  assert.equal(await page.locator('.bib-platform-card:visible').count(),total,label+' all restores full gallery');

  const service='Microsoft 365';
  const choices=page.locator(`[data-service-choice="${service}"]`);
  assert.ok(await choices.count()>0,label+' Microsoft 365 can be selected from its visual card');
  const checkbox=page.locator(`[name="services"][value="${service}"]`);
  await choices.first().scrollIntoViewIfNeeded();
  await choices.first().focus();
  const beforeSelection=await page.evaluate(()=>window.scrollY);
  const beforeButton=await choices.first().boundingBox();
  await page.keyboard.press('Space');
  assert.equal(await checkbox.isChecked(),true,label+' visual card selects matching service');
  const afterSelection=await page.evaluate(()=>window.scrollY);
  const afterButton=await choices.first().boundingBox();
  assert.ok(Math.abs(afterButton.y-beforeButton.y)<=1,label+` choosing a product keeps it in view (button ${beforeButton.y} → ${afterButton.y}; scroll ${beforeSelection} → ${afterSelection})`);
  assert.equal(await page.locator('[name="package"]').inputValue(),'custom',label+' first service selects a custom box');
  for(const choice of await choices.all()) assert.equal(await choice.getAttribute('aria-pressed'),'true',label+' selected card state');
  await checkbox.uncheck();
  for(const choice of await choices.all()) assert.equal(await choice.getAttribute('aria-pressed'),'false',label+' form changes update visual card');
  await page.locator('[name="package"]').selectOption('grow');
  await choices.first().click();
  assert.equal(await checkbox.isChecked(),true,label+' service added to chosen package');
  assert.equal(await page.locator('[name="package"]').inputValue(),'grow',label+' chosen package is preserved');
  await page.locator('[data-platform-filter="sell"]').click();
  assert.equal(await checkbox.isChecked(),true,label+' filtering preserves service selection');
  await page.locator('[data-platform-filter="all"]').click();
  await page.locator('#enquiry-form').evaluate(form=>form.reset());
  assert.equal(await checkbox.isChecked(),false,label+' native reset clears form selection');
  for(const choice of await choices.all()) assert.equal(await choice.getAttribute('aria-pressed'),'false',label+' native reset clears visual selection');
  assert.equal(await page.locator('[name="package"]').inputValue(),'',label+' reset restores package placeholder');
  const expected=[];
  for(const service of ['Cybersecurity','Backup and recovery','Internet connectivity','Business phone and voice','Start-up training','Ongoing support']) {
    const button=page.locator(`[data-service-choice="${service}"]`).first();
    await button.click();
    expected.push(service);
    assert.equal(await button.getAttribute('aria-pressed'),'true',label+' selected essential service: '+service);
    assert.deepEqual(await page.locator('[name="services"]:checked').evaluateAll(inputs=>inputs.map(input=>input.value).sort()),[...expected].sort(),label+' essential services are independently mapped');
  }
  await page.locator('#enquiry-form').evaluate(form=>form.reset());
  assert.equal(await page.locator('[name="services"]:checked').count(),0,label+' reset clears all essential services');
  assert.equal(await page.locator('[data-service-choice][aria-pressed="true"]').count(),0,label+' reset clears all visual service states');
  await page.evaluate(()=>{
    window.scrollTo(0,0);
    return new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  });
}
async function fillContact(page) {
  await page.locator('[name="stage"]').selectOption({label:'Starting'});
  await page.locator('[name="users"]').selectOption({label:'2–5'});
  await page.locator('[name="firstName"]').fill('Test');
  await page.locator('[name="surname"]').fill('Customer');
  await page.locator('[name="phone"]').fill('+27 82 123 4567');
  await page.locator('[name="email"]').fill('test@example.com');
  await page.locator('[name="contactMethod"]').selectOption({label:'Email'});
  await page.locator('[name="privacyConsent"]').check();
}
try {
  const publicContext = await browser.newContext({viewport:{width:320,height:900},javaScriptEnabled:false});
  const publicPage = await publicContext.newPage();
  await publicPage.goto(`${base}/business-in-a-box/`);
  assert.equal(await publicPage.locator('#submit-enquiry').isEnabled(),false,'enquiry stays disabled without its script');
  assert.equal(await publicPage.locator('#enquiry-form').getAttribute('method'),'post','form cannot fall back to a query string');
  const publicCards=publicPage.locator('.bib-platform-card');
  assert.ok(await publicCards.count()>0,'product gallery is available without JavaScript');
  assert.equal(await publicPage.locator('.bib-platform-card:visible').count(),await publicCards.count(),'all products remain visible without JavaScript');
  assert.equal(await publicPage.locator('[data-platform-filter]:visible').count(),0,'inactive filters are not exposed without JavaScript');
  const privacyLink = publicPage.getByRole('link',{name:'Privacy notice',exact:true});
  await privacyLink.click();
  assert.equal(await publicPage.locator('h1').textContent(),'Privacy notice');
  const cookieResponse = await publicPage.goto(`${base}/cookie-policy.html`);
  assert.equal(cookieResponse.status(),200);
  assert.equal(await publicPage.locator('h1').textContent(),'Cookie Policy');
  await publicContext.close();
  for (const scheme of ['light','dark']) {
    for (const width of [320,390,768,1440]) {
      const context=await browser.newContext({viewport:{width,height:900},colorScheme:scheme,reducedMotion:'reduce'});
      const page=await context.newPage();
      const label=`${scheme} ${width}`;
      page.on('pageerror',e=>errors.push(`${label}: ${e.message}`));
      const response=await page.goto(`${base}/business-in-a-box/`,{waitUntil:'load'});
      assert.equal(response.status(),200,label+' HTTP response');
      await page.locator('.swa-global-footer').waitFor({state:'visible'});
      assert.equal(await page.locator('h1').count(),1,label+' heading');
      assert.equal(await page.locator('[data-package]').count(),4,label+' package choices');
      assert.equal(await page.locator('[name="services"]').count(),17,label+' service choices');
      assert.equal(await page.locator('body').evaluate(el=>getComputedStyle(el).backgroundColor),scheme==='light'?'rgb(255, 255, 255)':'rgb(17, 17, 17)',label+' theme');
      assert.equal(await page.locator('.bib-hero').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(17, 17, 17)',label+' neutral hero');
      assert.equal(await page.locator('.bib-hero h1').evaluate(el=>getComputedStyle(el).color),'rgb(255, 255, 255)',label+' hero heading contrast');
      const primary=page.locator('.bib-hero .bib-primary').first();
      assert.equal(await primary.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(255, 255, 255)',label+' inverse primary action');
      assert.equal(await primary.evaluate(el=>getComputedStyle(el).color),'rgb(17, 17, 17)',label+' inverse primary foreground');
      for(const [variant,bg,fg] of [['launch','rgb(247, 247, 245)','rgb(17, 17, 17)'],['grow','rgb(17, 17, 17)','rgb(255, 255, 255)'],['professional','rgb(32, 32, 32)','rgb(255, 255, 255)'],['custom','rgb(17, 17, 17)','rgb(255, 255, 255)']]){
        const art=page.locator('.bib-package-art--'+variant);
        assert.equal(await art.evaluate(el=>getComputedStyle(el).backgroundColor),bg,label+' neutral '+variant+' package art');
        assert.equal(await art.evaluate(el=>getComputedStyle(el).color),fg,label+' '+variant+' package foreground');
      }
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1),label+' horizontal overflow');
      const logos=await page.locator('.sk-global-brand img').evaluateAll(els=>els.filter(el=>el.getClientRects().length).map(el=>el.getAttribute('src')));
      assert.deepEqual(logos,[`/assets/logo-${scheme==='light'?'black':'white'}-header.png`],label+' theme-specific brand logo');
      await checkImages(page,label);
      const people=page.locator('#people .bib-person');
      assert.deepEqual(await people.locator('h3').allTextContents(),['Raydo Matthee','Maria Dercksen','Isabel Alvim Swart','Carina Coelho'],label+' people roster');
      const maria=people.filter({has:page.getByRole('heading',{name:'Maria Dercksen',exact:true})});
      assert.equal(await maria.locator('.bib-person-role').textContent(),'Product Owner',label+' product owner title');
      assert.equal(await maria.getByRole('link',{name:'maria@skunkworks.africa',exact:true}).getAttribute('href'),'mailto:maria@skunkworks.africa',label+' product owner contact');
      assert.equal(await people.locator('img[alt="Raydo Matthee"]').getAttribute('src'),'/business-in-a-box/assets/raydo-matthee-portrait.webp',label+' updated CEO portrait preserved');
      assert.equal(await page.locator('.bib-people-grid').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length),width>1200?4:width>760?2:1,label+' people grid columns');
      const vendorMarks=await page.locator('.bib-vendor-logo,.bib-app-icon').evaluateAll(elements=>elements
        .filter(element=>element.getClientRects().length)
        .map(element=>({src:element.getAttribute('src'),filter:getComputedStyle(element).filter,fit:getComputedStyle(element).objectFit})));
      assert.ok(vendorMarks.length>0,label+' actual vendor artwork is displayed');
      for(const mark of vendorMarks) {
        assert.equal(mark.filter,'none',label+' original vendor colours: '+mark.src);
        assert.equal(mark.fit,'contain',label+' vendor mark is not cropped: '+mark.src);
      }
      const links=await page.locator('.bib-platform-actions>a,.bib-person a,.bib-text-link').evaluateAll(elements=>elements
        .filter(element=>element.getClientRects().length)
        .map(element=>({name:element.textContent.trim(),height:element.getBoundingClientRect().height})));
      for(const link of links) assert.ok(link.height>=44,label+' 44px product/profile touch target: '+link.name);
      await checkPlatformChoices(page,label);
      if(screenshotDir && (width===320||width===1440)) await page.screenshot({path:`${screenshotDir}/${scheme}-${width}.png`,fullPage:true});
      if(width<=768){
        await page.getByRole('button',{name:'Open navigation',exact:true}).click();
        assert.equal(await page.locator('#sk-navigation').isVisible(),true,label+' mobile menu');
        assert.equal(await page.locator('#sk-navigation a[href="/business-in-a-box/"]').count(),1,label+' route in mobile menu');
        await page.keyboard.press('Escape');
        await page.locator('#sk-navigation').waitFor({state:'hidden'});
        await page.waitForFunction(()=>document.activeElement?.getAttribute('data-sk-open')==='sk-navigation');
      }
      await page.locator('[data-package="custom"]').click();
      assert.equal(await page.locator('[name="package"]').inputValue(),'custom',label+' selects custom');
      await fillContact(page);
      await page.locator('#submit-enquiry').click();
      assert.match(await page.locator('#form-status').textContent(),/at least one service/i,label+' custom validation');
      await page.locator('[name="services"][value="Microsoft 365"]').check();
      await page.locator('[name="services"][value="Business website"]').check();
      await page.locator('#submit-enquiry').click();
      assert.equal(await page.locator('#review').isVisible(),true,label+' review');
      assert.match(await page.locator('#review').textContent(),/Nothing has been sent/,label+' manual fallback disclosure');
      assert.match(await page.locator('#prepare-email').getAttribute('href'),/^mailto:sales@skunkworks\.africa\?/,label+' manual email destination');
      assert.match(await page.locator('#review-details').textContent(),/Microsoft 365/,label+' selected service in review');
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1),label+' final horizontal overflow');
      await context.close();
      console.log(`PASS ${label}: layout and manual enquiry flow`);
    }
  }
  // This checks the browser wiring with synthetic data and mocked dependencies, not production delivery.
  for(const scenario of [
    {status:202,reply:{ok:true,reference:'BIB-TEST'},name:'accepted'},
    {status:400,reply:{ok:false,error:'Please check the required fields'},name:'invalid fields'},
    {status:403,reply:{ok:false,error:'Please complete verification again'},name:'verification'},
    {status:500,reply:{ok:false},name:'uncertain'}
  ]){
    const context=await browser.newContext();const page=await context.newPage();let seen,postCount=0;
    await page.route('**/business-in-a-box/config.js',r=>r.fulfill({contentType:'application/javascript',body:'window.BUSINESS_BOX_CONFIG={enabled:true,apiUrl:"https://business-box-test.invalid/api/enquiry",turnstileSiteKey:"test"};'}));
    await page.route('https://challenges.cloudflare.com/turnstile/**',r=>r.fulfill({contentType:'application/javascript',body:'window.turnstile={render:(id,o)=>{o.callback("synthetic-token");return 1},reset:()=>{}};window.businessBoxTurnstileReady();'}));
    await page.route('https://business-box-test.invalid/**',async r=>{
      const headers={'access-control-allow-origin':'*','access-control-allow-headers':'content-type,idempotency-key','access-control-allow-methods':'POST, OPTIONS'};
      if(r.request().method()==='OPTIONS') return r.fulfill({status:204,headers});
      seen=r.request().postDataJSON();postCount++;
      return r.fulfill({status:scenario.status,headers,contentType:'application/json',body:JSON.stringify(scenario.reply)});
    });
    await page.goto(`${base}/business-in-a-box/`,{waitUntil:'load'});
    await page.locator('[name="package"]').selectOption('launch');await fillContact(page);
    if(scenario.name==='accepted'){
      await page.locator('[name="phone"]').fill('0821234567 ext 12');
      await page.locator('#submit-enquiry').click();
      assert.match(await page.locator('[name="phone"]').evaluate(el=>el.validationMessage),/without an extension/i,'invalid phone explained');
      assert.equal(postCount,0,'invalid phone must not dispatch');
      await page.locator('[name="phone"]').fill('+27 82 123 4567');
    }
    await page.locator('#submit-enquiry').click();
    if(scenario.status===202){
      await page.getByText(/Reference: BIB-TEST/).waitFor();assert.equal(seen.package,'launch');assert.equal(seen.privacyConsent,true);
    } else if(scenario.name==='invalid fields'||scenario.name==='verification') {
      await page.getByText(/your enquiry was not sent/i).waitFor();
      assert.equal(await page.locator('#review').isVisible(),false,'definite rejection must not claim uncertainty');
      assert.equal(await page.locator('[name="firstName"]').inputValue(),'Test');
    } else {
      await page.getByText(/could not confirm your enquiry/i).waitFor();assert.equal(await page.locator('[name="firstName"]').inputValue(),'Test');
    }
    await context.close();console.log(`PASS mocked email endpoint ${scenario.status} ${scenario.name}`);
  }
  {
    const context=await browser.newContext();const page=await context.newPage();const requests=[];
    await page.route('**/business-in-a-box/config.js',r=>r.fulfill({contentType:'application/javascript',body:'window.BUSINESS_BOX_CONFIG={enabled:true,apiUrl:"https://business-box-test.invalid/api/enquiry",turnstileSiteKey:"test"};'}));
    await page.route('https://challenges.cloudflare.com/turnstile/**',r=>r.fulfill({contentType:'application/javascript',body:'let callback;window.turnstile={render:(id,o)=>{callback=o.callback;callback("synthetic-token");return 1},reset:()=>callback("synthetic-token")};window.businessBoxTurnstileReady();'}));
    await page.route('https://business-box-test.invalid/**',async r=>{
      const headers={'access-control-allow-origin':'*','access-control-allow-headers':'content-type,idempotency-key','access-control-allow-methods':'POST, OPTIONS'};
      if(r.request().method()==='OPTIONS') return r.fulfill({status:204,headers});
      requests.push(r.request().headers()['idempotency-key']);
      const replies=[{status:500,reply:{ok:false}},{status:403,reply:{ok:false,error:'Please complete verification again'}},{status:202,reply:{ok:true,reference:'BIB-TEST'}}];
      const next=replies[requests.length-1];
      return r.fulfill({status:next.status,headers,contentType:'application/json',body:JSON.stringify(next.reply)});
    });
    await page.goto(`${base}/business-in-a-box/`,{waitUntil:'load'});
    await page.locator('[name="package"]').selectOption('launch');await fillContact(page);
    await page.locator('#submit-enquiry').click();
    await page.getByText(/could not confirm your enquiry/i).waitFor();
    await page.locator('[name="notes"]').fill('Changed details');
    await page.locator('#submit-enquiry').click();
    assert.match(await page.locator('#form-status').textContent(),/cannot confirm your previous enquiry/i,'changed details retain uncertainty');
    assert.equal(requests.length,1,'changed details must not create a second enquiry while delivery is uncertain');
    assert.equal(await page.locator('#review').isVisible(),true,'original contact-sales guidance remains visible');
    await page.locator('[name="notes"]').fill('');
    await page.locator('#submit-enquiry').click();
    await page.getByText(/still cannot confirm your previous enquiry/i).waitFor();
    assert.equal(await page.locator('#review').isVisible(),true,'verification rejection must preserve uncertainty');
    assert.equal(requests[0],requests[1],'unchanged retry retains its idempotency key');
    await page.locator('#submit-enquiry').click();
    await page.getByText(/Reference: BIB-TEST/).waitFor();
    assert.equal(requests[1],requests[2],'accepted retry retains its idempotency key');
    assert.equal(await page.locator('#review').isVisible(),false,'confirmed acceptance clears uncertainty');
    await context.close();console.log('PASS uncertain enquiry retries preserve delivery status');
  }
  assert.deepEqual(errors,[],'browser runtime errors');
} finally {await browser.close();}

