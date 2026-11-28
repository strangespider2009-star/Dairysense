"""DairySense local API. NOT for public deployment without authentication and HTTPS."""
import asyncio
import json
import os
import uuid
from contextlib import asynccontextmanager
from datetime import datetime, timezone, timedelta
from fastapi import FastAPI, Depends, Header, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import select, desc
from sqlalchemy.exc import IntegrityError
from .models import Base,engine,SessionLocal,AnimalRecord,ReadingRecord,ScanRecord,GatewayRecord
from .schemas import AnimalCreate,Telemetry,RfidScan,GatewayHeartbeat
from .risk import calculate_demo_risk

connections:set[WebSocket]=set()
def db_session():
    db=SessionLocal()
    try:yield db
    finally:db.close()

def authenticate_device(x_api_key: str|None=Header(default=None)):
    secret=os.getenv('DAIRYSENSE_DEVICE_API_KEY','')
    if not secret or secret=='replace-with-strong-random-value':
        raise HTTPException(503,'Device authentication is not configured')
    import secrets
    if not x_api_key or not secrets.compare_digest(x_api_key,secret):
        raise HTTPException(401,'Valid device API key required')

async def broadcast(event:dict):
    for ws in list(connections):
        try:await ws.send_json(event)
        except Exception:connections.discard(ws)

def serialize_animal(record:AnimalRecord,db:Session):
    readings=db.scalars(select(ReadingRecord).where(ReadingRecord.animal_id==record.id).order_by(desc(ReadingRecord.timestamp)).limit(48)).all()
    latest=readings[0] if readings else None
    recent=latest and (datetime.now(timezone.utc)-latest.timestamp.replace(tzinfo=timezone.utc))<timedelta(minutes=10)
    def trend(r:ReadingRecord):
        return {'time':r.timestamp.strftime('%H:%M'),'ear':r.ear,'udder':r.udder,'milk':r.milk,'risk':r.score,'humidity':r.humidity,'activity':None}
    # Stale measurements must not be presented as live; screen remains unavailable.
    return {'id':record.id,'rfid':record.rfid,'name':record.name,'breed':record.breed,'type':record.animal_type,'age':record.age,'stall':record.stall,'weight':record.weight,'lactation':record.lactation,'milk':latest.milk if recent and latest and latest.milk is not None else 0,'baselineMilk':0,'ear':latest.ear if recent and latest else None,'udder':latest.udder if recent and latest else None,'turbidity':latest.turbidity if recent and latest else None,'score':latest.score if recent and latest else None,'activity':latest.activity if recent and latest and latest.activity else 'No live data','lastSeen':latest.timestamp.isoformat() if latest else 'No telemetry','history':list(reversed([trend(r) for r in readings])),'enrolled':record.enrolled.strftime('%Y-%m-%d'),'scc':record.scc,'notes':'Live: telemetry is unvalidated screening input'}

def store_telemetry(payload:Telemetry,db:Session):
    animal=db.get(AnimalRecord,payload.animal_id)
    if not animal or animal.rfid!=payload.rfid_uid or animal.farm_id!=payload.farm_id:
        raise ValueError('Animal, RFID and farm association do not match registration')
    # Reject timestamp replay and implausibly stale events before touching latest state.
    stamp=payload.timestamp.astimezone(timezone.utc)
    if stamp<datetime.now(timezone.utc)-timedelta(days=7):raise ValueError('Reading is too old')
    older=db.scalars(select(ReadingRecord).where(ReadingRecord.animal_id==animal.id).order_by(desc(ReadingRecord.timestamp)).limit(8)).all()
    if any(r.timestamp.replace(tzinfo=timezone.utc)==stamp for r in older):raise ValueError('Duplicate timestamp')
    baseline_udder=next((r.udder for r in older if r.udder is not None),None)
    baseline_milk=next((r.milk for r in older if r.milk is not None),None)
    risk=calculate_demo_risk(payload.ear_temperature_c,payload.udder_temperature_c,payload.milk_yield_daily_l,baseline_udder,baseline_milk,payload.milk_turbidity_ntu,payload.activity_status)
    record=ReadingRecord(animal_id=animal.id,timestamp=stamp,ear=payload.ear_temperature_c,udder=payload.udder_temperature_c,milk=payload.milk_yield_daily_l,turbidity=payload.milk_turbidity_ntu,ambient=payload.ambient_temperature_c,humidity=payload.humidity_percent,activity=payload.activity_status,score=risk.score,raw=payload.model_dump_json())
    db.add(record);db.commit()
    return {'animal_id':animal.id,'risk_score':risk.score,'risk_factors':risk.factors,'validation':'demonstration-only'}

