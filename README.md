# Ziyo Building — v3 (React + Supabase)

Zarafshon (Baxt) va Navoiy (Bog‘ishamol) turar joylari uchun premium, responsive website. Lenis, GSAP, avtomatik Yangi yil rejimi va o‘zbek/rus kontenti. Admin CMS + CRM bilan.

## Eng tez yo‘l: Supabase bulut rejimi

1. Supabase Dashboard’da mavjud yoki yangi loyihani oching.
2. **SQL Editor** → New query → `supabase/setup.sql` faylining butun mazmunini nusxalab ishga tushiring. Bu loyiha uchun yangi schema yaratiladi. Agar jadvallar oldin yaratilgan bo‘lsa, skriptni qaytadan ishlatmang; avval mavjud schema/migratsiyalarni tekshiring. Supabase CLI ishlatilsa, aynan bir xil SQL `supabase/migrations/202612270001_cms.sql` ichida mavjud. Ikkalasini ketma-ket ishlatish shart emas.
3. **Authentication → Users** da boshqaruvchi email va kuchli parolga ega tasdiqlangan foydalanuvchi yarating (yoki taklif qiling). Ommaviy ro‘yxatdan o‘tish kerak emas: Auth sozlamalarida yangi foydalanuvchi ro‘yxatdan o‘tishini o‘chiring. 
4. SQL Editor’da `supabase/bootstrap-admin.sql` ichidagi namuna emailni o‘zingiz yaratgan foydalanuvchi emailiga almashtirib ishga tushiring. Hech kimga parol yubormang.
5. Supabase loyihasining **Connect** oynasidan Project URL va **publishable** (yoki legacy anon) key oling. `.env.local` yarating:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_YOUR_KEY
```

   Service role, secret key, database paroli va admin paroli brauzer kodi yoki GitHub'ga tushmasligi kerak. Publishable/anon key brauzerda ishlatilishi mumkin; jadvallar RLS bilan himoyalangan. `.env.local` Git'ga qo‘shilmaydi.

6. Node.js **22.12+** o‘rnatilgan kompyuterda repo papkasida:

```bash
npm ci
npm run dev:cloud
```

   Terminal chiqargan URL ni oching. Admin uchun `/#/admin` ga kiring, Auth'da yaratgan email/parol bilan kiring. Sayt kontenti boshlang‘ich taqdimotdan SQL orqali seed qilingan.

## Admin panel

- **Loyihalar / xonadonlar**: matn, rasmlar, reja, narx, holat, manzil, xarita havolasi, yashirish va nashr.
- **To‘lov / aksiyalar**: boshlang‘ich to‘lov, muddat, foiz, sovg‘alar, shartlar va muddatlar.
- **Qurilish / qulaylik / portfolio / muhandislik / FAQ / hujjatlar / yangiliklar**: yaratish, o‘zgartirish, ro‘yxatdan olib tashlash.
- **Sahifalar va bloklar**: asosiy marketing matnlari, bo‘limlarni ko‘rsatish/yashirish, uchta banner/bo‘lim rasmi.
- **Sayt interfeysi matnlari**: menyu, tugma, sarlavha, forma va boshqa ommaviy interfeys yozuvlari.
- **Sozlamalar**: brend, logo, aloqa, ofis, kompaniya tarixi, statistika, maxfiylik, footer, Yangi yil rejimi.
- **Media kutubxonasi**: rasmlarni tanlash, yuklash, qayta foydalanish. Public website media (JPG, PNG, WebP, AVIF, PDF; maksimal 10 MB) Supabase Storage'da. Barcha yuklangan fayllar public hostingga mo‘ljallangan. Maxfiy hujjat yoki mijoz ma'lumotlarini yuklamang. Media yozuvini o‘chirish referensni o‘chiradi; Storage'dagi fayl avtomatik o‘chmaydi, chunki boshqa sahifa foydalanishi mumkin. Ishlatilmayotgan faylni admin Storage dashboard'da tekshirib o‘chirishi mumkin.
- **Tarjimalar**: tahrirlanadigan interfeys va kontentning ruscha tarjimalari. Matn tarjimasi kiritilmasa, standart yoki o‘zbekcha matn ko‘rsatiladi.
- **CRM**: arizalar, Kanban, menejer, status, izoh va keyingi aloqa, tashriflar.
- **Qoralama**: bazada alohida saqlanadi; **E’lon qilish** butun sayt holatini atomik yangilaydi. Sayt ommaviy snapshot'ni o‘qiydi. Parallel tahrirda revision konflikti aniqlanadi. Yozuv qo‘shish/tahrirlash drawer'i ichidagi saqlashdan keyin yuqoridagi qoralama yoki e’lon tugmasini bosing.

