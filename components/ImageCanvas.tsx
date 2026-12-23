import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';

import { Image, View, type LayoutChangeEvent } from 'react-native';

import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

import CanvasChrome from '../features/layers/CanvasChrome';
import { captureComposition } from '../features/layers/captureComposition';
import LayerDisplay from '../features/layers/LayerDisplay';
import { containBounds } from '../features/layers/layerLayout';
import LayerOverflowIndicator from '../features/layers/LayerOverflowIndicator';
import { isLayerHidden, type Layer, type LayerTransform } from '../features/layers/layerTypes';
import { useBaseCanvasGestures } from '../features/layers/useBaseCanvasGestures';
import { useBaseImageSize } from '../features/layers/useBaseImageSize';
import { useLayerCanvasGestures } from '../features/layers/useLayerCanvasGestures';
import { useLayerImageSizes } from '../features/layers/useLayerImageSizes';

export type { Layer, LayerTransform };

type Props = {
  baseImageUri: string;
  layers: Layer[];
  onLayersChange: (layers: Layer[]) => void;
  selectedLayerId: string | null;
  onSelectLayer: (layerId: string | null) => void;
  onBaseImageChange?: () => void;
  onAddLayer?: () => void;
  onRemoveLayer?: (layerId: string) => void;
  showAddLayerHint?: boolean;
};

export type ImageCanvasHandle = {
  capture: () => Promise<string | undefined>;
};

