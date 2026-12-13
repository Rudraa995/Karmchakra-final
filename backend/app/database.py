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

# SQLite (used for local dev / tests) has no char_length() function, which
# the models' CheckConstraints rely on. Register it so the app can run on
# a local SQLite database.
if DATABASE_URL and DATABASE_URL.startswith("sqlite"):
    from sqlalchemy import event

    @event.listens_for(engine, "connect")
    def _register_sqlite_char_length(dbapi_conn, _record):
        dbapi_conn.create_function("char_length", 1, lambda s: None if s is None else len(s))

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