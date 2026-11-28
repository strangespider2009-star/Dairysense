"""Optional MQTT bridge. Configure authenticated MQTT over TLS on untrusted networks."""
import asyncio
import json
import os
from .schemas import Telemetry,RfidScan,GatewayHeartbeat
from .models import SessionLocal,ScanRecord,GatewayRecord
from .main import store_telemetry
from datetime import datetime, timezone
import paho.mqtt.client as mqtt

def start_mqtt(loop, broadcast):
    client=mqtt.Client(mqtt.CallbackAPIVersion.VERSION2,client_id='dairysense-backend')
    username=os.getenv('MQTT_USERNAME');password=os.getenv('MQTT_PASSWORD')
    if username:client.username_pw_set(username,password)
    if os.getenv('MQTT_TLS','false').lower()=='true':client.tls_set()
    def connected(client,userdata,flags,reason,properties):
        if reason.is_failure:
            print('MQTT rejected connection',reason);return
        for topic in ('dairysense/+/cattle/+/telemetry','dairysense/+/rfid/scan','dairysense/+/gateway/status'):
            client.subscribe(topic,qos=1)
    def received(client,userdata,msg):
        # Broker must enforce per-publisher ACLs. This layer independently validates cattle identity.
        try:
            payload=json.loads(msg.payload.decode('utf-8'))
            with SessionLocal() as db:
                if msg.topic.endswith('/telemetry'):
                    telemetry=Telemetry.model_validate(payload)
                    if telemetry.animal_id!=msg.topic.split('/')[3]:raise ValueError('MQTT topic animal mismatch')
                    store_telemetry(telemetry,db)
                    event={'type':'telemetry','animal_id':telemetry.animal_id}
                elif msg.topic.endswith('/rfid/scan'):
                    scan=RfidScan.model_validate(payload)
                    db.add(ScanRecord(rfid_uid=scan.rfid_uid,reader_id=scan.reader_id));db.commit()
                    event={'type':'rfid','rfid_uid':scan.rfid_uid}
                elif msg.topic.endswith('/gateway/status'):
                    gateway=GatewayHeartbeat.model_validate(payload)
                    rec=db.get(GatewayRecord,gateway.gateway_id)
                    if not rec:rec=GatewayRecord(id=gateway.gateway_id,farm_id=gateway.farm_id,last_seen=datetime.now(timezone.utc),status=gateway.status);db.add(rec)
                    else:rec.status=gateway.status;rec.last_seen=datetime.now(timezone.utc)
                    db.commit();event={'type':'gateway','online':gateway.status=='online'}
                else:return
            asyncio.run_coroutine_threadsafe(broadcast(event),loop)
        except Exception as exc:print('Rejected MQTT event:',type(exc).__name__,str(exc)[:180])
    client.on_connect=connected;client.on_message=received
    client.connect(os.getenv('MQTT_HOST','localhost'),int(os.getenv('MQTT_PORT','1883')),keepalive=45)
    client.loop_start()
    return client
