import Constants from 'expo-constants';

import { YANDEX_INTERSTITIAL_AD_UNIT_ID } from '@/constants/ads';

type InterstitialAd = {
  show: () => Promise<void>;
  onAdDismissed: (() => void) | null;
  onAdFailedToShow: ((error?: unknown) => void) | null;
};

let cached: InterstitialAd | null = null;
let loading = false;
let showing = false;

function canUseAds(): boolean {
  return Constants.appOwnership !== 'expo';
}

export async function preloadInterstitial(): Promise<void> {
  if (!canUseAds() || cached || loading || showing) return;
  loading = true;
  try {
    const { InterstitialAdLoader } = require('yandex-mobile-ads');
    const loader = await InterstitialAdLoader.create();
    const ad = (await loader.loadAd({
      adUnitId: YANDEX_INTERSTITIAL_AD_UNIT_ID,
    })) as InterstitialAd;
    cached = ad;
  } catch (error) {
    console.warn('[YandexAds] interstitial load failed', error);
    cached = null;
  } finally {
    loading = false;
  }
}

/** Show if ready; resolves when dismissed (or failed). Never blocks forever. */
export function showInterstitialAwaitingDismiss(timeoutMs = 14_000): Promise<boolean> {
  return new Promise((resolve) => {
    if (!canUseAds() || showing) {
      resolve(false);
      return;
    }
    const ad = cached;
    if (!ad) {
      void preloadInterstitial();
      resolve(false);
      return;
    }

    cached = null;
    showing = true;
    let settled = false;

    const finish = (shown: boolean) => {
      if (settled) return;
      settled = true;
      showing = false;
      void preloadInterstitial();
      resolve(shown);
    };

    const timer = setTimeout(() => finish(true), timeoutMs);

    ad.onAdFailedToShow = (error) => {
      console.warn('[YandexAds] interstitial show failed', error);
      clearTimeout(timer);
      finish(false);
    };
    ad.onAdDismissed = () => {
      clearTimeout(timer);
      finish(true);
    };

    void ad.show().catch((error: unknown) => {
      console.warn('[YandexAds] interstitial show error', error);
      clearTimeout(timer);
      finish(false);
    });
  });
}
