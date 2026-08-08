import { useState, useEffect } from 'react';
import { VehicleType, RoutePreference } from '../types/navigation';
import { ThemeMode } from '../theme/theme';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface Settings {
  vehicleType: VehicleType;
  routePreference: RoutePreference;
  voiceNavigation: boolean;
  mapProvider: string;
  themeMode: ThemeMode;
}

const DEFAULT_SETTINGS: Settings = {
  vehicleType: 'car',
  routePreference: 'fastest',
  voiceNavigation: true,
  mapProvider: 'carto_dark',
  themeMode: 'dark',
};

const SETTINGS_KEY = '@SDNav_Settings';

export function useSettings() {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadSettings() {
      try {
        const stored = await AsyncStorage.getItem(SETTINGS_KEY);
        if (stored) {
          setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(stored) });
        }
      } catch (e) {
        console.warn('Error loading settings', e);
      } finally {
        setLoading(false);
      }
    }
    loadSettings();
  }, []);

  const updateSettings = async (newSettings: Partial<Settings>) => {
    try {
      let updated = { ...settings, ...newSettings };
      if (newSettings.themeMode === 'light' && !newSettings.mapProvider) {
        updated.mapProvider = 'carto_light';
      } else if (newSettings.themeMode === 'dark' && !newSettings.mapProvider) {
        updated.mapProvider = 'carto_dark';
      }
      setSettings(updated);
      await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(updated));
    } catch (e) {
      console.warn('Error saving settings', e);
    }
  };

  return { settings, updateSettings, loading };
}
