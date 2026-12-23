import { View } from 'react-native';

import { layerDrawSize } from './layerLayout';

import type { Bounds, Layer, LayerSize } from './layerTypes';
import type { SharedValue } from 'react-native-reanimated';

type Props = {
  layer: Layer;
  layerSize?: LayerSize;
  baseDisplayBounds: SharedValue<Bounds>;
};

const LayerOverflowIndicator = ({ layer, layerSize, baseDisplayBounds }: Props) => {
  const bounds = baseDisplayBounds.value;
  if (!layerSize?.width || !layerSize?.height || !bounds.width || !bounds.height) {
    return null;
  }

  const { width: layerWidth, height: layerHeight } = layerDrawSize(bounds, layerSize, layer.transform.scale);
  const centerX = bounds.x + bounds.width / 2 + layer.transform.x;
  const centerY = bounds.y + bounds.height / 2 + layer.transform.y;
  const rotationRadians = (layer.transform.rotation * Math.PI) / 180;
  const cosRotation = Math.cos(rotationRadians);
  const sinRotation = Math.sin(rotationRadians);
  const halfBoundingWidth = Math.abs((layerWidth / 2) * cosRotation) + Math.abs((layerHeight / 2) * sinRotation);
  const halfBoundingHeight = Math.abs((layerWidth / 2) * sinRotation) + Math.abs((layerHeight / 2) * cosRotation);
  const bboxLeft = centerX - halfBoundingWidth;
  const bboxTop = centerY - halfBoundingHeight;
  const bboxRight = centerX + halfBoundingWidth;
  const bboxBottom = centerY + halfBoundingHeight;
  const bboxWidth = bboxRight - bboxLeft;
  const bboxHeight = bboxBottom - bboxTop;

  const overlays: Array<{ top: number; left: number; width: number; height: number }> = [];
  const topOverflow = Math.max(0, bounds.y - bboxTop);
  if (topOverflow > 0) {
    overlays.push({ top: bboxTop, left: bboxLeft, width: bboxWidth, height: Math.min(topOverflow, bboxHeight) });
  }
  const bottomOverflow = Math.max(0, bboxBottom - (bounds.y + bounds.height));
  if (bottomOverflow > 0) {
    overlays.push({
      top: Math.max(bounds.y + bounds.height, bboxTop),
      left: bboxLeft,
      width: bboxWidth,
      height: Math.min(bottomOverflow, bboxHeight),
    });
  }
  const verticalOverlapTop = Math.max(bboxTop, bounds.y);
  const verticalOverlapBottom = Math.min(bboxBottom, bounds.y + bounds.height);
  const verticalOverlapHeight = Math.max(0, verticalOverlapBottom - verticalOverlapTop);
  const leftOverflow = Math.max(0, bounds.x - bboxLeft);
  if (leftOverflow > 0 && verticalOverlapHeight > 0) {
    overlays.push({
      top: verticalOverlapTop,
      left: bboxLeft,
      width: Math.min(leftOverflow, bboxWidth),
      height: verticalOverlapHeight,
    });
  }
  const rightOverflow = Math.max(0, bboxRight - (bounds.x + bounds.width));
  if (rightOverflow > 0 && verticalOverlapHeight > 0) {
    overlays.push({
      top: verticalOverlapTop,
      left: Math.max(bounds.x + bounds.width, bboxLeft),
      width: Math.min(rightOverflow, bboxWidth),
      height: verticalOverlapHeight,
    });
  }
  if (overlays.length === 0) return null;

  return (
    <>
      {overlays.map((overlay, index) => (
        <View
          key={`${layer.id}-overflow-${index}`}
          style={{
            position: 'absolute',
            top: overlay.top,
            left: overlay.left,
            width: overlay.width,
            height: overlay.height,
            borderWidth: 1,
            borderColor: 'rgba(255, 99, 71, 0.85)',
            borderStyle: 'dashed',
            backgroundColor: 'rgba(255, 99, 71, 0.12)',
            borderRadius: 2,
            pointerEvents: 'none',
          }}
        />
      ))}
    </>
  );
};

export default LayerOverflowIndicator;
