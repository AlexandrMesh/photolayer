import { useCallback, useRef, useState, type MutableRefObject } from 'react';

import { Gesture } from 'react-native-gesture-handler';
import { runOnJS } from 'react-native-reanimated';

import { snapRotationToRightAngle } from './snapRotation';

import type { Bounds, Layer } from './layerTypes';
import type { SharedValue } from 'react-native-reanimated';

type Args = {
  layers: Layer[];
  onLayersChange: (layers: Layer[]) => void;
  onSelectLayer: (layerId: string | null) => void;
  baseScale: SharedValue<number>;
  baseTranslateX: SharedValue<number>;
  baseTranslateY: SharedValue<number>;
  baseDisplayBounds: SharedValue<Bounds>;
  containerPageOffset: MutableRefObject<{ x: number; y: number }>;
};

export function useLayerCanvasGestures({
  layers,
  onLayersChange,
  onSelectLayer,
  baseScale,
  baseTranslateX,
  baseTranslateY,
  baseDisplayBounds,
  containerPageOffset,
}: Args) {
  const layerPanStart = useRef<Record<string, { x: number; y: number }>>({});
  const rotationGestureState = useRef<
    Record<string, { startRotation: number; previousAngle: number; accumulated: number; centerX: number; centerY: number }>
  >({});
  const resizeGestureState = useRef<Record<string, { startScale: number; startDistance: number; centerX: number; centerY: number }>>({});
  const [activeRotationLayerId, setActiveRotationLayerId] = useState<string | null>(null);
  const [activeResizeLayerId, setActiveResizeLayerId] = useState<string | null>(null);

  const updateLayer = useCallback(
    (layerId: string, patch: Partial<Layer['transform']>) => {
      onLayersChange(layers.map((layer) => (layer.id === layerId ? { ...layer, transform: { ...layer.transform, ...patch } } : layer)));
    },
    [layers, onLayersChange],
  );

  const computeLayerCenterOnScreen = useCallback(
    (layer: Layer) => {
      const bounds = baseDisplayBounds.value;
      const layerCenterX = bounds.x + bounds.width / 2 + layer.transform.x;
      const layerCenterY = bounds.y + bounds.height / 2 + layer.transform.y;
      return {
        x: containerPageOffset.current.x + layerCenterX * baseScale.value + baseTranslateX.value,
        y: containerPageOffset.current.y + layerCenterY * baseScale.value + baseTranslateY.value,
      };
    },
    [baseDisplayBounds, baseScale, baseTranslateX, baseTranslateY, containerPageOffset],
  );

  const handleRotationStart = useCallback(
    (layerId: string, layer: Layer, pointerX: number, pointerY: number) => {
      const center = computeLayerCenterOnScreen(layer);
      rotationGestureState.current[layerId] = {
        startRotation: layer.transform.rotation,
        previousAngle: Math.atan2(pointerY - center.y, pointerX - center.x),
        accumulated: 0,
        centerX: center.x,
        centerY: center.y,
      };
      setActiveRotationLayerId(layerId);
    },
    [computeLayerCenterOnScreen],
  );

  const handleRotationUpdate = useCallback(
    (layerId: string, pointerX: number, pointerY: number) => {
      const state = rotationGestureState.current[layerId];
      if (!state) return;
      const vectorX = pointerX - state.centerX;
      const vectorY = pointerY - state.centerY;
      if (vectorX === 0 && vectorY === 0) return;
      const angle = Math.atan2(vectorY, vectorX);
      let delta = angle - state.previousAngle;
      if (delta > Math.PI) delta -= Math.PI * 2;
      else if (delta < -Math.PI) delta += Math.PI * 2;
      state.previousAngle = angle;
      state.accumulated += (delta * 180) / Math.PI;
      updateLayer(layerId, { rotation: snapRotationToRightAngle(state.startRotation + state.accumulated) });
    },
    [updateLayer],
  );

  const handleRotationEnd = useCallback((layerId: string) => {
    delete rotationGestureState.current[layerId];
    setActiveRotationLayerId((prev) => (prev === layerId ? null : prev));
  }, []);

  const handleResizeStart = useCallback(
    (layerId: string, layer: Layer, pointerX: number, pointerY: number) => {
      const center = computeLayerCenterOnScreen(layer);
      const distance = Math.sqrt((pointerX - center.x) ** 2 + (pointerY - center.y) ** 2);
      resizeGestureState.current[layerId] = {
        startScale: layer.transform.scale,
        startDistance: Math.max(distance, 1),
        centerX: center.x,
        centerY: center.y,
      };
      setActiveResizeLayerId(layerId);
    },
    [computeLayerCenterOnScreen],
  );

  const handleResizeUpdate = useCallback(
    (layerId: string, pointerX: number, pointerY: number) => {
      const state = resizeGestureState.current[layerId];
      if (!state) return;
      const distance = Math.sqrt((pointerX - state.centerX) ** 2 + (pointerY - state.centerY) ** 2);
      if (distance <= 0) return;
      updateLayer(layerId, { scale: Math.max(0.3, Math.min(5, state.startScale * (distance / state.startDistance))) });
    },
    [updateLayer],
  );

  const handleResizeEnd = useCallback((layerId: string) => {
    delete resizeGestureState.current[layerId];
    setActiveResizeLayerId((prev) => (prev === layerId ? null : prev));
  }, []);

  const createLayerTap = useCallback(
    (layer: Layer) =>
      Gesture.Tap()
        .maxDistance(10)
        .onEnd(() => {
          runOnJS(onSelectLayer)(layer.id);
        }),
    [onSelectLayer],
  );

  const createLayerPan = useCallback(
    (layer: Layer) =>
      Gesture.Pan()
        .minDistance(1)
        .onStart(() => {
          'worklet';
          layerPanStart.current[layer.id] = { x: layer.transform.x, y: layer.transform.y };
          runOnJS(onSelectLayer)(layer.id);
        })
        .onUpdate((event) => {
          'worklet';
          const panStart = layerPanStart.current[layer.id];
          if (!panStart) return;
          runOnJS(updateLayer)(layer.id, {
            x: panStart.x + event.translationX / baseScale.value,
            y: panStart.y + event.translationY / baseScale.value,
          });
        })
        .onEnd(() => {
          'worklet';
          delete layerPanStart.current[layer.id];
        }),
    [baseScale, onSelectLayer, updateLayer],
  );

  const createLayerRotation = useCallback(
    (layer: Layer) =>
      Gesture.Pan()
        .minDistance(1)
        .onStart((event) => {
          'worklet';
          runOnJS(onSelectLayer)(layer.id);
          runOnJS(handleRotationStart)(layer.id, layer, event.absoluteX, event.absoluteY);
        })
        .onUpdate((event) => {
          'worklet';
          runOnJS(handleRotationUpdate)(layer.id, event.absoluteX, event.absoluteY);
        })
        .onEnd(() => {
          'worklet';
          runOnJS(handleRotationEnd)(layer.id);
        })
        .onFinalize(() => {
          'worklet';
          runOnJS(handleRotationEnd)(layer.id);
        }),
    [handleRotationEnd, handleRotationStart, handleRotationUpdate, onSelectLayer],
  );

  const createLayerResize = useCallback(
    (layer: Layer) =>
      Gesture.Pan()
        .minDistance(1)
        .onStart((event) => {
          'worklet';
          runOnJS(onSelectLayer)(layer.id);
          runOnJS(handleResizeStart)(layer.id, layer, event.absoluteX, event.absoluteY);
        })
        .onUpdate((event) => {
          'worklet';
          runOnJS(handleResizeUpdate)(layer.id, event.absoluteX, event.absoluteY);
        })
        .onEnd(() => {
          'worklet';
          runOnJS(handleResizeEnd)(layer.id);
        })
        .onFinalize(() => {
          'worklet';
          runOnJS(handleResizeEnd)(layer.id);
        }),
    [handleResizeEnd, handleResizeStart, handleResizeUpdate, onSelectLayer],
  );

  return {
    activeRotationLayerId,
    activeResizeLayerId,
    createLayerTap,
    createLayerPan,
    createLayerRotation,
    createLayerResize,
  };
}
