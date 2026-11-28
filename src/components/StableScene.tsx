'use client';
import {Canvas,useFrame} from '@react-three/fiber';
import {Html,OrbitControls,ContactShadows,useGLTF,useAnimations} from '@react-three/drei';
import {Component,Suspense,useEffect,useMemo,useRef,useState,type ReactNode} from 'react';
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js';
import * as THREE from 'three';
import {Animal,status,statusLabel} from '@/lib/data';

// Each animal gets its own skeleton and materials, while geometry/textures are shared.
// A failed download or GLTF parse must not prevent the herd dashboard from opening.
class CowAssetBoundary extends Component<{fallback:ReactNode;children:ReactNode},{failed:boolean}>{
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true};}
 render(){return this.state.failed?this.props.fallback:this.props.children;}
}
function DetailedCow({compact,thermal,hover,resting}:{compact:boolean;thermal:boolean;hover:boolean;resting:boolean}){
 const url=compact?'/models/dairy-cow.glb':resting?'/models/dairy-cow-resting.glb':'/models/dairy-cow-stable.glb';
 const {scene,animations}=useGLTF(url);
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
  copy.position.set(-center.x,-bounds.min.y,-center.z);
  return {copy,scale,rotation:size.z>size.x?Math.PI/2:0};
 },[scene]);
 const {actions,names}=useAnimations(animations,root);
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
 return <group ref={root} rotation={[0,model.rotation,0]} scale={model.scale}><primitive object={model.copy}/></group>;
}
function Cow({animal,position,onSelect,compact=false,thermal=false}:{animal:Animal;position:[number,number,number];onSelect:(a:Animal)=>void;compact?:boolean;thermal?:boolean}){
 const root=useRef<THREE.Group>(null);const head=useRef<THREE.Group>(null);const [hover,setHover]=useState(false);
 const breed=animal.breed;const dark=breed==='Murrah';const cream=breed==='Jersey'||breed==='Sahiwal'||breed==='Gir';const coat=dark?'#303332':cream?(breed==='Gir'?'#b67f55':'#bc9270'):'#eeeae0';const markings=dark?'#44403c':cream?'#946544':'#363d3c';
 useFrame((st)=>{if(root.current)root.current.rotation.y=Math.sin(st.clock.elapsedTime*.22+position[0])*.025;if(head.current)head.current.rotation.z=Math.sin(st.clock.elapsedTime*.55+position[0])*.035;});
 const resting=!compact&&animal.type==='Cow'&&(/03$|07$/.test(animal.id));
 const risk=status(animal.score);const dot:Record<string,string>={low:'#42d69a',moderate:'#f0c668',high:'#f39350',critical:'#ed6b61',offline:'#88918c'};
 const fallback=<group>
   <mesh position={[0,1.09,0]} rotation={[0,0,Math.PI/2]} castShadow receiveShadow><capsuleGeometry args={[.47,1.18,7,14]}/><meshStandardMaterial color={thermal?'#df9e39':coat} roughness={.93} emissive={hover?'#416f4b':'#000000'} emissiveIntensity={hover?.14:0}/></mesh>
   {!cream&&!dark&&<><mesh position={[-.3,1.58,.3]} rotation={[0,0,.1]}><sphereGeometry args={[.26,10,10]}/><meshStandardMaterial color={markings}/></mesh><mesh position={[.23,1.47,-.38]}><sphereGeometry args={[.28,10,10]}/><meshStandardMaterial color={markings}/></mesh></>}
   {[[-.38,-.40],[.36,-.40],[-.38,.42],[.36,.42]].map(([x,z],i)=><group key={i} position={[x,.63,z]}><mesh castShadow><cylinderGeometry args={[.105,.083,.83,10]}/><meshStandardMaterial color={coat}/></mesh><mesh position={[0,-.41,.025]}><boxGeometry args={[.19,.16,.24]}/><meshStandardMaterial color={dark?'#181b1b':'#65574d'}/></mesh></group>)}
   <group ref={head} position={[.76,1.4,0]}><mesh castShadow><sphereGeometry args={[.34,16,12]}/><meshStandardMaterial color={coat} roughness={.9}/></mesh><mesh position={[.28,-.16,0]}><sphereGeometry args={[.26,14,10]}/><meshStandardMaterial color={dark?'#636265':'#d5a6a4'}/></mesh>{[-1,1].map((s)=><group key={s}><mesh position={[.06,.22,s*.3]} rotation={[0,s*.4,s*.25]}><sphereGeometry args={[.21,.095,.14,12,10]}/><meshStandardMaterial color={coat}/></mesh><mesh position={[.26,.03,s*.16]}><sphereGeometry args={[.027,8,8]}/><meshStandardMaterial color="#2c2823"/></mesh></group>)}<mesh position={[.11,.15,.41]} rotation={[0,.12,.3]}><boxGeometry args={[.13,.18,.035]}/><meshStandardMaterial color="#dda74a"/></mesh></group>
   <mesh position={[-.72,1.3,0]} rotation={[0,0,.6]}><cylinderGeometry args={[.035,.05,.65,8]}/><meshStandardMaterial color={coat}/></mesh>
   <mesh position={[.12,.72,0]}><sphereGeometry args={[.2,12,10]}/><meshStandardMaterial color="#d7a5a0"/></mesh>
 </group>;
 return <group position={position} ref={root} onPointerOver={e=>{e.stopPropagation();setHover(true);document.body.style.cursor='pointer';}} onPointerOut={()=>{setHover(false);document.body.style.cursor='auto';}} onClick={e=>{e.stopPropagation();onSelect(animal)}}>
 <group scale={compact?.85:1}>
 {animal.type==='Buffalo'?fallback:<CowAssetBoundary key={compact?'twin':resting?'resting':'stable'} fallback={fallback}><Suspense fallback={fallback}><DetailedCow compact={compact} thermal={thermal} hover={hover} resting={resting}/></Suspense></CowAssetBoundary>}
 </group>
  {!compact&&<Html center position={[0,resting?1.27:1.9,0]} distanceFactor={9} style={{pointerEvents:'none'}}><div className={`cow-label ${hover?'active':''}`}><span className="risk-dot" style={{background:dot[risk],width:8,height:8,borderRadius:'50%',display:'inline-block'}}/>{hover?<><b>{animal.name}</b><small>{animal.rfid} · {statusLabel[risk]}</small></>:animal.name}</div></Html>}
 </group>;
}
export function CowTwin({animal,onSelect,thermal=false}:{animal:Animal;onSelect:(a:Animal)=>void;thermal?:boolean}){return <Cow animal={animal} position={[0,-.5,0]} onSelect={onSelect} compact thermal={thermal}/>;}
function Stall({animals,onSelect}:{animals:Animal[];onSelect:(a:Animal)=>void}){
 const positions:[number,number,number][]=[[-3.5,0,3],[-1.2,0,3],[1.2,0,3],[3.5,0,3],[-3.5,0,-.3],[-1.2,0,-.3],[1.2,0,-.3],[3.5,0,-.3],[-3.5,0,-3],[-1.2,0,-3],[1.2,0,-3],[3.5,0,-3]];
 return <>
  <color attach="background" args={['#131b15']}/><fog attach="fog" args={['#182017',14,32]}/>
  <ambientLight intensity={.55}/><hemisphereLight args={['#fff0d9','#465343',1.1]}/>
  <directionalLight position={[-5,9,3]} intensity={2.4} color="#fff0d0" castShadow shadow-mapSize={[1024,1024]}/>
  <spotLight position={[0,8,-6]} angle={.6} intensity={20} penumbra={1} color="#ffcf87"/>
  <mesh rotation={[-Math.PI/2,0,0]} receiveShadow><planeGeometry args={[35,40]}/><meshStandardMaterial color="#4b4d39" roughness={1}/></mesh>
  <mesh position={[0,-.04,1.25]} rotation={[-Math.PI/2,0,0]} receiveShadow><planeGeometry args={[10,15]}/><meshStandardMaterial color="#79684a" roughness={1}/></mesh>
  {[-5,5].map(x=><group key={x}>{[-7,-3,1,5].map(z=><mesh key={z} position={[x,2.4,z]} castShadow><boxGeometry args={[.32,5,.32]}/><meshStandardMaterial color="#806f54"/></mesh>)}</group>)}
  {[-1,1].map(side=><mesh key={side} position={[side*2.65,5.43,0]} rotation={[0,0,-side*.22]} castShadow receiveShadow><boxGeometry args={[5.6,.19,18]}/><meshStandardMaterial color="#655e4d" roughness={.85}/></mesh>)}
  {[-7,-3,1,5].map(z=><group key={z}><mesh position={[0,4.6,z]} castShadow><boxGeometry args={[10,.18,.22]}/><meshStandardMaterial color="#7b6b51"/></mesh>{[-1,1].map(s=><mesh key={s} position={[s*2.5,5.35,z]} rotation={[0,0,-s*.22]}><boxGeometry args={[5.25,.19,.22]}/><meshStandardMaterial color="#9a8666"/></mesh>)}</group>)}
  {[-4.7,4.7].map(x=><mesh key={x} position={[x,.44,0]}><boxGeometry args={[.16,.9,16]}/><meshStandardMaterial color="#78735f"/></mesh>)}
  {[1.4,-1.7,-4.8].map(z=><group key={z}>{[-4.3,4.3].map(x=><mesh key={x} position={[x,.6,z]}><boxGeometry args={[1.2,.32,1.1]}/><meshStandardMaterial color="#7a765b"/></mesh>)}</group>)}
  {animals.slice(0,12).map((a,i)=><Cow key={a.id} animal={a} position={positions[i]} onSelect={onSelect}/>)}
  <ContactShadows position={[0,.002,0]} opacity={.35} blur={2.5} scale={26} far={8}/>
 </>;
}
function EntranceCamera({focus}:{focus:number}){
 useFrame(({camera,pointer})=>{
   const target=new THREE.Vector3(pointer.x*.35,4.3+pointer.y*.18,13-Math.min(1,Math.max(0,focus))*5);
   camera.position.lerp(target,.045);
   camera.lookAt(pointer.x*.12,1.1,0);
 });
 return null;
}
export default function StableScene({animals,onSelect,focus=0,cinematic=false}:{animals:Animal[];onSelect:(a:Animal)=>void;focus?:number;cinematic?:boolean}){
 return <Canvas shadows dpr={[1,1.7]} camera={{position:[0,4.6,13-focus*5],fov:47}} gl={{alpha:false,antialias:true}} fallback={<p>WebGL unavailable. Use the cattle list to select an animal.</p>}><Stall animals={animals} onSelect={onSelect}/>{cinematic&&<EntranceCamera focus={focus}/>}<OrbitControls enabled={!cinematic} enablePan={false} maxPolarAngle={Math.PI/2.2} minPolarAngle={.7} minDistance={4} maxDistance={17} target={[0,1,0]} enableDamping/></Canvas>;
}
export function TwinScene({animal,hotspot,onHotspot,thermal}:{animal:Animal;hotspot:string|null;onHotspot:(h:string)=>void;thermal:boolean}){
 const points:[string,[number,number,number],string][]=[['Ear',[.78,.67,.29],animal.ear==null?'Unavailable':`${animal.ear}°C`],['Udder',[-.37,-.16,.28],animal.udder==null?'Unavailable':`${animal.udder}°C`],['RFID',[.89,.72,.38],animal.rfid],['Milk',[-.48,-.34,.24],`${animal.milk} L`]];
 return <Canvas dpr={[1,1.75]} camera={{position:[2,1.6,4.7],fov:43}} gl={{antialias:true,alpha:true}}><ambientLight intensity={1.7}/><directionalLight position={[4,5,3]} intensity={2.5}/><gridHelper args={[8,16,'#52635b','#2d3f35']} position={[0,-1,0]}/><group scale={1.32}><CowTwin animal={animal} onSelect={()=>{}} thermal={thermal}/>{points.map(([name,pos,value])=><Html key={name} position={pos} center distanceFactor={7}><button className={`hotspot ${hotspot===name?'selected':''} ${value==='Unavailable'?'unavailable':''}`} title={`${name}: ${value}`} onClick={()=>onHotspot(name)}>{name==='Udder'?'U':name==='Ear'?'E':name==='Milk'?'M':'R'}</button></Html>)}</group><OrbitControls makeDefault enableDamping minDistance={2.2} maxDistance={9} target={[0,0,0]}/>{thermal&&<mesh scale={100}><sphereGeometry args={[1,8,8]}/><meshBasicMaterial side={THREE.BackSide} transparent opacity={0} color="#2645a2"/></mesh>}</Canvas>;
}