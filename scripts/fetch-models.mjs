// Download versioned CC0 GLBs and ship the matching Three.js texture decoder locally.
import {mkdir,writeFile,readFile,rename,unlink,copyFile} from 'node:fs/promises';
import {join} from 'node:path';
const dir=join(process.cwd(),'public','models');
const basis=join(process.cwd(),'public','basis');
await mkdir(dir,{recursive:true});
await mkdir(basis,{recursive:true});
for(const file of ['basis_transcoder.js','basis_transcoder.wasm']){
 await copyFile(join(process.cwd(),'node_modules','three','examples','jsm','libs','basis',file),join(basis,file));
}
const stand='https://www.innerscene.com/api/library/dairy-cow-cfd4017e/download';
const models=[
 ['dairy-cow.glb',['https://tevy.dev/models/dairy-cow/v2/lod0.glb',stand]],
 ['dairy-cow-stable.glb',['https://tevy.dev/models/dairy-cow/v2/lod1.glb',stand]],
 ['dairy-cow-resting.glb',['https://files.innerscene.com/library/dairy-cow-lying-down-17c03fd3/9552b80021fa13483a36/dairy-cow-lying-down-v2.glb','https://www.innerscene.com/api/library/dairy-cow-lying-down-17c03fd3/download']],
 ['dairy-cow-alternate.glb',[stand,'https://tevy.dev/models/dairy-cow/v2/lod0.glb']]
];
const valid=(b)=>b.length>=20&&b.toString('ascii',0,4)==='glTF'&&b.readUInt32LE(4)===2&&b.readUInt32LE(8)===b.length;
await Promise.all(models.map(async ([name,urls])=>{
 const dest=join(dir,name);
 try{if(valid(await readFile(dest))){console.log('Using cached asset:',name);return}}catch{}
 for(const url of urls){
  try{
   const res=await fetch(url,{signal:AbortSignal.timeout(25000)});
   if(!res.ok)throw Error('HTTP '+res.status);
   const data=Buffer.from(await res.arrayBuffer());
   if(!valid(data))throw Error('Invalid GLB');
   await writeFile(dest+'.tmp',data);await rename(dest+'.tmp',dest);
   console.log('Downloaded',name,data.length,'bytes');return;
  }catch(err){
   await unlink(dest+'.tmp').catch(()=>{});
   console.warn('Asset attempt failed:',name,err.message);
  }
 }
 console.warn('No textured model downloaded:',name,'The UI will show an explicit unavailable state rather than primitive geometry.');
}));
