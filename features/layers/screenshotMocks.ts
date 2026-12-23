import { Asset } from 'expo-asset';

import { DEFAULT_LAYER_TRANSFORM, type Layer } from './layerTypes';

const mockBase = require('../../assets/screenshots/mock-base.jpg');
const mockOverlay = require('../../assets/screenshots/mock-overlay.jpg');
const mockStamp = require('../../assets/screenshots/mock-stamp.png');

async function resolveAsset(mod: number): Promise<string> {
  const asset = Asset.fromModule(mod);
  await asset.downloadAsync();
  return asset.localUri ?? asset.uri;
}

export async function loadScreenshotMocks(hideStamp: boolean): Promise<{ baseUri: string; layers: Layer[] }> {
  const [baseUri, overlayUri, stampUri] = await Promise.all([resolveAsset(mockBase), resolveAsset(mockOverlay), resolveAsset(mockStamp)]);
  return {
    baseUri,
    layers: [
      {
        id: 'shot-overlay',
        uri: overlayUri,
        transform: { ...DEFAULT_LAYER_TRANSFORM, x: -36, y: 48, scale: 0.72, rotation: -8, opacity: 0.92 },
      },
      {
        id: 'shot-stamp',
        uri: stampUri,
        hidden: hideStamp,
        transform: { ...DEFAULT_LAYER_TRANSFORM, x: 58, y: -70, scale: 0.55, rotation: 12, opacity: 1 },
      },
    ],
  };
}
