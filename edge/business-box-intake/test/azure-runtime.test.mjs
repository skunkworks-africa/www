import test from 'node:test';
import assert from 'node:assert/strict';
import {createRuntime} from '../src/azure-runtime.mjs';

const env={
  BIB_TABLE_URL:'https://example123.table.core.windows.net',
  BIB_TABLE_NAME:'BusinessBox',
  BIB_MANAGED_IDENTITY_CLIENT_ID:'11111111-1111-4111-8111-111111111111',
  BIB_MAIL_TENANT_ID:'22222222-2222-4222-8222-222222222222',
  BIB_MAIL_APP_CLIENT_ID:'33333333-3333-4333-8333-333333333333'
};

function fake({missingAssertion=false,missingGraphToken=false}={}) {
  const records=new Map(),identityRequests=[],graphRequests=[],constructed=[];
  class Identity {
    constructor(options){constructed.push(['identity',options]);}
    async getToken(scope){identityRequests.push(scope);return missingAssertion ? null : {token:'synthetic-assertion'};}
  }
  class Assertion {
    constructor(tenant,client,callback){constructed.push(['application',tenant,client]);this.callback=callback;}
    async getToken(scope){
      graphRequests.push(scope);
      assert.equal(await this.callback(),'synthetic-assertion');
      return missingGraphToken ? null : {token:'synthetic-graph-token'};
    }
  }
  class Table {
    constructor(endpoint,name,credential){
      assert.equal(endpoint,env.BIB_TABLE_URL);assert.equal(name,env.BIB_TABLE_NAME);assert.ok(credential instanceof Identity);
    }
    async createEntity(entity){if(records.has(entity.rowKey)){const error=Error();error.statusCode=409;throw error;}records.set(entity.rowKey,{...entity});}
    async getEntity(partition,key){assert.equal(partition,'business-box');return records.get(key);}
    async updateEntity(entity,mode){assert.equal(mode,'Merge');Object.assign(records.get(entity.rowKey),entity);}
  }
  return {records,identityRequests,graphRequests,constructed,loadModules:async()=>[{ManagedIdentityCredential:Identity,ClientAssertionCredential:Assertion},{TableClient:Table}]};
}

test('invalid storage or tenant identity configuration fails before loading credentials',async()=>{
  const cases=[
    {BIB_TABLE_URL:'http://example.table.core.windows.net'},
    {BIB_TABLE_URL:'https://evil.example'},
    {BIB_TABLE_URL:'https://example.table.core.windows.net/path'},
    {BIB_TABLE_URL:'https://example.table.core.windows.net.evil.example'},
    {BIB_TABLE_URL:'https://user@example.table.core.windows.net'},
    {BIB_MANAGED_IDENTITY_CLIENT_ID:''},{BIB_MANAGED_IDENTITY_CLIENT_ID:'not-a-guid'},
    {BIB_MAIL_TENANT_ID:''},{BIB_MAIL_TENANT_ID:'common'},
    {BIB_MAIL_APP_CLIENT_ID:''},{BIB_MAIL_APP_CLIENT_ID:'not-a-guid'}
  ];
  for(const invalid of cases){
    let loaded=false;
    await assert.rejects(createRuntime({...env,...invalid},{loadModules:async()=>{loaded=true;return [];}}));
    assert.equal(loaded,false);
  }
});

test('Digital identity stores claims and exchanges a token for the Africa mail application',async()=>{
  const m=fake(),r=await createRuntime(env,{loadModules:m.loadModules});
  assert.deepEqual(m.constructed,[['identity',{clientId:env.BIB_MANAGED_IDENTITY_CLIENT_ID}],['application',env.BIB_MAIL_TENANT_ID,env.BIB_MAIL_APP_CLIENT_ID]]);
  assert.equal(await r.journal.claim('uuid','hash','ref'),'new');
  assert.deepEqual(Object.keys(m.records.get('uuid')).sort(),['createdAt','digest','partitionKey','reference','rowKey','state'].sort());
  assert.equal(await r.journal.claim('uuid','hash','ref'),'uncertain');
  assert.equal(await r.journal.claim('uuid','other','ref'),'conflict');
  await r.journal.accepted('uuid');
  assert.equal(await r.journal.claim('uuid','hash','ref'),'accepted');
  assert.equal(await r.tokenProvider(),'synthetic-graph-token');
  assert.deepEqual(m.identityRequests,['api://AzureADTokenExchange/.default']);
  assert.deepEqual(m.graphRequests,['https://graph.microsoft.com/.default']);
});

test('missing assertion or Graph token fails closed',async()=>{
  for(const options of [{missingAssertion:true},{missingGraphToken:true}]){
    const m=fake(options),r=await createRuntime(env,{loadModules:m.loadModules});
    await assert.rejects(r.tokenProvider(),/token unavailable|assertion unavailable/i);
  }
});

test('installed Azure SDK accepts the federated configuration without authenticating',async t=>{
  let identity,tables;
  try{[identity,tables]=await Promise.all([import('@azure/identity'),import('@azure/data-tables')]);}
  catch(error){if(error.code==='ERR_MODULE_NOT_FOUND'){t.skip('Azure SDK dependencies not installed locally');return;}throw error;}
  const runtime=await createRuntime(env,{loadModules:async()=>[identity,tables]});
  assert.equal(typeof runtime.tokenProvider,'function');
  assert.equal(typeof runtime.journal.claim,'function');
});
