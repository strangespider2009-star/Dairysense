'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {Animal,Alert,Device,initialAnimals,initialAlerts,initialDevices,Mode,exampleAnimal} from './data';
const API=(process.env.NEXT_PUBLIC_DAIRYSENSE_API_URL||'http://localhost:8000').replace(/\/$/,'');
export function useFarm(){
  const [mode,setMode]=useState<Mode>('demo');
  const [animals,setAnimals]=useState<Animal[]>(initialAnimals);
  const [alerts,setAlerts]=useState<Alert[]>(initialAlerts);
  const [devices,setDevices]=useState<Device[]>(initialDevices);
  const [gateway,setGateway]=useState(false);
  const [lastScan,setLastScan]=useState<string|null>(null);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState<string|null>(null);
  const ws=useRef<WebSocket|null>(null);
  useEffect(()=>{try{const a=localStorage.getItem('ds_demo_animals');if(a){const parsed=JSON.parse(a) as Animal[];if(Array.isArray(parsed))setAnimals([...initialAnimals,...parsed.filter(x=>!initialAnimals.some(a=>a.rfid===x.rfid))]);}}catch{}},[]);
  useEffect(()=>{if(mode!=='live'){setGateway(false);setError(null);setAnimals(old=>{const extras=old.filter(a=>a.notes==='Collecting baseline data');return [...initialAnimals,...extras];});setDevices(initialDevices);setAlerts(initialAlerts);ws.current?.close();return;}
    let active=true;setLoading(true);setError(null);
    const refresh=async()=>{try{const res=await fetch(`${API}/api/animals`,{cache:'no-store'});if(!res.ok)throw Error(`API returned ${res.status}`);const data=await res.json();if(!active)return;setAnimals(data.items||[]);const gatewayResult=await fetch(`${API}/api/gateway`,{cache:'no-store'});const gateways=gatewayResult.ok?await gatewayResult.json():{items:[]};setGateway((gateways.items||[]).some((g:{status:string})=>g.status==='online'));setError(null);}catch{if(active){setGateway(false);setError('Backend unreachable. Live measurements are unavailable; no demo readings are substituted.');}}finally{if(active)setLoading(false);}};
    void refresh();const protocol=API.startsWith('https:')?'wss':'ws';const host=API.replace(/^https?:\/\//,'');
    let socket:WebSocket|null=null;try{socket=new WebSocket(`${protocol}://${host}/ws`);ws.current=socket;socket.onmessage=(msg)=>{if(!active)return;try{const ev=JSON.parse(msg.data);if(ev.type==='telemetry'||ev.type==='registered')void refresh();if(ev.type==='rfid')setLastScan(ev.rfid_uid||null);if(ev.type==='gateway')setGateway(ev.online===true);if(ev.type==='alert'&&ev.alert)setAlerts(old=>[ev.alert,...old]);}catch{}};socket.onerror=()=>{if(active)setGateway(false);};socket.onclose=()=>{if(active)setGateway(false);};}catch{};
    const timer=setInterval(()=>{void refresh();},15000);return()=>{active=false;clearInterval(timer);socket?.close();};
  },[mode]);
  const addAnimal=useCallback(async (draft:Pick<Animal,'name'|'breed'|'rfid'|'stall'|'type'|'age'>)=>{
    if(animals.some(a=>a.rfid===draft.rfid))throw Error('This RFID is already registered.');
    if(mode==='live'){const response=await fetch(`${API}/api/animals`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(draft)});if(!response.ok){const e=await response.text();throw Error(e.slice(0,180));}const data=await response.json();setAnimals(a=>[...a,data]);return data as Animal;}
    const next=exampleAnimal(draft.name,draft.breed,draft.rfid,draft.stall,draft.type,draft.age);setAnimals(a=>[...a,next]);try{const existing=JSON.parse(localStorage.getItem('ds_demo_animals')||'[]') as Animal[];localStorage.setItem('ds_demo_animals',JSON.stringify([...existing,next]));}catch{}return next;
  },[animals,mode]);
  const acknowledge=useCallback((id:string)=>setAlerts(a=>a.map(x=>x.id===id?{...x,acknowledged:true}:x)),[]);
  const updateScc=useCallback((id:string,value:number)=>setAnimals(a=>a.map(x=>x.id===id?{...x,scc:value}:x)),[]);
  const simulateScan=()=>{if(mode!=='demo')return null;const uid=`982000${Math.floor(1e9+Math.random()*9e9)}`;setLastScan(uid);return uid;};
  return {mode,setMode,animals,alerts,devices,gateway,lastScan,loading,error,addAnimal,acknowledge,updateScc,simulateScan};
}
