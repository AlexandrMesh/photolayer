import Constants from 'expo-constants';

export function initAds(): void {
  if (Constants.appOwnership === 'expo') return;

  try {
    const { MobileAds } = require('yandex-mobile-ads');
    void Promise.resolve(MobileAds.initialize()).catch((error: unknown) => {
      console.warn('[Ads] Yandex initialize failed:', error);
    });
  } catch (error) {
    console.warn('[Ads] Yandex not available:', error);
  }
}
