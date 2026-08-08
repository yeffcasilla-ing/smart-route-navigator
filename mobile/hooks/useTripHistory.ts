import { useState, useCallback, useEffect } from 'react';
import { Trip, NavigationRoute } from '../types/navigation';
import { CONFIG } from '../constants/config';
import * as Crypto from 'expo-crypto';

const BACKEND = CONFIG.API_BASE_URL || 'http://localhost:8000';

// Sesión anónima simple para identificar los viajes de este dispositivo
let sessionId = '';
async function getSessionId() {
  if (sessionId) return sessionId;
  // En un entorno real se usaría AsyncStorage para persistir, 
  // aquí generamos uno aleatorio por ejecución para simplicidad.
  sessionId = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    Math.random().toString()
  );
  return sessionId.substring(0, 16);
}

export function useTripHistory() {
  const [history, setHistory] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchHistory = useCallback(async () => {
    try {
      setLoading(true);
      const sid = await getSessionId();
      const resp = await fetch(`${BACKEND}/api/trips?session_id=${sid}`);
      if (resp.ok) {
        const data = await resp.json();
        setHistory(data);
      }
    } catch (e) {
      console.warn('[useTripHistory] Error fetching:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  const saveTrip = useCallback(async (
    originLat: number, originLon: number, originName: string,
    destLat: number, destLon: number, destName: string,
    route: NavigationRoute
  ) => {
    try {
      const sid = await getSessionId();
      const payload = {
        origin_name: originName,
        origin_lat: originLat,
        origin_lon: originLon,
        destination_name: destName,
        destination_lat: destLat,
        destination_lon: destLon,
        distance_meters: route.distanceMeters,
        duration_seconds: route.durationSeconds,
        route_polyline: route.polyline,
        session_id: sid,
      };

      const resp = await fetch(`${BACKEND}/api/trips`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (resp.ok) {
        // Refrescar historial
        fetchHistory();
      }
    } catch (e) {
      console.warn('[useTripHistory] Error saving trip:', e);
    }
  }, [fetchHistory]);

  // Cargar historial al iniciar
  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  return { history, loading, fetchHistory, saveTrip };
}
