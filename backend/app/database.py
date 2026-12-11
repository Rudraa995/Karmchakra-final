import os
from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")

if not DATABASE_URL:
    raise ValueError("DATABASE_URL is missing. Add it to your .env file.")

engine = create_engine(
    DATABASE_URL,
    # Supabase is a remote pooler (~280ms RTT from here): the default
    # pool_pre_ping adds a full round-trip to EVERY request, and connections
    # left idle get recycled by the pooler causing ~2s reconnect stalls.
    # Recycle proactively instead of pinging on every checkout.
    pool_pre_ping=False,
    pool_recycle=240,
    pool_size=10,
    max_overflow=5,
    pool_timeout=30,
)

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()