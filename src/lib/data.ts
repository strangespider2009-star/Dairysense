export type Status = 'low' | 'moderate' | 'high' | 'critical' | 'offline';
export type Mode = 'demo' | 'live';
export type View = 'home'|'stable'|'overview'|'registry'|'analytics'|'alerts'|'sensors'|'settings';
export type Hotspot = 'ear'|'udder'|'milk'|'activity'|'rfid'|'environment';
export type TrendPoint = { time: string; ear: number; udder: number; milk: number; risk: number; humidity: number; activity: number };
export type Animal = { id: string; rfid: string; name: string; breed: string; type: 'Cow'|'Buffalo'; age: number; stall: string; weight: number; lactation: string; milk: number; baselineMilk: number; ear: number|null; udder: number|null; turbidity: number|null; score: number|null; activity: string; lastSeen: string; history: TrendPoint[]; enrolled: string; notes?: string; scc?: number|null };
export type Alert = { id: string; animalId: string; title: string; description: string; severity: 'warning'|'critical'|'info'; time: string; acknowledged: boolean };
export type Device = { id: string; name: string; kind: string; association: string; online: boolean; heartbeat: string; calibration: string };
const trends = (seed:number, milk:number): TrendPoint[] => Array.from({length:12},(_,i)=>({time: `${String((i+1)*2).padStart(2,'0')}:00`,ear: +(37+Math.sin(i*0.8+seed)*0.3+seed*0.04).toFixed(1),udder: +(37.1+Math.sin(i*0.61+seed)*0.4+seed*0.16).toFixed(1),milk:+(milk*(.86+i*.013)+Math.cos(i*1.4+seed)*0.3).toFixed(1),risk: Math.min(100,Math.max(5, Math.round(seed*9+Math.sin(i*.9+seed)*7))), humidity: Math.round(64+Math.cos(i*.65)*6),activity: Math.round(70+Math.sin(i*.8+seed)*12)}));
const make=(id:string,rfid:string,name:string,breed:string,type:'Cow'|'Buffalo',age:number,stall:string,milk:number,score:number|null,ear:number|null,udder:number|null,turbidity:number|null,activity='Normal'):Animal=>({id,rfid,name,breed,type,age,stall,weight:type==='Buffalo'?515:420,lactation:'Mid lactation',milk,baselineMilk:milk+ (score===null?0:score>50?3.4:0.5),score,ear,udder,turbidity,activity,lastSeen:score===null?'Offline':'Just now',history:trends(score===null?2:score/12,milk),enrolled:'2026-08-12',scc:null});
export const initialAnimals: Animal[] = [
  make('DS-COW-001','982000123456789','Gauri','Holstein Friesian','Cow',4,'A-01',14.2,12,37.2,37.4,11),
  make('DS-COW-002','982000123456790','Nandini','Jersey','Cow',5,'A-02',10.8,72,37.8,38.9,18,'Reduced activity'),
  make('DS-COW-003','982000123456791','Lakshmi','Gir','Cow',3,'A-03',12.6,23,37.1,37.5,12),
  make('DS-COW-004','982000123456792','Radha','Sahiwal','Cow',6,'B-01',11.9,43,37.5,38.0,14),
  make('DS-COW-005','982000123456793','Kaveri','Murrah','Buffalo',5,'B-02',9.6,18,37.0,37.3,10),
  make('DS-COW-006','982000123456794','Champa','Holstein Friesian','Cow',4,'B-03',9.2,89,38.1,39.2,21,'Restless'),
  make('DS-COW-007','982000123456795','Sundari','Gir','Cow',2,'C-01',13.1,33,37.3,37.7,13),
  make('DS-COW-008','982000123456796','Tara','Jersey','Cow',3,'C-02',0,null,null,null,null,'Unknown')
];
export const initialAlerts: Alert[]=[
{id:'ALT-001',animalId:'DS-COW-006',title:'Critical health risk',description:'Elevated udder surface temperature and reduced milk yield. Veterinary examination recommended.',severity:'critical',time:'2 min ago',acknowledged:false},
{id:'ALT-002',animalId:'DS-COW-002',title:'Udder temperature anomaly',description:'Udder surface temperature is above this animal’s demo baseline.',severity:'warning',time:'8 min ago',acknowledged:false},
{id:'ALT-003',animalId:'DS-COW-008',title:'Telemetry unavailable',description:'No recent sensor measurements. The latest data is not live.',severity:'info',time:'18 min ago',acknowledged:false},
{id:'ALT-004',animalId:'DS-COW-004',title:'Watchlist update',description:'Moderate risk score—continue monitoring trends.',severity:'info',time:'1 hr ago',acknowledged:true}];
export const initialDevices: Device[]=[
{id:'RP-01',name:'Raspberry Pi Gateway',kind:'Gateway',association:'Farm 01 · Main barn',online:true,heartbeat:'Just now',calibration:'Not applicable'},
{id:'RFID-01',name:'Livestock RFID Reader',kind:'Identification',association:'Entrance A',online:true,heartbeat:'1 min ago',calibration:'Verified'},
{id:'IR-01',name:'MLX90614 Sensor',kind:'Temperature',association:'Stall A-02',online:true,heartbeat:'Just now',calibration:'Due in 12 days'},
{id:'THERM-01',name:'AMG8833 Array',kind:'Thermal',association:'Milking station 1',online:true,heartbeat:'Just now',calibration:'Verified'},
{id:'CAM-01',name:'ESP32-CAM Monitor',kind:'Behaviour',association:'Barn Zone B',online:true,heartbeat:'3 min ago',calibration:'Not applicable'},
{id:'MILK-02',name:'Milk Turbidity Probe',kind:'Milk quality',association:'Milking station 2',online:false,heartbeat:'28 min ago',calibration:'Calibration needed'},
{id:'ENV-01',name:'DHT22 Environment',kind:'Environment',association:'Barn Zone A',online:true,heartbeat:'Just now',calibration:'Verified'}];
export function status(score:number|null):Status { if(score===null)return 'offline'; if(score<=25)return 'low'; if(score<=50)return 'moderate'; if(score<=75)return 'high'; return 'critical'; }
export const statusLabel:Record<Status,string>={low:'Low risk',moderate:'Moderate risk',high:'High risk',critical:'Critical risk',offline:'Insufficient data'};
export function sccMessage(a:Animal):string {if(a.score===null)return 'Insufficient data'; if(a.scc!=null)return 'SCC result available'; if(a.score>75)return 'SCC testing recommended'; if(a.score>50)return 'SCC testing should be considered'; return 'SCC testing not currently flagged';}
export const friendlyNum=(n:number)=> new Intl.NumberFormat('en-IN',{maximumFractionDigits:1}).format(n);
export function exampleAnimal(name:string,breed:string,rfid:string,stall:string,type:'Cow'|'Buffalo',age:number):Animal {const id=`DS-COW-${Math.floor(Math.random()*90000+10000)}`;return {...make(id,rfid,name,breed,type,age,stall,0,null,null,null,null,'Collecting baseline'),lastSeen:'No telemetry',notes:'Collecting baseline data',enrolled:new Date().toISOString().slice(0,10)};}
