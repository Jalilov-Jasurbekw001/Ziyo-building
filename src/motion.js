import {useLayoutEffect, useEffect, useState} from 'react';
import gsap from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

gsap.registerPlugin(ScrollTrigger);
let activeLenis;
const reducedQuery = '(prefers-reduced-motion: reduce)';

export function useReducedMotion() {
  const [reduced,setReduced] = useState(()=>matchMedia(reducedQuery).matches);
  useEffect(()=>{const media=matchMedia(reducedQuery);const change=()=>setReduced(media.matches);media.addEventListener('change',change);return()=>media.removeEventListener('change',change);},[]);
  return reduced;
}
export function scrollToId(id) {
  const el=document.getElementById(id);
  if (!el) return;
  const header=document.querySelector('.header')?.offsetHeight||0;
  const subnav=document.querySelector('.project-subnav')?.offsetHeight||0;
  const offset=header+subnav+18;
  if(activeLenis) activeLenis.scrollTo(el,{offset:-offset,duration:1.15});
  else window.scrollTo({top:el.getBoundingClientRect().top+window.scrollY-offset,behavior:matchMedia(reducedQuery).matches?'instant':'smooth'});
}
export function scrollToTop(immediate=false) {
  if(activeLenis) activeLenis.scrollTo(0,{duration:1.15,immediate});
  else window.scrollTo({top:0,behavior:immediate||matchMedia(reducedQuery).matches?'instant':'smooth'});
}

/** Route-scoped motion. GSAP owns only animations within the current public page. */
export function useMotion(key, enabled=true, reduced=false, contentRevision=null) {
  useLayoutEffect(()=>{
    // The cloud app may render a loading/error screen until the CMS snapshot arrives.
    const root=document.querySelector('.public-site');
    if (!enabled || !root) return;
    const progress=root.querySelector('.scroll-progress');
    const header=root.querySelector('.header');
    const backTop=root.querySelector('.back-top');
    let frame=0;
    function paintScroll(){
      frame=0;
      const max=document.documentElement.scrollHeight-window.innerHeight;
      const y=window.scrollY;
      if(progress) progress.style.transform=`scaleX(${max>0?Math.min(1,Math.max(0,y/max)):0})`;
      header?.classList.toggle('has-scrolled',y>18);
      if(backTop) backTop.hidden=y<650;
    }
    function onScroll(){if(!frame)frame=requestAnimationFrame(paintScroll);}
    paintScroll();window.addEventListener('scroll',onScroll,{passive:true});window.addEventListener('resize',onScroll,{passive:true});
    if(reduced) return()=>{cancelAnimationFrame(frame);window.removeEventListener('scroll',onScroll);window.removeEventListener('resize',onScroll);};

    // The effective preference already honors the OS unless the visitor explicitly opts in.
    // Lerp handles both stepped mice and bursts of high-resolution touchpad input.
    const lenis=new Lenis({lerp:.085,smoothWheel:true,smoothKeyboard:true,allowNestedScroll:true,
      anchors:false,autoRaf:false,respectReducedMotion:false,stopInertiaOnNavigate:true});
    activeLenis=lenis;lenis.on('scroll',()=>{ScrollTrigger.update();onScroll();});
    const tick=()=>lenis.raf(performance.now());gsap.ticker.add(tick);
    const countElements=[];
    const ctx=gsap.context(()=>{
      const hero=root.querySelector('.hero');
      if(hero){
        const timeline=gsap.timeline({defaults:{ease:'power3.out'}});
        if(hero.querySelector('[data-hero-image]'))timeline.fromTo(hero.querySelectorAll('[data-hero-image]'),{scale:1.045},{scale:1,duration:1.05,clearProps:'transform'},0);
        timeline.fromTo(hero.querySelectorAll('[data-hero-reveal]:not(.offer-panel)'),{opacity:.25,y:18},{opacity:1,y:0,duration:.58,stagger:.06,clearProps:'opacity,transform'},.02);
        const offer=hero.querySelector('.offer-panel');
        if(offer)timeline.fromTo(offer,{opacity:.8,y:14},{opacity:1,y:0,duration:.75,clearProps:'opacity,transform'},.25);
        if(matchMedia('(min-width:900px) and (pointer:fine)').matches){
          const layer=hero.querySelector('[data-parallax]');
          if(layer)gsap.to(layer,{yPercent:7,ease:'none',scrollTrigger:{trigger:hero,start:'top top',end:'bottom top',scrub:1}});
        }
      } else {
        const first=root.querySelector('main > section .section-heading,main > section > .section-heading');
        if(first)gsap.fromTo(first,{opacity:.35,y:12},{opacity:1,y:0,duration:.48,ease:'power2.out',clearProps:'opacity,transform'});
      }
      for(const el of root.querySelectorAll('[data-reveal]')){
        if(el.getBoundingClientRect().top<innerHeight*.91)continue;
        const soft=el.dataset.reveal==='soft';
        gsap.fromTo(el,{opacity:0,y:soft?18:30},{opacity:1,y:0,duration:soft?.7:.78,ease:'power3.out',scrollTrigger:{trigger:el,start:'top 93%',once:true},clearProps:'opacity,transform'});
        const photo=el.querySelector('.project-image img, .promo-image img, .feature-image img');
        if(photo)gsap.fromTo(photo,{scale:1.07},{scale:1,duration:1.1,ease:'power2.out',scrollTrigger:{trigger:el,start:'top 93%',once:true},clearProps:'transform'});
      }
      for(const el of root.querySelectorAll('[data-count-up]')){
        const target=Number(el.dataset.countUp);
        if(!Number.isFinite(target)||target<=0)continue;
        countElements.push(el);
        const state={value:0};
        gsap.to(state,{value:target,duration:1.2,ease:'power2.out',scrollTrigger:{trigger:el,start:'top 93%',once:true},onUpdate:()=>{el.textContent=String(Math.round(state.value));},onComplete:()=>{el.textContent=String(target);}});
      }
    },root);
    // Refresh after images or web fonts arrive, without a separate loop per asset.
    let refreshFrame=0;
    const refresh=()=>{if(refreshFrame)return;refreshFrame=requestAnimationFrame(()=>{refreshFrame=0;lenis.resize();ScrollTrigger.refresh();onScroll();});};
    document.addEventListener('load',refresh,true);
    document.fonts?.ready.then(()=>{if(activeLenis===lenis)refresh()});
    window.addEventListener('resize',refresh,{passive:true});
    refresh();
    const pointer=matchMedia('(pointer:fine) and (hover:hover)').matches;
    const follow=e=>{const card=e.target.closest?.('[data-spotlight]');if(!card)return;const rect=card.getBoundingClientRect();card.style.setProperty('--spot-x',`${e.clientX-rect.left}px`);card.style.setProperty('--spot-y',`${e.clientY-rect.top}px`);};
    if(pointer)document.addEventListener('pointermove',follow,{passive:true});
    return()=>{
      ctx.revert();for(const el of countElements)el.textContent=el.dataset.countUp;gsap.ticker.remove(tick);lenis.destroy();
      if(activeLenis===lenis)activeLenis=null;
      cancelAnimationFrame(frame);cancelAnimationFrame(refreshFrame);
      document.removeEventListener('load',refresh,true);window.removeEventListener('resize',refresh);window.removeEventListener('scroll',onScroll);window.removeEventListener('resize',onScroll);document.removeEventListener('pointermove',follow);
    };
  },[key,enabled,reduced,contentRevision]);
}
