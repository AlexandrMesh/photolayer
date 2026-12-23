import Constants from 'expo-constants';

/** User-facing version for Settings. Prefer Expo config so web/dev matches app.json. */
export function getAppVersion(): string {
  return Constants.expoConfig?.version ?? Constants.nativeAppVersion ?? '';
}
