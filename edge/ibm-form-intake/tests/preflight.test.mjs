import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {evaluate,reviews,targetId,collect,main,validateTarget} from '../preflight/preflight.mjs';
const t=JSON.parse(readFileSync(new URL('../preflight/target.example.json',import.meta.url)));
const now=new Date('2026-11-29T12:00:00Z');
function fixture(){const planId=`/subscriptions/${t.subscription}/resourceGroups/${t.resourceGroup}/providers/Microsoft.Web/serverfarms/test`;return {s:{capturedAt:now.toISOString(),account:{id:t.subscription,tenantId:t.tenant,state:'Enabled'},app:{id:targetId(t),location:t.region,kind:'functionapp',httpsOnly:true,serverFarmId:planId,identity:{principalId:t.runtimeObjectId,tenantId:t.tenant}},plan:{id:planId},gateway:{id:`/subscriptions/${t.subscription}/resourceGroups/${t.resourceGroup}/providers/Microsoft.ApiManagement/service/${t.apim}`,sku:{name:'Standard'},identity:{principalId:t.gatewayObjectId,tenantId:t.tenant}}},e:{targetResourceId:targetId(t),tenant:t.tenant,reviews:Object.fromEntries(reviews.map(id=>[id,{result:'pass',observedAt:now.toISOString(),reviewer:'Synthetic reviewer',evidenceReference:'Synthetic evidence'}]))}};}
test('missing or partial evidence blocks and complete evidence never authorises collection',()=>{assert.equal(evaluate(t,{}, {},now).readiness,'BLOCKED');const {s,e}=fixture();assert.equal(evaluate(t,s,e,now).readiness,'EVIDENCE_COMPLETE_PENDING_RELEASE_REVIEW');assert.equal(evaluate(t,s,e,now).collectionMayBeEnabled,false);for(const id of reviews){const copy=structuredClone(e);delete copy.reviews[id];assert.equal(evaluate(t,s,copy,now).readiness,'BLOCKED');}});
test('Consumption, v2 and unknown tiers block supplied quota policy',()=>{for(const name of ['Consumption','StandardV2','PremiumV2','Unknown','']){const {s,e}=fixture();s.gateway.sku.name=name;assert.equal(evaluate(t,s,e,now).readiness,'BLOCKED');}});
test('target mismatch, shared/excluded identity and missing HTTPS block',()=>{for(const mutate of [s=>s.account.id=t.tenant,s=>s.account.tenantId=t.subscription,s=>s.app.id+='x',s=>s.app.httpsOnly=false,s=>s.gateway.identity.principalId=t.runtimeObjectId,s=>s.app.identity.principalId=t.excludedObjectIds[0],s=>s.app.identity.userAssignedIdentities={extra:{principalId:t.gatewayObjectId}}]){const {s,e}=fixture();mutate(s);assert.equal(evaluate(t,s,e,now).readiness,'BLOCKED');}});
test('stale, future, invalid or wrong-target evidence blocks',()=>{for(const date of ['2020-01-01','2099-01-01','invalid']){const {s,e}=fixture();s.capturedAt=date;assert.equal(evaluate(t,s,e,now).readiness,'BLOCKED');s.capturedAt=now.toISOString();e.reviews.collectionDisabled.observedAt=date;assert.equal(evaluate(t,s,e,now).readiness,'BLOCKED');}const {s,e}=fixture();e.targetResourceId+='x';assert.equal(evaluate(t,s,e,now).readiness,'BLOCKED');});
test('collector executes only fixed reads with explicit subscription and stops on account mismatch',()=>{const {s}=fixture();const calls=[];collect(t,(cmd,args,options)=>{calls.push(args);assert.equal(cmd,'az');assert.equal(options.shell,false);return {status:0,stdout:JSON.stringify([s.account,s.app,s.plan,s.gateway][calls.length-1])};});assert.equal(calls.length,4);for(const args of calls){assert.equal(args[args.indexOf('--subscription')+1],t.subscription);assert.ok(args.includes('--query'));assert.ok(args.includes('show'));}let count=0;assert.throws(()=>collect(t,()=>{count++;return {status:0,stdout:JSON.stringify({...s.account,id:t.tenant})};}));assert.equal(count,1);assert.throws(()=>validateTarget({...t,functionApp:'$(touch bad)'}));});
test('reports never echo raw evidence, identifiers, tokens or error text',()=>{const {s,e}=fixture();s.secret='SENTINEL-SECRET';e.reviews.collectionDisabled.evidenceReference='SENTINEL-PRIVATE';const out=JSON.stringify(evaluate(t,s,e,now));for(const x of ['SENTINEL',t.subscription,t.tenant,t.functionApp])assert.ok(!out.includes(x));});
test('failed inspection replaces a stale success report with sanitised BLOCKED',()=>{const dir=mkdtempSync(join(tmpdir(),'ibm-preflight-'));try{const target=join(dir,'target.json'),evidence=join(dir,'evidence.json'),report=join(dir,'report.json');writeFileSync(target,'SECRET invalid json');writeFileSync(evidence,'{}');writeFileSync(report,'{"readiness":"EVIDENCE_COMPLETE_PENDING_RELEASE_REVIEW"}');assert.equal(main(['inspect',target,evidence,report]),2);const content=readFileSync(report,'utf8');assert.equal(JSON.parse(content).readiness,'BLOCKED');assert.ok(!content.includes('SECRET'));}finally{rmSync(dir,{recursive:true,force:true});}});

test('report cannot overwrite selectors or evidence through path aliases',async()=>{
  const {symlinkSync,mkdirSync}=await import('node:fs');
  const dir=mkdtempSync(join(tmpdir(),'ibm-paths-'));
  try{
    const target=join(dir,'target.json'),evidence=join(dir,'evidence.json');
    writeFileSync(target,JSON.stringify(t));writeFileSync(evidence,'{}');mkdirSync(join(dir,'sub'));
    const before=readFileSync(target,'utf8');
    assert.throws(()=>main(['offline',target,evidence,`${dir}/sub/../target.json`]));
    symlinkSync(dir,join(dir,'alias'),'dir');
    assert.throws(()=>main(['offline',target,evidence,join(dir,'alias','target.json')]));
    symlinkSync(evidence,join(dir,'report.json'));
    assert.throws(()=>main(['offline',target,evidence,join(dir,'report.json')]));
    assert.equal(readFileSync(target,'utf8'),before);assert.equal(readFileSync(evidence,'utf8'),'{}');
  }finally{rmSync(dir,{recursive:true,force:true});}
});
