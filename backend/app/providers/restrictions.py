"""
Vehicle Restriction Engine

Capa propia para aplicar restricciones de vehículos basadas en las limitaciones reales de cada uno.
Si OSRM no provee la distinción exacta, este motor penaliza o restringe rutas
que atraviesen zonas prohibidas (ej. elevados/túneles en RD prohibidos para motos o camiones).
"""
import math
from typing import Optional

# Coordenadas aproximadas de ejemplo (polígonos/radios) de estructuras restringidas en Santo Domingo
# (Estos son datos factuales genéricos, la arquitectura permite extenderlos)
RESTRICTED_ZONES = {
    "elevado_27_febrero": {
        "lat": 18.4721, "lon": -69.9320, "radius_m": 300,
        "restricted_for": ["motorcycle", "truck", "bicycle", "pedestrian"]
    },
    "tunel_27_febrero": {
        "lat": 18.4680, "lon": -69.9190, "radius_m": 400,
        "restricted_for": ["motorcycle", "truck", "bicycle", "pedestrian"]
    }
}

def _haversine_m(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    R = 6_371_000
    f1, f2 = math.radians(lat1), math.radians(lat2)
    df = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(df / 2) ** 2 + math.cos(f1) * math.cos(f2) * math.sin(dl / 2) ** 2
    return R * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def is_route_allowed(polyline: list[dict], vehicle_type: str) -> bool:
    """
    Evalúa si la ruta (polilínea) atraviesa zonas prohibidas para el tipo de vehículo.
    """
    if vehicle_type in ["car", "suv"]:
        return True  # Sin restricciones mayores por defecto

    # Revisar cada zona restringida
    for zone_name, zone in RESTRICTED_ZONES.items():
        if vehicle_type in zone["restricted_for"]:
            # Revisar si la polilínea entra en el radio de la zona
            for pt in polyline:
                dist = _haversine_m(pt["latitude"], pt["longitude"], zone["lat"], zone["lon"])
                if dist <= zone["radius_m"]:
                    print(f"[Restrictions] Ruta bloqueada para {vehicle_type}: Entra en {zone_name}")
                    return False
    return True

def map_vehicle_to_osrm_profile(vehicle_type: str) -> str:
    """
    Mapea nuestro VehicleType detallado a los 3 perfiles básicos de OSRM (driving, bike, foot).
    """
    if vehicle_type == "bicycle":
        return "bike"
    elif vehicle_type == "pedestrian":
        return "foot"
    else:
        return "driving"
