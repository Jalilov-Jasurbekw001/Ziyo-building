import React,{useEffect,useState,useRef,useId,createContext,useContext} from 'react';
import {createRoot} from 'react-dom/client';
import {ArrowUpRight,ArrowRight,ArrowUp,MapPin,Menu,X,ChevronDown,ChevronRight,Phone,CheckCircle2,Building2,Gift,ShieldCheck,FileText,CalendarDays,ZoomIn,Search,SlidersHorizontal,House,Send,Clock,Image as ImageIcon,Construction,UserRound,MessageCircle,Check,Sun,Moon,Navigation} from 'lucide-react';
import '@fontsource/playfair-display/600.css';import '@fontsource/raleway/400.css';import '@fontsource/raleway/500.css';import '@fontsource/raleway/600.css';import '@fontsource/raleway/700.css';
import {seed} from './seed';import {api,cloudMode} from './api';import {useMotion,scrollToId,scrollToTop,useReducedMotion} from './motion';import {getSeason} from './season';import {SnowCanvas,OrnamentCluster,SeasonalBar,SeasonalGreeting} from './seasonal';import Admin from './admin';import './styles.css';import './experience.css';import './theme.css';
const Ctx=createContext(null);export const useSite=()=>useContext(Ctx);const money=v=>Number(v).toLocaleString('uz-UZ')+' so‘m';
const current=()=>location.hash.startsWith('#/')?location.hash.slice(2).split('?')[0]:'',go=p=>{location.hash='#/'+p;};
const ru={'Loyihalar':'Проекты','Xonadonlar':'Квартиры','Aksiyalar':'Акции','Qurilish jarayoni':'Ход строительства','Kompaniya':'О компании','Bog‘lanish':'Связаться','Xonadon tanlash':'Выбрать квартиру','Loyihalarni ko‘rish':'Смотреть проекты','Loyihani ko‘rish':'Смотреть проект','Boshlang‘ich to‘lov':'Первоначальный взнос','Bo‘lib to‘lash':'Рассрочка','Foiz':'Процент','Taklif shartlari':'Условия предложения','Konsultatsiya olish':'Получить консультацию','Ismingiz':'Имя','Telefon raqamingiz':'Телефон','Qiziqtirgan loyiha':'Интересующий проект','Narxni aniqlash':'Узнать цену','Rejani ko‘rish':'Смотреть план','Yangi hayotingiz o‘z uyingizdan boshlanadi.':'Новая жизнь начинается с вашего дома.','Baxt va Bog‘ishamol turar joy loyihalari bilan tanishing. Oilangiz uchun mos xonadonni tanlang.':'Познакомьтесь с жилыми комплексами Baxt и Bog‘ishamol. Выберите квартиру для вашей семьи.','Ikki shahar. Siz uchun yangi imkoniyatlar.':'Два города. Новые возможности для вас.','Boshlang‘ich to‘lovsiz. O‘z uyingiz sari birinchi qadam.':'Без первоначального взноса. Первый шаг к своему дому.','Yangi xonadon bilan yoqimli imkoniyatlar':'Новые возможности с новой квартирой','Hayotingizga mos xonadonni toping':'Найдите свою квартиру','Faqat xonadon emas — yashash muhiti':'Не только квартира — среда для жизни','Ishonch — ochiq ma’lumotdan boshlanadi':'Доверие начинается с открытости','Yangi uyingizni birga tanlaymiz':'Выберем ваш новый дом вместе','Qurilmoqda':'Строится','Sotuv boshlanmoqda':'Старт продаж'};
Object.assign(ru,{
 'Qorong‘i rejimni yoqish':'Включить тёмную тему','Yorug‘ rejimni yoqish':'Включить светлую тему',
 'Menyuni ochish':'Открыть меню','Menyuni yopish':'Закрыть меню','Savdo bo‘limi':'Отдел продаж',
 'Ismingizni kamida 2 ta harf bilan kiriting.':'Введите имя (не менее 2 символов).',
 'Telefon raqamingizni 9 ta raqam bilan kiriting.':'Введите 9 цифр номера телефона.',
 'Loyihani tanlang.':'Выберите проект.','Rozilikni belgilash kerak.':'Необходимо согласие.',
 'Ariza yuborilmadi. Qayta urinib ko‘ring.':'Не удалось отправить заявку. Попробуйте ещё раз.',
 'Telefon orqali bog‘lanish':'Связаться по телефону',
 'Savdo ofisimizga tashrif buyuring':'Посетите наш офис продаж',
 'Savdo ofisi':'Офис продаж',
 'Savdo ofisi manzili':'Адрес офиса продаж',
 'Yo‘nalish olish':'Построить маршрут',
 'Xaritada ochish':'Открыть на карте',
 'Savdo ofisi xaritasi':'Карта офиса продаж',
 'Ish vaqti':'Часы работы',
 'Loyiha manzillari':'Адреса проектов',
 'Yuborilmoqda…':'Отправляем…','Ismingizni kiriting':'Введите имя',
 'Shaxsiy ma’lumotlar':'Персональные данные','qayta ishlanishiga roziman.':'согласен(-на) на обработку.',
 'Arizangiz qabul qilindi.':'Ваша заявка принята.','Siz bilan bog‘lanish uchun ma’lumotlaringiz saqlandi.':'Ваши данные сохранены для обратной связи.','Yangi ariza':'Новая заявка'
});

