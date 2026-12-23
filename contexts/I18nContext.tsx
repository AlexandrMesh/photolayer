import React, { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react';

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Localization from 'expo-localization';

import enTranslations, { type Translations } from '../locales/en';
import ruTranslations from '../locales/ru';
import trTranslations from '../locales/tr';
import { getWebSearchParam } from '../utils/webSearchParams';

const LANGUAGE_STORAGE_KEY = '@photolayer:language';

type AppLocale = 'en' | 'ru' | 'tr';
type Language = AppLocale | 'auto';

type I18nContextType = {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: keyof Translations) => string;
  locale: AppLocale;
};

const I18nContext = createContext<I18nContextType | undefined>(undefined);

const translations: Record<AppLocale, Translations> = {
  ru: ruTranslations,
  en: enTranslations,
  tr: trTranslations,
};

const isAppLocale = (value: string | null | undefined): value is AppLocale => value === 'ru' || value === 'en' || value === 'tr';

const detectLanguage = (): AppLocale => {
  const locale = Localization.getLocales()[0]?.languageCode || 'en';
  if (locale.startsWith('ru')) return 'ru';
  if (locale.startsWith('tr')) return 'tr';
  return 'en';
};

const languageFromUrl = (): Language | null => {
  const lang = getWebSearchParam('lang');
  if (lang === 'auto' || isAppLocale(lang)) return lang;
  return null;
};

export const I18nProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const urlLanguage = languageFromUrl();
  const [language, setLanguage] = useState<Language>(() => urlLanguage ?? 'auto');
  const [isLoaded, setIsLoaded] = useState(() => urlLanguage != null);

  useEffect(() => {
    if (isLoaded) return;
    const loadLanguage = async () => {
      try {
        const saved = await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY);
        if (saved === 'auto' || isAppLocale(saved)) setLanguage(saved);
      } catch (error) {
        console.error('Failed to load language:', error);
      } finally {
        setIsLoaded(true);
      }
    };
    void loadLanguage();
  }, [isLoaded]);

  useEffect(() => {
    if (!isLoaded) return;
    AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, language).catch((error) => {
      console.error('Failed to save language:', error);
    });
  }, [language, isLoaded]);

  const locale = language === 'auto' ? detectLanguage() : language;

  const t = useMemo(() => {
    return (key: keyof Translations): string => translations[locale][key] || key;
  }, [locale]);

  const value = useMemo(() => ({ language, setLanguage, t, locale }), [language, t, locale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export const useI18n = (): I18nContextType => {
  const context = useContext(I18nContext);
  if (context === undefined) {
    throw new Error('useI18n must be used within an I18nProvider');
  }
  return context;
};
