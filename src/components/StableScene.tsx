'use client';
import {Canvas,useFrame,useThree} from '@react-three/fiber';
import {Html,OrbitControls,ContactShadows,useGLTF,useAnimations,useContextBridge} from '@react-three/drei';
import {Component,Suspense,useEffect,useMemo,useRef,useState,type ReactNode} from 'react';
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js';
// Drei's GLTFLoader is from three-stdlib; use its matching KTX2Loader type.
import {KTX2Loader} from 'three-stdlib';
import * as THREE from 'three';
import {Animal,status,statusLabel} from '@/lib/data';
import {LanguageContext,useT} from '@/lib/i18n';
import IndianDairyShed from './IndianDairyShed';

// Each animal gets its own skeleton and materials, while geometry/textures are shared.
// A failed download or GLTF parse must not prevent the herd dashboard from opening.
class CowAssetBoundary extends Component<{fallback:ReactNode;children:ReactNode},{failed:boolean}>{
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true};}
 render(){return this.state.failed?this.props.fallback:this.props.children;}
}
const textureDecoders=new WeakMap<THREE.WebGLRenderer,KTX2Loader>();
function getTextureDecoder(gl:THREE.WebGLRenderer){
 let decoder=textureDecoders.get(gl);
 if(!decoder){decoder=new KTX2Loader().setTranscoderPath('/basis/').detectSupport(gl);textureDecoders.set(gl,decoder);}
 return decoder;
}
function DetailedCow({url,compact,thermal,hover,resting}:{url:string;compact:boolean;thermal:boolean;hover:boolean;resting:boolean}){
 const gl=useThree(state=>state.gl);
 const {scene,animations}=useGLTF(url,false,true,loader=>{loader.setKTX2Loader(getTextureDecoder(gl));});
 const root=useRef<THREE.Group>(null);
 const model=useMemo(()=>{
  const copy=clone(scene);
  copy.traverse(obj=>{
   if(obj instanceof THREE.Mesh){obj.castShadow=true;obj.receiveShadow=true;obj.material=Array.isArray(obj.material)?obj.material.map(m=>m.clone()):obj.material.clone();}
  });
  copy.updateMatrixWorld(true);
  const bounds=new THREE.Box3().setFromObject(copy);
  const size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
  const scale=1.95/Math.max(size.x,size.z,.01);
  return {copy,scale,offset:new THREE.Vector3(-center.x,-bounds.min.y,-center.z),rotation:size.z>size.x?Math.PI/2:0};
 },[scene]);
 const {actions,names}=useAnimations(animations,model.copy);
 useEffect(()=>{
  if(compact||resting)return;
  const name=names.find(n=>/idle|stand|breath/i.test(n))??names.find(n=>!/walk|run|trot|gallop/i.test(n));
  if(name){const action=actions[name];action?.reset().fadeIn(.25).play();return ()=>{action?.fadeOut(.2);};}
 },[actions,names,compact,resting]);
 useEffect(()=>{
  model.copy.traverse(obj=>{
   if(!(obj instanceof THREE.Mesh))return;
   const mats=Array.isArray(obj.material)?obj.material:[obj.material];
   for(const material of mats){
    if(material instanceof THREE.MeshStandardMaterial){
     if(!material.userData.originalColor)material.userData.originalColor=material.color.clone();
     material.color.copy(material.userData.originalColor as THREE.Color);
     if(thermal)material.color.set('#e6a344');
     material.emissive.set(hover?'#486e44':'#000000');material.emissiveIntensity=hover?.16:0;
    }
   }
  });
 },[model,thermal,hover]);
 useEffect(()=>()=>{model.copy.traverse(obj=>{if(obj instanceof THREE.Mesh){const mats=Array.isArray(obj.material)?obj.material:[obj.material];mats.forEach(m=>m.dispose());}})},[model]);
 return <group ref={root} rotation={[0,model.rotation,0]} scale={model.scale}><group position={model.offset}><primitive object={model.copy}/></group></group>;
}
function ModelStatus({animal,onSelect,loading=false,compact=false}:{animal:Animal;onSelect:(a:Animal)=>void;loading?:boolean;compact?:boolean}){
 const t=useT();
 return <Html center position={[0,compact?.72:.65,0]} distanceFactor={compact?4:9}><button type="button" className="model-placeholder" onClick={e=>{e.stopPropagation();onSelect(animal)}}><strong>{animal.name}</strong><small>{t(loading?'Loading textured 3D model…':'Textured 3D model unavailable')}</small></button></Html>;
}
function Cow({animal,position,onSelect,compact=false,thermal=false,facing=0}:{animal:Animal;position:[number,number,number];onSelect:(a:Animal)=>void;compact?:boolean;thermal?:boolean;facing?:number}){
 const t=useT();const root=useRef<THREE.Group>(null);const [hover,setHover]=useState(false);
 useFrame((st)=>{if(root.current&&!compact)root.current.rotation.y=facing+Math.sin(st.clock.elapsedTime*.22+position[0])*.015;});
 useEffect(()=>()=>{document.body.style.cursor='auto';},[]);
 const resting=!compact&&animal.type==='Cow'&&(/03$|07$/.test(animal.id));
 const risk=status(animal.score);const dot:Record<string,string>={low:'#42d69a',moderate:'#f0c668',high:'#f39350',critical:'#ed6b61',offline:'#88918c'};
 const loading=<ModelStatus animal={animal} onSelect={onSelect} loading compact={compact}/>;
 const unavailable=<ModelStatus animal={animal} onSelect={onSelect} compact={compact}/>;
 const primary=compact?'/models/dairy-cow.glb':resting?'/models/dairy-cow-resting.glb':'/models/dairy-cow-stable.glb';
 const props={compact,thermal,hover};
 const alternate=<CowAssetBoundary fallback={unavailable}><Suspense fallback={loading}><DetailedCow {...props} resting={false} url="/models/dairy-cow-alternate.glb"/></Suspense></CowAssetBoundary>;
 return <group position={position} rotation={[0,facing,0]} ref={root} onPointerOver={e=>{e.stopPropagation();setHover(true);if(!compact)document.body.style.cursor='pointer';}} onPointerOut={()=>{setHover(false);document.body.style.cursor='auto';}} onClick={e=>{e.stopPropagation();onSelect(animal)}}>
 <group scale={compact?.85:1}>
 <CowAssetBoundary key={primary} fallback={alternate}><Suspense fallback={loading}><DetailedCow {...props} resting={resting} url={primary}/></Suspense></CowAssetBoundary>
 </group>
 {!compact&&<Html center position={[0,resting?1.27:1.9,0]} distanceFactor={9} style={{pointerEvents:'none'}}><div className={`cow-label ${hover?'active':''}`}><span className="risk-dot" style={{background:dot[risk],width:8,height:8,borderRadius:'50%',display:'inline-block'}}/>{hover?<><b>{animal.name}</b><small>{animal.rfid} · {t(statusLabel[risk])}</small>{animal.type==='Buffalo'&&<small>{t('Generic cow visualization')}</small>}</>:animal.name}</div></Html>}
 </group>;
}
export function CowTwin({animal,onSelect,thermal=false}:{animal:Animal;onSelect:(a:Animal)=>void;thermal?:boolean}){return <Cow animal={animal} position={[0,-.5,0]} onSelect={onSelect} compact thermal={thermal}/>;}
function Stall({animals,onSelect}:{animals:Animal[];onSelect:(a:Animal)=>void}){
 // Two open rows of cattle with a clear central service aisle and feed on the outside.
 const positions:[number,number,number][]=[[-3.18,0,5.6],[3.18,0,5.6],[-3.18,0,3.32],[3.18,0,3.32],[-3.18,0,1.04],[3.18,0,1.04],[-3.18,0,-1.24],[3.18,0,-1.24],[-3.18,0,-3.52],[3.18,0,-3.52],[-3.18,0,-5.8],[3.18,0,-5.8]];
 return <>
  <IndianDairyShed/>
  {animals.slice(0,positions.length).map((animal,i)=><Cow key={animal.id} animal={animal} position={positions[i]} facing={(i%2===0?Math.PI:0)+(i%3-1)*.09} onSelect={onSelect}/>)}
  <ContactShadows position={[0,.01,0]} opacity={.34} blur={2} scale={16} far={3} resolution={512}/>
 </>;
}
function EntranceCamera({focus}:{focus:number}){
 useFrame(({camera,pointer})=>{
   const aspect=camera instanceof THREE.PerspectiveCamera?camera.aspect:1.5;
   const distance=14.2-Math.min(1,Math.max(0,focus))*2.2+Math.max(0,1.25-aspect)*4.8;
   const target=new THREE.Vector3(.5+pointer.x*.55,3.05+pointer.y*.22,distance);
   camera.position.lerp(target,.045);
   camera.lookAt(pointer.x*.18,1.35,-.7);
 });
 return null;
}
export default function StableScene({animals,onSelect,focus=0,cinematic=false}:{animals:Animal[];onSelect:(a:Animal)=>void;focus?:number;cinematic?:boolean}){
 const ContextBridge=useContextBridge(LanguageContext);const t=useT();
 return <Canvas shadows dpr={[1,2]} camera={{position:[.5,3.3,14.2-focus*2.2],fov:53,near:.1,far:100}} gl={{alpha:false,antialias:true,powerPreference:'high-performance'}} fallback={<p>{t('WebGL unavailable. Use the cattle list to select an animal.')}</p>}><ContextBridge><Stall animals={animals} onSelect={onSelect}/>{cinematic&&<EntranceCamera focus={focus}/>}<OrbitControls enabled={!cinematic} enablePan={false} maxPolarAngle={Math.PI/2} minPolarAngle={1.25} minDistance={5} maxDistance={22} target={[0,1.35,-.7]} enableDamping/></ContextBridge></Canvas>;
}
export function TwinScene({animal,hotspot,onHotspot,thermal}:{animal:Animal;hotspot:string|null;onHotspot:(h:string)=>void;thermal:boolean}){
 const ContextBridge=useContextBridge(LanguageContext);const t=useT();
 const points:[string,[number,number,number],string][]=[['Ear',[.78,.67,.29],animal.ear==null?'Unavailable':`${animal.ear}°C`],['Udder',[-.37,-.16,.28],animal.udder==null?'Unavailable':`${animal.udder}°C`],['RFID',[.89,.72,.38],animal.rfid],['Milk',[-.48,-.34,.24],`${animal.milk} L`]];
 return <Canvas dpr={[1,2]} camera={{position:[2,1.6,4.7],fov:43}} gl={{antialias:true,alpha:true}}><ContextBridge><ambientLight intensity={1.7}/><directionalLight position={[4,5,3]} intensity={2.5}/><gridHelper args={[8,16,'#52635b','#2d3f35']} position={[0,-1,0]}/><group scale={1.32}><CowTwin animal={animal} onSelect={()=>{}} thermal={thermal}/>{points.map(([name,pos,value])=><Html key={name} position={pos} center distanceFactor={7}><button className={`hotspot ${hotspot===name?'selected':''} ${value==='Unavailable'?'unavailable':''}`} title={`${t(name)}: ${t(value)}`} aria-label={`${t(name)}: ${t(value)}`} onClick={()=>onHotspot(name)}>{t(name==='Udder'?'U':name==='Ear'?'E':name==='Milk'?'M':'R')}</button></Html>)}</group><OrbitControls makeDefault enableDamping minDistance={2.2} maxDistance={9} target={[0,0,0]}/>{thermal&&<mesh scale={100}><sphereGeometry args={[1,8,8]}/><meshBasicMaterial side={THREE.BackSide} transparent opacity={0} color="#2645a2"/></mesh>}</ContextBridge></Canvas>;
}