import React, { useRef, useEffect, useState, useImperativeHandle, forwardRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { RoutePoint } from '../types/navigation';

// ─── Colores hardcoded (template literals en HTML string) ────────────────────
const C_PRIMARY = '#00E5FF';
const C_ALT     = '#6E7681';

// ─── Props y Ref ─────────────────────────────────────────────────────────────
interface Props {
  latitude: number;
  longitude: number;
  routeCoordinates?: RoutePoint[];
  alternativeRouteCoordinates?: RoutePoint[];
  userHeading?: number;
  isSimulating?: boolean;
  selectedDestinationCoords?: RoutePoint | null;
  isNavigating?: boolean;
  mapProvider?: string;
}

export interface MapViewRef {
  zoomIn: () => void;
  zoomOut: () => void;
  recenter: () => void;
}

// ─── HTML del mapa generado UNA VEZ en el módulo ─────────────────────────────
function makeMapHTML(initLat: number, initLon: number) {
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=5,user-scalable=yes">
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    *{box-sizing:border-box;margin:0;padding:0}
    html,body,#map{width:100%;height:100%;background:#0D1117;overflow:hidden}
    body{touch-action:manipulation}

    /* Tema minimalista (Carto Dark Matter no requiere filtros CSS) */
    .leaflet-control-zoom,.leaflet-control-attribution{display:none!important}

    /* Interpolación suave de posición: el marcador se desliza, no salta */
    .leaflet-marker-icon {
      transition: transform 0.5s linear;
    }

    /* Marcador del vehículo */
    .car{
      width:20px;height:20px;border-radius:50%;
      background:${C_PRIMARY};
      border:3px solid #fff;
      box-shadow:0 0 0 3px ${C_PRIMARY}44, 0 0 20px ${C_PRIMARY}99;
      position:relative;
      transition:transform 0.15s linear;
    }
    /* Indicador de dirección (triángulo arriba) */
    .car::after{
      content:'';position:absolute;
      top:-9px;left:50%;transform:translateX(-50%);
      border-left:5px solid transparent;
      border-right:5px solid transparent;
      border-bottom:9px solid #fff;
    }
    /* Pulso animado alrededor del marcador */
    .car-pulse{
      width:44px;height:44px;border-radius:50%;
      background:${C_PRIMARY}22;
      border:1px solid ${C_PRIMARY}44;
      position:absolute;
      top:50%;left:50%;transform:translate(-50%,-50%);
      animation:pulse 2s ease-out infinite;
    }
    @keyframes pulse{
      0%{transform:translate(-50%,-50%) scale(0.7);opacity:1}
      100%{transform:translate(-50%,-50%) scale(2.5);opacity:0}
    }

    /* Pines de resultados de búsqueda eliminados, solo dejamos el de destino */

    /* Pin de destino seleccionado */
    .flag{font-size:28px;filter:drop-shadow(0 3px 10px rgba(0,0,0,0.9));animation:bounce 1.2s ease-in-out infinite alternate}
    @keyframes bounce{from{transform:translateY(0)}to{transform:translateY(-7px)}}
  </style>
</head>
<body>
<div id="map"></div>
<script>
  // Estado global del mapa
  var map=null,carMarker=null,flagMarker=null,mainPoly=null,altPoly=null,destGroup=null;
  var lastSig='',isNavMode=false;

  /* ─── Inicializar mapa ─────────────────────────────────── */
  function initMap(lat,lon){
    if(map) return;
    map=L.map('map',{
      zoomControl:false,
      dragging:true,touchZoom:true,scrollWheelZoom:true,
      doubleClickZoom:true,tap:true,
      fadeAnimation:false,        /* sin parpadeos en re-renders */
      markerZoomAnimation:false,  /* sin parpadeos en zoom */
      zoomSnap:0.5,
      preferCanvas:true           /* más rendimiento */
    }).setView([lat,lon],15);

    // Capa de tiles por defecto, se actualizará después si es necesario
    var tileLayer = L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',{
      maxZoom:20,keepBuffer:4,
      updateWhenIdle:false,updateWhenZooming:false
    });
    tileLayer.addTo(map);

    /* ─── Cambiar estilo de mapa dinámicamente ────────────────── */
    window.setMapProvider = function(providerId) {
      var url = 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'; // default
      if (providerId === 'carto_light') url = 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png';
      if (providerId === 'osm') url = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
      tileLayer.setUrl(url);
    };

    destGroup=L.layerGroup().addTo(map);

    /* Crear marcador del vehículo */
    carMarker=L.marker([lat,lon],{
      icon:L.divIcon({
        html:'<div style="position:relative"><div class="car-pulse"></div><div class="car" id="car"></div></div>',
        iconSize:[44,44],iconAnchor:[22,22],className:''
      }),
      zIndexOffset:2000
    }).addTo(map);

    /* Clic en el mapa → enviar al padre */
    map.on('click',function(e){
      notify({type:'map_click',lat:e.latlng.lat,lon:e.latlng.lng});
    });

    /* Señal de listo */
    notify({type:'map_ready_ack'});
  }

  /* ─── Actualizar posición del vehículo ─────────────────── */
  function moveVehicle(lat,lon,hdg,nav){
    if(!map||!carMarker) return;
    isNavMode=nav;
    carMarker.setLatLng([lat,lon]);
    var el=document.getElementById('car');
    if(el) el.style.transform='rotate('+(hdg||0)+'deg)';
    if(nav){
      /* Pan suave — NO fitBounds para no romper el zoom del usuario */
      map.panTo([lat,lon],{animate:true,duration:0.4,easeLinearity:0.6,noMoveStart:true});
    }
  }

  /* ─── Dibujar rutas ────────────────────────────────────── */
  function drawRoutes(main,alt){
    if(!map) return;
    var sig=main.length+(main.length>0?main[0][0].toFixed(4)+'_'+main[main.length-1][0].toFixed(4):'');
    if(mainPoly){map.removeLayer(mainPoly);mainPoly=null}
    if(altPoly) {map.removeLayer(altPoly); altPoly=null}
    if(main&&main.length>1){
      mainPoly=L.polyline(main,{color:'${C_PRIMARY}',weight:8,opacity:0.95,lineCap:'round',lineJoin:'round'}).addTo(map);
      /* Solo hacer zoom la primera vez que aparece la ruta */
      if(sig!==lastSig){lastSig=sig;map.fitBounds(mainPoly.getBounds(),{padding:[80,80],animate:true,duration:0.6})}
    } else {lastSig=''}
    if(alt&&alt.length>1){
      altPoly=L.polyline(alt,{color:'${C_ALT}',weight:5,opacity:0.75,dashArray:'10,16'}).addTo(map);
    }
  }

  /* ─── Pines de catálogo eliminados ─────────────────────── */
  function drawDests(items){
    // Ya no se dibujan 100 pines en el mapa
  }

  /* ─── Bandera de destino ───────────────────────────────── */
  function setFlag(lat,lon){
    if(!map) return;
    if(flagMarker){map.removeLayer(flagMarker);flagMarker=null}
    if(lat&&lon){
      flagMarker=L.marker([lat,lon],{
        icon:L.divIcon({html:'<div class="flag">🏁</div>',iconSize:[30,30],iconAnchor:[15,30],className:''}),
        zIndexOffset:1500
      }).addTo(map);
    }
  }

  /* ─── Enviar mensaje al padre ──────────────────────────── */
  function notify(obj){try{window.parent.postMessage(JSON.stringify(obj),'*')}catch(e){}}

  /* ─── Receptor de mensajes ─────────────────────────────── */
  window.addEventListener('message',function(ev){
    try{
      var d=JSON.parse(ev.data);
      if(d.type==='init')         { initMap(d.lat,d.lon); return; }
      if(d.type==='update')       { moveVehicle(d.lat,d.lon,d.heading,d.isNavigating); return; }
      if(d.type==='routes')       { drawRoutes(d.mainCoords||[],d.altCoords||[]); return; }
      if(d.type==='destinations') { drawDests(d.items); return; }
      if(d.type==='target_pin')   { setFlag(d.lat,d.lon); return; }
      if(d.type==='zoomIn')       { if(map) map.zoomIn(); return; }
      if(d.type==='zoomOut')      { if(map) map.zoomOut(); return; }
      if(d.type==='recenter')     { if(map) map.setView([d.lat,d.lon],16,{animate:true}); return; }
      if(d.type==='parent_ready') { notify({type:'map_ready_ack'}); return; }
      if(d.type==='set_provider') { if(window.setMapProvider) window.setMapProvider(d.providerId); return; }
    }catch(e){}
  });

  /* Respaldo: señal de listo en DOMContentLoaded y onload */
  document.addEventListener('DOMContentLoaded',function(){notify({type:'map_ready_ack'})});
  window.onload=function(){notify({type:'map_ready_ack'})};
