import { Skia } from '@shopify/react-native-skia';
import * as FileSystem from 'expo-file-system/legacy';

import { layerDrawSize } from './layerLayout';
import { isLayerHidden } from './layerTypes';

import type { Bounds, Layer, LayerSize } from './layerTypes';

async function loadSkiaImage(uri: string) {
  const base64 = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
  const data = Skia.Data.fromBase64(base64);
  const image = Skia.Image.MakeImageFromEncoded(data);
  if (!image) {
    throw new Error(`Failed to load image: ${uri}`);
  }
  return image;
}

type CaptureArgs = {
  baseImageUri: string;
  baseWidth: number;
  baseHeight: number;
  bounds: Bounds;
  layers: Layer[];
  layerSizes: Record<string, LayerSize>;
};

export async function captureComposition({ baseImageUri, baseWidth, baseHeight, bounds, layers, layerSizes }: CaptureArgs): Promise<string> {
  const width = Math.round(baseWidth);
  const height = Math.round(baseHeight);
  if (!width || !height) {
    throw new Error('No base image size');
  }

  const surface = Skia.Surface.Make(width, height);
  if (!surface) {
    throw new Error('Failed to create Skia surface');
  }
  const canvas = surface.getCanvas();
  canvas.clear(Skia.Color('#000000'));

  const baseImage = await loadSkiaImage(baseImageUri);
  const basePaint = Skia.Paint();
  canvas.drawImageRect(baseImage, Skia.XYWHRect(0, 0, baseImage.width(), baseImage.height()), Skia.XYWHRect(0, 0, width, height), basePaint);

  const scaleX = width / bounds.width;
  const scaleY = height / bounds.height;

  for (const layer of layers) {
    if (isLayerHidden(layer)) continue;
    const layerSize = layerSizes[layer.id];
    if (!layerSize?.width || !layerSize?.height) continue;

    const layerImage = await loadSkiaImage(layer.uri);
    const display = layerDrawSize(bounds, layerSize, layer.transform.scale);
    const layerWidth = display.width * scaleX;
    const layerHeight = display.height * scaleY;
    const centerX = width / 2 + layer.transform.x * scaleX;
    const centerY = height / 2 + layer.transform.y * scaleY;
    const left = centerX - layerWidth / 2;
    const top = centerY - layerHeight / 2;

    const paint = Skia.Paint();
    paint.setAlphaf(layer.transform.opacity ?? 1);

    canvas.save();
    canvas.rotate(layer.transform.rotation, centerX, centerY);
    if (layer.transform.flipX) {
      canvas.translate(centerX, centerY);
      canvas.scale(-1, 1);
      canvas.translate(-centerX, -centerY);
    }
    canvas.drawImageRect(
      layerImage,
      Skia.XYWHRect(0, 0, layerImage.width(), layerImage.height()),
      Skia.XYWHRect(left, top, layerWidth, layerHeight),
      paint,
    );
    canvas.restore();
  }

  const snapshot = surface.makeImageSnapshot();
  const pngData = snapshot.encodeToBase64();
  const tempPath = `${FileSystem.cacheDirectory}capture_${Date.now()}.png`;
  await FileSystem.writeAsStringAsync(tempPath, pngData, { encoding: FileSystem.EncodingType.Base64 });
  return tempPath;
}
