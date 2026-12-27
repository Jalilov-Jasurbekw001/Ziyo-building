-- Ziyo Building v3: apply once to a new Supabase project.
begin;
create table public.staff (
 user_id uuid primary key references auth.users(id) on delete cascade,
 role text not null check (role in ('admin','editor','sales')),
 display_name text not null default '',
 created_at timestamptz not null default now()
);
create function public.staff_role() returns text language sql stable security definer
set search_path = '' as $$ select role from public.staff where user_id = auth.uid() $$;
revoke all on function public.staff_role() from public;
grant execute on function public.staff_role() to authenticated;
create table public.cms_draft (
 id smallint primary key check (id=1),
 site jsonb not null,
 revision bigint not null default 0,
 published_revision bigint not null default 0,
 updated_at timestamptz not null default now()
);
create table public.cms_public (
 id smallint primary key check (id=1),
 site jsonb not null,
 revision bigint not null default 0,
 published_at timestamptz not null default now()
);
create table public.cms_history (
 id uuid primary key default gen_random_uuid(),
 action text not null,
 actor uuid references auth.users(id) on delete set null,
 date timestamptz not null default now(),
 revision bigint not null
);
create table public.leads (
 id uuid primary key default gen_random_uuid(),
 name text not null check (char_length(name) between 2 and 100),
 phone text not null check (phone ~ '^\+998[0-9]{9}$'),
 project text not null,
 apartment text not null default '',
 source text not null default 'Sayt',
 status text not null default 'Yangi' check (status in ('Yangi','Bog‘lanildi','Qiziqmoqda','Tashrif belgilandi','Muzokarada','Yakunlandi')),
 notes text not null default '' check(char_length(notes)<=3000),
 manager text not null default '' check(char_length(manager)<=150),
 follow_up text not null default '',
 outcome text not null default '',
 consent_at timestamptz not null default now(),
 created_at timestamptz not null default now()
);
create index leads_phone_created_idx on public.leads(phone, created_at desc);
create index leads_project_created_idx on public.leads(project, created_at desc);
create table public.visits (
 id uuid primary key default gen_random_uuid(),
 name text not null check (char_length(name) between 1 and 100),
 date text not null check (char_length(date) between 10 and 40),
 project text not null,
 status text not null check (status in ('Rejalashtirilgan','Tasdiqlangan','O‘tkazilgan','Bekor qilingan','Kelmagan')),
 created_at timestamptz not null default now()
);
alter table public.staff enable row level security;
alter table public.cms_draft enable row level security;
alter table public.cms_public enable row level security;
alter table public.cms_history enable row level security;
alter table public.leads enable row level security;
alter table public.visits enable row level security;
revoke all on public.staff, public.cms_draft, public.cms_public, public.cms_history, public.leads, public.visits from anon, authenticated;
grant select on public.staff,public.cms_draft,public.cms_history,public.leads,public.visits to authenticated;
grant select on public.cms_public to anon, authenticated;
grant update(status,notes,manager,follow_up,outcome) on public.leads to authenticated;
grant insert,update,delete on public.visits to authenticated;
create policy "staff read own membership" on public.staff for select to authenticated using(user_id=auth.uid() or public.staff_role()='admin');
create policy "published site only" on public.cms_public for select to anon,authenticated using(true);
create policy "editors read draft" on public.cms_draft for select to authenticated using(public.staff_role() in ('admin','editor'));
create policy "editors read audit" on public.cms_history for select to authenticated using(public.staff_role() in ('admin','editor'));
create policy "sales read leads" on public.leads for select to authenticated using(public.staff_role() in ('admin','sales'));
create policy "sales update leads" on public.leads for update to authenticated using(public.staff_role() in ('admin','sales')) with check(public.staff_role() in ('admin','sales'));
create policy "sales manage visits" on public.visits for all to authenticated using(public.staff_role() in ('admin','sales')) with check(public.staff_role() in ('admin','sales'));

-- Only an explicit public snapshot is exposed. Drafts, media inventory and CRM never appear here.
create function public.make_public_site(s jsonb) returns jsonb language plpgsql immutable
set search_path = '' as $$
declare result jsonb := s - 'media'; k text; items jsonb; projects jsonb;
begin
 select coalesce(jsonb_agg(x),'[]'::jsonb) into projects from jsonb_array_elements(s->'projects') x
 where coalesce(x->>'published','true') <> 'false';
 result := jsonb_set(result,'{projects}',projects);
 foreach k in array array['apartments','promotions','amenities','portfolio','documents','updates','news','engineering','faqs'] loop
   select coalesce(jsonb_agg(x),'[]'::jsonb) into items from jsonb_array_elements(s->k) x
   where coalesce(x->>'published','true') <> 'false'
   and (coalesce(x->>'project','')='' or exists(select 1 from jsonb_array_elements(projects) p where p->>'id'=x->>'project'));
   result := jsonb_set(result,array[k],items);
 end loop;
 return result;
