import type { Bounds, LayerSize } from './layerTypes';

export function containBounds(containerWidth: number, containerHeight: number, imageWidth: number, imageHeight: number): Bounds {
  const containerRatio = containerWidth / containerHeight;
  const imageRatio = imageWidth / imageHeight;
  let width = containerWidth;
  let height = containerHeight;
  if (imageRatio > containerRatio) {
    width = containerWidth;
    height = width / imageRatio;
  } else {
    height = containerHeight;
    width = height * imageRatio;
  }
  return {
    x: (containerWidth - width) / 2,
    y: (containerHeight - height) / 2,
    width,
    height,
  };
}

export function layerDrawSize(bounds: Bounds, layerSize: LayerSize, scale: number): { width: number; height: number } {
  const maxWidth = bounds.width * 0.6;
  const maxHeight = bounds.height * 0.6;
  const aspect = layerSize.width / layerSize.height;
  let width = maxWidth;
  let height = width / aspect;
  if (height > maxHeight) {
    height = maxHeight;
    width = height * aspect;
  }
  return { width: width * scale, height: height * scale };
}
