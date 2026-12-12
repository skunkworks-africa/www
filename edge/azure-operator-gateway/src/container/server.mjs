import {createServer} from 'node:http';
import {randomUUID} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {ManagedIdentityCredential} from '@azure/identity';
import {createVerifier} from '../reseller/auth.mjs';
import {applicantHandler} from '../reseller/applicant.mjs';
import {applicantStore} from '../reseller/applicant-store.mjs';

const applicationPath=/^\/api\/reseller\/applications\/([0-9a-f-]{36})$/i;
const publicPaths=new Set(['/api/reseller/privacy','/api/reseller/workflow']);

function allowedOrigins(env) {
  return new Set(String(env.RESELLER_ALLOWED_ORIGINS||'').split(',').map(value=>value.trim()).filter(value=>{
    try {const url=new URL(value);return url.protocol==='https:'&&url.origin===value;}catch{return false;}
  }));
}

function secureHeaders(requestId) {
  return {
    'Cache-Control':'no-store',
    'Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
    'Cross-Origin-Opener-Policy':'same-origin',
    'Cross-Origin-Resource-Policy':'same-site',
    'Permissions-Policy':'accelerometer=(), camera=(), geolocation=(), gyroscope=(), microphone=(), payment=(), usb=()',
    'Referrer-Policy':'no-referrer',
    'Strict-Transport-Security':'max-age=31536000; includeSubDomains',
    'X-Content-Type-Options':'nosniff',
    'X-Frame-Options':'DENY',
    'X-Request-Id':requestId
  };
}

function send(response,status,body,headers={}) {
  const payload=JSON.stringify(body);
  response.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Content-Length':Buffer.byteLength(payload),...headers});
  response.end(payload);
}

function configReady(env) {
  if(env.RESELLER_INTAKE_ENABLED!=='true')return {ready:true,intake:'closed'};
  const required=['RESELLER_PRIVACY_VERSION','RESELLER_APPLICANT_TENANT_ID','RESELLER_APPLICANT_CLIENT_ID','RESELLER_APPLICANT_AUDIENCE','RESELLER_APPLICANT_ISSUER','RESELLER_APPLICANT_JWKS_URL','RESELLER_MANAGED_IDENTITY_CLIENT_ID','RESELLER_DATAVERSE_URL','RESELLER_OPERATOR_TEAM_ID'];
  const missing=required.filter(key=>!env[key]);
  return {ready:missing.length===0,intake:missing.length?'misconfigured':'open'};
}

function limiter(limit) {
  const buckets=new Map();
  return request=>{
    const now=Date.now();
    const key=request.socket.remoteAddress||'unknown';
    const current=buckets.get(key);
    if(!current||now-current.started>=60000){buckets.set(key,{started:now,count:1});return false;}
    current.count+=1;
    return current.count>limit;
  };
}

export function createResellerServer({env=process.env,verify=createVerifier(),credentialFactory=id=>new ManagedIdentityCredential(id)}={}) {
  const origins=allowedOrigins(env);
  const isRateLimited=limiter(Math.max(10,Math.min(600,Number.parseInt(env.RESELLER_RATE_LIMIT_PER_MINUTE||'60',10)||60)));
  let handler;
  const getHandler=()=>{
    if(handler)return handler;
    if(env.RESELLER_INTAKE_ENABLED!=='true')return applicantHandler({env,verify,repository:{}});
    const credential=credentialFactory(env.RESELLER_MANAGED_IDENTITY_CLIENT_ID);
    const repository=applicantStore({origin:env.RESELLER_DATAVERSE_URL,team:env.RESELLER_OPERATOR_TEAM_ID,getToken:async scope=>(await credential.getToken(scope)).token});
    handler=applicantHandler({env,verify,repository});
    return handler;
  };
  return createServer(async(request,response)=>{
    const requestId=randomUUID();
    const headers=secureHeaders(requestId);
    try {
      const url=new URL(request.url||'/',`http://${request.headers.host||'localhost'}`);
      const origin=request.headers.origin;
      if(origin&&!origins.has(origin))return send(response,403,{error:'Origin not allowed'},headers);
      if(origin){headers['Access-Control-Allow-Origin']=origin;headers.Vary='Origin';}
      if(request.method==='OPTIONS'){
        headers['Access-Control-Allow-Headers']='Authorization, Content-Type, Idempotency-Key';
        headers['Access-Control-Allow-Methods']='GET, POST, OPTIONS';
        headers['Access-Control-Max-Age']='600';
        response.writeHead(204,headers);return response.end();
      }
      if(url.pathname==='/health/live')return send(response,200,{status:'ok'},headers);
      if(url.pathname==='/health/ready'){
        const readiness=configReady(env);
        return send(response,readiness.ready?200:503,{status:readiness.ready?'ready':'not-ready',intake:readiness.intake},headers);
      }
      if(publicPaths.has(url.pathname)&&request.method==='GET'){
        headers['Cache-Control']='public, max-age=300';
        if(url.pathname.endsWith('/privacy'))return send(response,200,{noticeVersion:env.RESELLER_PRIVACY_VERSION||null,privacyUrl:'https://www.skunkworks.africa/resellers/privacy.html',dataRightsEmail:'privacy@skunkworks.africa',intakeOpen:env.RESELLER_INTAKE_ENABLED==='true'},headers);
        return send(response,200,{states:['submitted','assigned','under_review','awaiting_information','pending_approval','approved','agreement_setup','active','rejected','withdrawn','expired'],automation:{assignment:'Sales Agents',approval:'all required approvers',activation:'evidence, approval and signed agreement required'},automaticRejection:false,automaticCreditApproval:false},headers);
      }
      if(isRateLimited(request)){headers['Retry-After']='60';return send(response,429,{error:'Too many requests'},headers);}
      let params={};
      if(url.pathname==='/api/reseller/profile'&&request.method==='GET')params={profile:true};
      else if(url.pathname==='/api/reseller/applications'&&request.method==='POST')params={};
      else {
        const match=applicationPath.exec(url.pathname);
        if(match&&request.method==='GET')params={id:match[1]};
        else return send(response,404,{error:'Not found'},headers);
      }
      const incomingHeaders=new Headers();
      for(const [name,value] of Object.entries(request.headers))for(const item of Array.isArray(value)?value:[value])if(item!==undefined)incomingHeaders.append(name,item);
      const result=await getHandler()({method:request.method,headers:incomingHeaders,params,body:request.method==='POST'?request:null});
      send(response,result.status,result.jsonBody,{...headers,...result.headers});
    }catch(error){
      console.error(JSON.stringify({level:'error',event:'request_failed',requestId,category:error?.name||'Error'}));
      send(response,503,{error:'Service unavailable'},headers);
    }
  });
}

export function startResellerServer(env=process.env) {
  const port=Number.parseInt(env.PORT||'3000',10);
  const server=createResellerServer({env});
  server.listen(port,'0.0.0.0',()=>console.log(JSON.stringify({level:'info',event:'server_started',port,intake:env.RESELLER_INTAKE_ENABLED==='true'?'open':'closed'})));
  return server;
}

if(import.meta.url===pathToFileURL(process.argv[1]||'').href)startResellerServer();
