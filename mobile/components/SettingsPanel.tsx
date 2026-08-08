import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { VehicleType, RoutePreference } from '../types/navigation';
import { Settings } from '../hooks/useSettings';
import { COLORS } from '../constants/colors';

interface Props {
  visible: boolean;
  onClose: () => void;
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

const PREFERENCES: { id: RoutePreference; label: string }[] = [
  { id: 'fastest', label: 'Más rápida' },
  { id: 'shortest', label: 'Más corta' },
  { id: 'avoid_tolls', label: 'Evitar peajes' },
];

const MAP_PROVIDERS = [
  { id: 'carto_dark', label: 'Oscuro (Carto)' },
  { id: 'carto_light', label: 'Claro (Carto)' },
  { id: 'osm', label: 'OpenStreetMap' },
];

export function SettingsPanel({ visible, onClose, settings, updateSettings }: Props) {
  if (!visible) return null;

  return (
    <View style={S.overlay} pointerEvents="auto">
      {/* Fondo oscuro para cerrar al tocar fuera */}
      <TouchableOpacity style={S.backdrop} activeOpacity={1} onPress={onClose} />

      <View style={S.panel}>
        <View style={S.header}>
          <Text style={S.title}>⚙️ Ajustes de Navegación</Text>
          <TouchableOpacity onPress={onClose} style={S.closeBtn} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Text style={S.closeTxt}>✕</Text>
          </TouchableOpacity>
        </View>

        <Text style={S.sectionLabel}>Tipo de Vehículo</Text>
        <View style={S.rowWrap}>
          {VEHICLES.map((v) => {
            const active = settings.vehicleType === v.id;
            return (
              <TouchableOpacity
                key={v.id}
                style={[S.chip, active && S.chipActive]}
                onPress={() => updateSettings({ vehicleType: v.id })}
              >
                <Text style={[S.chipIcon, active && S.chipTextActive]}>{v.icon}</Text>
                <Text style={[S.chipText, active && S.chipTextActive]}>{v.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={S.sectionLabel}>Preferencias de Ruta</Text>
        <View style={S.rowWrap}>
          {PREFERENCES.map((p) => {
            const active = settings.routePreference === p.id;
            return (
              <TouchableOpacity
                key={p.id}
                style={[S.chip, active && S.chipActive]}
                onPress={() => updateSettings({ routePreference: p.id })}
              >
                <Text style={[S.chipText, active && S.chipTextActive]}>{p.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={S.sectionLabel}>Navegación por Voz (Cloud TTS)</Text>
        <View style={S.rowWrap}>
          <TouchableOpacity
            style={[S.chip, settings.voiceNavigation && S.chipActive]}
            onPress={() => updateSettings({ voiceNavigation: true })}
          >
            <Text style={[S.chipText, settings.voiceNavigation && S.chipTextActive]}>Activada 🔊</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[S.chip, !settings.voiceNavigation && S.chipActive]}
            onPress={() => updateSettings({ voiceNavigation: false })}
          >
            <Text style={[S.chipText, !settings.voiceNavigation && S.chipTextActive]}>Desactivada 🔇</Text>
          </TouchableOpacity>
        </View>

        <Text style={S.sectionLabel}>Estilo de Mapa</Text>
        <View style={S.rowWrap}>
          {MAP_PROVIDERS.map((m) => {
            const active = settings.mapProvider === m.id;
            return (
              <TouchableOpacity
                key={m.id}
                style={[S.chip, active && S.chipActive]}
                onPress={() => updateSettings({ mapProvider: m.id })}
              >
                <Text style={[S.chipText, active && S.chipTextActive]}>{m.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

      </View>
    </View>
  );
}

const S = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 99999,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.65)',
  },
  panel: {
    backgroundColor: '#161B22',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    borderTopWidth: 1.5,
    borderTopColor: '#30363D',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -10 },
    shadowOpacity: 0.8,
    shadowRadius: 20,
    elevation: 25,
    zIndex: 100000,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: { color: '#FFF', fontSize: 20, fontWeight: '800' },
  closeBtn: {
    width: 32, height: 32, borderRadius: 16, backgroundColor: '#21262D',
    justifyContent: 'center', alignItems: 'center',
  },
  closeTxt: { color: '#8B949E', fontSize: 16, fontWeight: 'bold' },
  sectionLabel: { color: '#8B949E', fontSize: 12, fontWeight: '700', marginTop: 16, marginBottom: 10, textTransform: 'uppercase' },
  rowWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  chip: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#21262D', borderRadius: 20,
    paddingHorizontal: 14, paddingVertical: 10,
    borderWidth: 1, borderColor: '#30363D',
  },
  chipActive: {
    backgroundColor: 'rgba(0,229,255,0.12)',
    borderColor: COLORS.primary,
  },
  chipIcon: { fontSize: 16, marginRight: 6 },
  chipText: { color: '#C9D1D9', fontSize: 14, fontWeight: '600' },
  chipTextActive: { color: COLORS.primary, fontWeight: '700' },
});
