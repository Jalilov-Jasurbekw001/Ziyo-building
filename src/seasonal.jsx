import React, {useEffect, useRef} from 'react';
import {Snowflake, Sparkles, ArrowUpRight, Pause, Play} from 'lucide-react';

// Canvas snow remains visible on the hero. Reduced-motion users see static flakes.
export function SnowCanvas({enabled = true}) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !enabled) return;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let width=0,height=0,particles=[],frame=0,last=0,visible=true,disposed=false;
    const create=(initial=false)=>{
      const crystal=Math.random()<.18;
      return {x:Math.random()*width,y:initial?Math.random()*height:-12,
        r:crystal?3.2+Math.random()*2.4:1.15+Math.random()*2.1,
        speed:18+Math.random()*35,drift:-12+Math.random()*24,
        phase:Math.random()*Math.PI*2,alpha:.58+Math.random()*.36,
        crystal,gold:Math.random()<.08};
    };
    function paint(){
      ctx.clearRect(0,0,width,height);
      for(const p of particles){
        ctx.fillStyle=ctx.strokeStyle=p.gold?`rgba(246,216,154,${p.alpha})`:`rgba(255,255,255,${p.alpha})`;
        ctx.beginPath();
        if(p.crystal){
          ctx.lineWidth=1.15;ctx.lineCap='round';
          for(let i=0;i<3;i++){
            const angle=p.phase+i*Math.PI/3,dx=Math.cos(angle)*p.r,dy=Math.sin(angle)*p.r;
            ctx.moveTo(p.x-dx,p.y-dy);ctx.lineTo(p.x+dx,p.y+dy);
          }
          ctx.stroke();
        }else{
          ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();
        }
      }
    }
    function resize(){
      if(disposed)return;
      const rect=canvas.getBoundingClientRect();
      if(rect.width<1||rect.height<1)return;
      width=rect.width;height=rect.height;
      const ratio=Math.min(devicePixelRatio||1,1.75);
      canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
      ctx.setTransform(ratio,0,0,ratio,0,0);
      const count=Math.max(width<650?40:78,Math.min(width<650?70:140,Math.round(width*height/8500)));
      particles=Array.from({length:count},()=>create(true));
      paint(); // Display flakes immediately, even if the next animation frame is delayed.
    }
    function stop(){if(frame)cancelAnimationFrame(frame);frame=0;last=0;}
    function playing(){return !disposed&&visible&&document.visibilityState!=='hidden'&&!motion.matches;}
    function draw(time){
      frame=0;
      if(!playing())return;
      if(!last||time-last>=32){
        const dt=Math.min((time-(last||time))/1000,.08);last=time;
        for(let i=0;i<particles.length;i++){
          const p=particles[i];
          p.y+=p.speed*dt;p.x+=(p.drift+Math.sin(time*.0008+p.phase)*12)*dt;
          if(p.y>height+12||p.x<-16||p.x>width+16)particles[i]=create();
        }
        paint();
      }
      frame=requestAnimationFrame(draw);
    }
    function sync(){
      if(playing()){if(!frame){last=0;frame=requestAnimationFrame(draw);}}
      else{stop();if(motion.matches&&width&&height)paint();}
    }
    const ro=typeof ResizeObserver!=='undefined'?new ResizeObserver(resize):null;ro?.observe(canvas);
    const io=typeof IntersectionObserver!=='undefined'?new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();}):null;io?.observe(canvas);
    resize();sync();
    window.addEventListener('resize',resize,{passive:true});
    document.addEventListener('visibilitychange',sync);
    motion.addEventListener('change',sync);
    return()=>{disposed=true;stop();ctx.clearRect(0,0,width,height);ro?.disconnect();io?.disconnect();window.removeEventListener('resize',resize);document.removeEventListener('visibilitychange',sync);motion.removeEventListener('change',sync);};
  },[enabled]);
  return <canvas ref={ref} className="season-snow" aria-hidden="true"/>;
}

export function OrnamentCluster() {
  return <div className="festive-ornaments" aria-hidden="true"><i className="ornament ornament-one"/><i className="ornament ornament-two"/><i className="ornament ornament-three"/><i className="gold-glint glint-one"/><i className="gold-glint glint-two"/><i className="gold-glint glint-three"/></div>;
}

export function SeasonalBar({season, lang, effects, setEffects, reduced}) {
  const russian = lang === 'ru';
  return <div className="season-bar"><div className="wrap season-bar-inner"><div className="season-bar-message"><Snowflake size={16} aria-hidden="true"/><span>{season.greeting || (russian ? `С наступающим ${season.year} годом!` : `Yangi ${season.year}-yil muborak bo‘lsin!`)}</span></div><button className="season-effect-button" type="button" aria-pressed={effects} onClick={()=>setEffects(!effects)} aria-label={russian?'Анимация снега':'Bayram animatsiyasi'}>{effects?<Pause size={13}/>:<Play size={13}/>}<span>{effects ? (reduced?(russian?'Снег без движения':'Qor (statik)'):(russian?'Снег включён':'Qor yoqilgan')) : (russian?'Снег выключен':'Qor o‘chiq')}</span></button></div></div>;
}

export function SeasonalGreeting({season,lang,t=v=>v}) {
  const russian = lang==='ru';
  return <section className="wrap seasonal-section" aria-label={russian?'Поздравление с Новым годом':'Yangi yil tabrigi'}><div className="seasonal-greeting" data-reveal="soft"><div className="seasonal-greeting-copy"><div className="eyebrow gold"><Sparkles size={16} aria-hidden="true"/>{russian?t('Yangi yil · Yangi uy')==='Yangi yil · Yangi uy'?'Новый год · Новый дом':t('Yangi yil · Yangi uy'):t('Yangi yil · Yangi uy')}</div><h2>{russian?t('Yangi yil — yangi orzular.')==='Yangi yil — yangi orzular.'?'Новый год — новые мечты.':t('Yangi yil — yangi orzular.'):t('Yangi yil — yangi orzular.')}</h2><p>{russian?t('Yangi yil oilangizga fayz, xonadoningizga qut-baraka olib kelsin.')==='Yangi yil oilangizga fayz, xonadoningizga qut-baraka olib kelsin.'?'Пусть новый год принесёт вашей семье тепло и уют.':t('Yangi yil oilangizga fayz, xonadoningizga qut-baraka olib kelsin.'):t('Yangi yil oilangizga fayz, xonadoningizga qut-baraka olib kelsin.')}</p><a href="#/xonadonlar" className="btn gold-btn">{russian?t('Yangi uyingizni tanlang')==='Yangi uyingizni tanlang'?'Выбрать квартиру':t('Yangi uyingizni tanlang'):t('Yangi uyingizni tanlang')} <ArrowUpRight size={17}/></a></div><div className="seasonal-year" aria-hidden="true"><div className="year-halo"/><div className="year-outline">{season.year}</div><div className="year-display">{season.year}</div><OrnamentCluster/></div></div></section>;
}