## Xavfsizlik va arxitektura

- Supabase Auth (email/parol); faqat `staff` jadvaliga biriktirilgan foydalanuvchi admin panelga kiradi.
- `admin`: CMS va CRM. `editor`: CMS va media. `sales`: CRM va tashriflar, ommaviy loyiha ro‘yxati. Ruxsatlar brauzer emas, PostgreSQL RLS orqali majburan tekshiriladi.
- Xodimlar avval Supabase Auth orqali yaratiladi. Admin paneldagi **Xodimlar va rollar** modulidan ruxsat bering, yangilang yoki bekor qiling. Muqobil ravishda, SQL Editor'da rol berish:

```sql
insert into public.staff(user_id,role,display_name)
select id,'sales','Savdo menejeri' from auth.users
where lower(email)=lower('employee@example.com')
on conflict(user_id) do update set role=excluded.role;
```

- `cms_draft` va `cms_public` JSONB modeli sayt kontentini bir martada atomik nashr qilish uchun. CRM va xodimlar relyatsion jadvallarda.
- `submit_lead` RPC telefon, ism, loyiha, rozilikni tekshiradi va bitta telefon orqali takroriy so‘rovni cheklaydi. Anon foydalanuvchi arizalarni o‘qiy olmaydi. Jiddiy production trafik uchun CAPTCHA/Edge Function va umumiy IP rate-limiting tavsiya qilinadi.
- `save_cms` role, tuzilma, revision va audit tarixini tekshiradi. Public snapshot yashirilgan yozuvlarni, media inventarini va nashr qilinmagan loyihalarga oid yozuvlarni olib tashlaydi.

## Production deployment

Vercel, Netlify yoki boshqa **static frontend hosting** uchun GitHub repozitoriydan import qiling:
- Build: `npm run build`, output: `dist`, Node 22+.
- Yuqoridagi ikki VITE_ o‘zgaruvchini hosting Environment Variables bo‘limida sozlang; keyin qayta build/deploy.
- Supabase Auth → URL configuration'da hosting domenini Site URL qilib belgilang.
- Admin route: `https://your-domain/#/admin` (hash routing).
- Haqiqiy mijoz ma'lumotlarini qabul qilishdan oldin admin, public ariza, rollar, PDF/rasm upload, maxfiylik matni, aniq narx/aksiya shartlari va kontaktlarni tekshiring.
- Doimiy server va Supabase migration GitHub'ga kod yuklash bilan avtomatik bog‘lanmaydi. Supabase schema setup birinchi marta alohida qo‘llanadi.

## Lokal demo

Supabase env qiymatlarisiz `npm run dev` mahalliy JSON demo API va Vite serverini ishga tushiradi; terminalda lokal admin paroli chiqariladi. O‘zgartirishlar `server/data/db.json` ichida saqlanadi. Bu demo server production uchun emas. Supabase ulansa, local demo ma'lumotlari avtomatik ko‘chmaydi; yangi Supabase bazasi seed kontenti bilan ochiladi.

```bash
npm ci
npm run dev
npm run build
npm test
npm run test:rls
```

`test:rls` PGlite PostgreSQL emulyatorida SQL schema, role/policy, lead validation, draft/public nashr va conflict holatlarini sinaydi. Haqiqiy Supabase Auth, Storage API va deployment uchun ulangan loyiha bilan yakuniy smoke test talab qilinadi.

## Kontent manbalari

Mavjud loyiha tasvirlari oldingi Ziyo Building dizayn/PDF materiallaridan olingan. Narxlar, telefon, manzil, rasmiy hujjatlar va aksiyaning tasdiqlangan shartlari mavjud bo‘lmaganda uydirma ma'lumot kiritilmagan. Haqiqiy raqam va shartlarni administrator tasdiqlab kiritishi kerak.
