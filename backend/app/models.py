from datetime import datetime, timezone
from sqlalchemy import create_engine, Column, Integer, String, Float, DateTime, ForeignKey, Boolean, Text
from sqlalchemy.orm import DeclarativeBase, sessionmaker
import os

DATABASE_URL = os.getenv('DATABASE_URL', 'sqlite:///./dairysense.db')
connect_args = {'check_same_thread': False} if DATABASE_URL.startswith('sqlite') else {}
engine = create_engine(DATABASE_URL, pool_pre_ping=True, connect_args=connect_args)
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)

class Base(DeclarativeBase): pass

class AnimalRecord(Base):
    __tablename__ = 'animals'
    id = Column(String(40), primary_key=True)
    farm_id = Column(String(40), nullable=False, default='FARM-001', index=True)
    rfid = Column(String(48), unique=True, nullable=False, index=True)
    name = Column(String(100), nullable=False)
    breed = Column(String(100), nullable=False)
    animal_type = Column(String(15), nullable=False)
    age = Column(Float, nullable=False)
    stall = Column(String(25), nullable=False)
    weight = Column(Float, nullable=False, default=0)
    lactation = Column(String(70), default='Unspecified')
    enrolled = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    scc = Column(Float, nullable=True)
    archived = Column(Boolean, nullable=False, default=False)

class ReadingRecord(Base):
    __tablename__ = 'readings'
    id = Column(Integer, primary_key=True, autoincrement=True)
    animal_id = Column(String(40), ForeignKey('animals.id'), nullable=False, index=True)
    timestamp = Column(DateTime(timezone=True), nullable=False)
    ear = Column(Float, nullable=True)
    udder = Column(Float, nullable=True)
    milk = Column(Float, nullable=True)
    turbidity = Column(Float, nullable=True)
    ambient = Column(Float, nullable=True)
    humidity = Column(Float, nullable=True)
    activity = Column(String(50), nullable=True)
    score = Column(Integer, nullable=True)
    raw = Column(Text, nullable=True)

class ScanRecord(Base):
    __tablename__ = 'rfid_scans'
    id = Column(Integer, primary_key=True, autoincrement=True)
    rfid_uid = Column(String(48), nullable=False, index=True)
    timestamp = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    reader_id = Column(String(80), nullable=False, default='RP-01')

class GatewayRecord(Base):
    __tablename__ = 'gateways'
    id = Column(String(80), primary_key=True)
    farm_id = Column(String(40), nullable=False)
    last_seen = Column(DateTime(timezone=True), nullable=False)
    status = Column(String(30), nullable=False, default='online')
