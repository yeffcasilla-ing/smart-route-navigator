import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, SafeAreaView, Platform, ActivityIndicator } from 'react-native';
import { useTripHistory } from '../hooks/useTripHistory';
import { COLORS } from '../constants/colors';

interface Props {
  onSelectDestination: (dest: { name: string; latitude: number; longitude: number }) => void;
}

export function TripsView({ onSelectDestination }: Props) {
  const { history, loading, fetchHistory } = useTripHistory();

  return (
    <SafeAreaView style={S.container}>
      <ScrollView contentContainerStyle={S.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={S.headerRow}>
          <View style={{ flex: 1 }}>
            <Text style={S.headerTitle}>Viajes</Text>
            <Text style={S.headerSub}>Rutas frecuentes y recorridos realizados</Text>
          </View>
          <TouchableOpacity style={S.refreshBtn} onPress={fetchHistory}>
            <Text style={S.refreshIcon}>⟳</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 40 }} />
        ) : history.length === 0 ? (
          <View style={S.emptyBox}>
            <Text style={S.emptyEmoji}>🛣️</Text>
            <Text style={S.emptyTitle}>Sin viajes aún</Text>
            <Text style={S.emptySub}>Los viajes que completes aparecerán automáticamente en tu historial guardado.</Text>
          </View>
        ) : (
          <View style={S.listCard}>
            {history.map((t, i) => (
              <TouchableOpacity
                key={t.id || i}
                style={[S.tripRow, i < history.length - 1 && S.divider]}
                onPress={() => onSelectDestination({
                  name: t.destination_name,
                  latitude: t.destination_lat,
                  longitude: t.destination_lon
                })}
                activeOpacity={0.7}
              >
                <Text style={S.tripIcon}>🚗</Text>
                <View style={{ flex: 1 }}>
                  <Text style={S.tripName}>{t.origin_name} ➔ {t.destination_name}</Text>
                  <Text style={S.tripSub}>
                    {t.distance_meters ? `${(t.distance_meters / 1000).toFixed(1)} km` : 'Ruta guardada'} · {new Date(t.created_at || t.started_at || Date.now()).toLocaleDateString('es-DO')}
                  </Text>
                </View>
                <Text style={S.repeatBtn}>Repetir ➔</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const S = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0D1117' },
  scrollContent: { padding: 20, paddingTop: Platform.OS === 'android' ? 40 : 16, paddingBottom: 40 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  headerTitle: { color: '#FFF', fontSize: 28, fontWeight: '900' },
  headerSub: { color: '#8B949E', fontSize: 14, marginTop: 4 },
  refreshBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#161B22', justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#30363D' },
  refreshIcon: { color: COLORS.primary, fontSize: 18, fontWeight: 'bold' },
  listCard: {
    backgroundColor: '#161B22',
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#21262D',
    paddingVertical: 4,
  },
  tripRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 16 },
  divider: { borderBottomWidth: 1, borderBottomColor: '#21262D' },
  tripIcon: { fontSize: 22, marginRight: 14 },
  tripName: { color: '#F0F6FC', fontSize: 15, fontWeight: '800' },
  tripSub: { color: '#8B949E', fontSize: 12, marginTop: 3 },
  repeatBtn: { color: COLORS.primary, fontSize: 12, fontWeight: '800' },
  emptyBox: { backgroundColor: '#161B22', borderRadius: 20, padding: 30, alignItems: 'center', borderWidth: 1.5, borderColor: '#21262D', marginTop: 20 },
  emptyEmoji: { fontSize: 44, marginBottom: 10 },
  emptyTitle: { color: '#FFF', fontSize: 18, fontWeight: '800' },
  emptySub: { color: '#8B949E', fontSize: 13, textAlign: 'center', marginTop: 6, lineHeight: 18 },
});
