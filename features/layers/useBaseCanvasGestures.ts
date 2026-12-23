import { Gesture } from 'react-native-gesture-handler';
import { runOnJS, withTiming } from 'react-native-reanimated';

import type { Bounds } from './layerTypes';
import type { SharedValue } from 'react-native-reanimated';

type Args = {
  baseScale: SharedValue<number>;
  baseTranslateX: SharedValue<number>;
  baseTranslateY: SharedValue<number>;
  basePanStartX: SharedValue<number>;
  basePanStartY: SharedValue<number>;
  basePinchStartScale: SharedValue<number>;
  baseDisplayBounds: SharedValue<Bounds>;
  onSelectLayer: (layerId: string | null) => void;
  setScalePercent: (value: number) => void;
};

function constrainTranslate(scale: number, bounds: Bounds, nextX: number, nextY: number) {
  'worklet';
  const scaledWidth = bounds.width * scale;
  const scaledHeight = bounds.height * scale;
  const maxTranslateX = scale <= 1 ? (bounds.width - scaledWidth) / 2 : (scaledWidth - bounds.width) / 2;
  const maxTranslateY = scale <= 1 ? (bounds.height - scaledHeight) / 2 : (scaledHeight - bounds.height) / 2;
  return {
    x: Math.max(-maxTranslateX, Math.min(maxTranslateX, nextX)),
    y: Math.max(-maxTranslateY, Math.min(maxTranslateY, nextY)),
  };
}

export function useBaseCanvasGestures({
  baseScale,
  baseTranslateX,
  baseTranslateY,
  basePanStartX,
  basePanStartY,
  basePinchStartScale,
  baseDisplayBounds,
  onSelectLayer,
  setScalePercent,
}: Args) {
  const basePan = Gesture.Pan()
    .onStart(() => {
      basePanStartX.value = baseTranslateX.value;
      basePanStartY.value = baseTranslateY.value;
    })
    .onUpdate((event) => {
      'worklet';
      const next = constrainTranslate(
        baseScale.value,
        baseDisplayBounds.value,
        basePanStartX.value + event.translationX,
        basePanStartY.value + event.translationY,
      );
      baseTranslateX.value = next.x;
      baseTranslateY.value = next.y;
    });

  const basePinch = Gesture.Pinch()
    .onStart(() => {
      basePinchStartScale.value = baseScale.value;
    })
    .onUpdate((event) => {
      'worklet';
      const newScale = Math.max(0.5, Math.min(3, basePinchStartScale.value * event.scale));
      baseScale.value = newScale;
      const next = constrainTranslate(newScale, baseDisplayBounds.value, baseTranslateX.value, baseTranslateY.value);
      baseTranslateX.value = next.x;
      baseTranslateY.value = next.y;
    })
    .onEnd(() => {
      'worklet';
      const currentScale = baseScale.value;
      if (Math.abs(currentScale - 1) < 0.05) {
        baseScale.value = withTiming(1, { duration: 200 });
        baseTranslateX.value = withTiming(0, { duration: 200 });
        baseTranslateY.value = withTiming(0, { duration: 200 });
        runOnJS(setScalePercent)(100);
      } else {
        runOnJS(setScalePercent)(Math.round(currentScale * 100));
      }
    });

  const baseTap = Gesture.Tap()
    .maxDistance(10)
    .numberOfTaps(1)
    .onEnd(() => {
      'worklet';
      runOnJS(onSelectLayer)(null);
    });

  const baseDoubleTap = Gesture.Tap()
    .maxDistance(10)
    .numberOfTaps(2)
    .onEnd(() => {
      'worklet';
      baseScale.value = withTiming(1, { duration: 200 });
      baseTranslateX.value = withTiming(0, { duration: 200 });
      baseTranslateY.value = withTiming(0, { duration: 200 });
      runOnJS(setScalePercent)(100);
    });

  return Gesture.Simultaneous(basePan, basePinch, baseTap, baseDoubleTap);
}
