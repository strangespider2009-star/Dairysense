'use client';
import dynamic from 'next/dynamic';
import {useEffect,useRef,useState} from 'react';
import {ArrowRight,ArrowUpRight} from 'lucide-react';
import {useT} from '@/lib/i18n';
import {pointerPose,type PointerPose} from '@/lib/portrait-motion';

const PortraitCanvas=dynamic(()=>import('./CowPortraitCanvas'),{ssr:false,loading:()=> <div className="portrait-placeholder" aria-hidden="true"/>});
const neutral:PointerPose={x:0,y:0,active:false};

export default function CowPortraitLanding({onStable,onOverview}:{onStable:()=>void;onOverview:()=>void}){
 const t=useT();
 const pointer=useRef<PointerPose>(neutral);
 const stage=useRef<HTMLDivElement>(null);
 const [reducedMotion,setReducedMotion]=useState(true);
 useEffect(()=>{
  const media=window.matchMedia('(prefers-reduced-motion: reduce)');
  const sync=()=>setReducedMotion(media.matches);
  sync();media.addEventListener('change',sync);
  const reset=()=>{pointer.current=neutral;};
  window.addEventListener('blur',reset);
  return ()=>{media.removeEventListener('change',sync);window.removeEventListener('blur',reset);};
 },[]);
 return <section className="portrait-hero" aria-labelledby="portrait-heading"
  onPointerMove={e=>{
   if(e.pointerType==='touch'||reducedMotion||!stage.current){pointer.current=neutral;return;}
   pointer.current=pointerPose(e.clientX,e.clientY,stage.current.getBoundingClientRect());
  }}
  onPointerLeave={()=>{pointer.current=neutral;}}
  onPointerCancel={()=>{pointer.current=neutral;}}>
  <div className="portrait-copy">
   <h1 id="portrait-heading">{t('Healthier herds.')}<br/><span>{t('Smarter dairy.')}</span></h1>
   <div className="portrait-actions">
    <button type="button" className="primary-button" onClick={onStable}>{t('Enter the virtual stable')}<ArrowRight size={18}/></button>
    <button type="button" className="secondary-button" onClick={onOverview}>{t('Explore farm intelligence')}<ArrowUpRight size={18}/></button>
   </div>
  </div>
  <div className="portrait-stage" ref={stage} aria-label={t('Interactive 3D cow portrait')}>
   <div className="portrait-halo" aria-hidden="true"/>
   <div className="portrait-viewport">
    <PortraitCanvas pointer={pointer} reducedMotion={reducedMotion} loadingText={t('Loading cow portrait…')} unavailableText={t('3D cow portrait unavailable')}/>
   </div>
  </div>
 </section>;
}
