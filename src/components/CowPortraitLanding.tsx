'use client';
import {useEffect,useRef} from 'react';
import {ArrowRight,ArrowUpRight} from 'lucide-react';
import {useT} from '@/lib/i18n';
import {pointerPose} from '@/lib/portrait-motion';
import CartoonCowFace from './CartoonCowFace';

export default function CowPortraitLanding({onStable,onOverview}:{onStable:()=>void;onOverview:()=>void}){
 const t=useT();
 const stage=useRef<HTMLDivElement>(null);
 const reducedMotion=useRef(true);
 const reset=()=>{
  const node=stage.current;
  if(!node)return;
  for(const key of ['--cow-x','--cow-y','--cow-tilt','--cow-eye-x','--cow-eye-y'])node.style.removeProperty(key);
 };
 useEffect(()=>{
  const media=window.matchMedia('(prefers-reduced-motion: reduce)');
  const sync=()=>{reducedMotion.current=media.matches;reset();};
  sync();media.addEventListener('change',sync);
  window.addEventListener('blur',reset);
  return ()=>{media.removeEventListener('change',sync);window.removeEventListener('blur',reset);};
 },[]);
 return <section className="portrait-hero cartoon-landing" aria-labelledby="portrait-heading"
  onPointerMove={e=>{
   const node=stage.current;
   if(e.pointerType==='touch'||reducedMotion.current||!node){reset();return;}
   const p=pointerPose(e.clientX,e.clientY,e.currentTarget.getBoundingClientRect());
   node.style.setProperty('--cow-x',p.x*9+'px');
   node.style.setProperty('--cow-y',-p.y*5+'px');
   node.style.setProperty('--cow-tilt',p.x*2.2+'deg');
   node.style.setProperty('--cow-eye-x',p.x*7+'px');
   node.style.setProperty('--cow-eye-y',-p.y*7+'px');
  }} onPointerLeave={reset} onPointerCancel={reset}>
  <div className="portrait-copy">
   <h1 id="portrait-heading">{t('Healthier herds.')}<br/><span>{t('Smarter dairy.')}</span></h1>
   <div className="portrait-actions">
    <button type="button" className="primary-button" onClick={onStable}>{t('Enter the virtual stable')}<ArrowRight size={18}/></button>
    <button type="button" className="secondary-button" onClick={onOverview}>{t('Explore farm intelligence')}<ArrowUpRight size={18}/></button>
   </div>
  </div>
  <div className="portrait-stage" ref={stage}>
   <div className="portrait-halo" aria-hidden="true"/>
   <div className="portrait-viewport"><CartoonCowFace label={t('Cartoon cow face with a demonstration RFID barcode tag')}/></div>
  </div>
 </section>;
}
