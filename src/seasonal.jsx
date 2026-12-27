import React, {useEffect, useRef, useState} from 'react';
import {Snowflake, Sparkles, ArrowUpRight, Pause, Play, Waves} from 'lucide-react';

// Hero-only snowfall; stop rendering when the hero leaves the viewport.
export function SnowCanvas({reduced = false}) {
  const ref=useRef(null);
  const [fallback,setFallback]=useState(false);
  useEffect(()=>{
    const canvas=ref.current;
    if(!canvas)return;
    const ctx=canvas.getContext('2d');
    if(!ctx){setFallback(true);return;}
    let width=0,height=0,particles=[],frame=0,last=0,disposed=false,contextLost=false,visible=true;
    // Keep snow at 30 FPS so scroll and interactions retain the main 60 FPS budget.
    const frameInterval=1000/30;
    const create=(initial=false)=>{
      const crystal=Math.random()<.28;
      return {x:Math.random()*width,y:initial?Math.random()*height:-14,
        r:crystal?3.8+Math.random()*2.1:1.65+Math.random()*2.1,
        speed:24+Math.random()*43,drift:-13+Math.random()*26,
        phase:Math.random()*Math.PI*2,alpha:.72+Math.random()*.26,
        crystal,gold:!crystal&&Math.random()<.08};
    };
    function paint(){
      if(contextLost)return;
      ctx.clearRect(0,0,width,height);
      ctx.lineCap='round';
      for(const p of particles){
        ctx.globalAlpha=p.alpha;
        ctx.beginPath();
        if(p.crystal){
          for(let i=0;i<3;i++){
            const a=p.phase+i*Math.PI/3,dx=Math.cos(a)*p.r,dy=Math.sin(a)*p.r;
            ctx.moveTo(p.x-dx,p.y-dy);ctx.lineTo(p.x+dx,p.y+dy);
          }
          // A soft dark outline keeps white flakes legible on cream backgrounds.
          ctx.strokeStyle='rgba(13,55,50,.48)';ctx.lineWidth=2.8;ctx.stroke();
          ctx.strokeStyle='#fff';ctx.lineWidth=1.35;ctx.stroke();
        }else{
          ctx.arc(p.x,p.y,p.r,0,Math.PI*2);
          ctx.strokeStyle='rgba(13,55,50,.38)';ctx.lineWidth=1.15;ctx.stroke();
          ctx.fillStyle=p.gold?'#f2d49a':'#fff';ctx.fill();
        }
      }
      ctx.globalAlpha=1;
    }
    function resize(){
      if(disposed||contextLost)return;
      const rect=canvas.getBoundingClientRect();
      if(rect.width<1||rect.height<1)return;
      const oldW=width,oldH=height;
      width=rect.width;height=rect.height;
      // Limit backing-store pixels on high-DPI/large screens and avoid large GPU allocations.
      const ratio=Math.min(devicePixelRatio||1,1.5,Math.sqrt(1600000/(width*height)));
      canvas.width=Math.max(1,Math.round(width*ratio));canvas.height=Math.max(1,Math.round(height*ratio));
      ctx.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
      const max=width<650?64:146;
      const count=Math.max(width<650?38:78,Math.min(max,Math.round(width*height/10500)));
      if(oldW&&oldH)for(const p of particles){p.x*=width/oldW;p.y*=height/oldH;}
      particles.length=Math.min(particles.length,count);
      while(particles.length<count)particles.push(create(true));
      paint();
    }
    function stop(){if(frame)cancelAnimationFrame(frame);frame=0;last=0;}
    function playing(){return !disposed&&!contextLost&&visible&&!reduced&&document.visibilityState!=='hidden';}
    function draw(time){
      frame=0;
      if(!playing())return;
      if(last&&time-last<frameInterval-2){frame=requestAnimationFrame(draw);return;}
      const dt=Math.min((time-(last||time))/1000,.10);last=time;
      for(let i=0;i<particles.length;i++){
        const p=particles[i];
        p.y+=p.speed*dt;p.x+=(p.drift+Math.sin(time*.0008+p.phase)*12)*dt;
        if(p.y>height+14||p.x<-16||p.x>width+16)particles[i]=create();
      }
      paint();
      frame=requestAnimationFrame(draw);
    }
    function sync(){
      if(playing()){if(!frame){last=0;frame=requestAnimationFrame(draw);}}
      else{stop();if(reduced&&width&&height)paint();}
    }
    function lost(e){e.preventDefault();contextLost=true;stop();setFallback(true);}
    function restored(){contextLost=false;resize();setFallback(false);sync();}
    const ro=typeof ResizeObserver!=='undefined'?new ResizeObserver(resize):null;ro?.observe(canvas);
    const io=typeof IntersectionObserver!=='undefined'?new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}):null;io?.observe(canvas);
    resize();sync();
    window.addEventListener('resize',resize,{passive:true});
    document.addEventListener('visibilitychange',sync);
    canvas.addEventListener('contextlost',lost);canvas.addEventListener('contextrestored',restored);
    return()=>{disposed=true;stop();ro?.disconnect();io?.disconnect();window.removeEventListener('resize',resize);
      document.removeEventListener('visibilitychange',sync);canvas.removeEventListener('contextlost',lost);
      canvas.removeEventListener('contextrestored',restored);};
  },[reduced]);
  return <><canvas ref={ref} className="season-snow" aria-hidden="true"/>{fallback&&<div className={'season-snow-fallback'+(reduced?' is-static':'')} aria-hidden="true">{Array.from({length:32},(_,i)=><i key={i} style={{left:`${(i*37)%100}%`,fontSize:`${9+i%5*3}px`,animationDelay:`-${i*1.17}s`,animationDuration:`${12+i%8}s`,top:`${(i*23)%100}%`}}>❄</i>)}</div>}</>;
}

