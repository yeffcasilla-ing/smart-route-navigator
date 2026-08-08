"""
Santo Domingo GPS Navigation System — API Backend

Arquitectura de proveedores:
  SearchProvider → Nominatim (OpenStreetMap) — búsqueda por Internet
  RouteProvider  → OSRM — rutas viales reales por Internet
  DB             → SQLite/PostgreSQL — SOLO datos del usuario (viajes, historial)

Los datos geográficos públicos (calles, lugares, comercios) se obtienen
dinámicamente de Internet y NO se almacenan en la BD propia.
"""
from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import text

from app.config.settings import settings
from app.db import get_db

# Routers
from app.routers.search import router as search_router
from app.routers.routes import router as routes_router
from app.routers import search, routes, trips, voice

# ─── App ─────────────────────────────────────────────────────────────────────
app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="API de navegación GPS para Santo Domingo, RD. Búsqueda y rutas vía Internet.",
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
    docs_url="/docs",
    redoc_url="/redoc",
)

# ─── CORS ─────────────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Routers ──────────────────────────────────────────────────────────────────
app.include_router(search_router)   # /api/search  — Nominatim (Internet)
app.include_router(routes_router)   # /api/routes  — OSRM (Internet)
app.include_router(trips.router)
app.include_router(voice.router)    # /api/trips   — Historial del usuario (BD)


# ─── Root ─────────────────────────────────────────────────────────────────────
@app.get("/", tags=["system"])
def read_root():
    return {
        "system":      settings.PROJECT_NAME,
        "version":     settings.VERSION,
        "environment": settings.ENVIRONMENT,
        "status":      "operational",
        "providers": {
            "search": "Nominatim (OpenStreetMap) — Internet",
            "routes": "OSRM (OpenStreetMap Routing Machine) — Internet",
            "storage": "SQLite — Solo datos del usuario",
        },
    }


# ─── Health ───────────────────────────────────────────────────────────────────
@app.get("/health", tags=["system"])
def health_check(db: Session = Depends(get_db)):
    try:
        db.execute(text("SELECT 1"))
        db_status = "connected"
    except Exception as e:
        db_status = f"error: {e}"

    return {
        "status":      "healthy" if db_status == "connected" else "degraded",
        "database":    db_status,
        "environment": settings.ENVIRONMENT,
    }


# ─── Entry point ──────────────────────────────────────────────────────────────
if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
