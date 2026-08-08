export const CONFIG = {
  // Configuración de Santo Domingo, República Dominicana
  SANTO_DOMINGO_CENTER: {
    latitude: 18.4861,
    longitude: -69.9312,
    latitudeDelta: 0.05,
    longitudeDelta: 0.05,
  },
  // URL del backend FastAPI (local en desarrollo)
  API_BASE_URL: process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000',
  // Intervalos de GPS en tiempo real (ms)
  GPS_UPDATE_INTERVAL_MS: 3000,
  GPS_FASTEST_INTERVAL_MS: 1500,
  // Umbral para recalculado de ruta (metros)
  REROUTE_DISTANCE_THRESHOLD_METERS: 35,
};
