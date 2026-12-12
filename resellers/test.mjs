import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {checklist, approvalOutcome} from './model.mjs';
import {applicationPayload} from './submission.mjs';
import {portalConfig,portalConfigured} from './portal-config.mjs';
import {markets} from '../global-presence/markets.mjs';
import {readResellerMarket,resellerMarketForCountry,resellerEnquiryHref} from './market-context.mjs';
const base = {owners:['owner','raydo'],principals:['raydo','maria'],version:2,evidenceComplete:true,agreementSigned:true,decisions:['owner','raydo','maria'].map(actorId=>({actorId,decision:'approve',version:2}))};
test('all distinct owners and both named principals must approve',()=>assert.equal(approvalOutcome(base),'approved'));
test('missing Maria cannot activate',()=>assert.equal(approvalOutcome({...base,decisions:base.decisions.slice(0,2)}),'pending'));
test('owner lookup failure blocks approval',()=>assert.equal(approvalOutcome({...base,owners:[]}), 'blocked'));
test('stale decisions do not count',()=>assert.equal(approvalOutcome({...base,version:3}),'pending'));
test('rejection prevents activation',()=>assert.equal(approvalOutcome({...base,decisions:[{actorId:'maria',version:2,decision:'reject'}]}),'rejected'));
test('unauthorised actor cannot replace approvers',()=>assert.equal(approvalOutcome({...base,decisions:[{actorId:'outsider',version:2,decision:'approve'}]}),'pending'));
test('documents and agreement required',()=>{assert.equal(approvalOutcome({...base,evidenceComplete:false}),'blocked');assert.equal(approvalOutcome({...base,agreementSigned:false}),'blocked')});
test('ambiguous principals and duplicate votes block',()=>{assert.equal(approvalOutcome({...base,principals:['raydo','raydo']}),'blocked');assert.equal(approvalOutcome({...base,decisions:[...base.decisions,base.decisions[0]]}),'blocked')});
test('conditional evidence for sole trader, credit and international business',()=>{const c=checklist({businessType:'soleTrader',country:'Botswana',paymentTerms:'credit'});assert.equal(c.length,5);assert.match(c[0],/proprietor/)});

const fake={company:'Demo',country:'za',businessType:'soleTrader',registration:'',city:'Gaborone',website:'',contactName:'Sample',email:'sample@example.com',phone:'+267 71234567',focus:'training',paymentTerms:'prepaid',source:'referral',authority:'on',acknowledgement:'on'};
test('browser input maps to API contract without approval fields',()=>{const data=applicationPayload(fake,'2026-11');assert.equal(data.country,'ZA');assert.equal(data.businessType,'sole_trader');assert.equal(data.accepted,true);assert.equal(data.stage,undefined);assert.equal(data.noticeVersion,'2026-11');});
test('browser input rejects missing declarations, registration and country codes',()=>{for(const changes of [{acknowledgement:''},{authority:''},{country:'South Africa'},{businessType:'company',registration:''}])assert.throws(()=>applicationPayload({...fake,...changes},'2026-11'));});
const enabled={enabled:true,tenantId:'11111111-1111-4111-8111-111111111111',clientId:'22222222-2222-4222-8222-222222222222',authority:'https://example.ciamlogin.com/11111111-1111-4111-8111-111111111111',apiBaseUrl:'https://func-skunkworks-reseller-staging.azurewebsites.net/',apiScope:'api://33333333-3333-4333-8333-333333333333/Reseller.Apply',privacyVersion:'2026-11'};
test('public applicant portal remains disabled until an exact trusted configuration is supplied',()=>{assert.equal(portalConfigured({...enabled,enabled:false}),false);assert.equal(portalConfigured(enabled),true);for(const c of [{authority:'https://evil.test'},{apiBaseUrl:'https://evil.test/'},{apiBaseUrl:'http://func-skunkworks-reseller-staging.azurewebsites.net/'},{apiScope:'https://graph.microsoft.com/.default'}])assert.equal(portalConfigured({...enabled,...c}),false);});

