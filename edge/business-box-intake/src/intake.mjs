import {createHash} from 'node:crypto';
import {sendToSales} from './exchange-transport.mjs';
import {createRuntime} from './azure-runtime.mjs';
const ORIGINS=new Set(['https://www.skunkworks.africa','https://skunkworks.africa']);
const SERVICES=new Set(['Start-up training','Microsoft 365','Google Workspace','Domain and business email','Business website','Online store','EasyFile','Accounting software','Customer relationship management','Cybersecurity','Backup and recovery','Internet connectivity','Business phone and voice','Business devices','AI and automation','Marketing','Ongoing support']);
const PACKAGES=new Set(['launch','grow','professional','commerce','scale','custom','unsure']);
const STAGES=new Set(['Planning','Starting','Already operating','Growing','Not sure']);
const USERS=new Set(['Just me','2–5','6–10','11–25','More than 25','Not sure']);
const CONTACTS=new Set(['Email','Phone','WhatsApp']);
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const clean=(s,max)=>typeof s==='string'&&s.length<=max&&!/[\u0000-\u001f\u007f]/.test(s)?s.trim():'';
const cleanNotes=s=>typeof s==='string'&&s.length<=1500&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(s)?s.trim():'';
const response=(status,body,origin)=>({status,jsonBody:body,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...(ORIGINS.has(origin)?{'Access-Control-Allow-Origin':origin,'Vary':'Origin'}:{})}});

export async function handle(request,{env=process.env,fetcher=fetch,runtimeFactory=createRuntime}={}){
 const origin=request.headers.get('origin')||'';
 if(!ORIGINS.has(origin))return response(403,{ok:false,error:'Invalid origin'},origin);
 if(request.method==='OPTIONS')return {status:204,headers:{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type, Idempotency-Key','Vary':'Origin','Cache-Control':'no-store'}};
 if(request.method!=='POST')return response(405,{ok:false,error:'Method not allowed'},origin);
 if(env.BIB_INTAKE_ENABLED!=='true'||!env.BIB_TABLE_URL||!env.BIB_TABLE_NAME||!env.TURNSTILE_SECRET_KEY)return response(503,{ok:false,error:'Online enquiries are not available'},origin);
 if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type')||''))return response(415,{ok:false,error:'JSON required'},origin);
 const key=request.headers.get('idempotency-key')||'';
 if(!UUID.test(key))return response(400,{ok:false,error:'Invalid request reference'},origin);
 let raw,body;
 try{raw=await request.text();if(Buffer.byteLength(raw,'utf8')>16384)return response(413,{ok:false,error:'Request too large'},origin);body=JSON.parse(raw)}catch{return response(400,{ok:false,error:'Invalid request'},origin)}
 const allowed=new Set(['firstName','surname','phone','email','businessName','package','stage','users','contactMethod','services','notes','privacyConsent','turnstileToken']);
 if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).some(k=>!allowed.has(k)))return response(400,{ok:false,error:'Invalid fields'},origin);
 const first=clean(body.firstName,80),surname=clean(body.surname,80),phone=clean(body.phone,40),email=clean(body.email,254),company=body.businessName?clean(body.businessName,160):'',notes=body.notes?cleanNotes(body.notes):'',items=body.services;
 if(!first||!surname||!phone||!/^[+\d][\d\s().-]{6,30}$/.test(phone)||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||(body.businessName&&!company)||(body.notes&&!notes)||!PACKAGES.has(body.package)||!STAGES.has(body.stage)||!USERS.has(body.users)||!CONTACTS.has(body.contactMethod)||!Array.isArray(items)||items.length>SERVICES.size||new Set(items).size!==items.length||items.some(v=>!SERVICES.has(v))||(body.package==='custom'&&items.length===0)||body.privacyConsent!==true||typeof body.turnstileToken!=='string'||body.turnstileToken.length<10||body.turnstileToken.length>2048)return response(400,{ok:false,error:'Please check the required fields'},origin);
 try{const v=await fetcher('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({secret:env.TURNSTILE_SECRET_KEY,response:body.turnstileToken})});const result=await v.json();if(!v.ok||!result.success||!['www.skunkworks.africa','skunkworks.africa'].includes(result.hostname))return response(403,{ok:false,error:'Please complete verification again'},origin)}catch{return response(503,{ok:false,error:'Verification unavailable'},origin)}
 const reference='BIB-'+key.slice(0,8).toUpperCase();
 const canonical={first,surname,phone,email,company,package:body.package,stage:body.stage,users:body.users,contactMethod:body.contactMethod,services:[...items].sort(),notes,privacyConsent:true};
 const digest=createHash('sha256').update(JSON.stringify(canonical)).digest('hex');
 let runtime,claim;
 try{runtime=await runtimeFactory(env);claim=await runtime.journal.claim(key,digest,reference)}catch{return response(503,{ok:false,error:'Enquiry service unavailable'},origin)}
 if(claim==='accepted')return response(200,{ok:true,reference,duplicate:true},origin);
 if(claim==='conflict')return response(409,{ok:false,error:'Reference already used for a different enquiry'},origin);
 if(claim!=='new')return response(409,{ok:false,error:'uncertain',reference},origin);
 const lines=['Business in a Box enquiry','Reference: '+reference,'','First name: '+first,'Surname: '+surname,'Mobile: '+phone,'Email: '+email,'Business: '+(company||'Not provided'),'Package: '+body.package,'Business stage: '+body.stage,'Users: '+body.users,'Preferred contact: '+body.contactMethod,'Selected services: '+(items.join(', ')||'None specified'),'Notes: '+(notes||'None'),'Consent: Contact for this enquiry'];
 try{
  const accepted=await sendToSales({reference,key,replyTo:email,text:lines.join('\n'),tokenProvider:runtime.tokenProvider,fetcher});
  if(!accepted)return response(502,{ok:false,error:'uncertain',reference},origin);
  try{await runtime.journal.accepted(key)}catch{return response(503,{ok:false,error:'uncertain',reference},origin)}
  return response(202,{ok:true,reference},origin);
 }catch{return response(503,{ok:false,error:'uncertain',reference},origin)}
}
