import { Platform } from 'react-native';

import Constants from 'expo-constants';
import * as FileSystem from 'expo-file-system/legacy';
import * as MediaLibrary from 'expo-media-library';

/** Copy to a cache path that always has a file extension (MediaStore requires it). */
async function materializeExport(uri: string): Promise<string> {
  const cacheDir = FileSystem.cacheDirectory;
  if (!cacheDir) return uri;
  const lower = uri.toLowerCase();
  const ext = lower.includes('.png') ? 'png' : 'jpg';
  const dest = `${cacheDir}layers-export.${ext}`;
  await FileSystem.copyAsync({ from: uri, to: dest });
  return dest;
}

/**
 * Persist a local file to the gallery without READ_MEDIA_* (Play photo policy).
 *
 * Android: writeOnly + saveToLibraryAsync (MediaStore insert without post-query).
 * createAssetAsync on Expo 54 re-queries the new asset and throws when READ is blocked.
 */
export async function saveToGallery(uri: string): Promise<void> {
  const writeOnly = Platform.OS === 'android';
  const perm = await MediaLibrary.requestPermissionsAsync(writeOnly);
  if (!perm.granted) throw new Error('permission');

  const path = await materializeExport(uri);

  if (Constants.appOwnership === 'expo' || Platform.OS === 'android') {
    await MediaLibrary.saveToLibraryAsync(path);
    return;
  }

  await MediaLibrary.createAssetAsync(path);
}
