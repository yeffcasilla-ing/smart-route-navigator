import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, SafeAreaView, Platform, Alert } from 'react-native';
import { Settings } from '../hooks/useSettings';
import { VehicleType, RoutePreference } from '../types/navigation';
import { ThemeMode } from '../theme/theme';
import { COLORS } from '../constants/colors';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface Props {
  settings: Settings;
  updateSettings: (s: Partial<Settings>) => void;
}

const VEHICLES: { id: VehicleType; icon: string; label: string }[] = [
  { id: 'car', icon: '🚗', label: 'Automóvil' },
  { id: 'motorcycle', icon: '🏍️', label: 'Motocicleta' },
  { id: 'truck', icon: '🚚', label: 'Camión' },
  { id: 'bus', icon: '🚌', label: 'Autobús' },
  { id: 'bicycle', icon: '🚲', label: 'Bicicleta' },
  { id: 'pedestrian', icon: '🚶', label: 'Peatón' },
];

const THEME_MODES: { id: ThemeMode; icon: string; label: string }[] = [
  { id: 'auto', icon: '🔄', label: 'Automático' },
  { id: 'light', icon: '☀️', label: 'Claro' },
  { id: 'dark', icon: '🌙', label: 'Oscuro' },
];

const MAP_STYLES = [
  { id: 'carto_dark', label: 'Oscuro (Carto Dark)' },
  { id: 'carto_light', label: 'Claro (Carto Light)' },
  { id: 'osm', label: 'OpenStreetMap' },
];

const PREFERENCES: { id: RoutePreference; label: string }[] = [
  { id: 'fastest', label: 'Más rápida' },
  { id: 'shortest', label: 'Más corta' },
  { id: 'avoid_tolls', label: 'Evitar peajes' },
];