const expectedCountries=Object.fromEntries(
  'ZAF:ZA NAM:NA BWA:BW ZWE:ZW MOZ:MZ MWI:MW AGO:AO ZMB:ZM SWZ:SZ LSO:LS CMR:CM NGA:NG GHA:GH CIV:CI SEN:SN GAB:GA COG:CG RWA:RW UGA:UG KEN:KE TZA:TZ MDG:MG MAR:MA PRT:PT QAT:QA ARE:AE ISR:IL USA:US MEX:MX CAN:CA AUS:AU'
    .split(' ').map(pair=>pair.split(':'))
);
test('all registered markets map to the expected editable two-letter applicant country',()=>{
  assert.equal(Object.keys(expectedCountries).length,markets.length);
  assert.equal(new Set(Object.values(expectedCountries)).size,markets.length);
  for(const market of markets){
    const context=readResellerMarket('?market='+market.code);
    assert.equal(context.countryCode,expectedCountries[market.code],market.code);
    assert.equal(context.country,market.country);
    assert.equal(context.region,market.region);
    assert.equal(resellerMarketForCountry(context.countryCode)?.code,market.code);
    assert.equal(resellerMarketForCountry(context.countryCode.toLowerCase())?.code,market.code);
    assert.ok(Object.isFrozen(context));
  }
  assert.equal(readResellerMarket('?market=nam').countryCode,'NA');
});
test('market handoff ignores unrelated fields and rejects ambiguous or unsupported codes',()=>{
  const context=readResellerMarket('?market=NAM&country=US&source=sales&email=person%40example.com&recipient=other%40example.com');
  assert.equal(context.countryCode,'NA');
  assert.equal(context.email,undefined);
  assert.equal(context.source,undefined);
  for(const search of ['', '?market=', '?country=NA', '?market=ZZZ', '?market=NA', '?market=NAM&market=NAM', '?market=NAM&market=AUS', '?market=%3Cscript%3E', '?market=NAM%0D%0ABcc%3Abad%40example.com', '?market=%20NAM', '?market=__proto__', null, {}]){
    assert.equal(readResellerMarket(search),null,String(search));
  }
  for(const country of ['', 'ZZ', 'Namibia', ' NA', 'NA\r\nBcc:bad@example.com', '__proto__', null, {}]){
    assert.equal(resellerMarketForCountry(country),null,String(country));
    assert.equal(resellerEnquiryHref(country),'mailto:sales@skunkworks.africa');
  }
});
test('reseller drafts use only canonical market data and the fixed central sales mailbox',()=>{
  for(const market of markets){
    const href=new URL(resellerEnquiryHref(expectedCountries[market.code]));
    assert.equal(href.protocol,'mailto:');
    assert.equal(href.pathname,'sales@skunkworks.africa');
    assert.deepEqual([...href.searchParams.keys()],['subject','body']);
    assert.equal(href.searchParams.get('subject'),'Reseller programme enquiry — '+market.country+' ('+market.code+')');
    assert.equal(href.searchParams.get('body'),'Market: '+market.country+' ('+market.code+')\r\nCountry code: '+expectedCountries[market.code]+'\r\nRegion: '+market.region+'\r\n\r\nReseller programme enquiry:\r\n');
  }
});
test('market discovery preserves the closed preview and a disabled native submit control',()=>{
  assert.equal(portalConfig.enabled,false);
  assert.equal(portalConfigured(portalConfig),false);
  const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
  assert.match(html,/<meta name="robots" content="noindex,nofollow">/);
  const button=html.match(/<button\b[^>]*\bid="application-review"[^>]*>/)?.[0];
  assert.ok(button);
  assert.match(button,/\btype="submit"/);
  assert.match(button,/\bdisabled(?:\s|>)/);
  assert.ok(html.includes('Application preview. Online submissions are not open yet.'));
  assert.ok(html.includes('I understand this is a preview and no application will be submitted.'));
  assert.ok(html.includes('href="/resellers/privacy.html"'));
  assert.ok(html.includes('id="portal-profile" hidden'));
});
test('privacy draft is fail-closed and documents human decisions and unresolved gates',()=>{
  const html=readFileSync(new URL('./privacy.html',import.meta.url),'utf8');
  assert.match(html,/<meta name="robots" content="noindex,nofollow">/);
  assert.ok(html.includes('draft-2026-12-12'));
  assert.ok(html.includes('does not send or save information'));
  assert.ok(html.includes('must not automatically reject an application, grant credit or activate a reseller'));
  assert.ok(html.includes('retention periods, hosting region, tenant boundary, deletion procedure and backup retention are release gates'));
});
