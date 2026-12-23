import { Pressable, Text, View } from 'react-native';

import { MaterialCommunityIcons } from '@expo/vector-icons';

type Props = {
  scalePercent: number;
  showAddLayerHint: boolean;
  onBaseImageChange?: () => void;
  onAddLayer?: () => void;
  onAdjustScale: (delta: number) => void;
};

const CanvasChrome = ({ scalePercent, showAddLayerHint, onBaseImageChange, onAddLayer, onAdjustScale }: Props) => {
  return (
    <>
      {onBaseImageChange && (
        <Pressable
          onPress={onBaseImageChange}
          style={({ pressed }) => [
            {
              position: 'absolute',
              top: 10,
              right: 10,
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: 'rgba(0,0,0,0.6)',
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.3)',
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <MaterialCommunityIcons name='folder-image' size={22} color='white' />
        </Pressable>
      )}

      {showAddLayerHint && onAddLayer && (
        <Pressable
          onPress={onAddLayer}
          style={({ pressed }) => [
            {
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: [{ translateX: -32 }, { translateY: -32 }, { scale: pressed ? 0.96 : 1 }],
              width: 64,
              height: 64,
              borderRadius: 32,
              backgroundColor: 'rgba(15, 23, 42, 0.6)',
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.4)',
              alignItems: 'center',
              justifyContent: 'center',
            },
          ]}
        >
          <Text style={{ color: 'white', fontSize: 36, lineHeight: 36 }}>＋</Text>
        </Pressable>
      )}

      <View
        style={{
          position: 'absolute',
          right: 10,
          bottom: 10,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          backgroundColor: 'rgba(0,0,0,0.35)',
          paddingHorizontal: 10,
          paddingVertical: 8,
          borderRadius: 12,
        }}
      >
        <Pressable
          onPress={() => onAdjustScale(-10)}
          style={({ pressed }) => [
            {
              width: 28,
              height: 28,
              borderRadius: 14,
              backgroundColor: 'rgba(255,255,255,0.12)',
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <Text style={{ color: 'rgba(229,231,235,0.9)', fontSize: 18 }}>−</Text>
        </Pressable>
        <Text style={{ color: 'rgba(229,231,235,0.8)', fontSize: 14, minWidth: 48, textAlign: 'center' }}>{scalePercent}%</Text>
        <Pressable
          onPress={() => onAdjustScale(10)}
          style={({ pressed }) => [
            {
              width: 28,
              height: 28,
              borderRadius: 14,
              backgroundColor: 'rgba(255,255,255,0.12)',
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <Text style={{ color: 'rgba(229,231,235,0.9)', fontSize: 18 }}>+</Text>
        </Pressable>
      </View>
    </>
  );
};

export default CanvasChrome;
