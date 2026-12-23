import { useCallback, useMemo, useRef, useState } from 'react';

import { Pressable, Text, View, type GestureResponderEvent } from 'react-native';

import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { runOnJS } from 'react-native-reanimated';

import type { ColorScheme } from '../../themes/colors';

type Props = {
  label: string;
  displayValue: string;
  value: number;
  min: number;
  max: number;
  step: number;
  buttonStep?: number;
  defaultValue: number;
  resetLabel: string;
  onChange: (value: number) => void;
  theme: ColorScheme;
};

const TRACK_HEIGHT = 10;
const THUMB_SIZE = 26;
const THUMB_RADIUS = THUMB_SIZE / 2;

const LayerControlSlider = ({ label, displayValue, value, min, max, step, buttonStep, defaultValue, resetLabel, onChange, theme }: Props) => {
  const [trackWidth, setTrackWidth] = useState(0);
  const panStart = useRef(0);
  const range = max - min || 1;
  const normalized = Math.max(0, Math.min(1, (value - min) / range));
  const fillPercent = normalized * 100;
  const thumbPosition = trackWidth ? normalized * trackWidth : 0;
  const buttonDelta = buttonStep ?? step;
  const isAtDefault = Math.abs(value - defaultValue) < step / 2;

  const applyValue = useCallback(
    (nextValue: number) => {
      if (Number.isNaN(nextValue)) return;
      const clamped = Math.max(min, Math.min(max, nextValue));
      const stepped = Math.round(clamped / step) * step;
      onChange(Number(stepped.toFixed(3)));
    },
    [min, max, step, onChange],
  );

  const updateFromPosition = useCallback(
    (position: number) => {
      if (!trackWidth || max === min) return;
      const safePosition = Math.max(0, Math.min(trackWidth, position));
      applyValue(min + (safePosition / trackWidth) * (max - min));
    },
    [trackWidth, min, max, applyValue],
  );

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .onBegin(() => {
          panStart.current = trackWidth ? normalized * trackWidth : 0;
        })
        .onUpdate((event) => {
          'worklet';
          runOnJS(updateFromPosition)(panStart.current + event.translationX);
        }),
    [normalized, trackWidth, updateFromPosition],
  );

  const thumbLeft = Math.max(0, Math.min(Math.max(0, (trackWidth || 0) - THUMB_SIZE), thumbPosition - THUMB_RADIUS));

  return (
    <View style={{ width: '100%' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text style={{ color: theme.text, fontSize: 14, fontWeight: '600' }}>{label}</Text>
          <Text style={{ color: theme.textSecondary, fontSize: 12 }}>{displayValue}</Text>
        </View>
        <Pressable
          onPress={() => onChange(defaultValue)}
          disabled={isAtDefault}
          style={({ pressed }) => [
            {
              paddingHorizontal: 8,
              paddingVertical: 4,
              borderRadius: 8,
              backgroundColor: theme.background,
              opacity: isAtDefault ? 0.4 : pressed ? 0.7 : 1,
            },
          ]}
        >
          <Text style={{ color: theme.textSecondary, fontSize: 12 }}>{resetLabel}</Text>
        </Pressable>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 }}>
        <Pressable
          onPress={() => applyValue(value - buttonDelta)}
          style={({ pressed }) => [
            {
              width: 32,
              height: 32,
              borderRadius: 16,
              backgroundColor: theme.background,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? 0.7 : 1,
            },
          ]}
        >
          <MaterialCommunityIcons name='minus' size={18} color={theme.text} />
        </Pressable>
        <GestureDetector gesture={panGesture}>
          <Pressable
            onPress={(event: GestureResponderEvent) => updateFromPosition(event.nativeEvent.locationX)}
            style={{ flex: 1, position: 'relative' }}
          >
            <View
              onLayout={(event) => setTrackWidth(event.nativeEvent.layout.width)}
              style={{
                height: TRACK_HEIGHT,
                borderRadius: TRACK_HEIGHT / 2,
                backgroundColor: theme.sliderMax ?? theme.border,
                overflow: 'hidden',
              }}
            >
              <View style={{ width: `${fillPercent}%`, height: '100%', backgroundColor: theme.sliderMin ?? theme.primary }} />
            </View>
            <View
              pointerEvents='none'
              style={{
                position: 'absolute',
                width: THUMB_SIZE,
                height: THUMB_SIZE,
                borderRadius: THUMB_RADIUS,
                backgroundColor: theme.sliderThumb ?? theme.primary,
                borderWidth: 2,
                borderColor: theme.surface,
                top: -(THUMB_SIZE - TRACK_HEIGHT) / 2,
                left: thumbLeft,
              }}
            />
          </Pressable>
        </GestureDetector>
        <Pressable
          onPress={() => applyValue(value + buttonDelta)}
          style={({ pressed }) => [
            {
              width: 32,
              height: 32,
              borderRadius: 16,
              backgroundColor: theme.background,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? 0.7 : 1,
            },
          ]}
        >
          <MaterialCommunityIcons name='plus' size={18} color={theme.text} />
        </Pressable>
      </View>
    </View>
  );
};

export default LayerControlSlider;