export function ProfileView({ settings, updateSettings }: Props) {

  const handleClearData = async () => {
    try {
      await AsyncStorage.clear();
      Alert.alert('Datos eliminados', 'El historial local y las preferencias han sido restablecidos.');
    } catch { }
  };

  return (
    <SafeAreaView style={S.container}>
      <ScrollView contentContainerStyle={S.scrollContent} showsVerticalScrollIndicator={false}>
        <Text style={S.headerTitle}>Perfil</Text>
        <Text style={S.headerSub}>Cuenta, vehículo, apariencia y preferencias</Text>

        {/* Card de Usuario */}
        <View style={S.userCard}>
          <View style={S.avatar}>
            <Text style={S.avatarTxt}>👤</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={S.userName}>Conductor Santo Domingo</Text>
            <Text style={S.userSub}>Sesión local · Rumbo GPS</Text>
          </View>
        </View>

        {/* Sección: Apariencia / Modo Claro - Oscuro */}
        <Text style={S.sectionTitle}>Apariencia & Tema</Text>
        <View style={S.card}>
          <View style={S.chipWrap}>
            {THEME_MODES.map((t) => {
              const active = settings.themeMode === t.id;
              return (
                <TouchableOpacity
                  key={t.id}
                  style={[S.chip, active && S.chipActive]}
                  onPress={() => updateSettings({ themeMode: t.id })}
                >
                  <Text style={S.chipIcon}>{t.icon}</Text>
                  <Text style={[S.chipTxt, active && S.chipTxtActive]}>{t.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Sección: Tipo de Vehículo */}
        <Text style={S.sectionTitle}>Vehículo Seleccionado</Text>
        <View style={S.card}>
          <View style={S.chipWrap}>
            {VEHICLES.map((v) => {
              const active = settings.vehicleType === v.id;
              return (
                <TouchableOpacity
                  key={v.id}
                  style={[S.chip, active && S.chipActive]}
                  onPress={() => updateSettings({ vehicleType: v.id })}
                >
                  <Text style={S.chipIcon}>{v.icon}</Text>
                  <Text style={[S.chipTxt, active && S.chipTxtActive]}>{v.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Sección: Navegación & Voz Cloud */}
        <Text style={S.sectionTitle}>Navegación & Voz Cloud</Text>
        <View style={S.card}>
          <View style={S.row}>
            <View style={{ flex: 1 }}>
              <Text style={S.rowTitle}>Navegación por Voz</Text>
              <Text style={S.rowSub}>Indicaciones en tiempo real vía Edge Cloud TTS</Text>
            </View>
            <TouchableOpacity
              style={[S.toggleBtn, settings.voiceNavigation && S.toggleBtnActive]}
              onPress={() => updateSettings({ voiceNavigation: !settings.voiceNavigation })}
            >
              <Text style={S.toggleTxt}>{settings.voiceNavigation ? 'ON 🔊' : 'OFF 🔇'}</Text>
            </TouchableOpacity>
          </View>

          <View style={S.divider} />

          <Text style={S.subTitle}>Preferencias de Ruta</Text>
          <View style={S.chipWrap}>
            {PREFERENCES.map((p) => {
              const active = settings.routePreference === p.id;
              return (
                <TouchableOpacity
                  key={p.id}
                  style={[S.chip, active && S.chipActive]}
                  onPress={() => updateSettings({ routePreference: p.id })}
                >
                  <Text style={[S.chipTxt, active && S.chipTxtActive]}>{p.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Sección: Estilo de Mapa */}
        <Text style={S.sectionTitle}>Estilo de Mapa</Text>
        <View style={S.card}>
          <View style={S.chipWrap}>
            {MAP_STYLES.map((m) => {
              const active = settings.mapProvider === m.id;
              return (
                <TouchableOpacity
                  key={m.id}
                  style={[S.chip, active && S.chipActive]}
                  onPress={() => updateSettings({ mapProvider: m.id })}
                >
                  <Text style={[S.chipTxt, active && S.chipTxtActive]}>{m.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Sección: Privacidad */}
        <Text style={S.sectionTitle}>Privacidad</Text>
        <View style={S.card}>
          <TouchableOpacity style={S.row} onPress={handleClearData}>
            <View style={{ flex: 1 }}>
              <Text style={S.dangerTitle}>Eliminar mis datos</Text>
              <Text style={S.rowSub}>Borra historial local y preferencias guardadas</Text>
            </View>
            <Text style={S.dangerArrow}>›</Text>
          </TouchableOpacity>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const S = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0D1117' },
  scrollContent: { padding: 20, paddingTop: Platform.OS === 'android' ? 40 : 16, paddingBottom: 40 },
  headerTitle: { color: '#FFF', fontSize: 28, fontWeight: '900' },
  headerSub: { color: '#8B949E', fontSize: 14, marginTop: 4, marginBottom: 20 },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#161B22',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1.5,
    borderColor: '#21262D',
    marginBottom: 20,
  },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(0,229,255,0.12)', justifyContent: 'center', alignItems: 'center', marginRight: 14 },
  avatarTxt: { fontSize: 22 },
  userName: { color: '#F0F6FC', fontSize: 16, fontWeight: '800' },
  userSub: { color: '#8B949E', fontSize: 12, marginTop: 2 },
  sectionTitle: { color: '#FFF', fontSize: 16, fontWeight: '800', marginTop: 14, marginBottom: 10 },
  card: { backgroundColor: '#161B22', borderRadius: 20, borderWidth: 1.5, borderColor: '#21262D', padding: 16, marginBottom: 14 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowTitle: { color: '#F0F6FC', fontSize: 15, fontWeight: '700' },
  rowSub: { color: '#8B949E', fontSize: 12, marginTop: 2 },
  subTitle: { color: '#8B949E', fontSize: 12, fontWeight: '700', textTransform: 'uppercase', marginBottom: 10 },
  divider: { height: 1, backgroundColor: '#21262D', marginVertical: 14 },
  toggleBtn: { backgroundColor: '#21262D', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 8, borderWidth: 1, borderColor: '#30363D' },
  toggleBtnActive: { backgroundColor: 'rgba(0,229,255,0.15)', borderColor: COLORS.primary },
  toggleTxt: { color: COLORS.primary, fontWeight: '800', fontSize: 13 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#21262D', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 9, borderWidth: 1, borderColor: '#30363D' },
  chipActive: { backgroundColor: 'rgba(0,229,255,0.12)', borderColor: COLORS.primary },
  chipIcon: { fontSize: 16, marginRight: 6 },
  chipTxt: { color: '#C9D1D9', fontSize: 13, fontWeight: '600' },
  chipTxtActive: { color: COLORS.primary, fontWeight: '800' },
  dangerTitle: { color: '#F85149', fontSize: 15, fontWeight: '700' },
  dangerArrow: { color: '#F85149', fontSize: 22, fontWeight: 'bold' },
});
