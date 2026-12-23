import { Image, Pressable, View, type ImageStyle } from 'react-native';

import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import type { Bounds, Layer, LayerSize } from './layerTypes';
import type { SharedValue } from 'react-native-reanimated';

type Props = {
  layer: Layer;
  layerSize?: LayerSize;
  selected: boolean;
  baseDisplayBounds: SharedValue<Bounds>;
  gesture?: ReturnType<typeof Gesture.Simultaneous>;
  rotationGesture?: ReturnType<typeof Gesture.Pan>;
  resizeGesture?: ReturnType<typeof Gesture.Pan>;
  rotationActive?: boolean;
  resizeActive?: boolean;
  onRemoveLayer?: (layerId: string) => void;
};

const LayerDisplay = ({
  layer,
  layerSize,
  selected,
  baseDisplayBounds,
  gesture,
  rotationGesture,
  resizeGesture,
  rotationActive,
  resizeActive,
  onRemoveLayer,
}: Props) => {
  const layerOpacity = typeof layer.transform.opacity === 'number' ? layer.transform.opacity : 1;
  const layerImageStyle: ImageStyle = {
    width: '100%',
    height: '100%',
    opacity: layerOpacity,
    transform: layer.transform.flipX ? [{ scaleX: -1 }] : undefined,
  };

  const animatedStyle = useAnimatedStyle(() => {
    if (!layerSize?.width || !layerSize?.height) {
      return { position: 'absolute', width: 0, height: 0, opacity: 0 };
    }
    const bounds = baseDisplayBounds.value;
    const maxWidthAtBaseScale1 = bounds.width * 0.6;
    const maxHeightAtBaseScale1 = bounds.height * 0.6;
    const aspect = layerSize.width / layerSize.height;
    let layerWidthAtBaseScale1 = maxWidthAtBaseScale1;
    let layerHeightAtBaseScale1 = layerWidthAtBaseScale1 / aspect;
    if (layerHeightAtBaseScale1 > maxHeightAtBaseScale1) {
      layerHeightAtBaseScale1 = maxHeightAtBaseScale1;
      layerWidthAtBaseScale1 = layerHeightAtBaseScale1 * aspect;
    }
    const layerWidth = layerWidthAtBaseScale1 * layer.transform.scale;
    const layerHeight = layerHeightAtBaseScale1 * layer.transform.scale;
    const left = bounds.x + bounds.width / 2 + layer.transform.x - layerWidth / 2;
    const top = bounds.y + bounds.height / 2 + layer.transform.y - layerHeight / 2;
    return {
      position: 'absolute',
      left,
      top,
      width: layerWidth,
      height: layerHeight,
      transform: [{ rotate: `${layer.transform.rotation}deg` }],
    };
  }, [layer, layerSize]);

  const layerContent = (
    <>
      <Image source={{ uri: layer.uri }} style={layerImageStyle} resizeMode='contain' />
      {selected && (
        <View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            borderWidth: 2,
            borderColor: '#007AFF',
            borderRadius: 4,
            pointerEvents: 'none',
          }}
        />
      )}
    </>
  );

  return (
    <Animated.View style={[animatedStyle]} collapsable={false} pointerEvents='box-none'>
      {gesture ? (
        <GestureDetector gesture={gesture}>
          <View style={{ width: '100%', height: '100%' }} collapsable={false}>
            {layerContent}
          </View>
        </GestureDetector>
      ) : (
        <View style={{ width: '100%', height: '100%' }} collapsable={false}>
          {layerContent}
        </View>
      )}
      {selected && rotationGesture && (
        <View pointerEvents='box-none' style={{ position: 'absolute', top: -48, left: 0, right: 0, alignItems: 'center' }}>
          <GestureDetector gesture={rotationGesture}>
            <View
              style={{
                width: 28,
                height: 28,
                borderRadius: 14,
                backgroundColor: rotationActive ? 'rgba(0,0,0,0.85)' : 'rgba(0,0,0,0.6)',
                borderWidth: rotationActive ? 2 : 1,
                borderColor: rotationActive ? '#4ADE80' : 'rgba(255,255,255,0.85)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <MaterialCommunityIcons name='rotate-right' size={20} color='white' />
            </View>
          </GestureDetector>
          <View pointerEvents='none' style={{ width: 2, height: 18, backgroundColor: 'rgba(255,255,255,0.75)', marginTop: 4, borderRadius: 1 }} />
        </View>
      )}
      {selected && resizeGesture && (
        <GestureDetector gesture={resizeGesture}>
          <View
            style={{
              position: 'absolute',
              bottom: -8,
              right: -8,
              width: 22,
              height: 22,
              backgroundColor: resizeActive ? 'rgba(0,0,0,0.95)' : 'rgba(0,0,0,0.85)',
              borderRadius: 4,
              borderWidth: resizeActive ? 2 : 1,
              borderColor: resizeActive ? '#4ADE80' : '#fff',
              alignItems: 'center',
              justifyContent: 'center',
              transform: [{ rotate: '180deg' }],
            }}
          >
            <MaterialCommunityIcons name='arrow-expand' size={14} color='white' style={{ transform: [{ scaleX: -1 }] }} />
          </View>
        </GestureDetector>
      )}
      {selected && onRemoveLayer && (
        <Pressable
          onPress={() => onRemoveLayer(layer.id)}
          style={({ pressed }) => [
            {
              position: 'absolute',
              top: -8,
              right: -8,
              width: 28,
              height: 28,
              borderRadius: 14,
              backgroundColor: pressed ? 'rgba(255,59,48,0.95)' : 'rgba(255,59,48,0.9)',
              borderWidth: 2,
              borderColor: '#fff',
              alignItems: 'center',
              justifyContent: 'center',
            },
          ]}
        >
          <MaterialCommunityIcons name='delete' size={16} color='white' />
        </Pressable>
      )}
    </Animated.View>
  );
};

export default LayerDisplay;
