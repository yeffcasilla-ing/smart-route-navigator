import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, SafeAreaView, Platform } from 'react-native';
import { COLORS } from '../constants/colors';

interface Props {
  onSelectDestination: (dest: { name: string; latitude: number; longitude: number }) => void;
}

const SAVED_PLACES = [
  { id: 'home', name: 'Casa', sub: 'Calle Almendros 34, Naco', lat: 18.4725, lon: -69.9310, icon: '🏠' },
  { id: 'work', name: 'Trabajo', sub: 'Torre Delta, Piso 7, Av. Winston Churchill', lat: 18.4682, lon: -69.9408, icon: '🏢' },
  { id: 'fav1', name: 'Ágora Mall', sub: 'Av. John F. Kennedy con Lincoln', lat: 18.4835, lon: -69.9392, icon: '🛍️' },
  { id: 'fav2', name: 'Parque Mirador Sur', sub: 'Av. Anacaona', lat: 18.4485, lon: -69.9560, icon: '🌳' },
  { id: 'fav3', name: 'Aeropuerto Las Américas (AILA)', sub: 'Autopista Las Américas', lat: 18.4296, lon: -69.6689, icon: '✈️' },
];

export function SavedView({ onSelectDestination }: Props) {
  return (
    <SafeAreaView style={S.container}>
      <ScrollView contentContainerStyle={S.scrollContent} showsVerticalScrollIndicator={false}>
        <Text style={S.headerTitle}>Guardados</Text>
        <Text style={S.headerSub}>Tus lugares frecuentes organizados en listas</Text>

        <View style={S.listCard}>
          {SAVED_PLACES.map((p, i) => (
            <TouchableOpacity
              key={p.id}
              style={[S.placeRow, i < SAVED_PLACES.length - 1 && S.divider]}
              onPress={() => onSelectDestination({ name: p.name, latitude: p.lat, longitude: p.lon })}
              activeOpacity={0.7}
            >
              <Text style={S.placeIcon}>{p.icon}</Text>
              <View style={{ flex: 1 }}>
                <Text style={S.placeName}>{p.name}</Text>
                <Text style={S.placeSub}>{p.sub}</Text>
              </View>
              <View style={S.navBtn}>
                <Text style={S.navBtnTxt}>Ir ➔</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity style={S.addBtn} activeOpacity={0.8}>
          <Text style={S.addBtnTxt}>+ Agregar nuevo lugar guardado</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const S = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0D1117' },
  scrollContent: { padding: 20, paddingTop: Platform.OS === 'android' ? 40 : 16, paddingBottom: 40 },
  headerTitle: { color: '#FFF', fontSize: 28, fontWeight: '900' },
  headerSub: { color: '#8B949E', fontSize: 14, marginTop: 4, marginBottom: 20 },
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
    paddingVertical: 16,
  },
  divider: { borderBottomWidth: 1, borderBottomColor: '#21262D' },
  placeIcon: { fontSize: 24, marginRight: 14 },
  placeName: { color: '#F0F6FC', fontSize: 16, fontWeight: '800' },
  placeSub: { color: '#8B949E', fontSize: 12, marginTop: 3 },
  navBtn: {
    backgroundColor: 'rgba(0,229,255,0.12)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  navBtnTxt: { color: COLORS.primary, fontSize: 13, fontWeight: '800' },
  addBtn: {
    backgroundColor: '#161B22',
    borderWidth: 1.5,
    borderColor: '#30363D',
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    borderStyle: 'dashed',
  },
  addBtnTxt: { color: '#8B949E', fontSize: 14, fontWeight: '700' },
});
