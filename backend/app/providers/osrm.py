"""
OSRM Provider — Cálculo de rutas viales reales.

Usa router.project-osrm.org (instancia pública gratuita).
Incluye fallback local cuando OSRM no responde.
"""
import math
import httpx
from typing import Optional

OSRM_BASE = "http://router.project-osrm.org/route/v1"
TIMEOUT    = 5.0
USER_AGENT = "SDNavApp/1.0"


def _haversine_m(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    R = 6_371_000
    f1, f2 = math.radians(lat1), math.radians(lat2)
    df = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(df / 2) ** 2 + math.cos(f1) * math.cos(f2) * math.sin(dl / 2) ** 2
    return R * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def _fallback_route(
    slat: float, slon: float, elat: float, elon: float
) -> list[dict]:
    """
    Ruta en L (dos tramos rectos) cuando OSRM no responde.
    Aproximación conservadora: ×1.35 de la distancia euclidiana.
    """
    mid_lat, mid_lon = slat, elon
    d = (
        _haversine_m(slat, slon, mid_lat, mid_lon)
        + _haversine_m(mid_lat, mid_lon, elat, elon)
    ) * 1.35
    dist_m   = max(int(d), 200)
    dur_s    = max(int(dist_m / 10), 30)  # ~36 km/h promedio
    return [{
        "id": "fallback_0",
        "distanceMeters": dist_m,
        "durationSeconds": dur_s,
        "polyline": [
            {"latitude": slat, "longitude": slon},
            {"latitude": mid_lat, "longitude": mid_lon},
            {"latitude": elat, "longitude": elon},
        ],
        "isAlternative": False,
        "source": "fallback",
    }]


async def get_routes(
    start_lat: float, start_lon: float,
    end_lat: float, end_lon: float,
    alternatives: bool = True,
    profile: str = "driving",
    preference: str = "fastest"
) -> list[dict]:
    """
    Calcula ruta(s) viales reales usando OSRM basándose en el perfil.
    Si OSRM falla, devuelve una ruta fallback en L.
    """
    url = (
        f"{OSRM_BASE}/{profile}/{start_lon},{start_lat};{end_lon},{end_lat}"
        f"?geometries=geojson&overview=full&alternatives={'true' if alternatives else 'false'}"
        f"&steps=true"
    )
    try:
        async with httpx.AsyncClient(timeout=TIMEOUT) as client:
            resp = await client.get(url, headers={"User-Agent": USER_AGENT})
            if resp.status_code == 200:
                data = resp.json()
                raw_routes = data.get("routes", [])
                if raw_routes:
                    result = []
                    for i, r in enumerate(raw_routes):
                        coords = r["geometry"]["coordinates"]  # [lon, lat]
                        polyline = [{"latitude": lat, "longitude": lon} for lon, lat in coords]
                        
                        # Extraer pasos (maniobras y nombres de calles/elevados/puentes)
                        steps = []
                        legs = r.get("legs", [])
                        if legs:
                            for step in legs[0].get("steps", []):
                                st_name = step.get("name", "").strip()
                                m = step.get("maneuver", {})
                                loc = m.get("location", [0, 0])
                                steps.append({
                                    "name": st_name,
                                    "type": m.get("type", ""),
                                    "modifier": m.get("modifier", ""),
                                    "latitude": loc[1],
                                    "longitude": loc[0],
                                    "distance": round(step.get("distance", 0), 1)
                                })

                        result.append({
                            "id": f"route_{i}",
                            "distanceMeters": round(r.get("distance", 0), 1),
                            "durationSeconds": round(r.get("duration", 0), 1),
                            "polyline": polyline,
                            "steps": steps,
                            "isAlternative": i > 0,
                            "source": "osrm",
                        })
                    return result
    except Exception as exc:
        print(f"[OSRM] Error/timeout: {exc}")

    return _fallback_route(start_lat, start_lon, end_lat, end_lon)
