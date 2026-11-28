from datetime import datetime, timezone
from pydantic import BaseModel, Field, field_validator, ConfigDict
from typing import Literal

class AnimalCreate(BaseModel):
    model_config = ConfigDict(extra='forbid')
    name: str = Field(min_length=1, max_length=100)
    rfid: str = Field(min_length=4, max_length=48)
    breed: str = Field(min_length=2, max_length=100)
    type: Literal['Cow','Buffalo']
    age: float = Field(ge=0, le=35)
    stall: str = Field(min_length=1, max_length=25)
    @field_validator('rfid')
    @classmethod
    def no_spaces(cls,v:str)->str:
        if not v.strip().isalnum(): raise ValueError('RFID must contain only letters and numbers')
        return v.strip()

class Telemetry(BaseModel):
    model_config = ConfigDict(extra='ignore')
    farm_id: str = Field(min_length=2,max_length=40)
    animal_id: str = Field(min_length=3,max_length=40)
    rfid_uid: str = Field(min_length=4,max_length=48)
    timestamp: datetime
    ear_temperature_c: float|None = Field(default=None,ge=-30,le=65)
    udder_temperature_c: float|None = Field(default=None,ge=-30,le=65)
    milk_yield_daily_l: float|None = Field(default=None,ge=0,le=150)
    milk_turbidity_ntu: float|None = Field(default=None,ge=0,le=10000)
    ambient_temperature_c: float|None = Field(default=None,ge=-40,le=70)
    humidity_percent: float|None = Field(default=None,ge=0,le=100)
    activity_status: str|None = Field(default=None,max_length=50)
    gateway_status: str|None = Field(default=None,max_length=30)
    @field_validator('timestamp')
    @classmethod
    def require_timezone(cls,v:datetime)->datetime:
        if v.tzinfo is None: raise ValueError('Timestamp must include timezone')
        if v > datetime.now(timezone.utc).replace(microsecond=999999):
            from datetime import timedelta
            if v > datetime.now(timezone.utc)+timedelta(minutes=5):raise ValueError('Future timestamp exceeds tolerance')
        return v

class RfidScan(BaseModel):
    rfid_uid: str = Field(min_length=4,max_length=48)
    reader_id: str = Field(default='RFID-01',max_length=80)

class GatewayHeartbeat(BaseModel):
    gateway_id: str = Field(default='RP-01',max_length=80)
    farm_id: str = Field(default='FARM-001',max_length=40)
    status: Literal['online','offline','degraded'] = 'online'