function Label({children}){const {t}=useSite();return t(children)}
function Btn({children,to,onClick,variant='',type='button',...rest}){return to?<a className={'btn '+variant} href={'#/'+to} onClick={e=>{onClick?.(e);if(current()===to&&to.startsWith('section/'))scrollToId(to.split('/')[1])}} {...rest}>{children}</a>:<button className={'btn '+variant} onClick={onClick} type={type} {...rest}>{children}</button>}
function Logo({light=false}){const {site}=useSite();return <a className={'logo '+(light?'light':'')} href="#/" onClick={()=>{if(!current())scrollToTop()}}><span className="logo-icon"><img src={site.settings.logo} alt=""/></span><span>{site.settings.brand}</span></a>}
function Anchor({id,children,onClick,cls=''}){return <a className={cls} href={'#/'+(id==='loyihalar'?'loyihalar':'section/'+id)} onClick={onClick}>{children}</a>}
function Header(){
 const {site,t,lang,setLang,route,theme,toggleTheme}=useSite(),[open,setOpen]=useState(false);
 const headerRef=useRef(null),menuButton=useRef(null),menuId=useId();
 useEffect(()=>{
  const close=()=>setOpen(false);
  const key=e=>{if(e.key==='Escape'&&open){close();menuButton.current?.focus()}};
  const outside=e=>{if(open&&!headerRef.current?.contains(e.target))close()};
  const media=matchMedia('(min-width:901px)');
  window.addEventListener('hashchange',close);window.addEventListener('keydown',key);
  document.addEventListener('pointerdown',outside);media.addEventListener('change',close);
  return()=>{window.removeEventListener('hashchange',close);window.removeEventListener('keydown',key);document.removeEventListener('pointerdown',outside);media.removeEventListener('change',close)};
 },[open]);
 const nav=[['Loyihalar','loyihalar'],['Xonadonlar','xonadonlar'],['Aksiyalar','aksiyalar'],['Qurilish jarayoni','qurilish'],['Kompaniya','kompaniya']];
 const isActive=url=>route===url||route.startsWith(url+'/')||(url==='loyihalar'&&route.startsWith('loyiha/'))||(url==='xonadonlar'&&route.startsWith('xonadon/'));
 const consult=e=>{setOpen(false);if(document.getElementById('ariza')){e.preventDefault();scrollToId('ariza')}};
 const themeLabel=t(theme==='dark'?'Yorug‘ rejimni yoqish':'Qorong‘i rejimni yoqish');
 const phone=String(site.settings.phone||'').trim(),digits=phone.replace(/[^0-9]/g,''),phoneHref=digits.length>=7&&digits.length<=15?'tel:'+(phone.startsWith('+')?'+':'')+digits:'';
 const phoneLink=cls=>phoneHref&&<a className={cls} href={phoneHref} aria-label={t('Telefon orqali bog‘lanish')+' '+phone}><Phone size={17} aria-hidden="true"/><span>{phone}</span></a>;
 const contactLink=cls=><a className={'btn header-cta '+cls} href={site.sections?.contact===false?'#/konsultatsiya':'#/section/ariza'} onClick={consult} aria-label={t('Konsultatsiya olish')}><span>{t('Konsultatsiya olish')}</span><ArrowUpRight size={17} aria-hidden="true"/></a>;
 return <header className={"header zi-header"+(phoneHref?" has-phone":"")} ref={headerRef}>
  <div className="wrap header-inner">
   <Logo/>
   <nav id={menuId} className={open?'nav open':'nav'} aria-label={t('Asosiy menyu')}>
    {nav.map(([label,url])=><a key={url} className={isActive(url)?'nav-active':undefined} aria-current={isActive(url)?'page':undefined} href={'#/'+url} onClick={()=>setOpen(false)}><span>{t(label)}</span><ChevronRight className="nav-mobile-arrow" size={17} aria-hidden="true"/></a>)}
    <div className="nav-mobile-contact">{contactLink('nav-mobile-cta')}{phoneLink('nav-mobile-phone')}</div>
   </nav>
   <div className="header-actions">
    {phoneLink('header-phone')}
    <div className="language" aria-label={t('Til')}><button type="button" aria-pressed={lang==='uz'} className={lang==='uz'?'active':''} onClick={()=>setLang('uz')}>UZ</button><button type="button" aria-pressed={lang==='ru'} className={lang==='ru'?'active':''} onClick={()=>setLang('ru')}>RU</button></div>
    <button type="button" className="theme-toggle" aria-label={themeLabel} title={themeLabel} aria-pressed={theme==='dark'} onClick={toggleTheme}>{theme==='dark'?<Sun size={19} aria-hidden="true"/>:<Moon size={18} aria-hidden="true"/>}</button>
    {contactLink('header-primary-cta')}
    <button ref={menuButton} type="button" className="icon-btn mobile-menu" aria-label={t(open?'Menyuni yopish':'Menyuni ochish')} aria-expanded={open} aria-controls={menuId} onClick={()=>setOpen(v=>!v)}>{open?<X size={22}/>:<Menu size={22}/>}</button>
   </div>
  </div>{phoneHref&&<div className="header-phone-rail">{phoneLink('header-phone-mobile')}</div>}<div className="scroll-progress" aria-hidden="true"/>
 </header>
}