@asynccontextmanager
async def lifespan(app:FastAPI):
    Base.metadata.create_all(bind=engine)
    mqtt_client=None
    if os.getenv('MQTT_ENABLED','false').lower()=='true':
        try:
            from .mqtt_bridge import start_mqtt
            mqtt_client=start_mqtt(asyncio.get_running_loop(),broadcast)
        except Exception as exc:print('MQTT initialization failed:',exc)
    yield
    if mqtt_client:mqtt_client.loop_stop();mqtt_client.disconnect()

app=FastAPI(title='DairySense Edge API',version='0.1.0',lifespan=lifespan)
origins=os.getenv('CORS_ORIGINS','http://localhost:3000').split(',')
app.add_middleware(CORSMiddleware,allow_origins=origins,allow_credentials=False,allow_methods=['GET','POST'],allow_headers=['Content-Type','X-API-Key'])

@app.get('/health')
def health():return {'status':'ok','mode':'local prototype'}

@app.get('/api/animals')
def list_animals(db:Session=Depends(db_session)):
    items=db.scalars(select(AnimalRecord).where(AnimalRecord.archived==False).order_by(AnimalRecord.id)).all()
    return {'items':[serialize_animal(a,db) for a in items]}

@app.post('/api/animals',status_code=201)
async def register_animal(data:AnimalCreate,db:Session=Depends(db_session)):
    # Local development only. Secure this endpoint with user auth and farm roles before public use.
    record=AnimalRecord(id='DS-COW-'+uuid.uuid4().hex[:8].upper(),rfid=data.rfid,name=data.name,breed=data.breed,animal_type=data.type,age=data.age,stall=data.stall)
    db.add(record)
    try:db.commit()
    except IntegrityError:db.rollback();raise HTTPException(409,'RFID already registered')
    await broadcast({'type':'registered','animal_id':record.id})
    return serialize_animal(record,db)

@app.get('/api/animals/{animal_id}/readings')
def readings(animal_id:str,limit:int=48,db:Session=Depends(db_session)):
    if not db.get(AnimalRecord,animal_id):raise HTTPException(404,'Animal not found')
    limit=max(1,min(limit,1000))
    return {'items':[{'timestamp':r.timestamp.isoformat(),'ear':r.ear,'udder':r.udder,'milk':r.milk,'risk':r.score,'turbidity':r.turbidity} for r in db.scalars(select(ReadingRecord).where(ReadingRecord.animal_id==animal_id).order_by(desc(ReadingRecord.timestamp)).limit(limit)).all()]}

@app.post('/api/ingest/telemetry',dependencies=[Depends(authenticate_device)])
async def ingest(payload:Telemetry,db:Session=Depends(db_session)):
    try:result=store_telemetry(payload,db)
    except ValueError as exc:raise HTTPException(422,str(exc))
    await broadcast({'type':'telemetry','animal_id':payload.animal_id})
    return result

@app.post('/api/ingest/rfid',dependencies=[Depends(authenticate_device)])
async def ingest_rfid(scan:RfidScan,db:Session=Depends(db_session)):
    db.add(ScanRecord(rfid_uid=scan.rfid_uid,reader_id=scan.reader_id));db.commit()
    await broadcast({'type':'rfid','rfid_uid':scan.rfid_uid,'reader_id':scan.reader_id})
    return {'received':True}

@app.post('/api/ingest/gateway',dependencies=[Depends(authenticate_device)])
async def ingest_gateway(status:GatewayHeartbeat,db:Session=Depends(db_session)):
    device=db.get(GatewayRecord,status.gateway_id)
    if not device:device=GatewayRecord(id=status.gateway_id,farm_id=status.farm_id,last_seen=datetime.now(timezone.utc),status=status.status);db.add(device)
    else:device.last_seen=datetime.now(timezone.utc);device.status=status.status
    db.commit()
    await broadcast({'type':'gateway','online':status.status=='online'})
    return {'received':True}

@app.get('/api/gateway')
def gateway(db:Session=Depends(db_session)):
    items=db.scalars(select(GatewayRecord).order_by(desc(GatewayRecord.last_seen))).all()
    return {'items':[{'id':d.id,'farm_id':d.farm_id,'status':d.status if datetime.now(timezone.utc)-d.last_seen.replace(tzinfo=timezone.utc)<timedelta(minutes=2) else 'offline','last_seen':d.last_seen.isoformat()} for d in items]}

@app.get('/api/scan/last')
def last_scan(db:Session=Depends(db_session)):
    s=db.scalars(select(ScanRecord).order_by(desc(ScanRecord.timestamp)).limit(1)).first()
    return {'rfid_uid':s.rfid_uid,'timestamp':s.timestamp.isoformat()} if s else {'rfid_uid':None}

@app.websocket('/ws')
async def websocket_feed(ws:WebSocket):
    await ws.accept();connections.add(ws)
    try:
        while True:await ws.receive_text()
    except WebSocketDisconnect:pass
    finally:connections.discard(ws)
