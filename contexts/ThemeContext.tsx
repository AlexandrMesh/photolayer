import React, { createContext, ReactNode, useContext, useEffect, useState } from 'react';

import { Appearance } from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';

import { ColorScheme, darkColors, lightColors } from '../themes/colors';
import { getWebSearchParam } from '../utils/webSearchParams';

const THEME_STORAGE_KEY = '@photolayer:theme_mode';

export type ThemeMode = 'light' | 'dark' | 'system';

type ThemeContextType = {
  theme: ColorScheme;
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  isDark: boolean;
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const getSystemTheme = (): 'light' | 'dark' => (Appearance.getColorScheme() === 'dark' ? 'dark' : 'light');

const themeFromUrl = (): ThemeMode | null => {
  const theme = getWebSearchParam('theme');
  if (theme === 'light' || theme === 'dark' || theme === 'system') return theme;
  return null;
};

export const ThemeProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const urlTheme = themeFromUrl();
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => urlTheme ?? 'system');
  const [isLoaded, setIsLoaded] = useState(() => urlTheme != null);
  const [systemScheme, setSystemScheme] = useState<'light' | 'dark'>(getSystemTheme);

  useEffect(() => {
    if (isLoaded) return;
    const loadTheme = async () => {
      try {
        const saved = await AsyncStorage.getItem(THEME_STORAGE_KEY);
        if (saved === 'light' || saved === 'dark' || saved === 'system') setThemeMode(saved);
      } catch (error) {
        console.error('Failed to load theme:', error);
      } finally {
        setIsLoaded(true);
      }
    };
    void loadTheme();
  }, [isLoaded]);

  useEffect(() => {
    if (!isLoaded) return;
    AsyncStorage.setItem(THEME_STORAGE_KEY, themeMode).catch((error) => {
      console.error('Failed to save theme:', error);
    });
  }, [themeMode, isLoaded]);

  useEffect(() => {
    const sub = Appearance.addChangeListener(({ colorScheme }) => {
      setSystemScheme(colorScheme === 'dark' ? 'dark' : 'light');
    });
    return () => sub.remove();
  }, []);

  const currentTheme = themeMode === 'system' ? systemScheme : themeMode;
  const theme = currentTheme === 'dark' ? darkColors : lightColors;
  const isDark = currentTheme === 'dark';

  return <ThemeContext.Provider value={{ theme, themeMode, setThemeMode, isDark }}>{children}</ThemeContext.Provider>;
};

export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
