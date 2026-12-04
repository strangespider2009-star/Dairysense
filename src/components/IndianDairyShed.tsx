'use client';
import {useEffect,useMemo,useRef} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import * as THREE from 'three';

type Vec=[number,number,number];
type Part={p:Vec;s:Vec;r?:Vec;color?:string};
const random=(seed:number)=>{let n=seed>>>0;return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};};
type Surface='concrete'|'brick'|'steel'|'earth'|'straw';
function surface(kind:Surface,anisotropy:number){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
 const ctx=canvas.getContext('2d')!;const rand=random(42+kind.length);
 const base:Record<Surface,string>={concrete:'#aaa393',brick:'#a16c4d',steel:'#9ca5a5',earth:'#aa9065',straw:'#aa984e'};
 ctx.fillStyle=base[kind];ctx.fillRect(0,0,512,512);
 if(kind==='brick'){
  ctx.fillStyle='#c1af91';ctx.fillRect(0,0,512,512);
  for(let y=0;y<8;y++)for(let x=-1;x<5;x++){
   const v=Math.floor(19*rand());ctx.fillStyle=`rgb(${141+v},${77+v},${51+v})`;
   ctx.fillRect(x*128+(y%2)*64+2,y*64+2,124,60);
  }
 }
 for(let i=0;i<22000;i++){
  const bright=rand()>.5;ctx.fillStyle=bright?'rgba(255,255,255,.055)':'rgba(30,24,18,.07)';
  const s=kind==='earth'?1+rand()*3:1+rand()*1.5;ctx.fillRect(rand()*512,rand()*512,s,s);
 }
 if(kind==='concrete'||kind==='earth'){
  for(let i=0;i<80;i++){const x=rand()*512,y=rand()*512,r=12+rand()*55;const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(65,48,28,.12)');g.addColorStop(1,'rgba(65,48,28,0)');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);}
 }
 if(kind==='steel'){
  for(let i=0;i<100;i++){ctx.fillStyle=rand()>.5?'rgba(255,255,255,.04)':'rgba(72,48,25,.06)';ctx.fillRect(rand()*512,0,1+rand()*2,512);}
 }
 if(kind==='straw'){
  for(let i=0;i<1300;i++){const x=rand()*512,y=rand()*512;ctx.strokeStyle=['#c5b16c','#8b793e','#d3bd77','#6f7640'][Math.floor(rand()*4)];ctx.lineWidth=1+rand()*2;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+(rand()-.5)*55,y+(rand()-.5)*50);ctx.stroke();}
 }
 const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;map.anisotropy=anisotropy;
 return map;
}
function tiled(base:THREE.Texture,x:number,y:number){const t=base.clone();t.repeat.set(x,y);t.needsUpdate=true;return t;}
function Box({p,s,r=[0,0,0],material,cast=true}:{p:Vec;s:Vec;r?:Vec;material:THREE.Material;cast?:boolean}){
 return <mesh position={p} rotation={r} castShadow={cast} receiveShadow><boxGeometry args={s}/><primitive object={material} attach="material"/></mesh>;
}
function Batch({parts,material,cast=true}:{parts:Part[];material:THREE.Material;cast?:boolean}){
 const ref=useRef<THREE.InstancedMesh>(null);
 useEffect(()=>{const mesh=ref.current;if(!mesh)return;const obj=new THREE.Object3D();parts.forEach((part,i)=>{obj.position.set(...part.p);obj.scale.set(...part.s);obj.rotation.set(...(part.r??[0,0,0]));obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix);if(part.color)mesh.setColorAt(i,new THREE.Color(part.color));});mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();},[parts]);
 return <instancedMesh ref={ref} args={[undefined,undefined,parts.length]} castShadow={cast} receiveShadow><boxGeometry args={[1,1,1]}/><primitive object={material} attach="material"/></instancedMesh>;
}
function RoofSheet({side,material}:{side:number;material:THREE.Material}){
 const geometry=useMemo(()=>{
  const verts:number[]=[],uv:number[]=[],indices:number[]=[];const steps=192;
  for(let i=0;i<=steps;i++){
   const u=i/steps,x=side*(.12+u*6.1),y=5.05-u*1.18+Math.cos(u*Math.PI*2*32)*.035;
   verts.push(x,y,-8.8,x,y,8.8);uv.push(u*5,0,u*5,14);
   if(i<steps){const k=i*2;indices.push(k,k+1,k+2,k+2,k+1,k+3);}
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return g;
 },[side]);
 useEffect(()=>()=>geometry.dispose(),[geometry]);
 return <mesh geometry={geometry} material={material} castShadow receiveShadow/>;
}
function Fan({position,material}:{position:Vec;material:THREE.Material}){
 const blades=useRef<THREE.Group>(null);useFrame((_,dt)=>{if(blades.current)blades.current.rotation.y+=dt*5;});
 return <group position={position}><mesh position={[0,.32,0]}><cylinderGeometry args={[.035,.035,.65,10]}/><primitive object={material} attach="material"/></mesh><mesh><cylinderGeometry args={[.18,.18,.14,16]}/><primitive object={material} attach="material"/></mesh><group ref={blades}>{[0,1,2].map(i=><group key={i} rotation={[0,i*Math.PI*2/3,0]}><Box p={[.51,0,0]} s={[.89,.035,.16]} material={material} cast={false}/></group>)}</group></group>;
}
function MilkCan({position,material}:{position:Vec;material:THREE.Material}){
 return <group position={position}><mesh position={[0,.22,0]} castShadow><cylinderGeometry args={[.18,.19,.44,20]}/><primitive object={material} attach="material"/></mesh><mesh position={[0,.48,0]}><cylinderGeometry args={[.115,.18,.12,20]}/><primitive object={material} attach="material"/></mesh><mesh position={[0,.56,0]}><cylinderGeometry args={[.13,.13,.045,20]}/><primitive object={material} attach="material"/></mesh><mesh position={[0,.6,0]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[.065,.012,6,16]}/><primitive object={material} attach="material"/></mesh></group>;
}
export default function IndianDairyShed(){
 const gl=useThree(s=>s.gl);
 const m=useMemo(()=>{
  const aniso=Math.min(8,gl.capabilities.getMaxAnisotropy());
  const maps={concrete:surface('concrete',aniso),brick:surface('brick',aniso),steel:surface('steel',aniso),earth:surface('earth',aniso),straw:surface('straw',aniso)};
  const tex=(k:Surface,x:number,y:number)=>tiled(maps[k],x,y);
  const mat=(color:string,roughness=.85,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
  const materials={
   floor:new THREE.MeshStandardMaterial({map:tex('concrete',9,14),bumpMap:tex('concrete',9,14),bumpScale:.018,roughness:.94}),
   concrete:new THREE.MeshStandardMaterial({map:tex('concrete',2,2),roughness:.9}),
   brick:new THREE.MeshStandardMaterial({map:tex('brick',16,1),bumpMap:tex('brick',16,1),bumpScale:.028,roughness:.95}),
   rearBrick:new THREE.MeshStandardMaterial({map:tex('brick',12,1.5),bumpMap:tex('brick',12,1.5),bumpScale:.028,roughness:.95}),
   roof:new THREE.MeshStandardMaterial({map:maps.steel,roughness:.65,metalness:.28,side:THREE.DoubleSide}),
   ground:new THREE.MeshStandardMaterial({map:tex('earth',24,24),roughness:1}),
   straw:new THREE.MeshStandardMaterial({map:tex('straw',1,9),roughness:1}),
   paint:mat('#d5cbb4'),post:mat('#b8b1a3'),steel:mat('#656e68',.58,.32),dark:mat('#49483f'),groove:mat('#736f61'),feed:mat('#7a813f'),water:mat('#5a8781',.19,.17),can:mat('#b5c2c5',.28,.67),leaf:mat('#68764a'),wood:mat('#766344')
  };
  return {materials,maps};
 },[gl]);
 useEffect(()=>()=>{Object.values(m.materials).forEach(material=>{for(const texture of [material.map,material.bumpMap])if(texture&&!Object.values(m.maps).some(t=>t===texture))texture.dispose();material.dispose();});Object.values(m.maps).forEach(t=>t.dispose());},[m]);
 const a=m.materials;
 const parts=useMemo(()=>{
  const posts:Part[]=[],beams:Part[]=[],rails:Part[]=[],grooves:Part[]=[],stems:Part[]=[],bolts:Part[]=[];
  for(const z of [-7.8,-3.9,0,3.9,7.8]){
   for(const side of [-1,1]){
    posts.push({p:[side*5.65,1.94,z],s:[.28,3.88,.28]});
    beams.push({p:[side*2.85,4.45,z],s:[5.86,.15,.14],r:[0,0,-side*.191]});
    beams.push({p:[side*2.8,3.95,z],s:[5.65,.12,.12]});
    beams.push({p:[side*2.1,4.36,z],s:[1.5,.09,.09],r:[0,0,side*.6]});
    bolts.push({p:[side*5.65,3.78,z+.155],s:[.1,.12,.035]});
   }
   beams.push({p:[0,4.47,z],s:[.09,1.02,.09]});
  }
  for(const side of [-1,1]){
   for(const x of [1.5,3.2,5.6])beams.push({p:[side*x,5.02-x*.193,-.1],s:[.1,.12,17.2]});
   for(const y of [1.08,1.65])rails.push({p:[side*5.65,y,0],s:[.065,.065,15.4]});
   for(const z of [-6,-2,2,6])rails.push({p:[side*5.65,1.05,z],s:[.075,1.45,.075]});
   for(let i=0;i<72;i++)grooves.push({p:[side*2.78,.003,-7.1+i*.2],s:[2.35,.006,.021]});
   for(let i=0;i<56;i++)rails.push({p:[side*1.12,.014,-7.6+i*.275],s:[.3,.025,.045]});
  }
  const rng=random(93);
  for(const side of [-1,1])for(let i=0;i<250;i++){const z=-6.7+rng()*13.4;stems.push({p:[side*(4.63+rng()*.52),.39+rng()*.08,z],s:[.018,.018,.1+rng()*.14],r:[rng()*.9, rng()*Math.PI, rng()*.7],color:['#d8ce80','#7a8a45','#a1aa58'][i%3]});}
  return {posts,beams,rails,grooves,stems,bolts};
 },[]);
 return <>
  <color attach="background" args={['#cbd8d0']}/><fog attach="fog" args={['#cbd8d0',24,55]}/>
  <hemisphereLight args={['#f4f8ff','#a28d67',1.7]}/><ambientLight intensity={.22}/>
  <directionalLight position={[-6,10,12]} intensity={2.6} color="#fff1d5" castShadow shadow-mapSize={[2048,2048]} shadow-camera-left={-10} shadow-camera-right={10} shadow-camera-top={10} shadow-camera-bottom={-10} shadow-camera-far={38} shadow-normalBias={.025} shadow-bias={-.0002} shadow-radius={2}/>
  <directionalLight position={[8,4,-5]} intensity={.65} color="#dbe8f2"/>
  <mesh position={[0,-.12,0]} rotation={[-Math.PI/2,0,0]} receiveShadow><planeGeometry args={[80,80]}/><primitive object={a.ground} attach="material"/></mesh>
  <mesh rotation={[-Math.PI/2,0,0]} receiveShadow><planeGeometry args={[11.9,17]}/><primitive object={a.floor} attach="material"/></mesh>
  <Box p={[0,-.045,0]} s={[12,.08,17.1]} material={a.concrete} cast={false}/>
  <Batch parts={parts.posts} material={a.post}/><Batch parts={parts.beams} material={a.steel}/><Batch parts={parts.bolts} material={a.dark}/>
  <RoofSheet side={-1} material={a.roof}/><RoofSheet side={1} material={a.roof}/>
  <Box p={[0,5.12,0]} s={[.42,.09,17.8]} material={a.steel}/>
  {[-1,1].map(side=><group key={side}>
   <Box p={[side*5.78,.36,0]} s={[.24,.72,15.7]} material={a.brick}/>
   <Box p={[side*5.78,.76,0]} s={[.32,.1,15.75]} material={a.paint}/>
   <Box p={[side*6.16,3.86,0]} s={[.15,.14,17.8]} material={a.steel}/>
   <Box p={[side*1.12,.005,0]} s={[.28,.012,15.5]} material={a.dark} cast={false}/>
   <Box p={[side*4.9,.18,0]} s={[.9,.36,14.2]} material={a.concrete}/>
   <Box p={[side*4.9,.37,0]} s={[.54,.025,13.9]} material={a.straw} cast={false}/>
   <Box p={[side*4.5,.38,0]} s={[.12,.32,14.2]} material={a.paint}/>
   <Box p={[side*5.3,.38,0]} s={[.12,.32,14.2]} material={a.concrete}/>
   {[-7.05,7.05].map(z=><Box key={z} p={[side*4.9,.37,z]} s={[.9,.3,.12]} material={a.concrete}/>)}
   <Box p={[side*5.55,1.4,-7.5]} s={[.07,2.7,.07]} material={a.steel}/>
   <Box p={[side*5.55,2.7,0]} s={[.055,.055,15]} material={a.steel}/>
  </group>)}
  <Batch parts={parts.grooves} material={a.groove} cast={false}/><Batch parts={parts.rails} material={a.steel}/><Batch parts={parts.stems} material={a.feed} cast={false}/>
  <Box p={[0,.55,-8.1]} s={[11.5,1.1,.25]} material={a.rearBrick}/>
  <Box p={[0,1.14,-8.1]} s={[11.6,.12,.33]} material={a.paint}/>
  {[-3,3].map(x=><group key={x} position={[x,0,-6.8]}>
   <Box p={[0,.22,0]} s={[1.55,.44,.78]} material={a.concrete}/>
   <Box p={[0,.44,0]} s={[1.29,.025,.55]} material={a.water} cast={false}/>
   {[-.35,.35].map(z=><Box key={z} p={[0,.52,z]} s={[1.55,.2,.12]} material={a.paint}/>)}
   {[-.72,.72].map(s=><Box key={s} p={[s,.52,0]} s={[.12,.2,.7]} material={a.paint}/>)}
  </group>)}
  {[-4.8,0,4.8].map(z=><Fan key={z} position={[0,3.72,z]} material={a.steel}/>)}
  {[[-5.1,0,7.65],[-4.65,0,7.6],[-4.2,0,7.65]].map((p,i)=><MilkCan key={i} position={p as Vec} material={a.can}/>)}
  {[-1,1].map(side=><group key={side}>
   {[-10,-5,0,6].map((z,i)=><group key={z} position={[side*(8.7+(i%2)*2),0,z]}>
    <mesh position={[0,1.65,0]} castShadow><cylinderGeometry args={[.13,.22,3.3,10]}/><primitive object={a.wood} attach="material"/></mesh>
    {[[0,3.6,0],[-.85,3.05,.4],[.8,3.2,-.3],[0,3.05,-.9]].map((p,j)=><mesh key={j} position={p as Vec} scale={[1.4,1,1.25]} castShadow><icosahedronGeometry args={[1.1,2]}/><primitive object={a.leaf} attach="material"/></mesh>)}
   </group>)}
  </group>)}
 </>;
}
