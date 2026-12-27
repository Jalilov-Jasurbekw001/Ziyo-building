import {createClient} from '@supabase/supabase-js';
import {seed} from './seed';
const url=import.meta.env.VITE_SUPABASE_URL?.trim();
const key=import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
const credentialsPresent=Boolean(url&&key);
export const cloudMode=Boolean(url||key);
const configError=cloudMode&&!credentialsPresent;
const supabase=credentialsPresent?createClient(url,key):null;
const failure=(message,status)=>Object.assign(new Error(message),{status});
function check(result){if(result.error){const e=result.error;throw failure(e.message,e.code==='42501'?403:e.code==='40001'?409:result.status||400);}return result.data;}
export function normalizeSite(value){
 const data=value||{};
 return {...seed,...data,settings:{...seed.settings,...data.settings},content:{...seed.content,...data.content},sections:{...seed.sections,...data.sections},translations:data.translations||{},copy:data.copy||{}};
}
async function membership(){
 const {data,error}=await supabase.auth.getUser();
 if(error||!data.user)throw failure('Administrator hisobiga kiring.',401);
 const staff=check(await supabase.from('staff').select('role,display_name').eq('user_id',data.user.id).maybeSingle());
 if(!staff){await supabase.auth.signOut();throw failure('Bu hisobga boshqaruv paneli uchun ruxsat berilmagan.',401);}
 return {...staff,email:data.user.email};
}
const leadShape=x=>({...x,createdAt:x.created_at,followUp:x.follow_up});
async function cloudApi(path,method,data){
 if(path==='/site'&&method==='GET'){
  const row=check(await supabase.from('cms_public').select('site').eq('id',1).single());
  return normalizeSite(row.site);
 }
 if(path==='/login'&&method==='POST'){
  const {error}=await supabase.auth.signInWithPassword({email:data.email.trim(),password:data.password});
  if(error)throw failure('Email yoki parol noto‘g‘ri, yoki hisob tasdiqlanmagan.',401);
  await membership();return {ok:true};
 }
 if(path==='/logout'&&method==='POST'){check(await supabase.auth.signOut());return {ok:true};}
 if(path==='/leads'&&method==='POST'){
  return check(await supabase.rpc('submit_lead',{p_name:data.name,p_phone:data.phone,p_project:data.project,p_apartment:data.apartment||'',p_source:data.source||'Sayt',p_consent:data.consent===true}));
 }
 const staff=await membership();
 if(path==='/admin/staff'&&staff.role==='admin'){if(method==='GET')return check(await supabase.rpc('staff_directory'));if(method==='PUT')return check(await supabase.rpc('manage_staff',{p_email:data.email,p_role:data.role||null,p_display_name:data.displayName||''}));}
 const cms=['admin','editor'].includes(staff.role),sales=['admin','sales'].includes(staff.role);
 if(path==='/admin'&&method==='GET'){
  const [s,l,v,h]=await Promise.all([
    cms?supabase.from('cms_draft').select('site,revision,published_revision').eq('id',1).single():supabase.from('cms_public').select('site,revision').eq('id',1).single(),
    sales?supabase.from('leads').select('*').order('created_at',{ascending:false}):Promise.resolve({data:[]}),
    sales?supabase.from('visits').select('*').order('date',{ascending:true}):Promise.resolve({data:[]}),
    cms?supabase.from('cms_history').select('id,action,date,revision').order('date',{ascending:false}).limit(200):Promise.resolve({data:[]})
  ]);
  const row=check(s);
  return {site:normalizeSite(row.site),revision:row.revision,publishedRevision:row.published_revision??row.revision,leads:check(l).map(leadShape),visits:check(v),history:check(h),role:staff.role,account:staff.email};
 }
 if(path==='/admin/site'&&method==='PUT'){
  if(!cms)throw failure('Ruxsat yo‘q',403);
  return check(await supabase.rpc('save_cms',{p_site:data.site,p_expected_revision:data.revision,p_publish:data.publish!==false}));
 }
 if(path==='/admin/leads'&&method==='PUT'){
  if(!sales)throw failure('Ruxsat yo‘q',403);
  return leadShape(check(await supabase.from('leads').update({status:data.status,notes:data.notes,manager:data.manager,follow_up:data.followUp||'',outcome:data.outcome||''}).eq('id',data.id).select().single()));
 }
 if(path==='/admin/visits'&&method==='PUT'){
  if(!sales)throw failure('Ruxsat yo‘q',403);
  // UI makes exactly one change per operation. Do not overwrite other staff members' records.
  const previous=data.previous||[], next=data.visits;
  const added=next.filter(x=>!previous.some(y=>y.id===x.id));
  const changed=next.filter(x=>previous.some(y=>y.id===x.id&&(x.status!==y.status||x.name!==y.name||x.date!==y.date||x.project!==y.project)));
  const removed=previous.filter(x=>!next.some(y=>y.id===x.id));
  for(const x of added)check(await supabase.from('visits').insert({id:x.id,name:x.name,date:x.date,project:x.project,status:x.status}));
  for(const x of changed)check(await supabase.from('visits').update({name:x.name,date:x.date,project:x.project,status:x.status}).eq('id',x.id));
  for(const x of removed)check(await supabase.from('visits').delete().eq('id',x.id));
  return {visits:check(await supabase.from('visits').select('*').order('date',{ascending:true}))};
 }
 throw failure('Topilmadi',404);
}
export async function api(path,method='GET',data){
 if(configError)throw failure('Supabase manzili va publishable key birgalikda sozlanishi kerak.',503);
 if(cloudMode)return cloudApi(path,method,data);
 const r=await fetch('/api'+path,{method,credentials:'same-origin',headers:data?{'Content-Type':'application/json'}:{},body:data?JSON.stringify(data):undefined});
 let v;try{v=await r.json()}catch{throw failure('Server bilan aloqa mavjud emas.',503)}
 if(!r.ok)throw failure(v.error||'Xatolik',r.status);
 if(path==='/site')return normalizeSite(v);
 if(path==='/admin')return {...v,site:normalizeSite(v.site),role:'admin',publishedRevision:v.publishedRevision??v.revision};
 return v;
}
const images={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/avif':'avif'};
export async function uploadMedia(file,kind='image'){
 const ext=kind==='document'?(file.type==='application/pdf'?'pdf':null):images[file.type];
 if(!ext)throw Error(kind==='document'?'Faqat PDF fayl yuklang.':'JPG, PNG, WebP yoki AVIF rasm yuklang.');
 if(file.size>(cloudMode?10:3)*1024*1024)throw Error(cloudMode?'Fayl hajmi 10 MB dan oshmasin.':'Mahalliy rejimda fayl 3 MB dan oshmasin.');
 if(cloudMode){
  const staff=await membership();
  if(!['admin','editor'].includes(staff.role))throw failure('Ruxsat yo‘q',403);
  const path=kind+'/'+crypto.randomUUID()+'.'+ext;
  check(await supabase.storage.from('site-media').upload(path,file,{contentType:file.type,cacheControl:'3600',upsert:false}));
  return {url:supabase.storage.from('site-media').getPublicUrl(path).data.publicUrl,path};
 }
 return {url:await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file);}),path:''};
}
