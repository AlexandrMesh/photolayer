import { useEffect } from 'react';

import { useI18n } from '@/contexts/I18nContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useScreenshotParams } from '@/utils/screenshotMode';

/** Apply ?lang=&theme= from screenshot URLs (web capture). */
export const ScreenshotBootstrap = () => {
  const shot = useScreenshotParams();
  const { setLanguage } = useI18n();
  const { setThemeMode } = useTheme();

  useEffect(() => {
    if (!shot.enabled) return;
    setLanguage(shot.lang);
    setThemeMode(shot.theme);
  }, [shot.enabled, shot.lang, shot.theme, setLanguage, setThemeMode]);

  return null;
};
