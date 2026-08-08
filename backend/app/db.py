"""
Base de datos de la aplicación.

REGLA FUNDAMENTAL:
La BD almacena ÚNICAMENTE información propia de la aplicación:
  - Trip: viajes realizados por el usuario
  - (futuro) User: usuarios autenticados

NO se almacenan datos geográficos públicos (calles, lugares, comercios, etc.)
Esos datos se obtienen dinámicamente desde Internet (Nominatim, OSRM).
"""
from datetime import datetime
from typing import Optional

from sqlalchemy import create_engine, Column, Integer, String, Float, DateTime, Text
from sqlalchemy.orm import declarative_base, sessionmaker

DATABASE_URL = "sqlite:///./navigation.db"

engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False},
    echo=False,
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


# ─── Modelos ──────────────────────────────────────────────────────────────────

class Trip(Base):
    """
    Historial de viajes realizados por el usuario.

    Guarda únicamente lo que HIZO el usuario:
    - Dónde empezó, dónde fue, cuándo, cuánto tardó, qué ruta tomó.
    NO guarda catálogos de lugares ni información geográfica pública.
    """
    __tablename__ = "trips"

    id                    = Column(Integer, primary_key=True, index=True, autoincrement=True)
    session_id            = Column(String(64), index=True, nullable=True)   # ID anónimo del dispositivo

    # Origen
    origin_name           = Column(String(255), nullable=False)
    origin_lat            = Column(Float, nullable=False)
    origin_lon            = Column(Float, nullable=False)

    # Destino
    destination_name      = Column(String(255), nullable=False)
    destination_lat       = Column(Float, nullable=False)
    destination_lon       = Column(Float, nullable=False)

    # Métricas del viaje
    distance_meters       = Column(Float, nullable=False, default=0)
    duration_seconds      = Column(Float, nullable=False, default=0)

    # Ruta recorrida (polilínea en JSON para mostrar en historial)
    route_polyline_json   = Column(Text, nullable=True)

    # Timestamps
    started_at            = Column(DateTime, default=datetime.utcnow, nullable=False)
    completed_at          = Column(DateTime, nullable=True)


# ─── Crear tablas ─────────────────────────────────────────────────────────────
Base.metadata.create_all(bind=engine)


# ─── Dependencia de sesión ────────────────────────────────────────────────────
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
