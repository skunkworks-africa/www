// Called by the global-presence browser suite against its loopback HTTP server.
import assert from 'node:assert/strict';

const privateMarker='preview-qa-private@example.invalid';
async function completePreview(page){
  await page.locator('[name="company"]').fill('Preview QA business');
  await page.locator('[name="businessType"]').selectOption('soleTrader');
  await page.locator('[name="country"]').fill('NA');
  await page.locator('[name="city"]').fill('Windhoek');
  await page.locator('[name="contactName"]').fill('Preview QA contact');
  await page.locator('[name="email"]').fill(privateMarker);
  await page.locator('[name="phone"]').fill('+264 61 000000');
  await page.locator('[name="focus"]').selectOption('training');
  await page.locator('[name="authority"]').check();
  await page.locator('[name="acknowledgement"]').check();
}

export async function verifyResellerPreview(browser,mapUrl){
  const resellerUrl=new URL('/resellers/',mapUrl).href;
  const page=await browser.newPage({viewport:{width:320,height:740},isMobile:true,hasTouch:true});
  try{
    const errors=[],requests=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.on('request',request=>requests.push({url:request.url(),method:request.method(),type:request.resourceType()}));
    await page.goto(mapUrl+'?market=NAM&view=flat',{waitUntil:'domcontentloaded'});
    await page.locator('#gp-map-toolbar').waitFor({state:'visible'});
    const handoff=page.locator('[data-gp-reseller]').first();
    assert.equal(await handoff.getAttribute('href'),'/resellers/?market=NAM');
    assert.match(await handoff.textContent(),/Namibia/);
    await handoff.click();
    await page.waitForURL(resellerUrl+'?market=NAM');
    await page.waitForFunction(()=>document.querySelector('#application-review')?.disabled===false);
    assert.equal(await page.locator('[name="country"]').inputValue(),'NA');
    assert.equal(await page.locator('[name="source"]').inputValue(),'website');
    assert.match(await page.locator('#reseller-market-context').textContent(),/Namibia/);
    assert.match(await page.locator('#checklist').textContent(),/Country-specific business verification/);
    assert.match(await page.locator('#availability').textContent(),/Online submissions are not open/);
    assert.equal(await page.locator('#portal-send').isHidden(),true);
    assert.equal(await page.locator('#portal-signin').isHidden(),true);
    assert.equal(await page.locator('meta[name="robots"]').getAttribute('content'),'noindex,nofollow');
    const email=page.locator('#reseller-sales-enquiry');
    let destination=new URL(await email.getAttribute('href'));
    assert.equal(destination.pathname,'sales@skunkworks.africa');
    assert.match(destination.searchParams.get('subject'),/Namibia/);
    await page.locator('[name="country"]').fill('ZA');
    assert.match(await page.locator('#reseller-market-context').textContent(),/South Africa/);
    assert.doesNotMatch(await page.locator('#checklist').textContent(),/Country-specific business verification/);
    assert.match(new URL(await email.getAttribute('href')).searchParams.get('subject'),/South Africa/);
    await page.locator('[name="country"]').fill('ZZ');
    assert.doesNotMatch(await page.locator('#reseller-market-context').textContent(),/South Africa|Namibia/);
    assert.doesNotMatch(await email.getAttribute('href'),/South%20Africa|Namibia/);
    await completePreview(page);
    const beforeReview=page.url(),requestCount=requests.length;
    await page.locator('#application-review').click();
    assert.equal(await page.locator('#review').isVisible(),true);
    assert.ok((await page.locator('#summary').textContent()).includes(privateMarker));
    assert.equal(page.url(),beforeReview);
    assert.equal(await page.locator('#review').evaluate(node=>node===document.activeElement),true);
    assert.equal(requests.slice(requestCount).some(request=>request.method!=='GET'||['fetch','xhr'].includes(request.type)),false,'Local review must not submit or call an API');
    assert.equal(requests.some(request=>decodeURIComponent(request.url).includes(privateMarker)),false);
    assert.equal(await page.evaluate(marker=>[...Object.values(localStorage),...Object.values(sessionStorage)].some(value=>value.includes(marker)),privateMarker),false);
    assert.equal((await email.getAttribute('href')).includes(encodeURIComponent(privateMarker)),false);
    for(const colorScheme of ['light','dark']){
      await page.emulateMedia({colorScheme});
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,'Reseller preview must fit 320px in '+colorScheme);
    }
    await page.getByRole('button',{name:'Clear details',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('#review').hidden);
    assert.equal(await page.locator('[name="country"]').inputValue(),'');
    assert.equal(await page.locator('[name="company"]').inputValue(),'');
    assert.doesNotMatch(await page.locator('#reseller-market-context').textContent(),/Namibia/);
    assert.doesNotMatch(await email.getAttribute('href'),/Namibia/);
    for(const query of ['?market=NAM&market=ZAF','?market=unknown','?market=%3Cscript%3E&country=ZA&source=sales']){
      await page.goto(resellerUrl+query,{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>document.querySelector('#application-review')?.disabled===false);
      assert.equal(await page.locator('[name="country"]').inputValue(),'');
      assert.equal(await page.locator('[name="source"]').inputValue(),'referral');
    }
    assert.deepEqual(errors,[]);
  }finally{await page.close();}

  // Exercise real native form behaviour when the preview handler cannot start.
  for(const failure of ['no-javascript','blocked-app','blocked-context']){
    const fallback=await browser.newPage({javaScriptEnabled:failure!=='no-javascript',viewport:{width:390,height:844}});
    try{
      if(failure==='blocked-app')await fallback.route('**/resellers/app.mjs',route=>route.abort());
      if(failure==='blocked-context')await fallback.route('**/resellers/market-context.mjs',route=>route.abort());
      const navigations=[];
      fallback.on('request',request=>{if(request.isNavigationRequest())navigations.push(request.url());});
      await fallback.goto(resellerUrl+'?market=NAM',{waitUntil:'networkidle'});
      assert.equal(await fallback.locator('#application-review').isDisabled(),true);
      assert.equal(await fallback.locator('[name="country"]').inputValue(),'');
      await completePreview(fallback);
      const before=fallback.url(),count=navigations.length;
      await fallback.locator('[name="email"]').press('Enter');
      await fallback.waitForLoadState('networkidle');
      assert.equal(fallback.url(),before,failure+' must not append applicant details to URL');
      assert.equal(navigations.length,count,failure+' must not submit the form');
      assert.equal(await fallback.locator('#review').isHidden(),true);
      assert.equal(await fallback.locator('#portal-send').isHidden(),true);
    }finally{await fallback.close();}
  }
  console.log('Reseller market handoff, editable context, local review, mobile themes and no-JavaScript privacy checks passed.');
}
