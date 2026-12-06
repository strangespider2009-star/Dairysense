'use client';

import {useEffect,useMemo,useRef} from 'react';
import type {RefObject} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {useGLTF} from '@react-three/drei';
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js';
import {KTX2Loader} from 'three-stdlib';
import * as THREE from 'three';
import {smoothAngle,targetAngles,type PointerPose} from '@/lib/portrait-motion';
import {makePortraitTag} from '@/lib/portrait-ear-tag';

const decoders=new WeakMap<THREE.WebGLRenderer,KTX2Loader>();
function decoderFor(gl:THREE.WebGLRenderer){
 let decoder=decoders.get(gl);
 if(!decoder){decoder=new KTX2Loader().setTranscoderPath('/basis/').detectSupport(gl);decoders.set(gl,decoder);}
 return decoder;
}
const UP=new THREE.Vector3(0,1,0);

// A rigged full-cow asset is framed as a portrait rather than replacing it
// with a flat photograph. Bone names vary across the two supported assets.
function preparePortrait(source:THREE.Object3D){
 const model=clone(source);
 model.updateMatrixWorld(true);
 const box=new THREE.Box3().setFromObject(model);
 const center=box.getCenter(new THREE.Vector3());
 const size=box.getSize(new THREE.Vector3());
 const height=Math.max(size.y,.01);
 const longX=size.x>size.z;
 const width=Math.max(.35*height,Math.min(size.x,size.z));
 const bones:THREE.Bone[]=[];
 model.traverse(o=>{if(o instanceof THREE.Bone)bones.push(o);});
 const candidates=bones.filter(b=>/head|skull/i.test(b.name)&&!/end|tip|eye|ear|jaw|horn/i.test(b.name));
 const head=candidates.find(b=>/^(head|skull)$/i.test(b.name))??candidates[0];
 const front=new THREE.Vector3();
 const anchor=new THREE.Vector3();
 if(head){
  head.getWorldPosition(anchor);
  front.copy(anchor).sub(center);front.y=0;
 }else{
  // Infer the head end from the distribution of upper-body mesh vertices.
  // This is also useful for the unrigged alternate model.
  let positive=0,negative=0;
  const point=new THREE.Vector3();
  const half=(longX?size.x:size.z)/2;
  model.traverse(o=>{
   if(!(o instanceof THREE.Mesh))return;
   const attr=o.geometry.getAttribute('position');if(!attr)return;
   const step=Math.max(1,Math.floor(attr.count/4000));
   for(let i=0;i<attr.count;i+=step){
    point.fromBufferAttribute(attr,i).applyMatrix4(o.matrixWorld);
    if(point.y<box.min.y+height*.52)continue;
    const delta=longX?point.x-center.x:point.z-center.z;
    if(delta>half*.66)positive++;
    if(delta<-half*.66)negative++;
   }
  });
  const sign=positive>=negative?1:-1;
  front.set(longX?sign:0,0,longX?0:sign);
  anchor.copy(center).addScaledVector(front,half*.75);
  anchor.y=box.min.y+height*.76;
 }
 if(front.lengthSq()<1e-6)front.set(longX?1:0,0,longX?0:1);
 front.normalize();
 const target=anchor.clone().addScaledVector(front,height*.09);
 target.y=Math.max(box.min.y+height*.66,Math.min(box.max.y-height*.09,anchor.y+height*.015));
 // Prefer vertices influenced by the head/ear rig; do not fit the torso.
 const samples:THREE.Vector3[]=[], rigSamples:THREE.Vector3[]=[];
 const headBones=new Set<THREE.Object3D>();
 head?.traverse(o=>headBones.add(o));
 const vertex=new THREE.Vector3();
 let foremost=-Infinity;
 model.traverse(o=>{
  if(!(o instanceof THREE.Mesh))return;
  const attr=o.geometry.getAttribute('position');if(!attr)return;
  const si=o.geometry.getAttribute('skinIndex'),sw=o.geometry.getAttribute('skinWeight');
  const stride=Math.max(1,Math.floor(attr.count/18000));
  for(let i=0;i<attr.count;i+=stride){
   o.getVertexPosition(i,vertex).applyMatrix4(o.matrixWorld);
   if(vertex.y<box.min.y+height*.42)continue;
   foremost=Math.max(foremost,vertex.dot(front));
   const point=vertex.clone();samples.push(point);
   if(o instanceof THREE.SkinnedMesh&&si&&sw&&headBones.size){
    const indices=[si.getX(i),si.getY(i),si.getZ(i),si.getW(i)];
    const weights=[sw.getX(i),sw.getY(i),sw.getZ(i),sw.getW(i)];
    let influence=0;
    for(let j=0;j<4;j++)if(headBones.has(o.skeleton.bones[indices[j]]))influence+=weights[j];
    if(influence>=.5)rigSamples.push(point);
   }
  }
 });
 const facePoints=rigSamples.length>40?rigSamples:samples.filter(p=>p.dot(front)>=foremost-height*.34);
 const right=new THREE.Vector3().crossVectors(UP,front).normalize();
 // Determine the ear span from the upper part of the actual head.
 const headBox=new THREE.Box3().setFromPoints(facePoints);
 const midX=anchor.dot(right);
 const minY=headBox.isEmpty()?anchor.y-height*.2:headBox.min.y;
 const maxY=headBox.isEmpty()?anchor.y+height*.12:headBox.max.y;
 const faceHeight=Math.max(height*.19,maxY-minY);
 const earZone=facePoints.filter(p=>p.y>=minY+faceHeight*.48);
 const halfWidth=Math.max(height*.11,...earZone.map(p=>Math.abs(p.dot(right)-midX)));
 const earPoints=earZone.filter(p=>p.dot(right)-midX>halfWidth*.54&&p.dot(right)-midX<halfWidth*.91);
 const tagWidth=THREE.MathUtils.clamp(halfWidth*.36,height*.045,height*.085);
 const tagHeight=tagWidth*1.38;
 const earY=earPoints.length?earPoints.reduce((sum,p)=>sum+p.y,0)/earPoints.length:anchor.y;
 const earFront=earPoints.length?Math.max(...earPoints.map(p=>p.dot(front))):anchor.dot(front);
 const tagPosition=new THREE.Vector3().addScaledVector(right,midX+halfWidth*.73).addScaledVector(UP,earY-tagHeight*.30).addScaledVector(front,earFront+height*.012);
 // Keep the new tag inside the portrait crop along with the ears.
 const framingPoints=facePoints.slice();
 for(const x of [-.5,.5])for(const y of [-.5,.5])framingPoints.push(tagPosition.clone().addScaledVector(right,x*tagWidth).addScaledVector(UP,y*tagHeight));
 return {model,head,front,target,height,width,facePoints:framingPoints,right,anchor,minY,maxY,halfWidth,tagWidth,tagHeight,tagPosition,rest:head?.quaternion.clone()};
}

