import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { COLORS } from '../constants/colors';

export type TabType = 'map' | 'explore' | 'saved' | 'trips' | 'profile';

interface Props {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
}

const TABS: { id: TabType; label: string; icon: string }[] = [
  { id: 'map', label: 'Mapa', icon: '🗺️' },
  { id: 'explore', label: 'Explorar', icon: '🧭' },
  { id: 'saved', label: 'Guardados', icon: '🔖' },
  { id: 'trips', label: 'Viajes', icon: '🛣️' },
  { id: 'profile', label: 'Perfil', icon: '👤' },
];

export function BottomTabBar({ activeTab, onTabChange }: Props) {
  return (
    <View style={S.container} pointerEvents="auto">
      {TABS.map((t) => {
        const active = activeTab === t.id;
        return (
          <TouchableOpacity
            key={t.id}
            style={S.tab}
            onPress={() => onTabChange(t.id)}
            activeOpacity={0.7}
          >
            <Text style={[S.tabIcon, active && S.tabIconActive]}>{t.icon}</Text>
            <Text style={[S.tabLabel, active && S.tabLabelActive]}>{t.label}</Text>
            {active && <View style={S.activeDot} />}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const S = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: '#161B22',
    borderTopWidth: 1.5,
    borderTopColor: '#21262D',
    paddingVertical: 10,
    paddingBottom: Platform.OS === 'ios' ? 26 : 10,
    justifyContent: 'space-around',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.6,
    shadowRadius: 10,
    elevation: 20,
    zIndex: 50,
  },
  tab: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    position: 'relative',
    paddingVertical: 2,
  },
  tabIcon: {
    fontSize: 20,
    marginBottom: 3,
    opacity: 0.65,
  },
  tabIconActive: {
    opacity: 1,
    transform: [{ scale: 1.1 }],
  },
  tabLabel: {
    color: '#8B949E',
    fontSize: 11,
    fontWeight: '600',
  },
  tabLabelActive: {
    color: COLORS.primary,
    fontWeight: '800',
  },
  activeDot: {
    position: 'absolute',
    bottom: -6,
    width: 16,
    height: 3,
    borderRadius: 2,
    backgroundColor: COLORS.primary,
  },
});
