import {spawnSync} from 'node:child_process';
import {readFileSync,writeFileSync,renameSync,rmSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {dirname,basename,resolve,join} from 'node:path';
import {realpathSync,existsSync} from 'node:fs';
import {UUID} from '../src/config.mjs';
export const reviews = ['subscriptionConflictResolved','azureReadPermissions','dedicatedAppAndAudience','operatorResellerIdentityExclusion','gatewayPolicyAdministratorScope','supportedHostingAndNode22','hostRuntime428AndStreaming','identityHostStorage','collectionDisabled','requestLimit131072','configurationMatchesTarget','policyCompiledAndInherited','fixedBackendAndAudience','alternateIngressRestricted','clientIpAndCounterScope','rate429AndQuota403Observed','dataverseStandardTableAndCallerGuid','dataverseColumnTypesAndLengths','maximumMultibyteCanonicalPayload','runtimeApplicationUser','leastPrivilegeCreateRead','staffOwnershipAndAccess','noAnonymousTableAccess','onlinePrivacyNoticeVersionAndOrigins','retentionAndTestRecordHandling','noBodyOrBearerDiagnostics','metricsAlertsAndRollback','liveDisabledNoWrites','liveAuthenticationAndValidation','liveConcurrencyConflictAndLostResponse'];
const norm = x => typeof x === 'string' ? x.toLowerCase() : '';
const guid = x => typeof x === 'string' && UUID.test(x);
export function validateTarget(t) {
  if (!t || !['tenant','subscription','runtimeObjectId','gatewayObjectId'].every(k=>guid(t[k])) || !['resourceGroup','functionApp','apim','region'].every(k=>typeof t[k]==='string' && /^[a-zA-Z0-9][a-zA-Z0-9_.()-]{0,89}$/.test(t[k])) || !Array.isArray(t.excludedObjectIds) || !t.excludedObjectIds.length || !t.excludedObjectIds.every(guid)) throw Error('Invalid selectors');
  return t;
}
export const targetId = t=>`/subscriptions/${t.subscription}/resourceGroups/${t.resourceGroup}/providers/Microsoft.Web/sites/${t.functionApp}`;
const fresh = (date,now) => { const age=now.getTime()-Date.parse(date); return Number.isFinite(age)&&age>=0&&age<=86400000; };
export function evaluate(t,s={},e={},now=new Date()) {
  validateTarget(t);
  const checks=[];const add=(id,ok)=>checks.push({id,status:ok===true?'PASS':'BLOCKED'});
  const a=s.account??{},f=s.app??{},g=s.gateway??{};
  add('target.subscription',norm(a.id)===norm(t.subscription)&&a.state==='Enabled');
  add('target.tenant',norm(a.tenantId)===norm(t.tenant));
  add('target.function',norm(f.id)===norm(targetId(t))&&norm(f.location).replaceAll(' ','')===norm(t.region).replaceAll(' ',''));
  add('hosting.https',f.httpsOnly===true&&/functionapp/i.test(f.kind??''));
  add('hosting.plan',!!f.serverFarmId&&norm(s.plan?.id)===norm(f.serverFarmId));
  add('gateway.target',norm(g.id)===norm(`/subscriptions/${t.subscription}/resourceGroups/${t.resourceGroup}/providers/Microsoft.ApiManagement/service/${t.apim}`));
  add('gateway.classicTier',['Developer','Basic','Standard','Premium'].includes(g.sku?.name));
  add('identity.gateway',norm(g.identity?.principalId)===norm(t.gatewayObjectId)&&norm(g.identity?.tenantId)===norm(t.tenant));
  const ids=[f.identity?.principalId,...Object.values(f.identity?.userAssignedIdentities??{}).map(x=>x.principalId)].filter(Boolean).map(norm);
  add('identity.runtime',ids.includes(norm(t.runtimeObjectId))&&norm(f.identity?.tenantId)===norm(t.tenant));
  add('identity.isolation',!ids.includes(norm(t.gatewayObjectId))&&norm(t.runtimeObjectId)!==norm(t.gatewayObjectId)&&!t.excludedObjectIds.map(norm).some(x=>[...ids,norm(t.gatewayObjectId)].includes(x)));
  add('snapshot.fresh',fresh(s.capturedAt,now));
  const bound=norm(e.targetResourceId)===norm(targetId(t))&&norm(e.tenant)===norm(t.tenant);
  for(const id of reviews){const r=e.reviews?.[id];add(`review.${id}`,bound&&r?.result==='pass'&&typeof r.reviewer==='string'&&!!r.reviewer.trim()&&typeof r.evidenceReference==='string'&&!!r.evidenceReference.trim()&&fresh(r.observedAt,now));}
  return {schemaVersion:1,mode:'read-only-evidence-review',generatedAt:now.toISOString(),readiness:checks.every(c=>c.status==='PASS')?'EVIDENCE_COMPLETE_PENDING_RELEASE_REVIEW':'BLOCKED',collectionMayBeEnabled:false,cloudMutationPerformed:false,checks};
}
// Fixed commands, fixed projection fields, no app settings, credentials, tokens or arbitrary REST.
const projections={account:'{id:id,tenantId:tenantId,state:state}',app:'{id:id,location:location,kind:kind,httpsOnly:httpsOnly,serverFarmId:serverFarmId,identity:identity}',plan:'{id:id}',gateway:'{id:id,sku:sku,identity:identity}'};
export function collect(t,runner=spawnSync){
  validateTarget(t);
  function read(kind,args){const r=runner('az',[...args,'--subscription',t.subscription,'--query',projections[kind],'--only-show-errors','--output','json'],{encoding:'utf8',timeout:30000,maxBuffer:1048576,shell:false});if(r.error||r.status!==0)throw Error('Inspection unavailable');return JSON.parse(r.stdout);}
  const account=read('account',['account','show']);
  if(norm(account.id)!==norm(t.subscription)||norm(account.tenantId)!==norm(t.tenant)||account.state!=='Enabled')throw Error('Account mismatch');
  const app=read('app',['functionapp','show','--resource-group',t.resourceGroup,'--name',t.functionApp]);
  if(norm(app.id)!==norm(targetId(t)))throw Error('App mismatch');
  if(!norm(app.serverFarmId).startsWith(norm(`/subscriptions/${t.subscription}/resourcegroups/`))||!/\/providers\/Microsoft.Web\/serverfarms\/[^/]+$/i.test(app.serverFarmId))throw Error('Plan mismatch');
  const plan=read('plan',['appservice','plan','show','--ids',app.serverFarmId]);
  const gateway=read('gateway',['apim','show','--resource-group',t.resourceGroup,'--name',t.apim]);
  return {capturedAt:new Date().toISOString(),account,app,plan,gateway};
}
export function writeReport(path,report){const temp=`${path}.${process.pid}.tmp`;try{writeFileSync(temp,JSON.stringify(report,null,2)+'\n',{mode:0o600,flag:'wx'});renameSync(temp,path);}finally{rmSync(temp,{force:true});}}
// Resolve parent-directory aliases before any report write (including failure output).
function canonicalPath(path){
  const absolute=resolve(path);
  return existsSync(absolute)?realpathSync(absolute):join(realpathSync(dirname(absolute)),basename(absolute));
}
export function main(args){
  const [mode,targetFile,evidenceFile,output]=args;
  if(args.length!==4||!['offline','inspect'].includes(mode)||!output||output===targetFile||output===evidenceFile)throw Error('Invalid arguments');
  if([targetFile,evidenceFile].some(path=>canonicalPath(path)===canonicalPath(output)))throw Error('Report aliases input');
  try{const t=JSON.parse(readFileSync(targetFile,'utf8')),e=JSON.parse(readFileSync(evidenceFile,'utf8'));const report=evaluate(t,mode==='inspect'?collect(t):{},e);writeReport(output,report);return report.readiness==='BLOCKED'?2:0;}
  catch{writeReport(output,{schemaVersion:1,mode:'inspection-failed',generatedAt:new Date().toISOString(),readiness:'BLOCKED',collectionMayBeEnabled:false,cloudMutationPerformed:false,checks:[{id:'inspection.failed',status:'BLOCKED'}]});return 2;}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){try{process.exitCode=main(process.argv.slice(2));}catch{console.error('Preflight failed closed. Verify arguments and report destination.');process.exitCode=2;}}