end $$;
revoke all on function public.make_public_site(jsonb) from public,anon,authenticated;

create function public.save_cms(p_site jsonb, p_expected_revision bigint, p_publish boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare r bigint; pr bigint; k text; p jsonb;
begin
 if coalesce(public.staff_role(),'') not in ('admin','editor') then raise exception 'Ruxsat yo‘q' using errcode='42501'; end if;
 if p_site is null or jsonb_typeof(p_site) <> 'object' or pg_column_size(p_site)>4000000 then raise exception 'Kontent formati yoki hajmi noto‘g‘ri'; end if;
 foreach k in array array['settings','content','payment','sections','translations'] loop
  if coalesce(jsonb_typeof(p_site->k),'')<>'object' then raise exception 'Bo‘lim noto‘g‘ri: %',k; end if;
 end loop;
 foreach k in array array['projects','apartments','promotions','amenities','portfolio','documents','updates','news','engineering','faqs','media'] loop
  if coalesce(jsonb_typeof(p_site->k),'')<>'array' then raise exception 'Bo‘lim noto‘g‘ri: %',k; end if;
 end loop;
 p:=p_site->'payment';
 if (p->>'months')::numeric not between 1 and 360 or (p->>'down')::numeric<0 or (p->>'interest')::numeric<0 or p->>'months' is null or p->>'down' is null or p->>'interest' is null then raise exception 'To‘lov shartlarini tekshiring'; end if;
 update public.cms_draft set site=p_site,revision=revision+1,updated_at=now()
 where id=1 and revision=p_expected_revision returning revision,published_revision into r,pr;
 if not found then raise exception 'Kontent boshqa qurilmada o‘zgargan. Sahifani yangilang.' using errcode='40001'; end if;
 if p_publish then
   update public.cms_public set site=public.make_public_site(p_site),revision=r,published_at=now() where id=1;
   update public.cms_draft set published_revision=r where id=1;
   pr:=r;
 end if;
 insert into public.cms_history(action,actor,revision) values(case when p_publish then 'Sayt e’lon qilindi' else 'Qoralama saqlandi' end,auth.uid(),r);
 return jsonb_build_object('revision',r,'publishedRevision',pr);
end $$;
revoke all on function public.save_cms(jsonb,bigint,boolean) from public,anon,authenticated;
grant execute on function public.save_cms(jsonb,bigint,boolean) to authenticated;

-- Public visitors can submit ONLY a validated lead, not read/update any leads.
create function public.submit_lead(p_name text,p_phone text,p_project text,p_apartment text,p_source text,p_consent boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare n text:=trim(coalesce(p_name,'')); f text:=regexp_replace(coalesce(p_phone,''),'[^0-9]','','g'); s jsonb;
begin
 if char_length(n) not between 2 and 100 or f !~ '^998[0-9]{9}$' or p_consent is distinct from true then raise exception 'Ism, telefon va rozilikni tekshiring'; end if;
 select site into s from public.cms_public where id=1;
 if not exists(select 1 from jsonb_array_elements(s->'projects') x where x->>'id'=p_project) then raise exception 'Loyihani tekshiring'; end if;
 if coalesce(p_apartment,'')<>'' and not exists(select 1 from jsonb_array_elements(s->'apartments') x where x->>'id'=p_apartment and x->>'project'=p_project) then raise exception 'Xonadonni tekshiring'; end if;
 -- Serialize per phone to avoid concurrent duplicates; not a replacement for CAPTCHA.
 perform pg_advisory_xact_lock(hashtext(f));
 if (select count(*) from public.leads where phone='+'||f and created_at>now()-interval '10 minutes')>=3 then raise exception 'Juda ko‘p ariza. Keyinroq qayta urinib ko‘ring'; end if;
 insert into public.leads(name,phone,project,apartment,source) values(n,'+'||f,p_project,left(coalesce(p_apartment,''),100),left(coalesce(p_source,'Sayt'),100));
 return jsonb_build_object('ok',true);
end $$;
revoke all on function public.submit_lead(text,text,text,text,text,boolean) from public,anon,authenticated;
grant execute on function public.submit_lead(text,text,text,text,text,boolean) to anon,authenticated;

-- Public website media only. Never upload PII, contracts or confidential documents.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('site-media','site-media',true,10485760,array['image/jpeg','image/png','image/webp','image/avif','application/pdf'])
on conflict(id) do update set public=excluded.public,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
create policy "website staff media list" on storage.objects for select to authenticated
using(bucket_id='site-media' and public.staff_role() in ('admin','editor'));
create policy "website editors media upload" on storage.objects for insert to authenticated
with check(bucket_id='site-media' and public.staff_role() in ('admin','editor'));
create policy "website editors media update" on storage.objects for update to authenticated
using(bucket_id='site-media' and public.staff_role() in ('admin','editor'))
with check(bucket_id='site-media' and public.staff_role() in ('admin','editor'));
create policy "website admins media remove" on storage.objects for delete to authenticated
using(bucket_id='site-media' and public.staff_role()='admin');

-- Administrative staff management. Auth user creation remains in the Supabase dashboard.
create function public.staff_directory() returns table(user_id uuid,email text,role text,display_name text,is_self boolean)
language plpgsql security definer set search_path = '' as $$
begin
 if coalesce(public.staff_role(),'')<>'admin' then raise exception 'Ruxsat yo‘q' using errcode='42501'; end if;
 return query select s.user_id,u.email::text,s.role,s.display_name,s.user_id=auth.uid()
 from public.staff s join auth.users u on u.id=s.user_id order by s.created_at;
end $$;
create function public.manage_staff(p_email text,p_role text,p_display_name text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare target uuid;
begin
 if coalesce(public.staff_role(),'')<>'admin' then raise exception 'Ruxsat yo‘q' using errcode='42501'; end if;
 select id into target from auth.users where lower(email)=lower(trim(p_email));
 if target is null then raise exception 'Avval Authentication > Users orqali ushbu hisobni yarating.'; end if;
 if target=auth.uid() then raise exception 'O‘z ruxsatingizni o‘zgartira olmaysiz.'; end if;
 if p_role is null then delete from public.staff where user_id=target;
 elsif p_role in ('admin','editor','sales') then
 insert into public.staff(user_id,role,display_name) values(target,p_role,left(coalesce(p_display_name,''),100))
 on conflict(user_id) do update set role=excluded.role,display_name=excluded.display_name;
 else raise exception 'Rol noto‘g‘ri'; end if;
 return jsonb_build_object('ok',true);
end $$;
revoke all on function public.staff_directory(),public.manage_staff(text,text,text) from public,anon,authenticated;
grant execute on function public.staff_directory(),public.manage_staff(text,text,text) to authenticated;

-- Initial content from the Ziyo Building website bundle.
insert into public.cms_draft(id,site) values(1,'{"settings":{"seoTitle":"Ziyo Building — Yangi hayotingiz o‘z uyingizdan boshlanadi","seoDescription":"Ziyo Building — Baxt va Bog‘ishamol turar joy loyihalari","startedYear":1999,"brandYear":2013,"projectCount":15,"holidayMode":"auto","holidayGreeting":"","brand":"ZIYO BUILDING","logo":"/images/logo.png","phone":"","email":"","telegram":"","instagram":"","office":"","hours":"","founder":"Bozorov Ziyodullo Ozodovich","company":"Qurilish sohasidagi faoliyatimiz 1999-yilda boshlangan. 2013-yildan Ziyo Building nomi ostida turar joylar va boshqa obyektlar yaratib kelmoqdamiz.","privacy":"Arizadagi ismingiz va telefon raqamingiz siz bilan tanlagan loyiha bo‘yicha bog‘lanish uchun ishlatiladi.","footer":"Yillar davomida qurilgan tajriba. Kelajak uchun qurilayotgan ishonch."},"content":{"eyebrow":"NAVOIY VA ZARAFSHON","heroTitle":"Yangi hayotingiz o‘z uyingizdan boshlanadi.","heroText":"Baxt va Bog‘ishamol turar joy loyihalari bilan tanishing. Oilangiz uchun mos xonadonni tanlang.","projectsTitle":"Ikki shahar. Siz uchun yangi imkoniyatlar.","projectsText":"Oilangizning kelajagi uchun qulay yashash muhitini tanlang.","paymentTitle":"Boshlang‘ich to‘lovsiz. O‘z uyingiz sari birinchi qadam.","paymentText":"Xonadon xarid qilish uchun qulay to‘lov taklifi. Aniq shartlar va tegishli xonadonlar savdo bo‘limida belgilanadi.","promoTitle":"Yangi xonadon bilan yoqimli imkoniyatlar","apartmentTitle":"Hayotingizga mos xonadonni toping","lifestyleTitle":"Faqat xonadon emas — yashash muhiti","engineeringTitle":"Ko‘rinadigan go‘zallik. Puxta o‘ylangan infratuzilma.","trustTitle":"Ishonch — ochiq ma’lumotdan boshlanadi","contactTitle":"Yangi uyingizni birga tanlaymiz","contactText":"Qiziqtirgan loyihangizni tanlang. Sizga mos variantlarni tahlil qilamiz.","contactImage":"/images/bogishamol-render.webp","engineeringImage":"/images/facade.webp","companyImage":"/images/baxt-render.webp","contactImageTitle":"Kelajagingiz uchun yangi imkoniyat.","locationTitle":"Sizga yaqin loyiha","faqTitle":"Ko‘p beriladigan savollar"},"projects":[{"id":"baxt","name":"Baxt","city":"Zarafshon","image":"/images/baxt-render.webp","imageLabel":"Dizayn vizualizatsiyasi","description":"Zarafshon shahrida qurilayotgan yangi turar joy majmuasi. Xonadonlar va sotuv shartlari bilan tanishing.","status":"Qurilmoqda","sales":"Sotuv boshlanmoqda","address":"","mapUrl":"","amenities":"","published":true},{"id":"bogishamol","name":"Bog‘ishamol","city":"Navoiy","image":"/images/bogishamol-render.webp","imageLabel":"Taqdimotdagi loyiha vizualizatsiyasi","description":"Navoiy shahrida qurilayotgan turar joy majmuasi. Obodonlashtirilgan hudud va turli xonadon rejalari taqdim etilgan.","status":"Qurilmoqda","sales":"Sotuv boshlanmoqda","address":"","mapUrl":"","amenities":"Bolalar maydonchasi, Dam olish hududi, Sport maydonchasi, Avtoturargoh, Fitnes zali, Kutubxona","published":true}],"payment":{"down":0,"months":65,"interest":0,"description":"Taklif bo‘yicha xonadonning tasdiqlangan narxi va to‘liq shartlarini savdo bo‘limidan aniqlang."},"apartments":[{"id":"plan-5604","project":"bogishamol","rooms":2,"area":56.04,"floor":"","price":0,"status":"Aniqlanadi","image":"/images/plan-5604.webp","published":true},{"id":"plan-6409","project":"bogishamol","rooms":2,"area":64.09,"floor":"","price":0,"status":"Aniqlanadi","image":"/images/plan-6409.webp","published":true},{"id":"plan-6020","project":"bogishamol","rooms":1,"area":60.2,"floor":"","price":0,"status":"Aniqlanadi","image":"/images/plan-6020.webp","published":true},{"id":"plan-8016","project":"bogishamol","rooms":3,"area":80.16,"floor":"","price":0,"status":"Aniqlanadi","image":"/images/plan-8016.webp","published":true}],"promotions":[{"id":"gift","title":"Jihozlar va maishiy texnika","type":"Xaridga bog‘liq sovg‘a","image":"/images/gift-package.webp","description":"Taqdimotda ayrim to‘lov paketlari uchun ko‘rsatilgan jihozlar.","conditions":"Amaldagi paket va sovg‘a shartlari savdo bo‘limida aniqlanadi.","project":"","state":"Tasdiqlanmoqda","published":true},{"id":"car","title":"BYD Yuan Up","type":"Yutuqli aksiya","image":"/images/car-prize.webp","description":"Taqdimotda avtomobil yutug‘i haqida ma’lumot berilgan.","conditions":"Yutuqli aksiyaning amaldagi qoidalari, muddatlari va ishtirok shartlari tasdiqlanadi.","project":"","state":"Tasdiqlanmoqda","published":true},{"id":"travel","title":"Sayohat va maxsus sovrinlar","type":"Yutuqli aksiya","image":"/images/draw-prizes.webp","description":"Taqdimotdagi sayohat va maishiy texnika bilan bog‘liq yutuqlar.","conditions":"Sovrinlar kafolatlangan sovg‘a emas. Amaldagi shartlar savdo bo‘limida aniqlanadi.","project":"","state":"Tasdiqlanmoqda","published":true}],"amenities":[{"id":"a1","title":"Bolalar maydonchasi","image":"/images/playground.webp","project":"bogishamol","published":true},{"id":"a2","title":"Dam olish hududlari","image":"/images/garden.webp","project":"bogishamol","published":true},{"id":"a3","title":"Sport maydonchasi","image":"/images/sport.webp","project":"bogishamol","published":true},{"id":"a4","title":"Fitnes zali","image":"/images/fitness.webp","project":"bogishamol","published":true},{"id":"a5","title":"Kutubxona","image":"/images/library.webp","project":"bogishamol","published":true},{"id":"a6","title":"Avtoturargoh","image":"/images/parking.webp","project":"bogishamol","published":true}],"engineering":[{"id":"e1","title":"Qurilish materiallari va fasad","text":"Taqdimotda zamonaviy fasad va qurilish materiallari ko‘rsatilgan."},{"id":"e2","title":"Suv va markaziy kanalizatsiya","text":"Muhandislik tarmoqlariga oid tafsilotlar loyiha hujjatlari asosida beriladi."},{"id":"e3","title":"Elektr, isitish va quyosh panellari","text":"Taqdimotda energiya va isitish infratuzilmasi bo‘yicha rejalar keltirilgan."}],"portfolio":[{"id":"p1","title":"Yoshlik TJM","city":"Navoiy","image":"/images/yoshlik.webp","published":true},{"id":"p2","title":"Alisher Navoiy TJM","city":"Qiziltepa, Navoiy","image":"/images/alisher.webp","published":true},{"id":"p3","title":"Ziyo2 TJM","city":"Zarafshon","image":"/images/ziyo2.webp","published":true}],"faqs":[{"id":"f1","title":"Boshlang‘ich to‘lovsiz xarid qanday amalga oshiriladi?","text":"Ariza qoldiring — savdo bo‘limi tegishli xonadonlar va shartlarni tushuntiradi."},{"id":"f2","title":"65 oylik to‘lov shartlari qanday?","text":"To‘lov jadvali xonadonning tasdiqlangan narxi va shartnoma shartlari asosida belgilanadi."},{"id":"f3","title":"Sovg‘alar kimlarga beriladi?","text":"Har bir sovg‘a va yutuqli aksiya uchun alohida talablar mavjud. Aksiya shartlarini so‘rang."},{"id":"f4","title":"Qurilish jarayonini qayerdan kuzataman?","text":"Loyiha sahifasidagi qurilish jarayoni bo‘limida yangiliklar e’lon qilinadi."},{"id":"f5","title":"Obyektga tashrif buyurish mumkinmi?","text":"Ariza qoldirib, tashrif vaqtini savdo bo‘limi bilan kelishib oling."}],"documents":[],"updates":[],"news":[],"media":[{"id":"asset-0","title":"alisher.webp","image":"/images/alisher.webp","project":""},{"id":"asset-1","title":"baxt-render.webp","image":"/images/baxt-render.webp","project":""},{"id":"asset-2","title":"bogishamol-render.webp","image":"/images/bogishamol-render.webp","project":""},{"id":"asset-3","title":"car-prize.webp","image":"/images/car-prize.webp","project":""},{"id":"asset-4","title":"draw-prizes.webp","image":"/images/draw-prizes.webp","project":""},{"id":"asset-5","title":"facade.webp","image":"/images/facade.webp","project":""},{"id":"asset-6","title":"fitness.webp","image":"/images/fitness.webp","project":""},{"id":"asset-7","title":"garden.webp","image":"/images/garden.webp","project":""},{"id":"asset-8","title":"gift-package.webp","image":"/images/gift-package.webp","project":""},{"id":"asset-9","title":"library.webp","image":"/images/library.webp","project":""},{"id":"asset-10","title":"logo.png","image":"/images/logo.png","project":""},{"id":"asset-11","title":"parking.webp","image":"/images/parking.webp","project":""},{"id":"asset-12","title":"plan-5604.webp","image":"/images/plan-5604.webp","project":""},{"id":"asset-13","title":"plan-6020.webp","image":"/images/plan-6020.webp","project":""},{"id":"asset-14","title":"plan-6409.webp","image":"/images/plan-6409.webp","project":""},{"id":"asset-15","title":"plan-8016.webp","image":"/images/plan-8016.webp","project":""},{"id":"asset-16","title":"playground.webp","image":"/images/playground.webp","project":""},{"id":"asset-17","title":"sport.webp","image":"/images/sport.webp","project":""},{"id":"asset-18","title":"yoshlik.webp","image":"/images/yoshlik.webp","project":""},{"id":"asset-19","title":"ziyo2.webp","image":"/images/ziyo2.webp","project":""}],"copy":{},"translations":{},"sections":{"projects":true,"payment":true,"promotions":true,"apartments":true,"amenities":true,"engineering":true,"trust":true,"location":true,"faq":true,"contact":true}}'::jsonb);
insert into public.cms_public(id,site) select id,public.make_public_site(site) from public.cms_draft where id=1;
commit;
