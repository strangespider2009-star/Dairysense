import os
os.environ['DATABASE_URL']='sqlite:///./test_dairysense.db'
os.environ['DAIRYSENSE_DEVICE_API_KEY']='test-key-123'
from fastapi.testclient import TestClient
from app.main import app

def test_register_and_matching_rfid():
    with TestClient(app) as client:
        r=client.post('/api/animals',json={'name':'Ganga','rfid':'982000000000999','breed':'Gir','type':'Cow','age':4,'stall':'T-01'})
        assert r.status_code in (201,409)
        existing=client.get('/api/animals').json()['items']
        animal=next(a for a in existing if a['rfid']=='982000000000999')
        assert animal['score'] is None
        packet={'farm_id':'FARM-001','animal_id':animal['id'],'rfid_uid':'WRONG-TAG','timestamp':'2026-11-28T10:30:00Z','ear_temperature_c':37.4,'udder_temperature_c':38.2}
        reject=client.post('/api/ingest/telemetry',json=packet,headers={'X-API-Key':'test-key-123'})
        assert reject.status_code==422

def test_device_endpoint_requires_key():
    with TestClient(app) as client:
        r=client.post('/api/ingest/rfid',json={'rfid_uid':'982000000000000'})
        assert r.status_code==401
