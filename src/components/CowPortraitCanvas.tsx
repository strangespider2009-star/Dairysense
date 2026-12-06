'use client';
import {Component,Suspense,useState,type ReactNode,type RefObject} from 'react';
import {Canvas} from '@react-three/fiber';
import {Html} from '@react-three/drei';
import * as THREE from 'three';
import CowPortraitModel from './CowPortraitModel';
import type {PointerPose} from '@/lib/portrait-motion';

class PortraitBoundary extends Component<{children:ReactNode;fallback:ReactNode;onFailure:()=>void},{failed:boolean}>{
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true};}
 componentDidCatch(){this.props.onFailure();}
 render(){return this.state.failed?this.props.fallback:this.props.children;}
}

const sources=['/models/dairy-cow.glb','/models/dairy-cow-alternate.glb','/models/dairy-cow-stable.glb'];
export default function CowPortraitCanvas({pointer,reducedMotion,loadingText,unavailableText}:{pointer:RefObject<PointerPose>;reducedMotion:boolean;loadingText:string;unavailableText:string}){
 const [attempt,setAttempt]=useState(0);
 const unavailable=<div className="portrait-placeholder" role="status">{unavailableText}</div>;
 if(attempt>=sources.length)return unavailable;
 return <PortraitBoundary key={attempt} fallback={unavailable} onFailure={()=>setAttempt(i=>i+1)}>
  <Canvas
   dpr={[1,2]}
   gl={{alpha:true,antialias:true,powerPreference:'high-performance',toneMapping:THREE.ACESFilmicToneMapping,toneMappingExposure:1.0}}
   camera={{position:[0,1,4],fov:36,near:.01,far:100}}
   fallback={unavailable}
  >
   <ambientLight intensity={.20}/>
   <hemisphereLight args={['#fffaf6','#b7b3a5',.75]}/>
   <Suspense fallback={<Html center><span className="portrait-loading" role="status">{loadingText}</span></Html>}>
    <CowPortraitModel url={sources[attempt]} pointer={pointer} reducedMotion={reducedMotion}/>
   </Suspense>
  </Canvas>
 </PortraitBoundary>;
}
