/**
 * useSearch — Búsqueda geográfica por Internet (Nominatim via backend)
 *
 * Características:
 * - Debounce de 400ms — no hace request por cada letra
 * - Caché en memoria: resultados recientes evitan re-requests idénticos
 * - AbortController: cancela requests anteriores si el usuario sigue escribiendo
 * - Prioriza resultados cercanos al usuario (lat/lon de contexto)
 * - Mínimo 2 caracteres para disparar la búsqueda
 */
import { useState, useEffect, useRef, useCallback } from 'react';
import { SearchResult } from '../types/navigation';
import { CONFIG } from '../constants/config';

const BACKEND = CONFIG.API_BASE_URL || 'http://localhost:8000';
const DEBOUNCE_MS = 400;
const MIN_LENGTH = 2;

// ── Caché en memoria (máx. 50 entradas) ──────────────────────────────────────
const searchCache = new Map<string, SearchResult[]>();
const CACHE_MAX = 50;

function cacheKey(q: string, lat?: number, lon?: number): string {
  return `${q.trim().toLowerCase()}|${(lat ?? 0).toFixed(3)}|${(lon ?? 0).toFixed(3)}`;
}

function cacheGet(key: string): SearchResult[] | undefined {
  return searchCache.get(key);
}

function cacheSet(key: string, results: SearchResult[]): void {
  if (searchCache.size >= CACHE_MAX) {
    const firstKey = searchCache.keys().next().value;
    if (firstKey) searchCache.delete(firstKey);
  }
  searchCache.set(key, results);
}

// ── Hook ──────────────────────────────────────────────────────────────────────
export function useSearch(userLat?: number, userLon?: number) {
  const [query, setQuery]     = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const search = useCallback((q: string) => {
    // Cancelar timer anterior
    if (timerRef.current) clearTimeout(timerRef.current);

    if (!q.trim() || q.trim().length < MIN_LENGTH) {
      setResults([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    timerRef.current = setTimeout(async () => {
      // Cancelar request anterior
      if (abortRef.current) abortRef.current.abort();
      abortRef.current = new AbortController();

      const key = cacheKey(q, userLat, userLon);
      const cached = cacheGet(key);
      if (cached) {
        setResults(cached);
        setLoading(false);
        return;
      }

      try {
        const params = new URLSearchParams({ q: q.trim(), limit: '8' });
        if (userLat !== undefined) params.set('lat', userLat.toString());
        if (userLon !== undefined) params.set('lon', userLon.toString());

        const resp = await fetch(`${BACKEND}/api/search?${params}`, {
          signal: abortRef.current.signal,
        });

        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const data: SearchResult[] = await resp.json();
        cacheSet(key, data);
        setResults(data);
        setError(null);
      } catch (err: any) {
        if (err.name === 'AbortError') return; // Request cancelado — ignorar
        console.warn('[useSearch] Error:', err.message);
        setError('No se pudo buscar. Verifica tu conexión.');
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, DEBOUNCE_MS);
  }, [userLat, userLon]);

  // Disparar búsqueda cuando cambia el query
  useEffect(() => {
    search(query);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [query, search]);

  const clear = useCallback(() => {
    if (abortRef.current) abortRef.current.abort();
    if (timerRef.current) clearTimeout(timerRef.current);
    setQuery('');
    setResults([]);
    setLoading(false);
    setError(null);
  }, []);

  return { query, setQuery, results, loading, error, clear };
}
