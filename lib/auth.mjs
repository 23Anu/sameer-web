import {randomBytes,createHash,createHmac,timingSafeEqual} from 'node:crypto';
import {login,dashboard,sample} from './payload.mjs';
const failures=new Map();
const hash=x=>createHash('sha256').update(x,'utf8').digest();
const cookieName='__Host-owner';
const common={'Cache-Control':'private,no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex, nofollow','X-Frame-Options':'DENY','Content-Security-Policy':"default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"};
const make=(status,body='',type='text/plain',extra={})=>new Response(status===204?null:body,{status,headers:{...common,'Content-Type':type+'; charset=utf-8',...extra}});
const originOf=r=>new URL(r.url).origin;
const cookie=(value,ttl)=>cookieName+'='+value+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age='+ttl;
const readToken=r=>(r.headers.get('cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(cookieName+'='))?.slice(cookieName.length+1);
const signature=(secret,origin,value)=>createHmac('sha256',Buffer.from(process.env.OWNER_SESSION_SECRET,'hex')).update('sameer-netlify-session:v2:'+hash(secret).toString('hex')+':'+origin+':'+value).digest('hex');
const allowed=(r,secret)=>{const token=readToken(r);if(!token||!/^\d{13}\.[0-9a-f]{64}\.[0-9a-f]{64}$/.test(token))return false;const [expiry,nonce,mac]=token.split('.');return Number(expiry)>Date.now()&&Number(expiry)<=Date.now()+900000&&timingSafeEqual(Buffer.from(mac,'hex'),Buffer.from(signature(secret,originOf(r),expiry+'.'+nonce),'hex'));};
async function parse(r){if(Number(r.headers.get('content-length')||0)>1024)throw Error('large');if(!r.body)throw Error('missing');const rd=r.body.getReader();const chunks=[];let total=0;while(true){const {done,value}=await rd.read();if(done)break;total+=value.byteLength;if(total>1024){await rd.cancel();throw Error('large')}chunks.push(value)}return JSON.parse(Buffer.concat(chunks).toString('utf8'))}
export default async function handler(req,context={}){
 const path=new URL(req.url).pathname;
 if(!['/owner-admin','/owner-admin/','/owner-admin/login','/owner-admin/logout','/owner-admin/session','/owner-admin/sample.js'].includes(path))return make(404);
 if(path==='/owner-admin/'&&req.method==='GET')return make(302,'','text/plain',{Location:'/owner-admin'});
 const secret=process.env.OWNER_DEMO_PASSWORD; const signing=process.env.OWNER_SESSION_SECRET;
 if(typeof secret!=='string'||secret.length<16||typeof signing!=='string'||!(/^[0-9a-f]{64}$/i.test(signing))){if(req.method==='GET'&&path==='/owner-admin')return make(200,login.replace('</body>','<div role="alert" style="position:fixed;bottom:0;left:0;right:0;background:#fff4de;color:#642806;padding:12px;text-align:center">Owner demo access is being configured.</div></body>'),'text/html');return make(503,'Owner access unavailable.')}
 if(req.method==='POST'&&req.headers.get('origin')!==originOf(req))return make(403);
 if(req.method==='POST'&&path==='/owner-admin/login'){
   if(req.headers.get('content-type')!=='application/json')return make(415);
   const key=context.ip||'local';
   const now=Date.now();
   for(const [k,v] of failures)if(v.until<=now)failures.delete(k);
   if(failures.size>=10000&&!failures.has(key))return make(429);
   const entry=failures.get(key)||{count:0,until:now+60000};
   if(entry.count>=6)return make(429);
   let input;try{input=await parse(req)}catch(e){return make(e.message==='large'?413:400)}
   if(typeof input?.password!=='string'||input.id!=='OWNER-DEMO'||!timingSafeEqual(hash(input.password),hash(secret))){entry.count++;failures.set(key,entry);return make(401)}
   failures.delete(key);
   const value=(now+900000)+'.'+randomBytes(32).toString('hex');
   return make(204,'','text/plain',{'Set-Cookie':cookie(value+'.'+signature(secret,originOf(req),value),900)})
 }
 if(req.method==='POST'&&path==='/owner-admin/logout')return make(204,'','text/plain',{'Set-Cookie':cookie('',0),'Clear-Site-Data':'"cache"'});
 if(req.method!=='GET')return make(405);
 if(path==='/owner-admin')return make(200,allowed(req,secret)?dashboard:login,'text/html');
 if(!allowed(req,secret))return make(401);
 if(path==='/owner-admin/session')return make(204);
 if(path==='/owner-admin/sample.js')return make(200,sample,'application/javascript');
 return make(404)
}
