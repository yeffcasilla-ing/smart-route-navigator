"""
Router: /api/trips

Historial de viajes del usuario.
La BD almacena ÚNICAMENTE lo que hizo el usuario (origen, destino, ruta recorrida).
NO almacena datos geográficos públicos (esos vienen de Internet).
"""
import json
from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.db import get_db, Trip

router = APIRouter(prefix="/api/trips", tags=["trips"])


# ── Schemas de entrada / salida ──────────────────────────────────────────────

class TripCreate(BaseModel):
    origin_name: str
    origin_lat: float
    origin_lon: float
    destination_name: str
    destination_lat: float
    destination_lon: float
    distance_meters: float
    duration_seconds: float
    route_polyline: Optional[list[dict]] = None  # [{latitude, longitude}, ...]
    session_id: Optional[str] = None              # ID de sesión anónima del dispositivo


class TripResponse(BaseModel):
    id: int
    origin_name: str
    origin_lat: float
    origin_lon: float
    destination_name: str
    destination_lat: float
    destination_lon: float
    distance_meters: float
    duration_seconds: float
    started_at: datetime
    completed_at: Optional[datetime]
    session_id: Optional[str]
    has_route: bool

    class Config:
        from_attributes = True


# ── Endpoints ────────────────────────────────────────────────────────────────

@router.post("", response_model=TripResponse, status_code=201)
def create_trip(body: TripCreate, db: Session = Depends(get_db)):
    """
    Guarda un viaje completado.
    Llamar cuando el usuario llega a su destino.
    """
    route_json = json.dumps(body.route_polyline) if body.route_polyline else None
    trip = Trip(
        origin_name=body.origin_name,
        origin_lat=body.origin_lat,
        origin_lon=body.origin_lon,
        destination_name=body.destination_name,
        destination_lat=body.destination_lat,
        destination_lon=body.destination_lon,
        distance_meters=body.distance_meters,
        duration_seconds=body.duration_seconds,
        route_polyline_json=route_json,
        started_at=datetime.utcnow(),
        completed_at=datetime.utcnow(),
        session_id=body.session_id,
    )
    db.add(trip)
    db.commit()
    db.refresh(trip)
    return TripResponse(
        id=trip.id,
        origin_name=trip.origin_name,
        origin_lat=trip.origin_lat,
        origin_lon=trip.origin_lon,
        destination_name=trip.destination_name,
        destination_lat=trip.destination_lat,
        destination_lon=trip.destination_lon,
        distance_meters=trip.distance_meters,
        duration_seconds=trip.duration_seconds,
        started_at=trip.started_at,
        completed_at=trip.completed_at,
        session_id=trip.session_id,
        has_route=trip.route_polyline_json is not None,
    )


@router.get("", response_model=list[TripResponse])
def list_trips(
    session_id: Optional[str] = Query(None, description="Filtrar por sesión del dispositivo"),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    """
    Devuelve el historial de viajes. Ordenados del más reciente al más antiguo.
    Filtra opcionalmente por session_id para mostrar solo los del dispositivo.
    """
    q = db.query(Trip).order_by(Trip.started_at.desc())
    if session_id:
        q = q.filter(Trip.session_id == session_id)
    trips = q.limit(limit).all()
    return [
        TripResponse(
            id=t.id,
            origin_name=t.origin_name,
            origin_lat=t.origin_lat,
            origin_lon=t.origin_lon,
            destination_name=t.destination_name,
            destination_lat=t.destination_lat,
            destination_lon=t.destination_lon,
            distance_meters=t.distance_meters,
            duration_seconds=t.duration_seconds,
            started_at=t.started_at,
            completed_at=t.completed_at,
            session_id=t.session_id,
            has_route=t.route_polyline_json is not None,
        )
        for t in trips
    ]


@router.get("/{trip_id}")
def get_trip(trip_id: int, db: Session = Depends(get_db)):
    """
    Devuelve un viaje específico con su polilínea completa para mostrar en el mapa.
    """
    trip = db.query(Trip).filter(Trip.id == trip_id).first()
    if not trip:
        raise HTTPException(status_code=404, detail="Viaje no encontrado")
    return {
        "id": trip.id,
        "origin_name": trip.origin_name,
        "origin_lat": trip.origin_lat,
        "origin_lon": trip.origin_lon,
        "destination_name": trip.destination_name,
        "destination_lat": trip.destination_lat,
        "destination_lon": trip.destination_lon,
        "distance_meters": trip.distance_meters,
        "duration_seconds": trip.duration_seconds,
        "started_at": trip.started_at,
        "completed_at": trip.completed_at,
        "session_id": trip.session_id,
        "route_polyline": json.loads(trip.route_polyline_json) if trip.route_polyline_json else [],
    }


@router.delete("/{trip_id}", status_code=204)
def delete_trip(trip_id: int, db: Session = Depends(get_db)):
    """Elimina un viaje del historial."""
    trip = db.query(Trip).filter(Trip.id == trip_id).first()
    if not trip:
        raise HTTPException(status_code=404, detail="Viaje no encontrado")
    db.delete(trip)
    db.commit()
