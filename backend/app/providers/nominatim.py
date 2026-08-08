"""
Nominatim Provider — Búsqueda geográfica por Internet (OpenStreetMap).

Características:
- Caché en memoria LRU (100 entradas) para no repetir búsquedas idénticas
- Rate-limit integrado: 400ms entre requests al mismo endpoint
- User-Agent correcto para respetar las políticas de Nominatim
- Prioridad por proximidad al usuario (lat/lon de contexto)
- Sin API key — gratuito

Política de uso: https://operations.osmfoundation.org/policies/nominatim/
"""

import asyncio
import time
from typing import Optional
import httpx

# ─── Caché en memoria ────────────────────────────────────────────────────────
# Máximo 200 entradas; si se supera, se descarta la más antigua (FIFO simple)
_cache: dict[str, tuple[float, list]] = {}  # key → (timestamp, results)
_CACHE_TTL   = 300   # segundos — 5 minutos
_CACHE_MAX   = 200
_LAST_REQ_TS = 0.0
_MIN_INTERVAL = 0.35  # 350ms entre requests a Nominatim

# User-Agent requerido por las políticas de Nominatim
_USER_AGENT = "SDNavApp/1.0 (Santo Domingo GPS Navigation; educational project)"


def _cache_key(q: str, lat: Optional[float], lon: Optional[float]) -> str:
    return f"{q.strip().lower()}|{round(lat or 0, 3)}|{round(lon or 0, 3)}"


def _cache_get(key: str) -> Optional[list]:
    if key in _cache:
        ts, data = _cache[key]
        if time.time() - ts < _CACHE_TTL:
            return data
        del _cache[key]
    return None


def _cache_set(key: str, data: list) -> None:
    global _cache
    if len(_cache) >= _CACHE_MAX:
        oldest = next(iter(_cache))
        del _cache[oldest]
    _cache[key] = (time.time(), data)


async def _rate_limit() -> None:
    global _LAST_REQ_TS
    now = time.time()
    wait = _MIN_INTERVAL - (now - _LAST_REQ_TS)
    if wait > 0:
        await asyncio.sleep(wait)
    _LAST_REQ_TS = time.time()


async def search_places(
    q: str,
    lat: Optional[float] = None,
    lon: Optional[float] = None,
    limit: int = 8,
    country_code: str = "do",  # República Dominicana por defecto
) -> list[dict]:
    """
    Busca lugares usando Nominatim (OpenStreetMap).

    Args:
        q: Texto a buscar (ej. "Ágora Mall", "Av. 27 de Febrero")
        lat, lon: Posición actual del usuario para priorizar resultados cercanos
        limit: Número máximo de resultados
        country_code: Código de país ISO para restringir búsqueda (default: "do")

    Returns:
        Lista de resultados con {name, address, latitude, longitude, place_id, category}
    """
    q = q.strip()
    if not q or len(q) < 2:
        return []

    key = _cache_key(q, lat, lon)
    cached = _cache_get(key)
    if cached is not None:
        return cached

    await _rate_limit()

    params: dict = {
        "q": q,
        "format": "jsonv2",
        "limit": min(limit, 15),
        "addressdetails": 1,
        "extratags": 1,
        "namedetails": 1,
        "accept-language": "es",
    }

    # Restringir al país si se pasa country_code
    if country_code:
        params["countrycodes"] = country_code

    # Viewbox centrado en el usuario para priorizar resultados cercanos
    if lat and lon:
        delta = 0.5  # ~55km en cada dirección
        params["viewbox"] = f"{lon - delta},{lat - delta},{lon + delta},{lat + delta}"
        params["bounded"] = 0  # no exclusivo, solo priorizar

    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            resp = await client.get(
                "https://nominatim.openstreetmap.org/search",
                params=params,
                headers={"User-Agent": _USER_AGENT, "Accept-Language": "es"}
            )
            if resp.status_code != 200:
                return []

            data = resp.json()
            results = []
            for item in data:
                addr = item.get("address", {})
                # Construir nombre legible
                name = (
                    item.get("namedetails", {}).get("name:es")
                    or item.get("namedetails", {}).get("name")
                    or item.get("display_name", "").split(",")[0]
                )
                # Dirección corta (calle + ciudad)
                street = addr.get("road") or addr.get("pedestrian") or addr.get("neighbourhood") or ""
                city = addr.get("city") or addr.get("town") or addr.get("municipality") or addr.get("county") or ""
                address_short = ", ".join(filter(bool, [street, city]))
                if not address_short:
                    address_short = ", ".join(item.get("display_name", "").split(",")[:2])

                results.append({
                    "place_id": item.get("place_id"),
                    "name": name,
                    "address": address_short,
                    "latitude": float(item["lat"]),
                    "longitude": float(item["lon"]),
                    "category": item.get("category", ""),
                    "type": item.get("type", ""),
                    "importance": float(item.get("importance", 0)),
                })

            # Ordenar por importancia (OSM asigna mayor importancia a lugares más relevantes)
            results.sort(key=lambda x: x["importance"], reverse=True)
            _cache_set(key, results)
            return results

    except Exception as e:
        print(f"[Nominatim] Error en búsqueda '{q}': {e}")
        return []


async def reverse_geocode(lat: float, lon: float) -> Optional[dict]:
    """
    Geocodificación inversa: dadas coordenadas, devuelve el nombre del lugar.
    Útil para mostrar la dirección actual del usuario.
    """
    key = f"rev|{round(lat, 4)}|{round(lon, 4)}"
    cached = _cache_get(key)
    if cached is not None:
        return cached[0] if cached else None

    await _rate_limit()

    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            resp = await client.get(
                "https://nominatim.openstreetmap.org/reverse",
                params={"lat": lat, "lon": lon, "format": "jsonv2", "accept-language": "es"},
                headers={"User-Agent": _USER_AGENT, "Accept-Language": "es"}
            )
            if resp.status_code != 200:
                return None
            data = resp.json()
            addr = data.get("address", {})
            result = {
                "name": data.get("display_name", "").split(",")[0],
                "address": ", ".join(data.get("display_name", "").split(",")[:2]),
                "latitude": lat,
                "longitude": lon,
            }
            _cache_set(key, [result])
            return result
    except Exception as e:
        print(f"[Nominatim] Error en reverse geocode: {e}")
        return None