function Heading({label,title,desc}){const {t}=useSite();return <div className="section-heading" data-reveal><div>{label&&<div className="eyebrow">{t(label)}</div>}<h2>{t(title)}</h2></div>{desc&&<p>{t(desc)}</p>}</div>}
function Image({src,alt='',className='',eager=false,...p}){const {t}=useSite();return src?<img src={src} alt={alt} className={className} loading={eager?'eager':'lazy'} decoding="async" {...p}/>:<div className={'image-placeholder '+className}><ImageIcon size={36}/><span>{""+t("Rasm joylashtiriladi")+""}</span></div>}
function Offer({dark=false}){const {site,t}=useSite(),p=site.payment;return <div className={'offer '+(dark?'dark':'')}><div><strong>{money(p.down)}</strong><span>{t('Boshlang‘ich to‘lov')}</span></div><div><strong>{p.months} {t('oy')}</strong><span>{t('Bo‘lib to‘lash')}</span></div><div><strong>{p.interest}%</strong><span>{t('Foiz')}</span></div></div>}
function Hero(){
 const {site,t,lang,season,effects,reduced}=useSite();
 const [selected,setSelected]=useState(site.projects[0]?.id);
 const project=site.projects.find(p=>p.id===selected)||site.projects[0];
 if(!project)return null;
 const headline=t(site.content.heroTitle),special=lang==='uz'&&headline==='Yangi hayotingiz o‘z uyingizdan boshlanadi.';
 const sections=site.sections||{};const nextSection=[['projects','loyihalar'],['payment','tolov'],['promotions','aksiyalar'],['apartments','xonadonlar'],['amenities','qulayliklar'],['engineering','engineering'],['trust','ishonch'],['location','joylashuv'],['faq','savollar'],['contact','ariza']].find(([key])=>sections[key]!==false)?.[1];
 return <section className={'hero cinematic-hero '+(season.active?'hero-holiday':'')}>
  <div className="hero-image hero-scenes" data-parallax>{site.projects.map(p=><div key={p.id} className={'hero-scene '+(p.id===project.id?'is-selected':'')} aria-hidden={p.id!==project.id}><Image src={p.heroImage||p.image} alt={p.id===project.id?p.name+' — '+p.city:''} eager fetchPriority={p.id===project.id?'high':'auto'} data-hero-image/></div>)}</div>
  <div className="hero-shade"/><div className="hero-ambient" aria-hidden="true"/>
  {season.active&&<>{effects&&<SnowCanvas reduced={reduced}/>}<OrnamentCluster hero/></>}
  <div className="wrap hero-content"><div className="hero-top" data-hero-reveal><span className="eyebrow gold">{site.settings.brand} · {site.content.eyebrow}</span><div className="project-toggle" aria-label={t("Loyihani tanlang")}>{site.projects.map(p=><button key={p.id} className={project.id===p.id?'active':''} onClick={()=>setSelected(p.id)} aria-pressed={project.id===p.id}>{p.name} · {p.city}</button>)}</div></div>
   <div className="hero-main"><div className="hero-copy"><div className="hero-label" data-hero-reveal><span className="status-dot"/>{t(project.sales)}{season.active&&<span className="hero-season-label">{season.year} · {lang==='ru'?t("Новый год"):t("Yangi yil")}</span>}</div><h1 data-hero-reveal>{special?<><span>{""+t("Yangi hayotingiz")+""}</span><span className="headline-emphasis">{" "+t("o‘z uyingizdan")+""}</span><span>{" "+t("boshlanadi.")+""}</span></>:headline}</h1><p data-hero-reveal>{t(site.content.heroText)}</p><div className="actions" data-hero-reveal><Btn to="xonadonlar" variant="gold-btn">{t('Xonadon tanlash')} <ArrowUpRight size={18}/></Btn><Btn to="loyihalar" variant="outline-white">{t('Loyihalarni ko‘rish')}</Btn></div></div>
   <a href={'#/loyiha/'+project.id} className="hero-project-focus" data-hero-reveal aria-label={`${project.name} — ${t('Loyihani ko‘rish')}`}><div className="hero-project-visual"><Image src={project.image} alt="" eager/><span className="hero-project-arrow"><ArrowUpRight size={21}/></span></div><div className="hero-project-info"><div><span><MapPin size={14}/>{project.city}</span><strong>{project.name}</strong><small>{t(project.imageLabel)}</small></div><span className="hero-project-index">{String(site.projects.indexOf(project)+1).padStart(2,'0')} / {String(site.projects.length).padStart(2,'0')}</span></div></a></div>
   <div className="hero-bottom"><div className="offer-panel" data-hero-reveal><Offer/><Btn to="aksiyalar" variant="outline">{t('Taklif shartlari')} <ArrowRight size={16}/></Btn></div>{nextSection&&<button className="hero-scroll" type="button" aria-label={t("Pastga o‘tish")} onClick={()=>scrollToId(nextSection)}><span className="scroll-mouse"><i/></span><span>{lang==='ru'?t("Листайте вниз"):t("Batafsil ko‘ring")}</span></button>}</div>
  </div>
 </section>
}
function Projects({listing=false}){const {site,t}=useSite();const [city,setCity]=useState('');return <section id="loyihalar" className="wrap section"><Heading label={t("Turar joy majmualari")} title={listing?'Ziyo Building loyihalari':site.content.projectsTitle} desc={site.content.projectsText}/>{listing&&<div className="filterbar"><select value={city} onChange={e=>setCity(e.target.value)}><option value="">{""+t("Barcha shaharlar")+""}</option>{[...new Set(site.projects.map(p=>p.city))].map(s=><option key={s}>{s}</option>)}</select></div>}<div className="project-grid">{site.projects.filter(p=>!city||p.city===city).map(p=><article className="project-card" key={p.id} data-reveal data-spotlight><a className="project-image image-frame" href={'#/loyiha/'+p.id}><Image src={p.image} alt={p.name+' — '+p.city}/><span className="image-tag">{t(p.imageLabel)}</span><span className="image-link"><ArrowUpRight/></span></a><div className="project-body"><div className="tags"><span className="tag amber">{t(p.status)}</span><span className="tag">{t(p.sales)}</span></div><div className="city"><MapPin size={15}/>{p.city}</div><h3>{p.name} <span>— {p.city}</span></h3><p>{t(p.description)}</p><div className="actions"><Btn to={'loyiha/'+p.id}>{t('Loyihani ko‘rish')} <ArrowUpRight size={16}/></Btn><Btn variant="outline" to={'xonadonlar/'+p.id}>{t('Xonadonlar')}</Btn></div></div></article>)}</div></section>}
function Calculator(){const {site,t}=useSite();const [project,setProject]=useState(site.projects[0]?.id||''),[apt,setApt]=useState(''),[custom,setCustom]=useState('');const apartments=site.apartments.filter(a=>a.project===project);const chosen=apartments.find(a=>a.id===apt);const price=chosen?.price||Number(custom)||0;const {down,months,interest}=site.payment;const can=price>down&&interest===0&&months>0;return <div className="calculator" data-reveal><h3>{""+t("To‘lov kalkulyatori")+""}</h3><p>{""+t("Oylik to‘lovni taxminiy hisoblang.")+""}</p><div className="field-grid"><label>{""+t("Loyiha")+""}<select value={project} onChange={e=>{setProject(e.target.value);setApt('');setCustom('')}}>{site.projects.map(p=><option key={p.id} value={p.id}>{p.name} — {p.city}</option>)}</select></label><label>{""+t("Xonadon")+""}<select value={apt} onChange={e=>setApt(e.target.value)}><option value="">{""+t("Tanlang")+""}</option>{apartments.map(a=><option key={a.id} value={a.id}>{a.rooms}{" "+t("xona ·")+" "}{a.area}{" "+t("m²")+""}</option>)}</select></label></div>{!chosen?.price&&<label>{""+t("Taxminiy narx (ixtiyoriy)")+""}<input type="number" min="0" placeholder={t("so‘m")} value={custom} onChange={e=>setCustom(e.target.value)}/></label>}<div className="calc-lines"><div><span>{""+t("Xonadon narxi")+""}</span><b>{price?money(price):t("Narxi aniqlanadi")}</b></div><div><span>{t('Boshlang‘ich to‘lov')}</span><b>{money(down)}</b></div><div><span>{""+t("Muddat")+""}</span><b>{months}{" "+t("oy ·")+" "}{interest}%</b></div><div className="monthly"><span>{""+t("Taxminiy oylik")+""}</span><strong>{can?money(Math.round((price-down)/months)):t("Narxni aniqlash")}</strong></div></div><small>{""+t("Hisob-kitob taxminiy. Aniq jadval shartnomada belgilanadi.")+""}</small><Btn to="section/ariza" variant="wide">{""+t("To‘lov shartlarini olish")+" "}<ArrowRight size={16}/></Btn></div>}
function Payment(){const {site,t}=useSite();return <section className="section green payment-section" id="tolov"><div className="wrap payment-grid"><div data-reveal><div className="eyebrow gold">{""+t("Qulay to‘lov taklifi")+""}</div><h2>{t(site.content.paymentTitle)}</h2><div className="payment-figures"><div><strong aria-label={`${site.payment.months} oy`}><span data-count-up={site.payment.months}>{site.payment.months}</span><small>{" "+t("oy")+""}</small></strong><span>{""+t("Bo‘lib to‘lash")+""}</span></div><div><strong aria-label={`${site.payment.interest}%`}><span data-count-up={site.payment.interest}>{site.payment.interest}</span>%</strong><span>{""+t("Foiz")+""}</span></div></div><p>{t(site.content.paymentText)}</p></div><Calculator/></div></section>}
function Promotions({full=false}){const {site,t}=useSite();const [tab,setTab]=useState('Barchasi'),[detail,setDetail]=useState(null);return <section id="aksiyalar" className="section wrap"><Heading label={t("Maxsus takliflar")} title={full?'Aksiyalar va sovg‘alar':site.content.promoTitle}/><div className="tabs">{['Barchasi','Xaridga bog‘liq sovg‘a','Yutuqli aksiya'].map(v=><button key={v} onClick={()=>setTab(v)} className={tab===v?'active':''}>{t(v)}</button>)}</div><div className="promo-grid">{site.promotions.filter(p=>tab==='Barchasi'||p.type===tab).map(p=><article className="promo-card" key={p.id} data-reveal data-spotlight><div className="promo-image image-frame"><Image src={p.image} alt={t(p.title)}/><span className="image-tag">{t(p.type)}</span></div><div className="promo-body"><span className="tag amber">{t(p.state)}</span><h3>{t(p.title)}</h3><p>{t(p.description)}</p><Btn variant="outline" onClick={()=>setDetail(p)}>{""+t("Aksiya shartlari")+" "}<ArrowUpRight size={16}/></Btn></div></article>)}</div>{full&&<div className="terms-box"><h3>{""+t("To‘lov taklifi")+""}</h3><Offer/><p>{t(site.payment.description)}</p><Btn to="section/ariza">{t('Konsultatsiya olish')}</Btn></div>}{detail&&<Modal title={t(detail.title)} close={()=>setDetail(null)}><Image src={detail.image} alt={t(detail.title)} className="modal-image"/><div className="tags"><span className="tag">{t(detail.type)}</span><span className="tag amber">{t(detail.state)}</span></div><p>{t(detail.description)}</p><p>{t(detail.conditions)}</p><Btn to="section/ariza" onClick={()=>setDetail(null)}>{""+t("Shartlarni so‘rash")+""}</Btn></Modal>}</section>}
function Apartments({project='',full=false}){const {site,t}=useSite();const [p,setP]=useState(project),[rooms,setRooms]=useState(''),[area,setArea]=useState(''),[status,setStatus]=useState('');const filtered=site.apartments.filter(a=>(!p||a.project===p)&&(!rooms||a.rooms===Number(rooms))&&(!area||a.area>=Number(area))&&(!status||a.status===status));return <section className="section wrap" id="xonadonlar"><Heading label={t("Xonadon rejalari")} title={full?'Xonadonlar':site.content.apartmentTitle}/><div className="filterbar"><label>{""+t("Loyiha")+""}<select value={p} onChange={e=>setP(e.target.value)}><option value="">{""+t("Barcha loyihalar")+""}</option>{site.projects.map(i=><option key={i.id} value={i.id}>{i.name} — {i.city}</option>)}</select></label><label>{""+t("Xonalar")+""}<select value={rooms} onChange={e=>setRooms(e.target.value)}><option value="">{""+t("Barchasi")+""}</option>{[1,2,3,4].map(i=><option key={i} value={i}>{i}{" "+t("xona")+""}</option>)}</select></label><label>{""+t("Maydon")+""}<select value={area} onChange={e=>setArea(e.target.value)}><option value="">{""+t("Barchasi")+""}</option>{[50,60,70,80].map(i=><option key={i} value={i}>{i}{" "+t("m² dan")+""}</option>)}</select></label><label>{""+t("Holat")+""}<select value={status} onChange={e=>setStatus(e.target.value)}><option value="">{""+t("Barchasi")+""}</option>{['Bo‘sh','Band','Sotilgan','Aniqlanadi'].map(i=><option key={i} value={i}>{t(i)}</option>)}</select></label><button className="text-button" onClick={()=>{setP('');setRooms('');setArea('');setStatus('')}}>{""+t("Tozalash")+""}</button></div><div className="apartments-grid">{filtered.map(a=><article className="apt-card" key={a.id} data-reveal data-spotlight><div className="apt-top"><div><h3>{a.rooms}{" "+t("xonali ·")+" "}{a.area}{" "+t("m²")+""}</h3><p>{site.projects.find(p=>p.id===a.project)?.name||''}</p></div><span className="tag">{t(a.status)}</span></div><a className="plan image-frame" href={'#/xonadon/'+a.id}><Image src={a.image} alt={`${a.rooms} xonali ${a.area} m² reja`}/></a><div className="apt-bottom"><b>{a.price?money(a.price):t('Narxni aniqlash')}</b><Btn to={'xonadon/'+a.id}>{t('Rejani ko‘rish')} <ChevronRight size={15}/></Btn></div></article>)}</div>{!filtered.length&&<div className="empty"><House size={36}/><h3>{""+t("Xonadon rejasi hozircha mavjud emas")+""}</h3><p>{""+t("Yangilangan ma’lumot uchun savdo bo‘limiga murojaat qiling.")+""}</p><Btn to="section/ariza">{""+t("Xonadonlar haqida so‘rash")+""}</Btn></div>}</section>}
function Amenities({project='bogishamol'}){const {t,site}=useSite(),items=site.amenities.filter(a=>a.project===project);if(!items.length)return null;return <section className="section wrap" id="qulayliklar"><Heading label={site.projects.find(p=>p.id===project)?.name+' · '+site.projects.find(p=>p.id===project)?.city} title={site.content.lifestyleTitle} desc={t("Taqdimotda ko‘zda tutilgan yashash qulayliklari.")}/><div className="mosaic">{items.slice(0,3).map((a,i)=><div className={'mosaic-item item-'+i} key={a.id} data-reveal><Image src={a.image} alt={t(a.title)}/><div>{t(a.title)}<small>{""+t("Loyihada ko‘zda tutilgan")+""}</small></div></div>)}</div><div className="amenity-list">{items.map(a=><div key={a.id}><CheckCircle2 size={18}/>{t(a.title)}</div>)}</div></section>}
function Engineering(){const {t,site}=useSite();return <section className="section wrap split" id="engineering"><div className="feature-image" data-reveal><Image src={site.content.engineeringImage} alt={t("Fasad bo‘yicha taqdimot tasviri")}/></div><div data-reveal><div className="eyebrow">{""+t("Qurilish sifati")+""}</div><h2>{t(site.content.engineeringTitle)}</h2><div className="accordion">{site.engineering.map((e,i)=><details key={e.id} open={i===0||undefined}><summary>{t(e.title)}<ChevronDown size={17}/></summary><p>{t(e.text)}</p></details>)}</div></div></section>}
function Trust(){const {t,site}=useSite();return <section id="ishonch" className="section trust"><div className="wrap"><Heading label={t("Ziyo Building")} title={site.content.trustTitle} desc={t("Kompaniya tarixi, avvalgi obyektlar va loyiha bo‘yicha hujjatlar.")}/><div className="trust-numbers" data-reveal><div><strong>{site.settings.startedYear}</strong><span>{""+t("Qurilish sohasidagi faoliyat")+""}</span></div><div><strong>{site.settings.brandYear}</strong><span>{""+t("Ziyo Building nomi ostida")+""}</span></div><div><strong aria-label={site.settings.projectCount+"+"}><span data-count-up={site.settings.projectCount}>{site.settings.projectCount}</span>+</strong><span>{""+t("Taqdimotda keltirilgan loyihalar")+""}</span></div></div><div className="trust-info"><div data-reveal><ShieldCheck/><h3>{""+t("Loyiha hujjatlari")+""}</h3><p>{""+t("Rasmiy hujjatlar loyiha kesimida joylashtiriladi.")+""}</p><Btn to="hujjatlar" variant="outline">{""+t("Hujjatlarni ko‘rish")+""}</Btn></div><div data-reveal><Construction/><h3>{""+t("Qurilish jarayoni")+""}</h3><p>{""+t("Obyektlar bo‘yicha yangiliklar va tasdiqlangan fotolar.")+""}</p><Btn to="qurilish" variant="outline">{""+t("Jarayonni kuzatish")+""}</Btn></div></div><h3 className="subhead">{""+t("Avvalgi loyihalar")+""}</h3><div className="portfolio-grid">{site.portfolio.map(p=><article key={p.id} data-reveal><Image src={p.image} alt={t(p.title)}/><div><h3>{t(p.title)}</h3><p><MapPin size={14}/>{p.city}</p></div></article>)}</div></div></section>}
// The sales office is independent of project construction addresses.
function officeCoordinates(value){
 const parts=String(value||'').trim().split(',').map(v=>v.trim());
 if(parts.length!==2||parts.some(v=>!/^[-+]?\d+(?:\.\d+)?$/.test(v)))return '';
 const [lat,lng]=parts.map(Number);
 return Number.isFinite(lat)&&Number.isFinite(lng)&&Math.abs(lat)<=90&&Math.abs(lng)<=180?lat+','+lng:'';
}
function httpsMapLink(value){
 try{const url=new URL(String(value||''));return url.protocol==='https:'&&!url.username&&!url.password?url.href:''}catch{return ''}
}
function OfficeLocation({settings}){
 const {t}=useSite(),coords=officeCoordinates(settings.officeCoordinates),mapLink=httpsMapLink(settings.officeMapUrl);
 const googleMap=coords?'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(coords):'';
 const directions=coords?'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(coords):mapLink;
 const phone=String(settings.phone||'').trim(),digits=phone.replace(/[^0-9]/g,''),phoneHref=digits.length>=7&&digits.length<=15?'tel:'+(phone.startsWith('+')?'+':'')+digits:'';
 const alternate=mapLink||googleMap;
 const yandex=mapLink&&/^https:\/\/(?:[^/]+\.)?yandex\.(?:com|uz|ru)\//i.test(mapLink);
 return <div className="office-location-card" data-reveal>
  <div className="office-location-info">
   <div className="office-location-emblem"><MapPin size={27} aria-hidden="true"/></div>
   <div className="office-location-copy"><span className="eyebrow">{t('Savdo ofisi')}</span><h3>{settings.brand}</h3></div>
   <div className="office-address-row"><MapPin size={21} aria-hidden="true"/><div><span>{t('Savdo ofisi manzili')}</span><strong>{t(settings.office)}</strong></div></div>
   {phoneHref&&<a className="office-address-row office-phone" href={phoneHref}><Phone size={20} aria-hidden="true"/><div><span>{t('Telefon orqali bog‘lanish')}</span><strong>{phone}</strong></div></a>}
   {settings.hours&&<div className="office-address-row"><Clock size={20} aria-hidden="true"/><div><span>{t('Ish vaqti')}</span><strong>{settings.hours}</strong></div></div>}
   <div className="office-map-actions">
    {directions&&<a className="btn office-direction" href={directions} target="_blank" rel="noopener noreferrer"><Navigation size={18} aria-hidden="true"/>{t('Yo‘nalish olish')}<ArrowUpRight size={16} aria-hidden="true"/></a>}
    {alternate&&<a className="btn outline office-map-link" href={alternate} target="_blank" rel="noopener noreferrer">{yandex?'Yandex Maps':t('Xaritada ochish')}<ArrowUpRight size={16} aria-hidden="true"/></a>}
   </div>
  </div>
  <div className="office-map-frame">
   {coords?<iframe title={t('Savdo ofisi xaritasi')} src={'https://maps.google.com/maps?q='+encodeURIComponent(coords)+'&z=16&output=embed'} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen/>:<div className="office-map-empty"><MapPin size={38} aria-hidden="true"/><strong>{t('Savdo ofisi')}</strong><p>{t(settings.office)}</p></div>}
   <div className="office-map-label"><span className="office-map-label-icon"><MapPin size={17} aria-hidden="true"/></span><div><strong>{t('Savdo ofisi')}</strong><small>{settings.office}</small></div>{googleMap&&<a href={googleMap} target="_blank" rel="noopener noreferrer" aria-label={t('Xaritada ochish')}><ArrowUpRight size={18}/></a>}</div>
  </div>
 </div>;
}
function Location(){
 const {t,site}=useSite(),[id,setId]=useState(site.projects[0]?.id);
 const hasOffice=Boolean(String(site.settings.office||'').trim());
 const projects=hasOffice?site.projects.filter(pr=>pr.address||pr.mapUrl):site.projects;
 const p=projects.find(pr=>pr.id===id)||projects[0];
 if(!hasOffice&&!p)return null;
 return <section className="wrap section" id="joylashuv">
  <Heading label={t('Joylashuv')} title={hasOffice?'Savdo ofisimizga tashrif buyuring':site.content.locationTitle}/>
  {hasOffice&&<OfficeLocation settings={site.settings}/>}
  {p&&<div className={hasOffice?'office-project-locations':''}>
   {hasOffice&&<h3>{t('Loyiha manzillari')}</h3>}
   <div className="tabs">{projects.map(pr=><button key={pr.id} onClick={()=>setId(pr.id)} className={pr.id===p.id?'active':''}>{pr.name} — {pr.city}</button>)}</div>
   <div className="location-grid" data-reveal><div><MapPin size={30}/><h3>{p.name} — {p.city}</h3><p>{p.address||'Aniq obyekt manzili savdo bo‘limida aniqlanadi.'}</p><Btn to="section/ariza">{t('Manzilni aniqlash')}</Btn></div><div className="location-visual">{p.mapUrl&&<a className="btn outline" href={p.mapUrl} target="_blank" rel="noreferrer">{t('Xaritada ko‘rish')}</a>}<Building2 size={34}/><strong>{p.city}</strong>{!p.mapUrl&&<span>{t('Manzil tasdiqlangach xarita joylashtiriladi.')}</span>}</div></div>
  </div>}
 </section>
}
function FAQ(){const {t,site}=useSite();return <section className="section wrap split faq" id="savollar"><div data-reveal><div className="eyebrow">{""+t("Savol va javob")+""}</div><h2>{t(site.content.faqTitle)}</h2><p>{""+t("Takliflar bo‘yicha eng ko‘p so‘raladigan savollar.")+""}</p></div><div className="accordion" data-reveal>{site.faqs.map(f=><details key={f.id}><summary>{t(f.title)}<ChevronDown size={18}/></summary><p>{t(f.text)}</p></details>)}</div></section>}
// National Uzbek numbers are normalized according to the existing lead API.
function phoneDigits(raw){
 const digits=String(raw).replace(/\D/g,'');
 return digits.length===12&&digits.startsWith('998')?digits.slice(3):digits;
}
function Inquiry({project='',apartment='',compact=false}){
 const {site,t}=useSite(),uid=useId(),formRef=useRef(null),lock=useRef(false);
 const [form,setForm]=useState({name:'',phone:'',project:project||site.projects[0]?.id||'',consent:false});
 const [state,setState]=useState(''),[errors,setErrors]=useState({}),[err,setErr]=useState('');
 const projectExists=site.projects.some(p=>p.id===form.project);
 useEffect(()=>{setForm(f=>({...f,project:project|| (site.projects.some(p=>p.id===f.project)?f.project:site.projects[0]?.id||'')}))},[project,site.projects]);
 const field=(k,v)=>{setForm(f=>({...f,[k]:v}));setErrors(e=>({...e,[k]:undefined}));setErr('')};
 const error=(k)=>errors[k]&&<span className="field-error" id={uid+'-'+k+'-error'}>{t(errors[k])}</span>;
 const invalid=k=>({'aria-invalid':!!errors[k],'aria-describedby':errors[k]?uid+'-'+k+'-error':undefined});
 async function submit(e){
  e.preventDefault();if(lock.current)return;setErr('');
  const digits=phoneDigits(form.phone),name=form.name.trim(),next={};
  if(name.length<2||name.length>100||(name.match(/\p{L}/gu)||[]).length<2)next.name='Ismingizni kamida 2 ta harf bilan kiriting.';
  if(!/^\d{9}$/.test(digits))next.phone='Telefon raqamingizni 9 ta raqam bilan kiriting.';
  if(!projectExists)next.project='Loyihani tanlang.';
  if(!form.consent)next.consent='Rozilikni belgilash kerak.';
  setErrors(next);
  if(Object.keys(next).length){formRef.current?.querySelector('[name="'+Object.keys(next)[0]+'"]')?.focus();return;}
  lock.current=true;setState('loading');
  try{
   await api('/leads','POST',{name,phone:'+998'+digits,project:form.project,consent:true,apartment,source:apartment?'Xonadon sahifasi':project?'Loyiha sahifasi':'Bosh sahifa'});
   setState('done');
  }catch(e){setErr('Ariza yuborilmadi. Qayta urinib ko‘ring.');setState('')}
  finally{lock.current=false}
 }
 return <form className={'inquiry consultation-form '+(compact?'compact':'')} ref={formRef} noValidate onSubmit={submit} aria-busy={state==='loading'}>
  <div className="consult-form-heading"><span className="consult-heading-icon"><MessageCircle size={22} aria-hidden="true"/></span><div><h3>{compact?t('Konsultatsiya olish'):t(site.content.contactTitle)}</h3>{!compact&&<p>{t(site.content.contactText)}</p>}</div></div>
  {state==='done'?<div className="success-message consult-success" role="status"><span className="consult-success-icon"><CheckCircle2 size={32}/></span><strong>{t('Arizangiz qabul qilindi.')}</strong><p>{t('Siz bilan bog‘lanish uchun ma’lumotlaringiz saqlandi.')}</p><button type="button" className="btn outline" onClick={()=>{setForm(f=>({...f,name:'',phone:'',consent:false}));setState('');setErrors({})}}>{t('Yangi ariza')}<ArrowRight size={16}/></button></div>:
   <fieldset className="consult-fields" disabled={state==='loading'}>
    <div className="consult-inputs">
      <div className="consult-field"><label htmlFor={uid+'-name'}>{t('Ismingiz')}</label><div className="consult-input-wrap"><UserRound size={18} aria-hidden="true"/><input id={uid+'-name'} name="name" autoComplete="name" required minLength={2} maxLength={100} value={form.name} onChange={e=>field('name',e.target.value)} placeholder={t('Ismingizni kiriting')} {...invalid('name')}/></div>{error('name')}</div>
      <div className="consult-field"><label htmlFor={uid+'-phone'}>{t('Telefon raqamingiz')}</label><div className="consult-input-wrap phone-input-wrap"><span className="phone-prefix">+998</span><input id={uid+'-phone'} name="phone" type="tel" inputMode="tel" autoComplete="tel-national" required value={form.phone} onChange={e=>field('phone',phoneDigits(e.target.value))} onBlur={()=>{const d=phoneDigits(form.phone);if(d.length===9)setForm(f=>({...f,phone:d.replace(/^(\d{2})(\d{3})(\d{2})(\d{2})$/,'$1 $2 $3 $4')}))}} placeholder="90 123 45 67" maxLength={18} {...invalid('phone')}/></div>{error('phone')}</div>
    </div>
    <div className="consult-field">
     <span id={uid+'-project-label'} className="consult-label">{t('Qiziqtirgan loyiha')}</span>
     {apartment||site.projects.length>4?
      <select aria-labelledby={uid+'-project-label'} name="project" value={form.project} onChange={e=>field('project',e.target.value)} required {...invalid('project')}>{site.projects.filter(p=>!apartment||p.id===project).map(p=><option key={p.id} value={p.id}>{p.name} — {p.city}</option>)}</select>:
      <div className="consult-projects" role="radiogroup" aria-labelledby={uid+'-project-label'}>{site.projects.map(p=><label className={'consult-project-option '+(form.project===p.id?'is-selected':'')} key={p.id}><input type="radio" name="project" required value={p.id} checked={form.project===p.id} onChange={()=>field('project',p.id)} {...invalid('project')}/><span className="consult-project-icon"><Building2 size={19}/></span><span className="consult-project-copy"><strong>{p.name}</strong><small>{p.city}</small></span><span className="consult-project-check"><Check size={13}/></span></label>)}</div>}
     {error('project')}
    </div>
    <div className="consult-consent"><label className="check"><input type="checkbox" name="consent" checked={form.consent} onChange={e=>field('consent',e.target.checked)} required {...invalid('consent')}/><span><a href="#/maxfiylik" target="_blank" rel="noreferrer">{t('Shaxsiy ma’lumotlar')}</a>{' '+t('qayta ishlanishiga roziman.')}</span></label>{error('consent')}</div>
    {err&&<p className="error consult-submit-error" role="alert">{t(err)}</p>}
    <button type="submit" className="btn wide consult-submit" disabled={state==='loading'||!site.projects.length}>{state==='loading'?<span className="consult-spinner" aria-hidden="true"/>:<Send size={18}/>}<span>{state==='loading'?t('Yuborilmoqda…'):t('Konsultatsiya olish')}</span><ArrowRight className="consult-submit-arrow" size={18}/></button>
   </fieldset>}
 </form>
}

