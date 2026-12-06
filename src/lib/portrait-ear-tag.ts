'use client';
import * as THREE from 'three';

// Code 39, with narrow/wide bars and start/stop symbols. The identifier
// belongs to the demonstration portrait, not to a registered live animal.
const PATTERNS:Record<string,string>={
 '*':'nwnnwnwnn','D':'nnnnwwnnw','S':'nnwnnnwwn','0':'nnnwwnwnn','1':'wnnwnnnnw'
};
export const PORTRAIT_TAG_ID='DS001';
function barcode(ctx:CanvasRenderingContext2D,value:string,x:number,y:number,w:number,h:number){
 const encoded='*'+value+'*';
 const patterns=Array.from(encoded,ch=>PATTERNS[ch]);
 if(patterns.some(p=>!p))throw new Error('Unsupported portrait barcode character');
 const units=patterns.reduce((sum,p)=>sum+Array.from(p,c=>c==='w'?3:1).reduce((a,b)=>a+b,0)+1,0)-1;
 const quiet=10;
 const module=w/(units+quiet*2);
 let pos=x+quiet*module;
 ctx.fillStyle='#191712';
 patterns.forEach((pattern,j)=>{
  Array.from(pattern).forEach((c,i)=>{const width=(c==='w'?3:1)*module;if(i%2===0)ctx.fillRect(Math.round(pos),y,Math.max(1,Math.round(pos+width)-Math.round(pos)),h);pos+=width;});
  if(j<patterns.length-1)pos+=module;
 });
}
export function createPortraitTagTexture(){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=640;
 const ctx=canvas.getContext('2d')!;
 ctx.fillStyle='#efbd37';ctx.fillRect(0,0,512,640);
 ctx.fillStyle='#f9d253';ctx.fillRect(18,18,476,604);
 ctx.fillStyle='#322819';ctx.textAlign='center';ctx.font='bold 48px Arial';ctx.fillText('RFID',256,148);
 ctx.font='bold 31px Arial';ctx.fillText('DEMO',256,194);
 ctx.fillStyle='#fff8dd';ctx.fillRect(30,231,452,245);
 barcode(ctx,PORTRAIT_TAG_ID,42,252,428,190);
 ctx.fillStyle='#29251a';ctx.font='bold 46px Arial';ctx.fillText(PORTRAIT_TAG_ID,256,547);
 const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;return tex;
}
export function makePortraitTag(width:number,height:number){
 const texture=createPortraitTagTexture();
 const tag=new THREE.Group();
 const shape=new THREE.Shape();
 const w=width/2,h=height/2,r=width*.10;
 shape.moveTo(-w+r,-h);shape.lineTo(w-r,-h);shape.quadraticCurveTo(w,-h,w,-h+r);
 shape.lineTo(w,h*.46);shape.lineTo(w*.48,h);shape.lineTo(-w*.48,h);shape.lineTo(-w,h*.46);shape.lineTo(-w,-h+r);shape.quadraticCurveTo(-w,-h,-w+r,-h);
 const geometry=new THREE.ShapeGeometry(shape,12);
 const uv=geometry.getAttribute('uv');const positions=geometry.getAttribute('position');
 for(let i=0;i<uv.count;i++)uv.setXY(i,positions.getX(i)/width+.5,positions.getY(i)/height+.5);
 uv.needsUpdate=true;
 const material=new THREE.MeshStandardMaterial({map:texture,roughness:.65,metalness:0,side:THREE.DoubleSide});
 tag.add(new THREE.Mesh(geometry,material));
 const pinMaterial=new THREE.MeshStandardMaterial({color:'#b38b25',roughness:.6});
 const pin=new THREE.Mesh(new THREE.SphereGeometry(width*.14,16,12),pinMaterial);
 pin.position.set(0,h*.73,width*.035);pin.scale.z=.45;tag.add(pin);
 return {tag,dispose:()=>{texture.dispose();geometry.dispose();material.dispose();pin.geometry.dispose();pinMaterial.dispose();}};
}
