import {afterEach,test} from 'node:test';
import assert from 'node:assert/strict';
import {createResellerServer} from '../src/container/server.mjs';

const servers=[];
afterEach(async()=>Promise.all(servers.splice(0).map(server=>new Promise(resolve=>server.close(resolve)))));
async function launch(env={}){
  const server=createResellerServer({env:{RESELLER_ALLOWED_ORIGINS:'https://www.skunkworks.africa',...env}});
  servers.push(server);
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  return `http://127.0.0.1:${server.address().port}`;
}
test('health remains available while intake fails closed',async()=>{const base=await launch();assert.equal((await fetch(base+'/health/live')).status,200);assert.deepEqual(await (await fetch(base+'/health/ready')).json(),{status:'ready',intake:'closed'});assert.equal((await fetch(base+'/api/reseller/applications',{method:'POST'})).status,503);});
test('public workflow metadata prohibits automated rejection and credit approval',async()=>{const base=await launch();const body=await (await fetch(base+'/api/reseller/workflow')).json();assert.equal(body.automaticRejection,false);assert.equal(body.automaticCreditApproval,false);assert.ok(body.states.includes('active'));});
test('CORS only reflects the configured canonical origin',async()=>{const base=await launch();const allowed=await fetch(base+'/api/reseller/privacy',{headers:{Origin:'https://www.skunkworks.africa'}});assert.equal(allowed.headers.get('access-control-allow-origin'),'https://www.skunkworks.africa');const blocked=await fetch(base+'/api/reseller/privacy',{headers:{Origin:'https://evil.example'}});assert.equal(blocked.status,403);assert.equal(blocked.headers.get('access-control-allow-origin'),null);});
test('security headers protect every response',async()=>{const base=await launch();const response=await fetch(base+'/health/live');assert.equal(response.headers.get('x-content-type-options'),'nosniff');assert.equal(response.headers.get('x-frame-options'),'DENY');assert.match(response.headers.get('content-security-policy'),/default-src 'none'/);assert.match(response.headers.get('strict-transport-security'),/max-age=31536000/);});
