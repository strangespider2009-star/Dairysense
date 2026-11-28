"""Raspberry Pi MQTT sample publisher.
Set MQTT_TLS, broker credentials and valid ISO 11784/11785 tag reader integration.
Without --demo this script does NOT fabricate hardware readings.
"""
import argparse
import json
import os
import random
import sqlite3
import time
from datetime import datetime, timezone
import paho.mqtt.client as mqtt

BUFFER=os.environ.get('BUFFER_DB','gateway-buffer.db')
HOST=os.environ.get('MQTT_HOST','localhost')
PORT=int(os.environ.get('MQTT_PORT','1883'))
FARM=os.environ.get('FARM_ID','farm01')
ANIMAL=os.environ.get('ANIMAL_ID','DS-COW-001')
RFID=os.environ.get('RFID_UID','982000123456789')

def envelope():
    return {'farm_id':'FARM-001','animal_id':ANIMAL,'rfid_uid':RFID,
       'timestamp':datetime.now(timezone.utc).isoformat(),'ear_temperature_c':None,
       'udder_temperature_c':None,'milk_yield_daily_l':None,
       'milk_turbidity_ntu':None,'ambient_temperature_c':None,
       'humidity_percent':None,'activity_status':None,'gateway_status':'online'}

def demo_packet():
    packet=envelope()
    packet.update(ear_temperature_c=round(37.3+random.uniform(-.18,.18),2),
        udder_temperature_c=round(37.5+random.uniform(-.2,.2),2),
        milk_yield_daily_l=round(13.4+random.uniform(-.3,.3),2),
        milk_turbidity_ntu=12.5,ambient_temperature_c=28.4,
        humidity_percent=67.2,activity_status='normal')
    return packet

def create_buffer():
    db=sqlite3.connect(BUFFER)
    db.execute('CREATE TABLE IF NOT EXISTS pending (id INTEGER PRIMARY KEY AUTOINCREMENT, topic TEXT NOT NULL, payload TEXT NOT NULL)')
    db.commit();return db

def publish_pending(client,db):
    for uid,topic,payload in db.execute('SELECT id,topic,payload FROM pending ORDER BY id LIMIT 50').fetchall():
        info=client.publish(topic,payload,qos=1)
        try:info.wait_for_publish(timeout=8)
        except Exception:break
        if not info.is_published():break
        db.execute('DELETE FROM pending WHERE id=?',(uid,));db.commit()

def main():
    parser=argparse.ArgumentParser(description='DairySense Raspberry Pi gateway')
    parser.add_argument('--demo',action='store_true',help='Explicit synthetic telemetry for testing ONLY')
    parser.add_argument('--once',action='store_true')
    args=parser.parse_args()
    client=mqtt.Client(mqtt.CallbackAPIVersion.VERSION2,client_id=os.environ.get('GATEWAY_ID','RP-01'))
    if os.environ.get('MQTT_USERNAME'):client.username_pw_set(os.environ['MQTT_USERNAME'],os.getenv('MQTT_PASSWORD'))
    if os.environ.get('MQTT_TLS','false').lower()=='true':client.tls_set()
    client.connect(HOST,PORT,keepalive=45);client.loop_start()
    db=create_buffer()
    try:
        while True:
            heartbeat={'gateway_id':'RP-01','farm_id':'FARM-001','status':'online'}
            db.execute('INSERT INTO pending(topic,payload) VALUES (?,?)',(f'dairysense/{FARM}/gateway/status',json.dumps(heartbeat)))
            if args.demo:
                packet=demo_packet()
                db.execute('INSERT INTO pending(topic,payload) VALUES (?,?)',(f'dairysense/{FARM}/cattle/{ANIMAL}/telemetry',json.dumps(packet)))
                print('Demo packet queued:',packet['timestamp'])
            else:
                # Replace with authenticated reader / sensor adapters; never claim fabricated values are live.
                print('Gateway heartbeat only; no real sensors configured.')
            db.commit()
            publish_pending(client,db)
            if args.once:break
            time.sleep(15)
    except KeyboardInterrupt:pass
    finally:db.close();client.loop_stop();client.disconnect()

if __name__=='__main__':main()
