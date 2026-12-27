import http from 'node:http';
import {readFile,writeFile,mkdir,rename,stat} from 'node:fs/promises';
import {resolve,extname,join} from 'node:path';
import {randomBytes, timingSafeEqual,randomUUID} from 'node:crypto';
import {seed} from '../src/seed.js';
const root=resolve(import.meta.dirname,'..'),dataDir=process.env.DATA_DIR||join(root,'server/data'),dbFile=join(dataDir,'db.json');
await mkdir(dataDir,{recursive:true});
let db;try{db=JSON.parse(await readFile(dbFile,'utf8'))}catch(e){if(e.code!=='ENOENT')throw e;db={site:seed,publicSite:seed,leads:[],visits:[],history:[],revision:0,publishedRevision:0};await writeFile(dbFile,JSON.stringify(db,null,2),{mode:0o600});}
db.publicSite??=db.site;db.publishedRevision??=db.revision;db.site={...seed,...db.site,settings:{...seed.settings,...db.site.settings},content:{...seed.content,...db.site.content}};db.publicSite={...seed,...db.publicSite,settings:{...seed.settings,...db.publicSite.settings},content:{...seed.content,...db.publicSite.content}};
let writes=Promise.resolve();function persist(){const snapshot=JSON.stringify(db,null,2);writes=writes.catch(()=>{}).then(async()=>{await writeFile(dbFile+'.tmp',snapshot,{mode:0o600});await rename(dbFile+'.tmp',dbFile);});return writes;}
const password=process.env.ADMIN_PASSWORD||randomBytes(12).toString('base64url');if(!process.env.ADMIN_PASSWORD)console.log(`Local admin password (changes on restart): ${password}`);
const sessions=new Map(),attempts=new Map(),leadLimits=new Map();const maxAge=8*3600*1000;
function respond(res,status,obj){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(obj));}
function auth(req){const token=req.headers.cookie?.match(/(?:^|;\s*)ziyo_session=([^;]+)/)?.[1];const expiry=sessions.get(token);return expiry&&expiry>Date.now()?token:null;}
function sameOrigin(req){if(!req.headers.origin)return true;try{return new URL(req.headers.origin).host===req.headers.host|| (req.headers.host==='127.0.0.1:4173'&& /^https?:\/\/(localhost|127\.0\.0\.1):5173$/.test(req.headers.origin));}catch{return false;}}
async function body(req,limit=10_000_000){let size=0,parts=[];for await(const part of req){size+=part.length;if(size>limit)throw Object.assign(new Error('Fayl juda katta'),{status:413});parts.push(part);}try{return JSON.parse(Buffer.concat(parts).toString()||'{}')}catch{throw Object.assign(new Error('Noto‘g‘ri JSON'),{status:400});}}
function rate(map,key,max,period){let a=map.get(key);if(!a||Date.now()>a.until)a={n:0,until:Date.now()+period};a.n++;map.set(key,a);return a.n<=max;}
function published(items){return items.filter(x=>x.published!==false);}
function publicSite(){const {media,...s}=db.publicSite;const projects=published(s.projects||[]);return {...s,projects,...Object.fromEntries(['apartments','promotions','amenities','portfolio','documents','updates','news','engineering','faqs'].map(k=>[k,published(s[k]||[]).filter(x=>!x.project||projects.some(p=>p.id===x.project))]))};}
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer(async(req,res)=>{try{
 const url=new URL(req.url,'http://localhost'),p=url.pathname,m=req.method;const ip=req.socket.remoteAddress;
 if(p.startsWith('/api/')){
 if(m!=='GET'&&!sameOrigin(req))return respond(res,403,{error:'So‘rov manzili mos emas'});
 if(p==='/api/site'&&m==='GET')return respond(res,200,publicSite());
 if(p==='/api/leads'&&m==='POST'){
  if(!rate(leadLimits,ip,15,60000))return respond(res,429,{error:'Keyinroq qayta urinib ko‘ring'});
  const v=await body(req,12000),name=String(v.name||'').trim(),phone=String(v.phone||'').replace(/\D/g,'');
  if(name.length<2||name.length>100||!/^998\d{9}$/.test(phone)||v.consent!==true||!publicSite().projects.some(x=>x.id===v.project))return respond(res,400,{error:'Ism, telefon, loyiha va rozilikni tekshiring.'});
  const lead={id:randomUUID(),name,phone:'+'+phone,project:v.project,apartment:String(v.apartment||'').slice(0,100),source:String(v.source||'Sayt').slice(0,100),status:'Yangi',notes:'',manager:'',followUp:'',createdAt:new Date().toISOString()};db.leads.unshift(lead);await persist();return respond(res,201,{ok:true});
 }
 if(p==='/api/login'&&m==='POST'){
  if(!rate(attempts,ip,10,300000))return respond(res,429,{error:'Juda ko‘p urinish. Keyinroq urinib ko‘ring.'});
  const v=await body(req,4096),a=Buffer.from(String(v.password||'')),b=Buffer.from(password);if(a.length!==b.length||!timingSafeEqual(a,b))return respond(res,401,{error:'Parol noto‘g‘ri'});
  const token=randomBytes(32).toString('hex');sessions.set(token,Date.now()+maxAge);res.setHeader('Set-Cookie',`ziyo_session=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=28800${process.env.SECURE_COOKIE==='1'?'; Secure':''}`);return respond(res,200,{ok:true});
 }
 if(!auth(req))return respond(res,401,{error:'Kirish talab qilinadi'});
 if(p==='/api/logout'&&m==='POST'){sessions.delete(auth(req));res.setHeader('Set-Cookie','ziyo_session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0');return respond(res,200,{ok:true});}
 if(p==='/api/admin'&&m==='GET')return respond(res,200,db);
 if(p==='/api/admin/site'&&m==='PUT'){
  const v=await body(req);if(v.revision!==db.revision)return respond(res,409,{error:'Ma’lumot o‘zgargan. Sahifani yangilang.'});
  const s=v.site; if(!s||typeof s.settings!=='object'||typeof s.content!=='object'||!Array.isArray(s.projects)||!Number.isInteger(Number(s.payment?.months))||Number(s.payment.months)<1||Number(s.payment.months)>360||Number(s.payment.down)<0||Number(s.payment.interest)<0)return respond(res,400,{error:'Maydonlarni tekshiring'});
  for(const k of ['apartments','promotions','amenities','engineering','portfolio','faqs','documents','updates','news','media'])if(!Array.isArray(s[k]))return respond(res,400,{error:'Noto‘g‘ri bo‘lim: '+k});
  db.site=s;db.revision++;if(v.publish!==false){db.publicSite=s;db.publishedRevision=db.revision;}db.history.unshift({id:randomUUID(),action:String(v.action||'Kontent e’lon qilindi').slice(0,150),date:new Date().toISOString()});db.history=db.history.slice(0,200);await persist();return respond(res,200,{revision:db.revision,publishedRevision:db.publishedRevision});
 }
 if(p==='/api/admin/leads'&&m==='PUT'){const v=await body(req,20000);const lead=db.leads.find(x=>x.id===v.id);if(!lead)return respond(res,404,{error:'Ariza topilmadi'});for(const k of ['status','notes','manager','followUp','outcome'])if(k in v)lead[k]=String(v[k]).slice(0,3000);await persist();return respond(res,200,lead);}
 if(p==='/api/admin/visits'&&m==='PUT'){const v=await body(req,1000000);if(!Array.isArray(v.visits))return respond(res,400,{error:'Tashriflarni tekshiring'});db.visits=v.visits;await persist();return respond(res,200,{ok:true});}
 return respond(res,404,{error:'Topilmadi'});
 }
 if(m!=='GET'&&m!=='HEAD')return respond(res,405,{error:'Method not allowed'});
 const dist=join(root,'dist');let file=resolve(dist,'.'+decodeURIComponent(p));if(file!==dist&&!file.startsWith(dist+'/')&&!file.startsWith(dist+'\\'))return respond(res,403,{error:'Forbidden'});
 try{if(!(await stat(file)).isFile())file=join(dist,'index.html')}catch{file=extname(p)?file:join(dist,'index.html');}
 try{const data=await readFile(file);res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream','X-Content-Type-Options':'nosniff'});res.end(m==='HEAD'?undefined:data);}catch{return respond(res,404,{error:'Avval npm run build buyrug‘ini bajaring.'});}
}catch(e){console.error(e.message);if(!res.headersSent)respond(res,e.status||500,{error:e.status?e.message:'Serverda xatolik. Qayta urinib ko‘ring.'});else res.end();}});
server.listen(Number(process.env.PORT||4173),process.env.HOST||'127.0.0.1',()=>console.log('Ziyo server: http://127.0.0.1:'+(process.env.PORT||4173)));
