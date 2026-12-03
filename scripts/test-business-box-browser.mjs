import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const base = process.env.BUSINESS_BOX_TEST_URL || 'http://127.0.0.1:4173';
const screenshotDir = process.env.BUSINESS_BOX_SCREENSHOT_DIR;
if (screenshotDir) await mkdir(screenshotDir, {recursive:true});
const browser = await chromium.launch({headless:true, ...(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH} : {})});
const errors=[];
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
      assert.equal(await page.locator('.bib-hero').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(3, 3, 58)',label+' branded hero');
      assert.equal(await page.locator('.bib-hero h1').evaluate(el=>getComputedStyle(el).color),'rgb(255, 255, 255)',label+' hero heading contrast');
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1),label+' horizontal overflow');
      const logos=await page.locator('.sk-global-brand img').evaluateAll(els=>els.filter(el=>el.getClientRects().length).map(el=>el.getAttribute('src')));
      assert.deepEqual(logos,[`/assets/logo-${scheme==='light'?'black':'white'}-header.png`],label+' theme-specific brand logo');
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

