import { Platform } from 'react-native';

import { preloadInterstitial, showInterstitialAwaitingDismiss } from '@/ads/yandexInterstitial';
import { getWebSearchParam } from '@/utils/webSearchParams';

/** First successful save can show; then at most once per 120s. */
const MIN_MS_BETWEEN_SHOWS = 120_000;

let lastShownAt = 0;

function skipForScreenshots(): boolean {
  if (Platform.OS !== 'web') return false;
  const flag = getWebSearchParam('screenshot');
  return flag === '1' || flag === 'true';
}

export function scheduleInterstitialPreload(delayMs = 2500): () => void {
  if (skipForScreenshots()) return () => undefined;
  const timer = setTimeout(() => {
    void preloadInterstitial();
  }, delayMs);
  return () => clearTimeout(timer);
}

/** After a successful gallery save — not on failure, share, or cold start. */
export async function maybeInterstitialAfterSave(): Promise<void> {
  if (skipForScreenshots()) return;
  if (lastShownAt > 0 && Date.now() - lastShownAt < MIN_MS_BETWEEN_SHOWS) return;

  lastShownAt = Date.now();
  await showInterstitialAwaitingDismiss();
}
