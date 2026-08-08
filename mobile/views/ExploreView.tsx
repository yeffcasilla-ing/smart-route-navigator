import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, SafeAreaView, Platform } from 'react-native';
import { COLORS } from '../constants/colors';

interface Props {
  onSelectDestination: (dest: { name: string; latitude: number; longitude: number }) => void;
  onSelectCategorySearch: (query: string) => void;
}

const CATEGORIES = [
  { id: 'gas', name: 'Gasolineras', icon: '⛽', query: 'Gasolinera' },
  { id: 'food', name: 'Restaurantes', icon: '🍽️', query: 'Restaurante' },
  { id: 'cafe', name: 'Cafés', icon: '☕', query: 'Cafe' },
  { id: 'health', name: 'Hospitales', icon: '🏥', query: 'Hospital' },
  { id: 'pharmacy', name: 'Farmacias', icon: '💊', query: 'Farmacia' },
  { id: 'parking', name: 'Parkings', icon: '🅿️', query: 'Parqueo' },
];

const NEARBY_PLACES = [
  { name: 'Café Meridiano', sub: 'Cafetería · Av. Winston Churchill', lat: 18.4721, lon: -69.9415, icon: '☕' },
  { name: 'Estación Texaco Lincoln', sub: 'Gasolinera · Av. Abraham Lincoln', lat: 18.4688, lon: -69.9372, icon: '⛽' },
  { name: 'Clínica Abreu', sub: 'Hospital · Calle Beller 42', lat: 18.4705, lon: -69.8988, icon: '🏥' },
  { name: 'Farmacia GBC Naco', sub: 'Farmacia · Av. Gustavo Mejía Ricart', lat: 18.4755, lon: -69.9320, icon: '💊' },
  { name: 'Parking Ágora Mall', sub: 'Estacionamiento · Av. John F. Kennedy', lat: 18.4835, lon: -69.9392, icon: '🅿️' },
];

const INCIDENTS = [
  { title: 'Tráfico denso', location: 'Av. 27 de Febrero, tramo Núñez de Cáceres', severity: 'medium', icon: '🚙' },
  { title: 'Obras en calzada', location: 'Elevado de la Av. Winston Churchill', severity: 'high', icon: '🚧' },
  { title: 'Incidente reportado', location: 'Puente Juan Bosch, sentido Este', severity: 'low', icon: '⚠️' },
];

export function ExploreView({ onSelectDestination, onSelectCategorySearch }: Props) {
  return (
    <SafeAreaView style={S.container}>
      <ScrollView contentContainerStyle={S.scrollContent} showsVerticalScrollIndicator={false}>
        <Text style={S.headerTitle}>Explorar</Text>
        <Text style={S.headerSub}>Categorías cerca de tu posición en Santo Domingo</Text>

        {/* Categorías Rápidas */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={S.catScroll}>
          {CATEGORIES.map((c) => (
            <TouchableOpacity
              key={c.id}
              style={S.catCard}
              onPress={() => onSelectCategorySearch(c.query)}
              activeOpacity={0.75}
            >
              <Text style={S.catIcon}>{c.icon}</Text>
              <Text style={S.catName}>{c.name}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Cerca de ti */}
        <Text style={S.sectionTitle}>Cerca de ti</Text>
        <View style={S.listCard}>
          {NEARBY_PLACES.map((p, i) => (
            <TouchableOpacity
              key={i}
              style={[S.placeRow, i < NEARBY_PLACES.length - 1 && S.divider]}
              onPress={() => onSelectDestination({ name: p.name, latitude: p.lat, longitude: p.lon })}
              activeOpacity={0.7}
            >
              <Text style={S.placeIcon}>{p.icon}</Text>
              <View style={{ flex: 1 }}>
                <Text style={S.placeName}>{p.name}</Text>
                <Text style={S.placeSub}>{p.sub}</Text>
              </View>
              <Text style={S.arrow}>›</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Tráfico e incidentes */}
        <Text style={S.sectionTitle}>Tráfico e incidentes en RD</Text>
        <View style={S.listCard}>
          {INCIDENTS.map((inc, i) => (
            <View key={i} style={[S.placeRow, i < INCIDENTS.length - 1 && S.divider]}>
              <Text style={S.placeIcon}>{inc.icon}</Text>
              <View style={{ flex: 1 }}>
                <Text style={S.incTitle}>{inc.title}</Text>
                <Text style={S.incSub}>{inc.location}</Text>
              </View>
              <View style={[S.badge, inc.severity === 'high' ? S.badgeHigh : S.badgeMed]}>
                <Text style={S.badgeTxt}>{inc.severity === 'high' ? 'Alto' : 'Moderado'}</Text>
              </View>
            </View>
          ))}
        </View>

        <Text style={S.footerNotice}>
          Los resultados se obtienen mediante servicios geográficos en tiempo real.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const S = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0D1117',
  },
  scrollContent: {
    padding: 20,
    paddingTop: Platform.OS === 'android' ? 40 : 16,
    paddingBottom: 40,
  },
  headerTitle: { color: '#FFF', fontSize: 28, fontWeight: '900' },
  headerSub: { color: '#8B949E', fontSize: 14, marginTop: 4, marginBottom: 20 },
  catScroll: { marginBottom: 24 },
  catCard: {
    backgroundColor: '#161B22',
    borderWidth: 1.5,
    borderColor: '#21262D',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginRight: 10,
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  catIcon: { fontSize: 20 },
  catName: { color: '#F0F6FC', fontSize: 14, fontWeight: '700' },
  sectionTitle: { color: '#FFF', fontSize: 18, fontWeight: '800', marginTop: 10, marginBottom: 12 },
  listCard: {
    backgroundColor: '#161B22',
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#21262D',
    paddingVertical: 4,
    marginBottom: 20,
  },
  placeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  divider: {
    borderBottomWidth: 1,
    borderBottomColor: '#21262D',
  },
  placeIcon: { fontSize: 22, marginRight: 14 },
  placeName: { color: '#F0F6FC', fontSize: 15, fontWeight: '700' },
  placeSub: { color: '#8B949E', fontSize: 12, marginTop: 2 },
  arrow: { color: '#484F58', fontSize: 22, fontWeight: 'bold' },
  incTitle: { color: '#F85149', fontSize: 14, fontWeight: '800' },
  incSub: { color: '#8B949E', fontSize: 12, marginTop: 2 },
  badge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  badgeHigh: { backgroundColor: 'rgba(248,81,73,0.15)', borderWidth: 1, borderColor: '#F85149' },
  badgeMed: { backgroundColor: 'rgba(210,153,34,0.15)', borderWidth: 1, borderColor: '#D29922' },
  badgeTxt: { color: '#FFF', fontSize: 11, fontWeight: '700' },
  footerNotice: { color: '#484F58', fontSize: 12, textAlign: 'center', marginTop: 10 },
});
