import React from 'react';
import { StyleSheet, View } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { RoutePoint } from '../types/navigation';
import { COLORS } from '../constants/colors';

interface CustomMapViewProps {
  latitude: number;
  longitude: number;
  routeCoordinates?: RoutePoint[];
  alternativeRouteCoordinates?: RoutePoint[];
  userHeading?: number;
  isSimulating?: boolean;
}

export function CustomMapView({
  latitude,
  longitude,
  routeCoordinates = [],
  alternativeRouteCoordinates = [],
  userHeading = 0,
  isSimulating = false,
}: CustomMapViewProps) {
  return (
    <MapView
      style={styles.map}
      initialRegion={{
        latitude,
        longitude,
        latitudeDelta: 0.015,
        longitudeDelta: 0.015,
      }}
      region={{
        latitude,
        longitude,
        latitudeDelta: 0.015,
        longitudeDelta: 0.015,
      }}
      customMapStyle={darkMapStyle}
    >
      <Marker
        coordinate={{ latitude, longitude }}
        title="Mi Ubicación"
        rotation={userHeading}
        flat={true}
        anchor={{ x: 0.5, y: 0.5 }}
      >
        <View style={styles.nativeMarkerContainer}>
          <View style={styles.nativeMarkerDot} />
        </View>
      </Marker>

      {routeCoordinates.length > 0 && (
        <Polyline
          coordinates={routeCoordinates}
          strokeColor={COLORS.primary}
          strokeWidth={5}
        />
      )}

      {alternativeRouteCoordinates.length > 0 && (
        <Polyline
          coordinates={alternativeRouteCoordinates}
          strokeColor={COLORS.routeAlternative}
          strokeWidth={4}
          lineDashPattern={[5, 10]}
        />
      )}
    </MapView>
  );
}

const styles = StyleSheet.create({
  map: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  nativeMarkerContainer: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(0, 229, 255, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  nativeMarkerDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: COLORS.primary,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
});

const darkMapStyle = [
  { elementType: "geometry", stylers: [{ color: "#161b22" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#161b22" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#8b949e" }] },
  {
    featureType: "administrative.locality",
    elementType: "labels.text.fill",
    stylers: [{ color: "#f0f6fc" }]
  },
  {
    featureType: "road",
    elementType: "geometry",
    stylers: [{ color: "#21262d" }]
  },
  {
    featureType: "road",
    elementType: "geometry.stroke",
    stylers: [{ color: "#30363d" }]
  },
  {
    featureType: "road",
    elementType: "labels.text.fill",
    stylers: [{ color: "#8b949e" }]
  },
  {
    featureType: "water",
    elementType: "geometry",
    stylers: [{ color: "#0d1117" }]
  }
];