const ImageCanvas = forwardRef<ImageCanvasHandle, Props>(
  (
    { baseImageUri, layers, onLayersChange, selectedLayerId, onSelectLayer, onBaseImageChange, onAddLayer, onRemoveLayer, showAddLayerHint }: Props,
    ref,
  ) => {
    const baseScale = useSharedValue(1);
    const baseTranslateX = useSharedValue(0);
    const baseTranslateY = useSharedValue(0);
    const basePanStartX = useSharedValue(0);
    const basePanStartY = useSharedValue(0);
    const basePinchStartScale = useSharedValue(1);
    const baseImageSizeShared = useSharedValue({ width: 0, height: 0 });
    const baseDisplayBounds = useSharedValue({ x: 0, y: 0, width: 0, height: 0 });
    const containerRef = useRef<View | null>(null);
    const containerPageOffset = useRef({ x: 0, y: 0 });
    const isAdjustingRef = useRef(false);

    const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });
    const [scalePercent, setScalePercent] = useState(100);
    const baseImageSize = useBaseImageSize(baseImageUri, baseImageSizeShared);
    const layerSizes = useLayerImageSizes(layers);
    const visibleLayers = layers.filter((layer) => !isLayerHidden(layer));

    useEffect(() => {
      const { width, height } = containerSize;
      if (!width || !height || !baseImageSize.width || !baseImageSize.height) return;
      baseDisplayBounds.value = containBounds(width, height, baseImageSize.width, baseImageSize.height);
    }, [baseImageSize, containerSize, baseDisplayBounds]);

    useEffect(() => {
      baseScale.value = 1;
      baseTranslateX.value = 0;
      baseTranslateY.value = 0;
      setScalePercent(100);
    }, [baseImageUri, baseScale, baseTranslateX, baseTranslateY]);

    const adjustScale = useCallback(
      (delta: number) => {
        if (isAdjustingRef.current) return;
        isAdjustingRef.current = true;
        const newPercent = Math.max(50, Math.min(300, scalePercent + delta));
        setScalePercent(newPercent);
        const newScale = newPercent / 100;
        baseScale.value = newScale;
        const bounds = baseDisplayBounds.value;
        if (newScale <= 1) {
          baseTranslateX.value = 0;
          baseTranslateY.value = 0;
        } else {
          const maxTranslateX = (bounds.width * newScale - bounds.width) / 2;
          const maxTranslateY = (bounds.height * newScale - bounds.height) / 2;
          baseTranslateX.value = Math.max(-maxTranslateX, Math.min(maxTranslateX, baseTranslateX.value));
          baseTranslateY.value = Math.max(-maxTranslateY, Math.min(maxTranslateY, baseTranslateY.value));
        }
        setTimeout(() => {
          isAdjustingRef.current = false;
        }, 50);
      },
      [scalePercent, baseScale, baseTranslateX, baseTranslateY, baseDisplayBounds],
    );

    const handleLayout = useCallback((event: LayoutChangeEvent) => {
      const { width, height } = event.nativeEvent.layout;
      setContainerSize({ width, height });
      requestAnimationFrame(() => {
        containerRef.current?.measure?.((_, __, ___, ____, pageX = 0, pageY = 0) => {
          containerPageOffset.current = { x: pageX, y: pageY };
        });
      });
    }, []);

    const baseGesture = useBaseCanvasGestures({
      baseScale,
      baseTranslateX,
      baseTranslateY,
      basePanStartX,
      basePanStartY,
      basePinchStartScale,
      baseDisplayBounds,
      onSelectLayer,
      setScalePercent,
    });

    const layerGestures = useLayerCanvasGestures({
      layers,
      onLayersChange,
      onSelectLayer,
      baseScale,
      baseTranslateX,
      baseTranslateY,
      baseDisplayBounds,
      containerPageOffset,
    });

    const baseAnimatedStyle = useAnimatedStyle(() => ({
      transform: [{ scale: baseScale.value }, { translateX: baseTranslateX.value }, { translateY: baseTranslateY.value }],
    }));

    useImperativeHandle(ref, () => ({
      capture: () =>
        captureComposition({
          baseImageUri,
          baseWidth: baseImageSizeShared.value.width,
          baseHeight: baseImageSizeShared.value.height,
          bounds: baseDisplayBounds.value,
          layers,
          layerSizes,
        }),
    }));

    return (
      <View ref={containerRef} style={{ width: '100%', height: '100%', position: 'relative' }} onLayout={handleLayout}>
        <GestureDetector gesture={baseGesture}>
          <Animated.View style={[{ width: '100%', height: '100%' }, baseAnimatedStyle]}>
            <Image source={{ uri: baseImageUri }} style={{ width: '100%', height: '100%' }} resizeMode='contain' />
            {visibleLayers.map((layer) => {
              const layerSize = layerSizes[layer.id];
              if (!layerSize?.width || !layerSize?.height) return null;
              const isSelected = selectedLayerId === layer.id;
              return (
                <LayerDisplay
                  key={layer.id}
                  layer={layer}
                  layerSize={layerSize}
                  selected={isSelected}
                  baseDisplayBounds={baseDisplayBounds}
                  gesture={Gesture.Simultaneous(layerGestures.createLayerTap(layer), layerGestures.createLayerPan(layer))}
                  rotationGesture={isSelected ? layerGestures.createLayerRotation(layer) : undefined}
                  resizeGesture={isSelected ? layerGestures.createLayerResize(layer) : undefined}
                  rotationActive={layerGestures.activeRotationLayerId === layer.id}
                  resizeActive={layerGestures.activeResizeLayerId === layer.id}
                  onRemoveLayer={onRemoveLayer}
                />
              );
            })}
            {visibleLayers.map((layer) => {
              const layerSize = layerSizes[layer.id];
              if (!layerSize?.width || !layerSize?.height) return null;
              return (
                <LayerOverflowIndicator key={`${layer.id}-overflow`} layer={layer} layerSize={layerSize} baseDisplayBounds={baseDisplayBounds} />
              );
            })}
          </Animated.View>
        </GestureDetector>

        <CanvasChrome
          scalePercent={scalePercent}
          showAddLayerHint={Boolean(showAddLayerHint)}
          onBaseImageChange={onBaseImageChange}
          onAddLayer={onAddLayer}
          onAdjustScale={adjustScale}
        />
      </View>
    );
  },
);

ImageCanvas.displayName = 'ImageCanvas';

export default ImageCanvas;
