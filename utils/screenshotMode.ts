import { Platform } from 'react-native';

import { getWebSearchParam } from '@/utils/webSearchParams';

export type ScreenshotScene = 'idle' | 'compose' | 'layers' | 'settings';

export type ScreenshotParams = {
  enabled: boolean;
  scene: ScreenshotScene;
  lang: 'en' | 'ru' | 'tr';
  theme: 'light' | 'dark';
};

const SCENES: ScreenshotScene[] = ['idle', 'compose', 'layers', 'settings'];

export function parseScreenshotParams(): ScreenshotParams {
  const shot = getWebSearchParam('screenshot');
  const enabled = Platform.OS === 'web' && (shot === '1' || shot === 'true');
  const sceneRaw = getWebSearchParam('scene') ?? 'idle';
  const scene = SCENES.includes(sceneRaw as ScreenshotScene) ? (sceneRaw as ScreenshotScene) : 'idle';
  const langRaw = getWebSearchParam('lang');
  const lang = langRaw === 'ru' || langRaw === 'tr' ? langRaw : 'en';
  const theme = getWebSearchParam('theme') === 'dark' ? 'dark' : 'light';
  return { enabled, scene, lang, theme };
}

export function useScreenshotParams(): ScreenshotParams {
  return parseScreenshotParams();
}
