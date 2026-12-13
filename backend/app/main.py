import os
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from .database import Base, SessionLocal, engine
from . import catalog_models  # noqa: F401  (registers catalog tables)
from .auth_models import Registration, Login
from .catalog_seed import seed_catalog
from .routes.tree import router as tree_router
from .routes.emergency import router as emergency_router
from .routes.animal import router as animal_router
from .routes.auth import router as auth_router
from .routes.karma import router as karma_router
from .routes.dashboard import router as dashboard_router
from .routes.catalog import router as catalog_router
from .routes.admin import router as admin_router

Base.metadata.create_all(bind=engine)
_seed_db = SessionLocal()
try:
    seed_catalog(_seed_db)
finally:
    _seed_db.close()

app = FastAPI(
    title="Karmachakra API",
    version="1.0.0"
)

# ---- CORS: which websites may call this API from a browser ----
# Local development is always allowed (http://localhost:<any port> and http://127.0.0.1:<any port>),
# so Live Server / VS Code preview keep working. For a real website, list its address in .env:
#   ALLOWED_ORIGINS=https://my-site.example,https://www.my-site.example
# If you open the HTML pages directly as files (file://), add the word  null  to that list.
EXTRA_ORIGINS = [o.strip() for o in os.getenv("ALLOWED_ORIGINS", "").split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=EXTRA_ORIGINS,
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_credentials=False,  # we use the Authorization header (token), not cookies
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "Accept"],
)


@app.middleware("http")
async def add_security_headers(request, call_next):
    response = await call_next(request)
    # Stops browsers from "guessing" a file type (for example treating an upload as a script).
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    return response


UPLOAD_DIR = Path("app/uploads")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

app.mount(
    "/uploads",
    StaticFiles(directory=str(UPLOAD_DIR)),
    name="uploads"
)

app.include_router(tree_router)
app.include_router(emergency_router)
app.include_router(animal_router)
app.include_router(auth_router)
app.include_router(karma_router)
app.include_router(dashboard_router)
app.include_router(catalog_router)
app.include_router(admin_router)


@app.get("/")
def home():
    return {
        "message": "Karmachakra API is running"
    }


@app.get("/health")
def health():
    return {
        "status": "healthy"
    }