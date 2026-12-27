import React, {useEffect, useRef} from 'react';
import {Snowflake, Sparkles, ArrowUpRight, Pause, Play} from 'lucide-react';

// A light, bounded canvas: no DOM element for every flake. It pauses while offscreen,
// while the tab is hidden, and whenever the user requests reduced motion.
export function SnowCanvas({enabled = true}) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !enabled) return;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let width = 0, height = 0, particles = [], frame = 0, last = 0, visible = true;
    let ratio = 1;
    const create = (initial = false) => ({
      x: Math.random() * width,
      y: initial ? Math.random() * height : -10,
      r: .65 + Math.random() * 1.9,
      speed: 13 + Math.random() * 28,
      drift: -9 + Math.random() * 18,
      phase: Math.random() * Math.PI * 2,
      alpha: .22 + Math.random() * .5,
      gold: Math.random() < .12,
    });
    function resize() {
      const rect = canvas.getBoundingClientRect();
      width = rect.width; height = rect.height;
      ratio = Math.min(devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.floor(width * ratio));
      canvas.height = Math.max(1, Math.floor(height * ratio));
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const amount = Math.max(25, Math.min(width < 650 ? 46 : 100, Math.round(width * height / 11500)));
      particles = Array.from({length:amount}, () => create(true));
    }
    function draw(time) {
      frame = requestAnimationFrame(draw);
      if (time - last < 32) return; // ~30 fps is sufficient for ambient falling snow.
      const dt = Math.min((time - (last || time)) / 1000, .06); last = time;
      ctx.clearRect(0, 0, width, height);
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.y += p.speed * dt; p.x += (p.drift + Math.sin(time * .0007 + p.phase) * 10) * dt;
        if(p.y > height + 8 || p.x < -15 || p.x > width + 15) particles[i] = create();
        ctx.beginPath();
        ctx.fillStyle = p.gold ? `rgba(244,208,145,${p.alpha})` : `rgba(255,255,255,${p.alpha})`;
        ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();
      }
    }
    function sync() {
      const playing = visible && document.visibilityState !== 'hidden' && !motion.matches;
      if (playing && !frame) {last=0;frame=requestAnimationFrame(draw);}
      else if (!playing && frame) {cancelAnimationFrame(frame);frame=0;ctx.clearRect(0,0,width,height);}
    }
    const ro = new ResizeObserver(resize); ro.observe(canvas);
    const io = new IntersectionObserver(([entry]) => {visible=entry.isIntersecting;sync();});io.observe(canvas);
    resize();sync();
    document.addEventListener('visibilitychange',sync);motion.addEventListener('change',sync);
    return () => {cancelAnimationFrame(frame);ctx.clearRect(0,0,width,height);ro.disconnect();io.disconnect();document.removeEventListener('visibilitychange',sync);motion.removeEventListener('change',sync);};
  },[enabled]);
  return <canvas ref={ref} className="season-snow" aria-hidden="true"/>;
}

export function OrnamentCluster() {
  return <div className="festive-ornaments" aria-hidden="true"><i className="ornament ornament-one"/><i className="ornament ornament-two"/><i className="ornament ornament-three"/><i className="gold-glint glint-one"/><i className="gold-glint glint-two"/><i className="gold-glint glint-three"/></div>;
}

export function SeasonalBar({season, lang, effects, setEffects, reduced}) {
  const russian = lang === 'ru';
  return <div className="season-bar"><div className="wrap season-bar-inner"><div className="season-bar-message"><Snowflake size={16} aria-hidden="true"/><span>{season.greeting || (russian ? `С наступающим ${season.year} годом!` : `Yangi ${season.year}-yil muborak bo‘lsin!`)}</span></div><button className="season-effect-button" type="button" aria-pressed={effects && !reduced} disabled={reduced} onClick={()=>setEffects(!effects)} aria-label={russian?'Анимация снега':'Bayram animatsiyasi'}>{effects&&!reduced?<Pause size={13}/>:<Play size={13}/>}<span>{reduced ? (russian?'Без анимации':'Animatsiya o‘chiq') : effects ? (russian?'Снег включён':'Qor yoqilgan') : (russian?'Снег выключен':'Qor o‘chiq')}</span></button></div></div>;
}

export function SeasonalGreeting({season,lang,t=v=>v}) {
  const russian = lang==='ru';
  return <section className="wrap seasonal-section" aria-label={russian?'Поздравление с Новым годом':'Yangi yil tabrigi'}><div className="seasonal-greeting" data-reveal="soft"><div className="seasonal-greeting-copy"><div className="eyebrow gold"><Sparkles size={16} aria-hidden="true"/>{russian?t('Yangi yil · Yangi uy')==='Yangi yil · Yangi uy'?'Новый год · Новый дом':t('Yangi yil · Yangi uy'):t('Yangi yil · Yangi uy')}</div><h2>{russian?t('Yangi yil — yangi orzular.')==='Yangi yil — yangi orzular.'?'Новый год — новые мечты.':t('Yangi yil — yangi orzular.'):t('Yangi yil — yangi orzular.')}</h2><p>{russian?t('Yangi yil oilangizga fayz, xonadoningizga qut-baraka olib kelsin.')==='Yangi yil oilangizga fayz, xonadoningizga qut-baraka olib kelsin.'?'Пусть новый год принесёт вашей семье тепло и уют.':t('Yangi yil oilangizga fayz, xonadoningizga qut-baraka olib kelsin.'):t('Yangi yil oilangizga fayz, xonadoningizga qut-baraka olib kelsin.')}</p><a href="#/xonadonlar" className="btn gold-btn">{russian?t('Yangi uyingizni tanlang')==='Yangi uyingizni tanlang'?'Выбрать квартиру':t('Yangi uyingizni tanlang'):t('Yangi uyingizni tanlang')} <ArrowUpRight size={17}/></a></div><div className="seasonal-year" aria-hidden="true"><div className="year-halo"/><div className="year-outline">{season.year}</div><div className="year-display">{season.year}</div><OrnamentCluster/></div></div></section>;
}
