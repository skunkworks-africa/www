import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPair,SignJWT} from 'jose';
import {createHandler} from '../src/handler.mjs';
import {createGatewayVerifier} from '../src/gateway-auth.mjs';
import {createDataverseStore} from '../src/dataverse-store.mjs';
import {loadConfig} from '../src/config.mjs';
import {env,request,valid} from './helpers.mjs';
test('signed gateway through real handler/store: consent, lost response, concurrent retry and conflict',async()=>{
 const config=loadConfig(env),records=new Map();let lost=true,writes=0;
 const {privateKey,publicKey}=await generateKeyPair('RS256');const g=config.gateway;
 const token=await new SignJWT({tid:g.tenant,oid:g.objectId,azp:g.clientId,idtyp:'app'}).setProtectedHeader({alg:'RS256'}).setAudience(g.audience).setIssuer(`https://login.microsoftonline.com/${g.tenant}/v2.0`).setIssuedAt().setNotBefore('0s').setExpirationTime('5m').sign(privateKey);
 const persist=createDataverseStore(config.dataverse,{credential:{getToken:async()=>({token:'synthetic'})},fetchImpl:async(url,init)=>{
  assert.equal(init.redirect,'error');if(init.method==='PATCH'){assert.equal(init.headers['If-None-Match'],'*');if(records.has(url))return new Response(null,{status:412});records.set(url,JSON.parse(init.body));writes++;if(lost){lost=false;throw Error('synthetic lost response after commit');}return new Response(null,{status:204});}
  const r=records.get(url.split('?')[0]),c=config.dataverse.columns;return new Response(JSON.stringify({[c.reference]:r[c.reference],[c.digest]:r[c.digest]}));
 }});
 const handler=createHandler({config,verifyGateway:createGatewayVerifier(g,{keySet:publicKey}),persist});
 const send=p=>handler(request({headers:{Authorization:`Bearer ${token}`},body:JSON.stringify(p??valid())}));
 const denied=valid();denied.privacy.acknowledged=false;assert.equal((await send(denied)).status,400);assert.equal(writes,0);
 assert.equal((await send()).status,503);assert.equal(writes,1);
 const retries=await Promise.all(Array.from({length:8},()=>send()));assert.ok(retries.every(x=>x.status===200));assert.equal(new Set(retries.map(x=>x.jsonBody.reference)).size,1);
 const before=JSON.stringify([...records]),changed=valid();changed.fields.contactName='Changed Synthetic';assert.equal((await send(changed)).status,409);assert.equal(JSON.stringify([...records]),before);assert.equal(writes,1);
 const disabled=createHandler({config:null,persist,verifyGateway:()=>{throw Error('must not run');}});assert.equal((await disabled(request())).status,503);assert.equal(writes,1);
});