function Contact({project=''}){
 const {t,site}=useSite();
 return <section className="section green contact-section consultation-section" id="ariza"><div className="wrap contact-grid">
  <div className="contact-image" data-reveal>
   <Image src={site.content.contactImage} alt={t('Turar joy majmuasi vizualizatsiyasi')}/>
   <div className="contact-image-copy"><span className="eyebrow gold">{t('Savdo bo‘limi')} · {site.settings.brand}</span><h2>{t(site.content.contactImageTitle)}</h2>
   {(site.settings.phone||site.settings.hours)&&<div className="consult-contact-details">{site.settings.phone&&<a href={'tel:'+site.settings.phone}><Phone size={18}/><span>{site.settings.phone}</span><ArrowUpRight size={15}/></a>}{site.settings.hours&&<span><Clock size={17}/>{site.settings.hours}</span>}</div>}
   </div>
  </div>
  <div className="consult-form-panel" data-reveal><Inquiry project={project}/></div>
 </div></section>
}
function Footer(){const {site,t}=useSite();return <footer className="footer"><div className="wrap footer-grid"><div><Logo light/><p>{t(site.settings.footer)}</p></div><div><h4>{""+t("Loyihalar")+""}</h4>{site.projects.map(p=><a key={p.id} href={'#/loyiha/'+p.id}>{p.name} — {p.city}</a>)}</div><div><h4>{""+t("Ma’lumot")+""}</h4><a href="#/kompaniya">{""+t("Kompaniya haqida")+""}</a><a href="#/aksiyalar">{""+t("Aksiya shartlari")+""}</a><a href="#/yangiliklar">{t("Yangiliklar")}</a><a href="#/hujjatlar">{""+t("Hujjatlar")+""}</a><a href="#/maxfiylik">{""+t("Maxfiylik")+""}</a></div><div><h4>{""+t("Bog‘lanish")+""}</h4>{site.settings.phone?<a href={'tel:'+site.settings.phone}>{site.settings.phone}</a>:<a href="#/section/ariza">{""+t("Savdo bo‘limiga ariza")+""}</a>}{site.settings.office&&<p>{site.settings.office}</p>}{site.settings.email&&<a href={"mailto:"+site.settings.email}>{site.settings.email}</a>}{site.settings.hours&&<p>{site.settings.hours}</p>}{site.settings.telegram&&<a href={site.settings.telegram}>{""+t("Telegram")+""}</a>}{site.settings.instagram&&<a href={site.settings.instagram}>{""+t("Instagram")+""}</a>}</div></div><div className="wrap footer-bottom"><span>© {new Date().getFullYear()}{" "+site.settings.brand+""}</span><a href="#/admin">{""+t("Boshqaruv paneli")+""}</a></div></footer>}
function Modal({title,children,close}){const {t}=useSite();useEffect(()=>{const old=document.body.style.overflow;document.body.style.overflow='hidden';const fn=e=>{if(e.key==='Escape')close()};document.addEventListener('keydown',fn);return()=>{document.body.style.overflow=old;document.removeEventListener('keydown',fn)}},[]);return <div className="modal-backdrop" onClick={close}><section className="modal" role="dialog" aria-modal="true" aria-label={title} data-lenis-prevent onClick={e=>e.stopPropagation()}><div className="modal-header"><h3>{title}</h3><button className="icon-btn" aria-label={t("Yopish")} onClick={close}><X/></button></div>{children}</section></div>}
function Project({id}){const {site,t}=useSite();const p=site.projects.find(p=>p.id===id);if(!p)return <NotFound/>;return <><section className="detail-hero hero"><div className="hero-image"><Image src={p.image} alt={p.name} eager data-hero-image/></div><div className="hero-shade"/><div className="wrap detail-hero-content"><a href="#/loyihalar" className="breadcrumb">{""+t("Bosh sahifa / Loyihalar /")+" "}{p.name}</a><div data-hero-reveal><div className="tags"><span className="tag amber">{t(p.status)}</span><span className="tag">{t(p.sales)}</span></div><h1>{p.name} — {p.city}</h1><p>{t(p.description)}</p></div><span className="image-tag">{t(p.imageLabel)}</span></div></section><div className="project-subnav"><div className="wrap">{[['loyiha-haqida','Loyiha haqida'],['xonadonlar','Xonadonlar'],['qulayliklar','Qulayliklar'],['qurilish','Qurilish'],['hujjatlar','Hujjatlar']].map(([id,l])=><button key={id} onClick={()=>scrollToId(id)}>{t(l)}</button>)}</div></div><section className="wrap section detail-columns" id="loyiha-haqida"><div><h2>{""+t("Loyiha haqida")+""}</h2><p>{t(p.description)}</p><div className="feature-image"><Image src={p.detailImage||p.image} alt={p.name}/></div><p className="muted">{t(p.imageLabel)}</p><Offer/><h3>{""+t("Joylashuv")+""}</h3><p><MapPin size={16}/> {p.address||p.city+' · aniq manzil savdo bo‘limida aniqlanadi'}</p></div><aside><Inquiry project={p.id} compact/></aside></section><Apartments project={p.id} full/><div id="qulayliklar"><Amenities project={p.id}/>{!site.amenities.some(a=>a.project===p.id)&&<section className="wrap section"><h2>{""+t("Qulayliklar")+""}</h2><p>{p.amenities||'Qulayliklar bo‘yicha tasdiqlangan ma’lumotlar tez orada joylashtiriladi.'}</p></section>}</div><Records kind="updates" project={p.id}/><Records kind="documents" project={p.id}/><Contact project={p.id}/></>}
function ApartmentDetail({id}){const {t,site}=useSite(),a=site.apartments.find(a=>a.id===id),[zoom,setZoom]=useState(false);if(!a)return <NotFound/>;const p=site.projects.find(p=>p.id===a.project);return <section className="wrap section"><div className="breadcrumb"><a href="#/xonadonlar">{""+t("Xonadonlar")+""}</a> / {a.rooms}{" "+t("xonali")+""}</div><Heading title={`${p?.name||''} — ${a.rooms} xonali · ${a.area} m²`}/><div className="apt-detail"><div className="panel"><div className="row-between"><span className="tag">{""+t("Taqdimotdagi reja")+""}</span><Btn variant="outline" onClick={()=>setZoom(true)}><ZoomIn size={17}/>{" "+t("Kattalashtirish")+""}</Btn></div><Image src={a.image} alt={t("Xonadon rejasi")} className="big-plan"/></div><div className="panel"><h2>{a.rooms}{" "+t("xonali ·")+" "}{a.area}{" "+t("m²")+""}</h2><p>{p?.name} — {p?.city}</p><div className="calc-lines"><div>{""+t("Qavat")+" "}<b>{a.floor||'Aniqlanadi'}</b></div><div>{""+t("Holati")+" "}<b>{t(a.status)}</b></div><div>{""+t("Narx")+" "}<b>{a.price?money(a.price):t("Narxni aniqlash")}</b></div></div><Offer/><Inquiry project={a.project} apartment={a.id} compact/></div></div>{zoom&&<Modal title={t("Xonadon rejasi")} close={()=>setZoom(false)}><Image src={a.image} alt={t("Kattalashtirilgan xonadon rejasi")} className="modal-image"/></Modal>}</section>}
function Records({kind,project=''}){const {t,site}=useSite();const items=site[kind].filter(x=>!project||x.project===project);const title={updates:'Qurilish jarayoni',documents:'Loyiha hujjatlari',news:'Yangiliklar'}[kind];return <section className="wrap section" id={kind==='updates'?'qurilish':kind==='documents'?'hujjatlar':'yangiliklar'}><Heading title={title}/>{items.length?<div className="records-grid">{items.map(x=><article className="panel" key={x.id}>{x.image&&<Image src={x.image} alt={t(x.title)}/>}<span className="muted">{x.date}</span><h3>{t(x.title)}</h3><p>{t(x.text)}</p>{x.url&&<a className="btn outline" href={x.url} target="_blank" rel="noreferrer">{kind==='documents'?t("Hujjatni ko‘rish"):t("Batafsil")}</a>}</article>)}</div>:<div className="empty">{kind==='documents'?<FileText size={32}/>:<CalendarDays size={32}/>}<h3>{""+t("Ma’lumotlar tayyorlanmoqda")+""}</h3><p>{""+t("Tasdiqlangan ma’lumotlar joylashtirilgach bu yerda ko‘rinadi.")+""}</p></div>}</section>}
function Company(){const {t,site}=useSite();return <><section className="wrap section"><Heading title={t("Kompaniya haqida")}/><div className="split"><div><h2>{""+site.settings.brand+""}</h2><p>{t(site.settings.company)}</p><p>{""+t("Asoschisi:")+" "}{site.settings.founder}</p></div><Image src={site.content.companyImage} alt={t("Loyiha dizayn vizualizatsiyasi")} className="rounded"/></div></section><Trust/><Contact/></>}
function NotFound(){const {t}=useSite();return <section className="wrap section empty"><h2>{""+t("Sahifa topilmadi")+""}</h2><Btn to="">{""+t("Bosh sahifa")+""}</Btn></section>}
function Home(){const {site,season,lang,t}=useSite(),s=site.sections||{};return <><Hero/>{s.projects!==false&&<Projects/>}{season.active&&<SeasonalGreeting season={season} lang={lang} t={t}/>}{s.payment!==false&&<Payment/>}{s.promotions!==false&&<Promotions/>}{s.apartments!==false&&<Apartments/>}{s.amenities!==false&&<Amenities/>}{s.engineering!==false&&<Engineering/>}{s.trust!==false&&<Trust/>}{s.location!==false&&<Location/>}{s.faq!==false&&<FAQ/>}{s.contact!==false&&<Contact/>}</>}
const THEME_KEY='ziyo-color-theme';
function useSiteTheme(){
 const [preference,setPreference]=useState(()=>{try{const value=localStorage.getItem(THEME_KEY);return value==='dark'||value==='light'?value:null}catch{return null}});
 const [systemDark,setSystemDark]=useState(()=>matchMedia('(prefers-color-scheme: dark)').matches);
 useEffect(()=>{const media=matchMedia('(prefers-color-scheme: dark)');const change=()=>setSystemDark(media.matches);change();media.addEventListener('change',change);return()=>media.removeEventListener('change',change)},[]);
 const theme=preference||(systemDark?'dark':'light');
 function toggleTheme(){const next=theme==='dark'?'light':'dark';setPreference(next);try{localStorage.setItem(THEME_KEY,next)}catch{}}
 return {theme,toggleTheme};
}
function App(){
 const [site,setSite]=useState(seed),[siteError,setSiteError]=useState(''),[siteReady,setSiteReady]=useState(!cloudMode),[route,setRoute]=useState(current),[lang,setLang]=useState(localStorage.getItem('ziyo-lang')||'uz');
 const [effects,setEffects]=useState(()=>localStorage.getItem('ziyo-holiday-effects')!=='off'),[now,setNow]=useState(()=>new Date());
 const {theme,toggleTheme}=useSiteTheme();
 const systemReduced=useReducedMotion(),[motionOverride,setMotionOverride]=useState(()=>{try{return localStorage.getItem('ziyo-motion-preference')==='full'}catch{return false}});
 const reduced=systemReduced&&!motionOverride,season=getSeason(site.settings,now);
 useEffect(()=>{try{localStorage.setItem('ziyo-motion-preference',motionOverride?'full':'system')}catch{}},[motionOverride]);
 function refresh(){return api('/site').then(v=>{setSite(v);setSiteError('');setSiteReady(true)}).catch(e=>{setSiteError(e.message);setSiteReady(true)})}
 useEffect(()=>{refresh();const change=()=>setRoute(current());window.addEventListener('hashchange',change);const timer=setInterval(()=>setNow(new Date()),60000);return()=>{window.removeEventListener('hashchange',change);clearInterval(timer)}},[]);
 useEffect(()=>{localStorage.setItem('ziyo-lang',lang);document.documentElement.lang=lang},[lang]);
 useEffect(()=>{document.title=site.settings.seoTitle||site.settings.brand;document.querySelector('meta[name=description]')?.setAttribute('content',site.settings.seoDescription||'');document.querySelector('link[rel=icon]')?.setAttribute('href',site.settings.logo||'/images/logo.png')},[site.settings]);
 useEffect(()=>{localStorage.setItem('ziyo-holiday-effects',effects?'on':'off')},[effects]);
 let [page,id]=route.split('/');const admin=page==='admin',pageKey=page==='section'?'':route,home=page===''||page==='section';
 useEffect(()=>{
  const root=document.documentElement,meta=document.querySelector('meta[name="theme-color"]');
  if(!admin){root.dataset.siteTheme=theme;meta?.setAttribute('content',theme==='dark'?'#0c1915':'#063f35')}
  else{delete root.dataset.siteTheme;meta?.setAttribute('content','#063f35')}
  return()=>{delete root.dataset.siteTheme;meta?.setAttribute('content','#063f35')}
 },[theme,admin]);
 const publicReady=!admin&&(!cloudMode||(siteReady&&!siteError));
 // The static brand screen is present before React loads; release it only after
 // the public content commits, or let the existing error/admin UI take over.
 useEffect(()=>{
  const boot=document.getElementById('ziyo-boot');
  if(!boot||(!publicReady&&!admin&&!siteError))return;
  boot.dataset.state='leaving';
  boot.setAttribute('aria-hidden','true');
  setTimeout(()=>boot.remove(),reduced||admin?0:300);
 },[publicReady,admin,siteError,reduced]);
 useEffect(()=>{if(!publicReady)return;if(page==='section'){const timer=setTimeout(()=>scrollToId(id),100);return()=>clearTimeout(timer)}else scrollToTop(true)},[route,publicReady]);
 useMotion(pageKey+'|'+season.active,publicReady,reduced,site);
 const t=val=>{if(typeof val!=='string')return val;const copy=site.copy?.[val]||val;return lang==='ru'?(site.translations?.[val]||site.translations?.[copy]||ru[val]||copy):copy;};let body;
 if(admin)return <Admin refreshPublic={refresh}/>;
 if(cloudMode&&(!siteReady||siteError))return <div className="admin-login public-loading" data-theme={theme}><section className="panel"><h2>{siteError?'Sayt vaqtincha mavjud emas':'Yuklanmoqda…'}</h2>{siteError&&<><p>Ma’lumotlar bazasi bilan bog‘lanib bo‘lmadi.</p><button className="btn" onClick={refresh}>Qayta urinish</button></>}<a href="#/admin">Boshqaruv paneli</a></section></div>;
 switch(page){case 'loyihalar':body=<Projects listing/>;break;case 'loyiha':body=<Project key={id} id={id}/>;break;case 'xonadonlar':body=<Apartments key={id||'all'} project={id||''} full/>;break;case 'xonadon':body=<ApartmentDetail key={id} id={id}/>;break;case 'aksiyalar':body=<Promotions full/>;break;case 'kompaniya':body=<Company/>;break;case 'konsultatsiya':body=<Contact/>;break;case 'qurilish':body=<Records kind="updates"/>;break;case 'hujjatlar':body=<Records kind="documents"/>;break;case 'yangiliklar':body=<Records kind="news"/>;break;case 'maxfiylik':body=<section className="wrap section"><Heading title="Maxfiylik siyosati"/><p>{t(site.settings.privacy)}</p></section>;break;case 'section':case '':body=<Home/>;break;default:body=<NotFound/>;}
 return <Ctx.Provider value={{site,t,lang,setLang,route,season,effects,reduced,theme,toggleTheme}}><div data-theme={theme} className={'public-site '+(season.active?'holiday-theme ':'')+(!effects?'holiday-effects-off ':'')+(motionOverride?'motion-opt-in':'')}>{((home&&season.active)||systemReduced)&&<SeasonalBar season={{...season,active:home&&season.active}} lang={lang} effects={effects} setEffects={setEffects} reduced={reduced} systemReduced={systemReduced} motionOverride={motionOverride} setMotionOverride={setMotionOverride}/>}<Header/><main key={pageKey}>{body}</main><Footer/><button className="back-top" type="button" hidden aria-label="Sahifa boshiga qaytish" onClick={()=>scrollToTop()}><ArrowUp size={19}/></button></div></Ctx.Provider>
}
createRoot(document.getElementById('root')).render(<App/>);
