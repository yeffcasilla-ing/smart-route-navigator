import { useState, useEffect } from 'react';
import { Platform } from 'react-native';
import { GPSLocation } from '../types/navigation';

// Cargar expo-location únicamente en plataformas móviles nativas para evitar caídas en el navegador
let LocationModule: any = null;
if (Platform.OS !== 'web') {
  try {
    LocationModule = require('expo-location');
  } catch (e) {
    console.warn('No se pudo cargar expo-location nativo:', e);
  }
}

// Punto de partida fijo en Santo Domingo (Av. Winston Churchill con Av. 27 de Febrero)
const INITIAL_LOCATION: GPSLocation = {
  latitude: 18.4682,
  longitude: -69.9408,
  speed: 0,
  heading: 0,
  altitude: 45,
  accuracy: 5,
  timestamp: Date.now(),
};

export function useGPSLocation(isSimulating: boolean = false) {
  const [location, setLocation] = useState<GPSLocation>(INITIAL_LOCATION);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [permissionStatus, setPermissionStatus] = useState<string | null>(null);

  useEffect(() => {
    let subscription: any = null;

    async function startTracking() {
      if (Platform.OS === 'web' || isSimulating) {
        setPermissionStatus('granted');
        // Mantener posición inicial fija y estable sin bucle aleatorio de movimiento
        setLocation(INITIAL_LOCATION);
      } else {
        // GPS Real en tiempo real para Android / iOS usando expo-location
        if (LocationModule) {
          try {
            const { status } = await LocationModule.requestForegroundPermissionsAsync();
            setPermissionStatus(status);
            
            if (status !== 'granted') {
              setErrorMsg('Permiso de ubicación denegado.');
              return;
            }

            subscription = await LocationModule.watchPositionAsync(
              {
                accuracy: LocationModule.Accuracy.BestForNavigation,
                timeInterval: 2000,
                distanceInterval: 5,
              },
              (loc: any) => {
                setLocation({
                  latitude: loc.coords.latitude,
                  longitude: loc.coords.longitude,
                  speed: loc.coords.speed ?? 0,
                  heading: loc.coords.heading ?? 0,
                  altitude: loc.coords.altitude ?? 0,
                  accuracy: loc.coords.accuracy ?? 5,
                  timestamp: loc.timestamp,
                });
              }
            );
          } catch (err: any) {
            setErrorMsg(err.message || 'Error al obtener ubicación nativa.');
          }
        } else {
          setErrorMsg('Módulo de ubicación no disponible.');
        }
      }
    }

    startTracking();

    return () => {
      if (subscription) subscription.remove();
    };
  }, [isSimulating]);

  return { location, errorMsg, permissionStatus };
}