</script>
</body>
</html>`;
}

// ─── COMPONENTE ──────────────────────────────────────────────────────────────
export const CustomMapView = forwardRef<MapViewRef, Props>((props, ref) => {
  const {
    latitude, longitude,
    routeCoordinates        = [],
    alternativeRouteCoordinates = [],
    userHeading             = 0,
    isSimulating            = false,
    selectedDestinationCoords = null,
    isNavigating            = false,
    mapProvider             = 'carto_dark',
  } = props;

  const iframeRef   = useRef<HTMLIFrameElement>(null);
  const [ready, setReady] = useState(false);
  const initRef     = useRef({ lat: latitude, lon: longitude });

  // ── Enviar mensaje al iframe ──────────────────────────────────
  const send = (data: object) => {
    try { iframeRef.current?.contentWindow?.postMessage(JSON.stringify(data), '*'); } catch {}
  };

  // ── Exponer métodos al padre ──────────────────────────────────
  useImperativeHandle(ref, () => ({
    zoomIn:   () => send({ type: 'zoomIn' }),
    zoomOut:  () => send({ type: 'zoomOut' }),
    recenter: () => send({ type: 'recenter', lat: latitude, lon: longitude }),
  }));

  // ── Escuchar map_ready_ack del iframe ─────────────────────────
  useEffect(() => {
    const h = (e: MessageEvent) => {
      if (typeof e.data !== 'string') return;
      try {
        const m = JSON.parse(e.data);
        if (m.type === 'map_ready_ack' && !ready) setReady(true);
      } catch {}
    };
    window.addEventListener('message', h);
    return () => window.removeEventListener('message', h);
  }, [ready]);

  // ── Init: enviar coordenadas al mapa ─────────────────────────
  useEffect(() => {
    if (!ready) return;
    send({ type: 'init', lat: initRef.current.lat, lon: initRef.current.lon });
  }, [ready]);

  // ── Destinos (eliminado) ──────────────────────────────────────

  // ── Bandera de destino ────────────────────────────────────────
  useEffect(() => {
    if (!ready) return;
    send({ type: 'target_pin', lat: selectedDestinationCoords?.latitude ?? null, lon: selectedDestinationCoords?.longitude ?? null });
  }, [ready, selectedDestinationCoords]);

  // ── Actualizar Proveedor de Mapa ──────────────────────────────
  useEffect(() => {
    if (!ready) return;
    send({ type: 'set_provider', providerId: mapProvider });
  }, [ready, mapProvider]);

  // ── Ruta principal y alternativa ─────────────────────────────
  useEffect(() => {
    if (!ready) return;
    send({
      type: 'routes',
      mainCoords: routeCoordinates.map(p => [p.latitude, p.longitude]),
      altCoords:  alternativeRouteCoordinates.map(p => [p.latitude, p.longitude]),
    });
  }, [ready, routeCoordinates, alternativeRouteCoordinates]);

  // ── Posición del vehículo ─────────────────────────────────────
  useEffect(() => {
    if (!ready) return;
    send({ type: 'update', lat: latitude, lon: longitude, heading: userHeading, isNavigating, isSimulating });
  }, [ready, latitude, longitude, userHeading, isNavigating, isSimulating]);

  // ── HTML del mapa (generado solo una vez) ─────────────────────
  const srcDoc = useRef(makeMapHTML(initRef.current.lat, initRef.current.lon)).current;

  return (
    <View style={styles.root}>
      {/* @ts-ignore */}
      <iframe
        ref={iframeRef}
        srcDoc={srcDoc}
        title="Mapa GPS — Santo Domingo"
        style={{ width: '100%', height: '100%', border: 'none', display: 'block' }}
        sandbox="allow-scripts allow-same-origin"
        onLoad={() => setTimeout(() => send({ type: 'parent_ready' }), 60)}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  root: { flex: 1, width: '100%', height: '100%' },
});
