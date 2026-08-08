"""
Router: /api/routes

Calcula rutas viales reales usando OSRM (OpenStreetMap Routing Machine).
Incluye fallback local si OSRM no responde.
"""
from fastapi import APIRouter, Query, HTTPException
from app.providers.osrm import get_routes
from app.providers.restrictions import is_route_allowed, map_vehicle_to_osrm_profile

router = APIRouter(prefix="/api/routes", tags=["routes"])


@router.get("")
async def calculate_route(
    start_lat: float = Query(..., description="Latitud de origen"),
    start_lon: float = Query(..., description="Longitud de origen"),
    end_lat: float   = Query(..., description="Latitud de destino"),
    end_lon: float   = Query(..., description="Longitud de destino"),
    alternatives: bool = Query(True, description="Devolver rutas alternativas"),
    vehicle_type: str = Query("car", description="Tipo de vehículo"),
    preference: str = Query("fastest", description="Preferencia de ruta"),
):
    """
    Calcula la ruta óptima entre dos puntos usando OSRM.

    Devuelve:
    - id: identificador de la ruta
    - distanceMeters: distancia en metros
    - durationSeconds: duración estimada en segundos
    - polyline: lista de {latitude, longitude} con la geometría de la ruta
    - isAlternative: true si es una ruta alternativa
    - source: "osrm" o "fallback"
    """
    # 1. Obtener perfil para el proveedor OSRM
    profile = map_vehicle_to_osrm_profile(vehicle_type)

    # 2. Obtener rutas del proveedor
    routes = await get_routes(
        start_lat=start_lat, start_lon=start_lon,
        end_lat=end_lat, end_lon=end_lon,
        alternatives=alternatives,
        profile=profile,
        preference=preference
    )

    # 3. Aplicar motor local de restricciones
    valid_routes = []
    for r in routes:
        if is_route_allowed(r["polyline"], vehicle_type):
            valid_routes.append(r)

    if not valid_routes:
        # En un escenario real intentaríamos generar una alternativa dura
        # Aquí por lo pronto devolvemos la fallback en caso extremo
        from app.providers.osrm import _fallback_route
        valid_routes = _fallback_route(start_lat, start_lon, end_lat, end_lon)

    return valid_routes
