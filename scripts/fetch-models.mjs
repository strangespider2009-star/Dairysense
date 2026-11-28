// Download pinned, CC0 assets at build time; serve locally from public/models.
// No browser requests to an external model provider are needed.
import {mkdir,writeFile,readFile,rename,unlink} from 'node:fs/promises';
import {join} from 'node:path';
const dir=join(process.cwd(),'public','models');
await mkdir(dir,{recursive:true});
const models=[
 ['dairy-cow.glb','https://tevy.dev/models/dairy-cow/v2/lod0.glb'],
 ['dairy-cow-stable.glb','https://tevy.dev/models/dairy-cow/v2/lod1.glb'],
 ['dairy-cow-resting.glb','https://files.innerscene.com/library/dairy-cow-lying-down-17c03fd3/9552b80021fa13483a36/dairy-cow-lying-down-v2.glb']
];
const valid=(b)=>b.length>=20&&b.toString('ascii',0,4)==='glTF'&&b.readUInt32LE(4)===2&&b.readUInt32LE(8)===b.length;
await Promise.all(models.map(async ([name,url])=>{
 const dest=join(dir,name);
 try{if(valid(await readFile(dest))){console.log('Using cached asset:',name);return}}catch{}
 try{
  const res=await fetch(url,{signal:AbortSignal.timeout(25000)});
  if(!res.ok)throw Error('HTTP '+res.status);
  const data=Buffer.from(await res.arrayBuffer());
  if(!valid(data))throw Error('Invalid GLB');
  await writeFile(dest+'.tmp',data);await rename(dest+'.tmp',dest);
  console.log('Downloaded',name,data.length,'bytes');
 }catch(err){
  await unlink(dest+'.tmp').catch(()=>{});
  console.warn('Model unavailable; procedural fallback will be used:',name,err.message);
 }
}));
