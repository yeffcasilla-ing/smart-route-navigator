"""
Router: /api/search

Búsqueda geográfica usando Nominatim (OpenStreetMap).
NO utiliza base de datos local — todo viene de Internet.
"""
from fastapi import APIRouter, Query
from typing import Optional
from app.providers.nominatim import search_places, reverse_geocode

router = APIRouter(prefix="/api/search", tags=["search"])


@router.get("")
async def search(
    q: str = Query(..., min_length=2, description="Texto a buscar"),
    lat: Optional[float] = Query(None, description="Latitud actual del usuario"),
    lon: Optional[float] = Query(None, description="Longitud actual del usuario"),
    limit: int = Query(8, ge=1, le=15),
    country: str = Query("do", description="Código de país ISO (ej: 'do' para RD, '' para global)"),
):
    """
    Busca lugares por nombre usando Nominatim/OSM.

    Devuelve resultados con:
    - name: nombre del lugar
    - address: dirección corta
    - latitude, longitude: coordenadas
    - category: tipo de lugar (amenity, highway, shop, etc.)
    - place_id: ID interno de OSM

    Los resultados se ordenan por relevancia y proximidad al usuario.
    Los resultados frecuentes se cachean 5 minutos en memoria.
    """
    results = await search_places(q=q, lat=lat, lon=lon, limit=limit, country_code=country)
    return results


@router.get("/reverse")
async def reverse(
    lat: float = Query(..., description="Latitud"),
    lon: float = Query(..., description="Longitud"),
):
    """
    Geocodificación inversa: obtiene el nombre de un lugar a partir de coordenadas.
    Útil para mostrar la dirección actual del usuario.
    """
    result = await reverse_geocode(lat=lat, lon=lon)
    if not result:
        return {"name": "Ubicación desconocida", "address": "", "latitude": lat, "longitude": lon}
    return result
