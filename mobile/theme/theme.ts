import { useColorScheme } from 'react-native';

export type ThemeMode = 'light' | 'dark' | 'auto';

export interface ThemeColors {
  primary: string;
  primaryDark: string;
  background: string;
  surface: string;
  surfaceCard: string;
  surfaceBorder: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  success: string;
  warning: string;
  danger: string;
  mapTileProvider: string;
}

export const DARK_THEME: ThemeColors = {
  primary: '#00E5FF',       // Glowing Cyan
  primaryDark: '#00838F',
  background: '#0D1117',    // Dark Slate
  surface: '#161B22',       // Dark Card
  surfaceCard: '#1C2128',
  surfaceBorder: '#21262D',
  text: '#F0F6FC',
  textSecondary: '#8B949E',
  textMuted: '#484F58',
  success: '#3FB950',
  warning: '#D29922',
  danger: '#F85149',
  mapTileProvider: 'carto_dark',
};

export const LIGHT_THEME: ThemeColors = {
  primary: '#0284C7',       // Sky Blue Accent
  primaryDark: '#0369A1',
  background: '#F8FAFC',    // Light Crisp Slate
  surface: '#FFFFFF',       // Pure White Card
  surfaceCard: '#F1F5F9',
  surfaceBorder: '#E2E8F0',
  text: '#0F172A',
  textSecondary: '#64748B',
  textMuted: '#94A3B8',
  success: '#16A34A',
  warning: '#D97706',
  danger: '#DC2626',
  mapTileProvider: 'carto_light',
};

export function getThemeColors(mode: ThemeMode, systemColorScheme: 'light' | 'dark' | null | undefined): ThemeColors {
  if (mode === 'auto') {
    return systemColorScheme === 'light' ? LIGHT_THEME : DARK_THEME;
  }
  return mode === 'light' ? LIGHT_THEME : DARK_THEME;
}
