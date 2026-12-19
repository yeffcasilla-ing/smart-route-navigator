/**
 * Tipos base de navegación
 */

export type VehicleType = 'car' | 'motorcycle' | 'truck' | 'bus' | 'suv' | 'bicycle' | 'pedestrian';
export type RoutePreference = 'fastest' | 'shortest' | 'avoid_tolls';

export interface GPSLocation {
  latitude: number;
  longitude: number;
  speed: number | null;
  heading: number | null;
  altitude: number | null;
  accuracy: number | null;
  timestamp: number;
}

export interface RoutePoint {
  latitude: number;
  longitude: number;
}

export interface RouteStep {
  name: string;
  type: string;
  modifier: string;
  latitude: number;
  longitude: number;
  distance: number;
}

export interface NavigationRoute {
  id: string;
  name: string;
  distanceMeters: number;
  durationSeconds: number;
  polyline: RoutePoint[];
  steps?: RouteStep[];
  isAlternative?: boolean;
  source?: 'osrm' | 'fallback';
  vehicleType?: VehicleType;
  preference?: RoutePreference;
}

/**
 * Resultado de búsqueda geográfica (Nominatim)
 */
export interface SearchResult {
  place_id: number | string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  category: string;
  type: string;
  importance: number;
}

/**
 * Viaje guardado en el historial
 */
export interface Trip {
  id: number;
  origin_name: string;
  origin_lat: number;
  origin_lon: number;
  destination_name: string;
  destination_lat: number;
  destination_lon: number;
  distance_meters: number;
  duration_seconds: number;
  started_at: string;
  created_at?: string;
  completed_at: string | null;
  session_id: string | null;
  has_route: boolean;
}

export interface NavigationState {
  currentLocation: GPSLocation | null;
  selectedRoute: NavigationRoute | null;
  alternativeRoutes: NavigationRoute[];
  isNavigating: boolean;
  isSimulating: boolean;
  remainingDistanceMeters: number;
  remainingDurationSeconds: number;
  currentSpeedKmh: number;
}