export function OrnamentCluster({hero=false}) {
  const ref=useRef(null);
  useEffect(()=>{
    if(!hero||!ref.current)return;
    const node=ref.current;
    let visible=true;
    const sync=()=>{node.dataset.paused=String(!visible||document.visibilityState==='hidden')};
    const observer=typeof IntersectionObserver!=='undefined'?new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}):null;
    observer?.observe(node.closest('.cinematic-hero')||node);
    document.addEventListener('visibilitychange',sync);sync();
    return()=>{observer?.disconnect();document.removeEventListener('visibilitychange',sync)};
  },[hero]);
  if(hero)return <div ref={ref} className="festive-ornaments hero-ornaments" aria-hidden="true">
    <span className="ornament-light-string">{Array.from({length:7},(_,i)=><span key={i} className="ornament-light"/>)}</span>
    {['one','two','three'].map(name=><i key={name} className={'ornament ornament-'+name}>
      <span className="ornament-halo"/>
      <span className="ornament-cap"/>
      <span className="ornament-sphere">
        <span className="ornament-band"/><Snowflake className="ornament-crystal" strokeWidth={1.25}/>
        <span className="ornament-reflection"/><span className="ornament-spark"/>
      </span>
    </i>)}
    {Array.from({length:5},(_,i)=><span key={i} className={'ornament-star ornament-star-'+(i+1)}/>)}
  </div>;
  return <div className="festive-ornaments" aria-hidden="true"><i className="ornament ornament-one"/><i className="ornament ornament-two"/><i className="ornament ornament-three"/><i className="gold-glint glint-one"/><i className="gold-glint glint-two"/><i className="gold-glint glint-three"/></div>;
}

export function SeasonalBar({season,lang,effects,setEffects,reduced,systemReduced,motionOverride,setMotionOverride}) {
  const russian=lang==='ru';
  const motionLabel=motionOverride?(russian?'Вернуть системные настройки':'Tizim sozlamasiga qaytish'):(russian?'Включить плавную прокрутку и анимацию':'Silliq scroll va animatsiyani yoqish');
  return <div className={'season-bar'+(systemReduced?' has-motion-choice':'')}><div className="wrap season-bar-inner">
    {season.active&&<div className="season-bar-message"><Snowflake size={16} aria-hidden="true"/><span>{season.greeting||(russian?`С наступающим ${season.year} годом!`:`Yangi ${season.year}-yil muborak bo‘lsin!`)}</span></div>}
    <div className="season-controls">
      {systemReduced&&<button type="button" className="motion-choice-button" aria-pressed={motionOverride} aria-label={motionLabel} title={motionLabel} onClick={()=>setMotionOverride(!motionOverride)}><Waves size={14}/><span>{motionOverride?(russian?'Анимация: вкл.':'Animatsiya yoqilgan'):(russian?'Включить анимацию':'Animatsiyalarni yoqish')}</span></button>}
      {season.active&&<button className="season-effect-button" type="button" aria-pressed={effects} onClick={()=>setEffects(!effects)} aria-label={russian?'Анимация снега':'Bayram animatsiyasi'}>{effects?<Pause size={13}/>:<Play size={13}/>}<span>{effects?(reduced?(russian?'Снег без движения':'Qor (statik)'):(russian?'Снег включён':'Qor yoqilgan')):(russian?'Снег выключен':'Qor o‘chiq')}</span></button>}
    </div>
  </div></div>;
}

export function SeasonalGreeting({season,lang,t=v=>v}) {
  const russian = lang==='ru';
  return <section className="wrap seasonal-section" aria-label={russian?'Поздравление с Новым годом':'Yangi yil tabrigi'}><div className="seasonal-greeting" data-reveal="soft"><div className="seasonal-greeting-copy"><div className="eyebrow gold"><Sparkles size={16} aria-hidden="true"/>{russian?t('Yangi yil · Yangi uy')==='Yangi yil · Yangi uy'?'Новый год · Новый дом':t('Yangi yil · Yangi uy'):t('Yangi yil · Yangi uy')}</div><h2>{russian?t('Yangi yil — yangi orzular.')==='Yangi yil — yangi orzular.'?'Новый год — новые мечты.':t('Yangi yil — yangi orzular.'):t('Yangi yil — yangi orzular.')}</h2><p>{russian?t('Yangi yil oilangizga fayz, xonadoningizga qut-baraka olib kelsin.')==='Yangi yil oilangizga fayz, xonadoningizga qut-baraka olib kelsin.'?'Пусть новый год принесёт вашей семье тепло и уют.':t('Yangi yil oilangizga fayz, xonadoningizga qut-baraka olib kelsin.'):t('Yangi yil oilangizga fayz, xonadoningizga qut-baraka olib kelsin.')}</p><a href="#/xonadonlar" className="btn gold-btn">{russian?t('Yangi uyingizni tanlang')==='Yangi uyingizni tanlang'?'Выбрать квартиру':t('Yangi uyingizni tanlang'):t('Yangi uyingizni tanlang')} <ArrowUpRight size={17}/></a></div><div className="seasonal-year" aria-hidden="true"><div className="year-halo"/><div className="year-outline">{season.year}</div><div className="year-display">{season.year}</div><OrnamentCluster/></div></div></section>;
}
