from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .core.config import settings
from .core.db import Base, engine
from .models.models import User, Complaint, Evidence
from .api.auth import router as auth_router
from .api.ai import router as ai_router
from .api.complaints import router as complaints_router
from .api.modules import router as modules_router
from .api.police import router as police_router

@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield

app = FastAPI(title=settings.app_name, version="1.0.0", lifespan=lifespan)

origins = [x.strip() for x in settings.cors_origins.split(",") if x.strip()]
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

app.include_router(auth_router)
app.include_router(ai_router)
app.include_router(complaints_router)
app.include_router(modules_router)
app.include_router(police_router)

@app.get("/api/health")
def health():
    return {"status": "ok", "service": settings.app_name}