export default function CowPortraitModel({url,pointer,reducedMotion}:{url:string;pointer:RefObject<PointerPose>;reducedMotion:boolean}){
 const gl=useThree(s=>s.gl);
 const camera=useThree(s=>s.camera);
 const viewport=useThree(s=>s.size);
 const {scene}=useGLTF(url,false,true,loader=>loader.setKTX2Loader(decoderFor(gl)));
 const portrait=useMemo(()=>preparePortrait(scene),[scene]);
 const studio=useMemo(()=>{
  const {front,target,height}=portrait;
  const right=new THREE.Vector3().crossVectors(UP,front).normalize();
  const aim=new THREE.Object3D();aim.position.copy(target);
  const light=(forward:number,side:number,up:number)=>target.clone().addScaledVector(front,forward*height).addScaledVector(right,side*height).addScaledVector(UP,up*height);
  return {aim,key:light(2.4,-1.5,2.1),fill:light(2,1.7,.6),rim:light(-1.2,.4,2)};
 },[portrait]);
 const pivot=useRef<THREE.Group>(null);
 const angles=useRef({yaw:0,pitch:0});
 const scratch=useMemo(()=>({right:new THREE.Vector3(),yaw:new THREE.Quaternion(),pitch:new THREE.Quaternion(),delta:new THREE.Quaternion(),parent:new THREE.Quaternion(),local:new THREE.Quaternion()}),[]);
 useEffect(()=>{
  const {model}=portrait;
  model.traverse(o=>{
   if(!(o instanceof THREE.Mesh))return;
   for(const material of Array.isArray(o.material)?o.material:[o.material]){
    if(material instanceof THREE.MeshStandardMaterial){
     for(const map of [material.map,material.normalMap,material.roughnessMap]){
      if(map){map.anisotropy=Math.min(8,gl.capabilities.getMaxAnisotropy());map.needsUpdate=true;}
     }
    }
   }
  });
 },[portrait,gl]);
 // Only the portrait clone is customized. Other farm cattle retain their assets.
 useEffect(()=>{
  const {model,head,front,right,anchor,minY,maxY,halfWidth,height,tagWidth,tagHeight,tagPosition}=portrait;
  model.updateMatrixWorld(true);
  const originals:{mesh:THREE.Mesh;material:THREE.Material|THREE.Material[];copies:THREE.Material[]}[]=[];
  model.traverse(o=>{
   if(!(o instanceof THREE.Mesh))return;
   const original:THREE.Material|THREE.Material[]=o.material;
   const sources:THREE.Material[]=Array.isArray(original)?original:[original];
   const copies:THREE.Material[]=sources.map((source:THREE.Material)=>{
    const material:THREE.Material=source.clone();
    const matrix=o.matrixWorld.clone();
    material.onBeforeCompile=(shader:Parameters<THREE.Material['onBeforeCompile']>[0])=>{
     shader.uniforms.uTagMatrix={value:matrix};
     shader.uniforms.uTagAnchor={value:anchor};
     shader.uniforms.uTagRight={value:right};
     shader.uniforms.uTagFront={value:front};
     shader.uniforms.uTagEarWidth={value:halfWidth};
     shader.uniforms.uTagYMin={value:minY+(maxY-minY)*.25};
     shader.uniforms.uTagYMax={value:maxY+height*.04};
     shader.uniforms.uTagDepth={value:height*.34};
     shader.vertexShader='uniform mat4 uTagMatrix; varying vec3 vTagRest;\n'+shader.vertexShader;
     shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvTagRest=(uTagMatrix*vec4(position,1.0)).xyz;');
     shader.fragmentShader='uniform vec3 uTagAnchor; uniform vec3 uTagRight; uniform vec3 uTagFront; uniform float uTagEarWidth; uniform float uTagYMin; uniform float uTagYMax; uniform float uTagDepth; varying vec3 vTagRest;\n'+shader.fragmentShader;
     shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
       vec3 tagRGB=diffuseColor.rgb;
       vec3 tagRel=vTagRest-uTagAnchor;
       bool earRegion=abs(dot(tagRel,uTagRight))>uTagEarWidth*0.28 && abs(dot(tagRel,uTagRight))<uTagEarWidth*1.25 && vTagRest.y>uTagYMin && vTagRest.y<uTagYMax && abs(dot(tagRel,uTagFront))<uTagDepth;
       bool yellow=tagRGB.r>0.24 && tagRGB.g>0.12 && tagRGB.b<0.16 && tagRGB.r>tagRGB.b*2.5 && tagRGB.g>tagRGB.b*1.8 && tagRGB.g>tagRGB.r*0.38;
       if(earRegion && yellow) discard;
     `);
    };
    material.customProgramCacheKey=()=> 'dairysense-portrait-single-tag-v1';
    material.needsUpdate=true;return material;
   });
   originals.push({mesh:o,material:original,copies});
   o.material=Array.isArray(original)?copies:copies[0];
  });
  const accessory=makePortraitTag(tagWidth,tagHeight);
  accessory.tag.position.copy(tagPosition);
  accessory.tag.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right,UP,front));
  accessory.tag.updateMatrixWorld(true);
  (head??model).attach(accessory.tag);
  return ()=>{
   accessory.tag.removeFromParent();accessory.dispose();
   for(const item of originals){item.mesh.material=item.material;item.copies.forEach(m=>m.dispose());}
  };
 },[portrait]);
 useEffect(()=>{
  if(!(camera instanceof THREE.PerspectiveCamera))return;
  if(viewport.width<1||viewport.height<1)return;
  const aspect=viewport.width/viewport.height;
  const {target,front,height,width,facePoints}=portrait;
  // A longer portrait lens reduces the perspective exaggeration of the muzzle.
  // Preserve the native width-to-height ratio; the face is enlarged by cropping.
  const widthBoost=1.0; // keep the real facial proportions
  const span=Math.max(height*.64,width*1.28/Math.max(.45,aspect));
  const distance=Math.max(height*2.8,span/(2*Math.tan(THREE.MathUtils.degToRad(camera.fov/2)))+height*.45);
  camera.clearViewOffset();
  camera.zoom=1;
  camera.position.copy(target).addScaledVector(front,distance).addScaledVector(UP,height*.025);
  camera.near=Math.max(.01,height*.015);
  camera.far=Math.max(20,height*20);
  camera.lookAt(target);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
  const measure=()=>{
   const bounds=new THREE.Box2();
   const p=new THREE.Vector3();
   for(const point of facePoints){
    p.copy(point).project(camera);
    if(Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.z>=-1&&p.z<=1)bounds.expandByPoint(new THREE.Vector2(p.x,p.y));
   }
   return bounds;
  };
  const initial=measure();
  if(!initial.isEmpty()){
   const size=initial.getSize(new THREE.Vector2());
   // Fill the viewport with the face rather than the torso, preserving the ear margins.
   camera.zoom=THREE.MathUtils.clamp(Math.min(1.88/Math.max(.01,size.x*widthBoost),1.86/Math.max(.01,size.y)),.6,10);
   camera.updateProjectionMatrix();
   const fitted=measure();
   if(!fitted.isEmpty()){
    const center=fitted.getCenter(new THREE.Vector2());
    const desiredY=Math.min(.94-(fitted.max.y-center.y),.02);
    const cropWidth=viewport.width/widthBoost;
    camera.setViewOffset(viewport.width,viewport.height,(viewport.width-cropWidth)/2+center.x*viewport.width/2,(desiredY-center.y)*viewport.height/2,cropWidth,viewport.height);
   }
  }else{
   camera.zoom=2.2;
   camera.updateProjectionMatrix();
  }
  return ()=>{camera.clearViewOffset();camera.zoom=1;camera.updateProjectionMatrix();};
 },[camera,portrait,viewport.width,viewport.height]);
 useFrame((_,dt)=>{
  const desired=targetAngles(pointer.current,reducedMotion);
  const current=angles.current;
  current.yaw=smoothAngle(current.yaw,desired.yaw,dt);
  current.pitch=smoothAngle(current.pitch,desired.pitch,dt);
  scratch.right.crossVectors(UP,portrait.front).normalize();
  scratch.yaw.setFromAxisAngle(UP,current.yaw);
  scratch.pitch.setFromAxisAngle(scratch.right,current.pitch);
  scratch.delta.copy(scratch.yaw).multiply(scratch.pitch);
  const {head,rest}=portrait;
  if(head&&rest&&head.parent){
   head.parent.getWorldQuaternion(scratch.parent);
   scratch.local.copy(scratch.parent).invert().multiply(scratch.delta).multiply(scratch.parent);
   head.quaternion.copy(scratch.local).multiply(rest);
  }else if(pivot.current){
   // An unrigged backup can still pivot subtly about the portrait center.
   pivot.current.quaternion.copy(scratch.delta);
  }
 });
 return <>
  <primitive object={studio.aim}/>
  <directionalLight position={studio.key} target={studio.aim} intensity={2.25} color="#fff5ed"/>
  <directionalLight position={studio.fill} target={studio.aim} intensity={.85} color="#f5fbff"/>
  <directionalLight position={studio.rim} target={studio.aim} intensity={1.15} color="#fff7ee"/>
  {portrait.head?<primitive object={portrait.model}/>:<group ref={pivot} position={portrait.target}><group position={portrait.target.clone().negate()}><primitive object={portrait.model}/></group></group>}
 </>;
}
