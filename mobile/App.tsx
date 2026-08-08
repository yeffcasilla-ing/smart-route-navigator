import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  StyleSheet, Text, View, SafeAreaView, TextInput, TouchableOpacity,
  ScrollView, Animated, Platform, StatusBar, Vibration
} from 'react-native';
import { COLORS } from './constants/colors';
import { CONFIG } from './constants/config';
import { useGPSLocation } from './hooks/useGPSLocation';
import { useSearch } from './hooks/useSearch';
import { useTripHistory } from './hooks/useTripHistory';
import { useSettings } from './hooks/useSettings';
import { useVoiceNavigation } from './hooks/useVoiceNavigation';
import { CustomMapView, MapViewRef } from './components/MapView';
import { SettingsPanel } from './components/SettingsPanel';
import { BottomTabBar, TabType } from './components/BottomTabBar';
import { ExploreView } from './views/ExploreView';
import { SavedView } from './views/SavedView';
import { TripsView } from './views/TripsView';
import { ProfileView } from './views/ProfileView';
import { NavigationRoute, RoutePoint } from './types/navigation';

// ═══════════════════════════════════════════════════════════════
//  UTILIDADES GEOMÉTRICAS
// ═══════════════════════════════════════════════════════════════
function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const f1 = lat1 * Math.PI / 180, f2 = lat2 * Math.PI / 180;
  const df = (lat2 - lat1) * Math.PI / 180;
  const dl = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(df / 2) ** 2 + Math.cos(f1) * Math.cos(f2) * Math.sin(dl / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function bearing(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const dl = (lon2 - lon1) * Math.PI / 180;
  const y = Math.sin(dl) * Math.cos(lat2 * Math.PI / 180);
  const x = Math.cos(lat1 * Math.PI / 180) * Math.sin(lat2 * Math.PI / 180)
          - Math.sin(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.cos(dl);
  return ((Math.atan2(y, x) * 180 / Math.PI) + 360) % 360;
}

/** Densifica polilínea a puntos cada `step` metros para movimiento suave en carril */
function densify(pts: RoutePoint[], step = 7): RoutePoint[] {
  if (!pts || pts.length < 2) return pts || [];
  const out: RoutePoint[] = [pts[0]];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const d = haversineMeters(a.latitude, a.longitude, b.latitude, b.longitude);
    if (d > step) {
      const n = Math.floor(d / step);
      for (let s = 1; s <= n; s++) {
        const t = s / (n + 1);
        out.push({ latitude: a.latitude + (b.latitude - a.latitude) * t, longitude: a.longitude + (b.longitude - a.longitude) * t });
      }
    }
    out.push(b);
  }
  return out;
}

/** Formatea segundos → "X min" o "X h Y min" */
function fmtTime(seconds: number): string {
  const m = Math.round(seconds / 60);
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)} h ${m % 60} min`;
}

/** Formatea metros → "X m" o "X.X km" */
function fmtDist(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

// ═══════════════════════════════════════════════════════════════
//  COMPONENTE PRINCIPAL
// ═══════════════════════════════════════════════════════════════
export default function App() {
  const [isSimulating] = useState(true);
  const { location } = useGPSLocation(isSimulating);
  const mapRef = useRef<MapViewRef>(null);

  // ── Estado de ruta ──────────────────────────────────────────
  const [selectedRoute, setSelectedRoute]     = useState<NavigationRoute | null>(null);
  const [altRoute, setAltRoute]               = useState<NavigationRoute | null>(null);
  const [densePolyline, setDensePolyline]     = useState<RoutePoint[]>([]);

  // ── Estado de búsqueda ──────────────────────────────────────
  const { query, setQuery, results, loading: loadingSearch, clear: clearSearch } = useSearch(location.latitude, location.longitude);
  const [loadingRoute, setLoadingRoute]       = useState(false);

  // ── Estado de destino ───────────────────────────────────────
  const [destCoords, setDestCoords]           = useState<RoutePoint | null>(null);
  const [destName, setDestName]               = useState('');

  // ── Estado de navegación ────────────────────────────────────
  const [isNavigating, setIsNavigating]       = useState(false);
  const [navKey, setNavKey]                   = useState(0);
  const [position, setPosition]              = useState<RoutePoint | null>(null);
  const [heading, setHeading]                = useState(0);
  const [speed, setSpeed]                    = useState(0);
  const [remainDist, setRemainDist]          = useState(0);
  const [remainTime, setRemainTime]          = useState(0);
  const [turnText, setTurnText]              = useState('Continúa recto');
  const [turnDist, setTurnDist]              = useState(0);
  const [arrived, setArrived]               = useState(false);

  // ── Historial de Viajes ─────────────────────────────────────
  const { saveTrip } = useTripHistory();

  // ── Tab Activo (Rumbo UI) ───────────────────────────────────
  const [activeTab, setActiveTab] = useState<TabType>('map');

  // ── Configuración (Settings) ─────────────────────────────────
  const { settings, updateSettings } = useSettings();
  const [showSettings, setShowSettings] = useState(false);

  // ── Voz ─────────────────────────────────────────────────────
  useVoiceNavigation(turnText, settings.voiceNavigation);

  // ── Animaciones ─────────────────────────────────────────────
  const bottomAnim = useRef(new Animated.Value(0)).current;
  const hudAnim    = useRef(new Animated.Value(-180)).current;

  const BACKEND = CONFIG.API_BASE_URL || 'http://localhost:8000';

  // Coordenadas del mapa (posición actual o vehículo simulado)
  const mapLat = position?.latitude  ?? location.latitude;
  const mapLon = position?.longitude ?? location.longitude;

  // ── Ref de handleSelect para evitar closure stale ────────────
  const handleSelectRef = useRef<(d: any) => void>();

  const handleSelect = useCallback(async (dest: any) => {
    if (!dest?.latitude || !dest?.longitude) return;
    const name = dest.name || 'Punto seleccionado';
    setDestName(name);
    setDestCoords({ latitude: dest.latitude, longitude: dest.longitude });
    clearSearch();
    setArrived(false);
    setLoadingRoute(true);
    setActiveTab('map'); // Cambiar automáticamente a la pestaña mapa al seleccionar destino

    const sLat = location.latitude, sLon = location.longitude;
    const eLat = dest.latitude,     eLon = dest.longitude;
    let routes: any[] = [];

    try {
      const url = `${BACKEND}/api/routes?start_lat=${sLat}&start_lon=${sLon}&end_lat=${eLat}&end_lon=${eLon}&vehicle_type=${settings.vehicleType}&preference=${settings.routePreference}`;
      const r = await fetch(url);
      if (r.ok) routes = await r.json();
    } catch { /* fallback local */ }

    if (!routes?.length) {
      const mid = { latitude: sLat, longitude: eLon };
      const d = Math.round(
        haversineMeters(sLat, sLon, mid.latitude, mid.longitude) +
        haversineMeters(mid.latitude, mid.longitude, eLat, eLon)
      );
      routes = [{ id: 'fb0', distanceMeters: Math.max(d, 200), durationSeconds: Math.max(Math.round(d / 8), 30),
        polyline: [{ latitude: sLat, longitude: sLon }, mid, { latitude: eLat, longitude: eLon }] }];
    }

    setLoadingRoute(false);
    const raw: RoutePoint[] = routes[0].polyline;
    setDensePolyline(densify(raw, 7));
    setSelectedRoute({
      id: routes[0].id,
      name: `Ruta hacia ${name}`,
      distanceMeters: routes[0].distanceMeters,
      durationSeconds: routes[0].durationSeconds,
      polyline: raw,
      steps: routes[0].steps || []
    });

    setAltRoute(routes.length > 1 ? {
      id: routes[1].id, name: 'Ruta alternativa',
      distanceMeters: routes[1].distanceMeters, durationSeconds: routes[1].durationSeconds,
      polyline: routes[1].polyline
    } : null);

    Animated.spring(bottomAnim, { toValue: 1, useNativeDriver: false, bounciness: 4 }).start();
  }, [location, BACKEND, bottomAnim, settings.vehicleType, settings.routePreference]);

  useEffect(() => { handleSelectRef.current = handleSelect; }, [handleSelect]);

  // ── Listener de mensajes del iframe ─────────────────────────
  useEffect(() => {
    const handler = (e: MessageEvent) => {
      if (typeof e.data !== 'string') return;
      try {
        const msg = JSON.parse(e.data);
        if (msg.type === 'destination_click') handleSelectRef.current?.(msg.destination);
        else if (msg.type === 'map_click' && !isNavigating)
          handleSelectRef.current?.({ name: `${msg.lat.toFixed(4)}, ${msg.lon.toFixed(4)}`, latitude: msg.lat, longitude: msg.lon });
      } catch { }
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, [isNavigating]);

  // ═══════════════════════════════════════════════════════════
  //  MOTOR DE NAVEGACIÓN – loop de simulación
  // ═══════════════════════════════════════════════════════════
  useEffect(() => {
    if (!isNavigating || !selectedRoute || densePolyline.length < 2) return;

    let idx = 0;
    const route    = densePolyline;
    const totalPts = route.length;

    // Estado inicial
    setPosition(route[0]);
    setRemainDist(selectedRoute.distanceMeters);
    setRemainTime(selectedRoute.durationSeconds);
    setSpeed(0);

    // Mostrar HUD
    Animated.parallel([
      Animated.spring(bottomAnim, { toValue: 1, useNativeDriver: false, bounciness: 3 }),
      Animated.spring(hudAnim, { toValue: 16, useNativeDriver: false, bounciness: 6 }),
    ]).start();

    const tick = setInterval(() => {
      idx++;
      if (idx >= totalPts) {
        clearInterval(tick);
        setIsNavigating(false);
        setSpeed(0);
        setArrived(true);
        Vibration.vibrate([200, 100, 200]);

        // Guardar viaje en BD (usando origen actual del viaje y destino seleccionado)
        if (selectedRoute && destCoords) {
          saveTrip(
            location.latitude, location.longitude, "Mi ubicación",
            destCoords.latitude, destCoords.longitude, destName,
            selectedRoute
          );
        }
        return;
      }

      const curr = route[idx];
      const prev = route[idx - 1];
      setPosition(curr);

      // Rumbo del segmento actual
      const brng = bearing(prev.latitude, prev.longitude, curr.latitude, curr.longitude);
      setHeading(brng);

      // ── Detección de maniobra futura (look-ahead 15 puntos ≈ ~100m) ──
      const lookAhead = Math.min(idx + 15, totalPts - 1);
      let targetSpeed  = 50; // km/h por defecto en avenida
      let instruction  = `Sigue por la vía`;
      let distToTurn   = 0;

      if (lookAhead > idx + 2) {
        const fa  = route[lookAhead];
        const fb  = route[lookAhead - 1];
        const futureBrng = bearing(fb.latitude, fb.longitude, fa.latitude, fa.longitude);
        const delta = ((futureBrng - brng + 540) % 360) - 180;
        distToTurn = haversineMeters(curr.latitude, curr.longitude, fa.latitude, fa.longitude);

        // Buscar el nombre de la calle, avenida, puente o elevado más cercano en los steps de OSRM
        let streetName = '';
        if (selectedRoute?.steps && selectedRoute.steps.length > 0) {
          for (const s of selectedRoute.steps) {
            const dStep = haversineMeters(curr.latitude, curr.longitude, s.latitude, s.longitude);
            if (dStep < 180 && s.name && s.name.trim().length > 0) {
              streetName = s.name.trim();
              break;
            }
          }
        }

        const targetRoad = streetName ? `hacia ${streetName}` : 'en la intersección';

        if (Math.abs(delta) > 45) {
          targetSpeed  = 18; // giro brusco → frenar
          instruction  = `Gira ${delta > 0 ? 'a la derecha' : 'a la izquierda'} ${targetRoad}`;
        } else if (Math.abs(delta) > 20) {
          targetSpeed  = 30; // curva suave
          instruction  = `Mantén el carril, curva ${delta > 0 ? 'derecha' : 'izquierda'} ${streetName ? `en ${streetName}` : ''}`;
        } else {
          instruction  = streetName ? `Continúa por ${streetName}` : `Continúa hacia ${destName}`;
        }
      } else {
        // Cerca del destino
        const distLeft = haversineMeters(curr.latitude, curr.longitude,
          route[totalPts - 1].latitude, route[totalPts - 1].longitude);
        if (distLeft < 50) {
          instruction = `Llegarás en ${fmtDist(distLeft)} — ${destName}`;
          targetSpeed = 15;
        } else {
          instruction = `Continúa hacia ${destName}`;
        }
      }

      setTurnText(instruction);
      setTurnDist(distToTurn);
      setSpeed(Math.max(8, Math.round(targetSpeed + (Math.random() * 10 - 5))));

      const ratio = Math.max(0, (totalPts - 1 - idx) / (totalPts - 1));
      setRemainDist(Math.floor(selectedRoute.distanceMeters * ratio));
      setRemainTime(Math.floor(selectedRoute.durationSeconds * ratio));

    }, 500); // intervalo: 500ms → movimiento fluido

    return () => clearInterval(tick);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isNavigating, navKey]);

  // ── Limpiar después de llegar ────────────────────────────────
  useEffect(() => {
    if (!arrived) return;
    const t = setTimeout(() => { clearNav(); setArrived(false); }, 3500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arrived]);

  const startNav = () => {
    if (!selectedRoute || densePolyline.length < 2) return;
    setIsNavigating(true);
    setNavKey(k => k + 1);
  };

  const clearNav = useCallback(() => {
    setIsNavigating(false);
    setSelectedRoute(null);
    setAltRoute(null);
    setDensePolyline([]);
    setDestName('');
    setDestCoords(null);
    setPosition(null);
    setSpeed(0);
    setHeading(0);
    clearSearch();
    setTurnText('Continúa recto');
    Animated.parallel([
      Animated.timing(bottomAnim, { toValue: 0, duration: 220, useNativeDriver: false }),
      Animated.timing(hudAnim, { toValue: -180, duration: 220, useNativeDriver: false }),
    ]).start();
  }, [bottomAnim, hudAnim]);

  // ─── Ícono por categoría ─────────────────────────────────────
  const catIcon = (cat: string) => ({'Plaza Comercial':'🛍️','Universidad':'🎓','Hospital':'🏥',
    'Parque':'🌳','Turismo':'🏛️','Monumento':'🗿','Deporte':'⚾','Metro':'🚇',
    'Aeropuerto':'✈️','Gobierno':'🏛️','Supermercado':'🛒','Comercio':'🏪','Cultura':'🎭'}[cat] ?? '📍');

  // ─── Icono de maniobra ───────────────────────────────────────
  const turnIcon = turnText.includes('derecha') ? '↱' : turnText.includes('izquierda') ? '↰' : '↑';

  // ═══════════════════════════════════════════════════════════
  //  RENDER
  // ═══════════════════════════════════════════════════════════
  return (
    <View style={S.root}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* ── MAPA ── */}
      <View style={StyleSheet.absoluteFill}>
        <CustomMapView
          ref={mapRef}
          latitude={mapLat}
          longitude={mapLon}
          routeCoordinates={selectedRoute?.polyline}
          alternativeRouteCoordinates={altRoute?.polyline}
          userHeading={isNavigating ? heading : 0}
          isSimulating={isSimulating}
          selectedDestinationCoords={destCoords}
          isNavigating={isNavigating}
          mapProvider={settings.mapProvider}
        />
      </View>

      {/* ── CAPA UI (box-none: toca el mapa libremente a menos que haya un elemento encima) ── */}
      <SafeAreaView style={S.uiLayer} pointerEvents="box-none">

        {/* ════════ BARRA DE BÚSQUEDA Y BOTÓN DE AJUSTES ════════ */}
        {!isNavigating && (
          <View style={S.searchArea} pointerEvents="auto">
            {/* Rumbo Header Badge */}
            <View style={S.brandBadge}>
              <View style={S.brandDot} />
              <Text style={S.brandTitle}>Rumbo</Text>
              <Text style={S.brandSub}>GPS en tiempo real</Text>
            </View>

            <View style={S.searchRow}>
              <View style={S.searchBox}>
                <Text style={S.searchIco}>🔍</Text>
                <TextInput
                  style={S.searchInput}
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Busca un lugar en Santo Domingo…"
                  placeholderTextColor="#6E7681"
                  returnKeyType="search"
                  autoCorrect={false}
                />
                {(query.length > 0 || destName.length > 0) && (
                  <TouchableOpacity onPress={() => { clearSearch(); clearNav(); }}
                    hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
                    <Text style={S.clearIco}>✕</Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* Botón de Ajustes (Engranaje) al lado de la barra de búsqueda */}
              <TouchableOpacity
                style={S.gearBtn}
                onPress={() => setShowSettings(true)}
                activeOpacity={0.75}
              >
                <Text style={S.gearBtnTxt}>⚙️</Text>
              </TouchableOpacity>
            </View>

            {/* Indicador de carga */}
            {loadingSearch && (
              <View style={S.destChip}>
                <Text style={S.spinner}>⟳</Text>
                <Text style={S.destChipSub}>Buscando...</Text>
              </View>
            )}

            {/* Chip de destino activo */}
            {destName.length > 0 && !results.length && !selectedRoute && !loadingSearch && (
              <View style={S.destChip}>
                <Text style={S.destChipIcon}>📍</Text>
                <View style={{ flex: 1 }}>
                  <Text style={S.destChipName} numberOfLines={1}>{destName}</Text>
                  <Text style={S.destChipSub}>{loadingRoute ? 'Calculando ruta…' : 'Toca para navegar'}</Text>
                </View>
                {loadingRoute && <Text style={S.spinner}>⟳</Text>}
              </View>
            )}

            {/* Sugerencias Rápidas Fieles a your-trip-guide-61 */}
            {!isNavigating && !query.length && !results.length && !destName.length && (
              <View style={S.quickSuggestionsBox}>
                <TouchableOpacity
                  style={[S.quickRow, S.resultDivider]}
                  onPress={() => handleSelect({ name: 'Aeropuerto Internacional Las Américas', latitude: 18.4296, longitude: -69.6689 })}
                >
                  <Text style={S.quickIcon}>✈️</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={S.quickName}>Aeropuerto Internacional</Text>
                    <Text style={S.quickSub}>Terminal 2 · 24 km</Text>
                  </View>
                  <Text style={S.quickArrow}>›</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[S.quickRow, S.resultDivider]}
                  onPress={() => handleSelect({ name: 'Universidad Central (UASD)', latitude: 18.4625, longitude: -69.9170 })}
                >
                  <Text style={S.quickIcon}>🎓</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={S.quickName}>Universidad Central</Text>
                    <Text style={S.quickSub}>Campus sur · 8,4 km</Text>
                  </View>
                  <Text style={S.quickArrow}>›</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={S.quickRow}
                  onPress={() => handleSelect({ name: 'Mercado del Puerto / Zona Colonial', latitude: 18.4730, longitude: -69.8860 })}
                >
                  <Text style={S.quickIcon}>🏛️</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={S.quickName}>Mercado del Puerto</Text>
                    <Text style={S.quickSub}>Zona histórica · 5,1 km</Text>
                  </View>
                  <Text style={S.quickArrow}>›</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}

        {/* ════════ TARJETA DE RUTA ACTIVA & MANIOBRA (YOUR-TRIP-GUIDE-61 DESIGN) ════════ */}
        {isNavigating && (
          <Animated.View style={[S.rumboActiveCard, { top: hudAnim }]} pointerEvents="auto">
            <View style={S.rumboHeaderRow}>
              <View style={{ flex: 1 }}>
                <Text style={S.rumboTag}>Ruta activa</Text>
                <Text style={S.rumboDestTitle} numberOfLines={1}>{destName}</Text>
              </View>
              <View style={S.rumboEtaBox}>
                <Text style={S.rumboEtaVal}>
                  {new Date(Date.now() + remainTime * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </Text>
                <Text style={S.rumboEtaLbl}>ETA</Text>
              </View>
            </View>

            <View style={S.rumboManeuverRow}>
              <View style={S.hudManeuverBox}>
                <Text style={S.hudManeuverIcon}>{turnIcon}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={S.hudInstruction} numberOfLines={2}>{turnText}</Text>
                {turnDist > 0 && <Text style={S.hudDist}>En {fmtDist(turnDist)}</Text>}
              </View>
            </View>
          </Animated.View>
        )}

        {/* ── MENÚ PRINCIPAL (SEGUN ESTADO) ── */}
        {isNavigating && (
          <View style={S.navGearContainer} pointerEvents="auto">
            <TouchableOpacity style={S.gearBtn} onPress={() => setShowSettings(true)} activeOpacity={0.75}>
              <Text style={S.gearBtnTxt}>⚙️</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ── CONTROLES DEL MAPA ── */}
        <View style={S.mapControls} pointerEvents="auto">
          <TouchableOpacity style={S.ctrlBtn} onPress={() => mapRef.current?.zoomIn()}>
            <Text style={S.ctrlTxt}>+</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[S.ctrlBtn, S.ctrlBtnCenter]} onPress={() => mapRef.current?.recenter()} activeOpacity={0.75}>
            <Text style={S.ctrlTxt}>◎</Text>
          </TouchableOpacity>
        </View>

        {/* ════════ VELOCÍMETRO ════════ */}
        {isNavigating && (
          <View style={S.speedometer} pointerEvents="none">
            <Text style={S.speedVal}>{speed}</Text>
            <Text style={S.speedLbl}>km/h</Text>
          </View>
        )}

        {/* ════════ PANEL INFERIOR ════════ */}
        {selectedRoute && (
          <Animated.View style={[S.bottomPanel, { transform: [{ translateY: bottomAnim.interpolate({ inputRange: [0, 1], outputRange: [400, 0] }) }] }]}
            pointerEvents="auto">
            <View style={S.panelHandle} />

            {!isNavigating ? (
              /* ── VISTA PREVIA ── */
              <View>
                {/* Cabecera */}
                <View style={S.previewHeader}>
                  <View style={{ flex: 1, marginRight: 12 }}>
                    <Text style={S.previewDest} numberOfLines={1}>📍 {destName}</Text>
                    <Text style={S.previewSub}>Ruta en carril real · Santo Domingo</Text>
                  </View>
                  <TouchableOpacity style={S.closeBtn} onPress={clearNav}
                    hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
                    <Text style={S.closeTxt}>✕</Text>
                  </TouchableOpacity>
                </View>

                {/* Tarjeta ruta principal */}
                <TouchableOpacity style={[S.routeCard, S.routeCardActive]} activeOpacity={0.85}>
                  <View style={S.routeCardLeft}>
                    <Text style={S.routeTime}>{fmtTime(selectedRoute.durationSeconds)}</Text>
                    <Text style={S.routeDist}>{fmtDist(selectedRoute.distanceMeters)}</Text>
                  </View>
                  <View style={S.routeCardRight}>
                    <View style={S.badgeFastest}><Text style={S.badgeTxt}>Más rápida</Text></View>
                    <Text style={S.routeType}>Por calles reales · OSRM</Text>
                  </View>
                </TouchableOpacity>

                {/* Ruta alternativa si existe */}
                {altRoute && (
                  <TouchableOpacity style={S.routeCard} activeOpacity={0.85}
                    onPress={() => {
                      const raw = altRoute.polyline;
                      setDensePolyline(densify(raw, 7));
                      setSelectedRoute({ ...altRoute, name: `Ruta hacia ${destName}` });
                      setAltRoute(null);
                    }}>
                    <View style={S.routeCardLeft}>
                      <Text style={[S.routeTime, { color: COLORS.text }]}>{fmtTime(altRoute.durationSeconds)}</Text>
                      <Text style={S.routeDist}>{fmtDist(altRoute.distanceMeters)}</Text>
                    </View>
                    <View style={S.routeCardRight}>
                      <Text style={S.routeType}>Ruta alternativa · toca para elegir</Text>
                    </View>
                  </TouchableOpacity>
                )}

                {/* Botón iniciar */}
                <TouchableOpacity style={S.startBtn} onPress={startNav} activeOpacity={0.85}>
                  <Text style={S.startBtnTxt}>🚗  INICIAR NAVEGACIÓN</Text>
                </TouchableOpacity>
              </View>
            ) : (
              /* ── HUD NAVEGACIÓN ACTIVA ── */
              <View>
                {/* Stats de tiempo / distancia / llegada */}
                <View style={S.statsRow}>
                  <View style={S.stat}>
                    <Text style={S.statVal}>{Math.round(remainTime / 60)}</Text>
                    <Text style={S.statLbl}>min</Text>
                  </View>
                  <View style={S.statDiv} />
                  <View style={S.stat}>
                    <Text style={S.statVal}>{fmtDist(remainDist)}</Text>
                    <Text style={S.statLbl}>restante</Text>
                  </View>
                  <View style={S.statDiv} />
                  <View style={S.stat}>
                    <Text style={S.statVal}>
                      {new Date(Date.now() + remainTime * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </Text>
                    <Text style={S.statLbl}>llegada</Text>
                  </View>
                </View>

                {/* Barra de progreso */}
                <View style={S.progressBg}>
                  <Animated.View style={[S.progressFg, {
                    width: `${Math.min(100, ((selectedRoute.distanceMeters - remainDist) / selectedRoute.distanceMeters) * 100)}%`
                  }]} />
                </View>

                <View style={S.navActions}>
                  <TouchableOpacity style={S.stopBtn} onPress={clearNav} activeOpacity={0.8}>
                    <Text style={S.stopTxt}>⏹  DETENER</Text>
                  </TouchableOpacity>
                  <View style={S.gpsChip}>
                    <View style={S.greenDot} />
                    <Text style={S.gpsLbl}>GPS · Navegando</Text>
                  </View>
                </View>
              </View>
            )}
          </Animated.View>
        )}

        {/* ════════ BANNER DE LLEGADA ════════ */}
        {arrived && (
          <View style={S.arrivedOverlay} pointerEvents="none">
            <View style={S.arrivedCard}>
              <Text style={S.arrivedEmoji}>🎉</Text>
              <Text style={S.arrivedTitle}>¡Llegaste!</Text>
              <Text style={S.arrivedSub}>{destName}</Text>
            </View>
          </View>
        )}

      </SafeAreaView>

      {/* ── PESTAÑAS SECUNDARIAS (EXPLORAR, GUARDADOS, VIAJES, PERFIL) ── */}
      {activeTab === 'explore' && (
        <View style={S.viewOverlay}>
          <ExploreView
            onSelectDestination={(dest) => handleSelect(dest)}
            onSelectCategorySearch={(q) => { setQuery(q); setActiveTab('map'); }}
          />
        </View>
      )}

      {activeTab === 'saved' && (
        <View style={S.viewOverlay}>
          <SavedView onSelectDestination={(dest) => handleSelect(dest)} />
        </View>
      )}

      {activeTab === 'trips' && (
        <View style={S.viewOverlay}>
          <TripsView onSelectDestination={(dest) => handleSelect(dest)} />
        </View>
      )}

      {activeTab === 'profile' && (
        <View style={S.viewOverlay}>
          <ProfileView settings={settings} updateSettings={updateSettings} />
        </View>
      )}

      {/* ── TAB BAR INFERIOR DE RUMBO ── */}
      {!isNavigating && (
        <BottomTabBar activeTab={activeTab} onTabChange={setActiveTab} />
      )}

      {/* ── SETTINGS PANEL ── */}
      <SettingsPanel
        visible={showSettings}
        onClose={() => setShowSettings(false)}
        settings={settings}
        updateSettings={updateSettings}
      />
    </View>
  );
}

// ═══════════════════════════════════════════════════════════════
//  ESTILOS
// ═══════════════════════════════════════════════════════════════
const S = StyleSheet.create({
  root:    { flex: 1, backgroundColor: '#0D1117' },
  uiLayer: { flex: 1, justifyContent: 'space-between' },
  viewOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#0D1117',
    zIndex: 45,
    paddingBottom: Platform.OS === 'ios' ? 70 : 60,
  },

  // ── Rumbo Brand Header ──
  brandBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
    backgroundColor: 'rgba(13,17,23,0.85)',
    alignSelf: 'flex-start',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#21262D',
  },
  brandDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.primary,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 6,
  },
  brandTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  brandSub: {
    color: '#8B949E',
    fontSize: 12,
    fontWeight: '600',
  },

  // ── Búsqueda ──
  searchArea: {
    paddingHorizontal: 14,
    paddingTop: Platform.OS === 'android' ? 46 : 12,
    zIndex: 50,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'rgba(13,17,23,0.97)',
    borderRadius: 28, paddingHorizontal: 18, paddingVertical: 13,
    borderWidth: 1.5, borderColor: '#21262D',
    shadowColor: '#000', shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.5, shadowRadius: 14, elevation: 10,
  },
  gearBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(13,17,23,0.97)',
    borderWidth: 1.5,
    borderColor: '#30363D',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 10,
  },
  gearBtnTxt: {
    fontSize: 22,
  },
  navGearContainer: {
    position: 'absolute',
    left: 14,
    top: Platform.OS === 'android' ? 130 : 90,
    zIndex: 40,
  },
  searchIco:   { fontSize: 16, marginRight: 10, color: '#8B949E' },
  searchInput: { flex: 1, color: '#F0F6FC', fontSize: 15, fontWeight: '500' },
  clearIco:    { color: '#8B949E', fontSize: 18, paddingLeft: 6 },

  destChip: {
    flexDirection: 'row', alignItems: 'center',
    marginTop: 8, backgroundColor: 'rgba(0,229,255,0.06)',
    borderRadius: 14, padding: 12,
    borderWidth: 1, borderColor: 'rgba(0,229,255,0.25)',
  },
  destChipIcon: { fontSize: 18, marginRight: 10 },
  destChipName: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 14 },
  destChipSub:  { color: '#8B949E', fontSize: 11, marginTop: 2 },
  spinner:      { color: COLORS.primary, fontSize: 20 },

  resultBox: {
    marginTop: 6, backgroundColor: 'rgba(13,17,23,0.99)',
    borderRadius: 18, paddingVertical: 6,
    borderWidth: 1.5, borderColor: '#21262D',
    shadowColor: '#000', shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.6, shadowRadius: 16, elevation: 12,
  },
  resultRow:     { flexDirection: 'row', alignItems: 'center', paddingVertical: 13, paddingHorizontal: 16 },
  resultDivider: { borderBottomWidth: 1, borderBottomColor: '#21262D' },
  resultIco:     { fontSize: 22, marginRight: 12 },
  resultName:    { color: '#F0F6FC', fontWeight: '600', fontSize: 15 },
  resultCat:     { color: '#8B949E', fontSize: 11, marginTop: 2 },
  resultArr:     { color: '#30363D', fontSize: 22, fontWeight: 'bold' },

  // ── Rumbo Active Card (your-trip-guide-61) ──
  rumboActiveCard: {
    position: 'absolute', left: 14, right: 14,
    backgroundColor: '#161B22',
    borderRadius: 24, padding: 18,
    borderWidth: 1.5, borderColor: COLORS.primary,
    shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3, shadowRadius: 16, elevation: 12, zIndex: 40,
  },
  rumboHeaderRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start',
    marginBottom: 14, borderBottomWidth: 1, borderBottomColor: '#21262D', paddingBottom: 12,
  },
  rumboTag: { color: '#8B949E', fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  rumboDestTitle: { color: '#FFFFFF', fontSize: 19, fontWeight: '800', marginTop: 2 },
  rumboEtaBox: { alignItems: 'flex-end' },
  rumboEtaVal: { color: COLORS.primary, fontSize: 20, fontWeight: '900' },
  rumboEtaLbl: { color: '#8B949E', fontSize: 10, fontWeight: '700' },
  rumboManeuverRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },

  // ── Quick Suggestions (your-trip-guide-61) ──
  quickSuggestionsBox: {
    marginTop: 10,
    backgroundColor: '#161B22',
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#21262D',
    paddingVertical: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  quickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  quickIcon: { fontSize: 20, marginRight: 12 },
  quickName: { color: '#F0F6FC', fontSize: 14, fontWeight: '700' },
  quickSub: { color: '#8B949E', fontSize: 12, marginTop: 2 },
  quickArrow: { color: '#484F58', fontSize: 20, fontWeight: 'bold' },

  // ── HUD superior ──
  hudTop: {
    position: 'absolute', left: 14, right: 14,
    backgroundColor: '#1A2236',
    borderRadius: 20, padding: 14, flexDirection: 'row',
    alignItems: 'center', gap: 14,
    borderWidth: 1.5, borderColor: COLORS.primary,
    shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35, shadowRadius: 16, elevation: 12, zIndex: 40,
  },
  hudManeuverBox: {
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: COLORS.primary,
    justifyContent: 'center', alignItems: 'center',
  },
  hudManeuverIcon: { fontSize: 28, color: '#000' },
  hudInstruction:  { color: '#FFFFFF', fontSize: 16, fontWeight: '700', lineHeight: 22 },
  hudDist:         { color: COLORS.primary, fontSize: 12, fontWeight: '600', marginTop: 3 },

  // ── Controles del mapa ──
  menuContainer: {
    position: 'absolute', left: 14,
    top: Platform.OS === 'android' ? 45 : 50,
    zIndex: 40,
  },
  menuBtn: {
    backgroundColor: '#161B22',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#30363D',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 6,
  },
  menuBtnTxt: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },

  mapControls: {
    position: 'absolute', right: 14,
    top: Platform.OS === 'android' ? 130 : 90,
    zIndex: 30,
  },
  ctrlBtn: {
    width: 48, height: 48, borderRadius: 24,
    backgroundColor: 'rgba(13,17,23,0.97)',
    borderWidth: 1.5, borderColor: '#30363D',
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 10,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5, shadowRadius: 8, elevation: 6,
  },
  ctrlBtnCenter: { borderColor: COLORS.primary },
  ctrlTxt: { color: '#FFFFFF', fontSize: 22, fontWeight: '300', lineHeight: 28 },

  // ── Velocímetro ──
  speedometer: {
    position: 'absolute', right: 14, bottom: 260,
    width: 70, height: 70, borderRadius: 35,
    backgroundColor: 'rgba(13,17,23,0.97)',
    borderWidth: 2.5, borderColor: COLORS.primary,
    justifyContent: 'center', alignItems: 'center',
    shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.7, shadowRadius: 12, elevation: 8, zIndex: 15,
  },
  speedVal: { color: '#FFFFFF', fontSize: 22, fontWeight: '800' },
  speedLbl: { color: '#8B949E', fontSize: 10, marginTop: -3 },

  // ── Panel inferior ──
  bottomPanel: {
    backgroundColor: '#161B22',
    borderTopLeftRadius: 28, borderTopRightRadius: 28,
    paddingHorizontal: 20, paddingTop: 4,
    paddingBottom: Platform.OS === 'ios' ? 34 : 22,
    borderTopWidth: 1.5, borderTopColor: '#21262D',
    shadowColor: '#000', shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.6, shadowRadius: 20, elevation: 16, zIndex: 20,
  },
  panelHandle: { width: 44, height: 5, borderRadius: 3, backgroundColor: '#30363D', alignSelf: 'center', marginVertical: 10 },

  previewHeader: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 14 },
  previewDest:   { color: '#FFFFFF', fontSize: 18, fontWeight: '800' },
  previewSub:    { color: '#8B949E', fontSize: 12, marginTop: 3 },
  closeBtn:      { width: 32, height: 32, borderRadius: 16, backgroundColor: '#21262D', justifyContent: 'center', alignItems: 'center' },
  closeTxt:      { color: '#8B949E', fontSize: 14, fontWeight: 'bold' },

  routeCard: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: '#21262D', borderRadius: 16, padding: 14, marginBottom: 10,
    borderWidth: 1.5, borderColor: '#30363D',
  },
  routeCardActive: { borderColor: COLORS.primary, backgroundColor: 'rgba(0,229,255,0.04)' },
  routeCardLeft:   { gap: 2 },
  routeCardRight:  { alignItems: 'flex-end', gap: 6 },
  routeTime:  { color: COLORS.primary, fontSize: 22, fontWeight: '800' },
  routeDist:  { color: '#8B949E', fontSize: 13 },
  routeType:  { color: '#8B949E', fontSize: 11 },
  badgeFastest: { backgroundColor: 'rgba(0,229,255,0.15)', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3, borderWidth: 1, borderColor: COLORS.primary },
  badgeTxt: { color: COLORS.primary, fontSize: 11, fontWeight: '700' },

  startBtn: {
    backgroundColor: COLORS.primary, borderRadius: 20,
    paddingVertical: 17, alignItems: 'center', marginTop: 4,
    shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.5, shadowRadius: 14, elevation: 8,
  },
  startBtnTxt: { color: '#000000', fontSize: 17, fontWeight: '900', letterSpacing: 0.6 },

  // ── HUD activo ──
  statsRow: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', marginVertical: 10 },
  stat: { flexDirection: 'row', alignItems: 'baseline', gap: 4 },
  statVal: { color: COLORS.primary, fontSize: 26, fontWeight: '800' },
  statLbl: { color: '#8B949E', fontSize: 12 },
  statDiv: { width: 1.5, height: 34, backgroundColor: '#30363D' },
  progressBg: { height: 6, backgroundColor: '#21262D', borderRadius: 3, overflow: 'hidden', marginBottom: 14 },
  progressFg: { height: '100%', backgroundColor: COLORS.primary, borderRadius: 3 },
  navActions:  { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  stopBtn: { backgroundColor: 'rgba(248,81,73,0.12)', borderWidth: 1.5, borderColor: '#F85149', borderRadius: 14, paddingVertical: 12, paddingHorizontal: 24 },
  stopTxt: { color: '#F85149', fontWeight: '800', fontSize: 14 },
  gpsChip: { flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: 'rgba(63,185,80,0.1)', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 7, borderWidth: 1, borderColor: 'rgba(63,185,80,0.3)' },
  greenDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#3FB950' },
  gpsLbl: { color: '#3FB950', fontSize: 12, fontWeight: '700' },

  // ── Llegada ──
  arrivedOverlay: { ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center', zIndex: 100, backgroundColor: 'rgba(0,0,0,0.5)' },
  arrivedCard: { backgroundColor: '#161B22', borderRadius: 28, padding: 36, alignItems: 'center', borderWidth: 2, borderColor: COLORS.primary, shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.6, shadowRadius: 24, elevation: 20 },
  arrivedEmoji: { fontSize: 52, marginBottom: 12 },
  arrivedTitle: { color: '#FFFFFF', fontSize: 28, fontWeight: '900' },
  arrivedSub:   { color: '#8B949E', fontSize: 15, marginTop: 6, textAlign: 'center' },
});
