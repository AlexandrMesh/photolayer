import { useCallback, useEffect, useRef } from 'react';

import { BackHandler, FlatList, Pressable, Text, View } from 'react-native';

import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useI18n } from '../contexts/I18nContext';
import { useTheme } from '../contexts/ThemeContext';
import LayerSheetRow from '../features/layers/LayerSheetRow';

import type { Layer, LayerTransform } from '../features/layers/layerTypes';

type Props = {
  visible: boolean;
  layers: Layer[];
  selectedLayerId: string | null;
  onSelectLayer: (layerId: string | null) => void;
  onRemoveLayer: (layerId: string) => void;
  onDuplicateLayer: (layerId: string) => void;
  onToggleHidden: (layerId: string) => void;
  onUpdateLayerTransform: (layerId: string, transform: Partial<LayerTransform>) => void;
  onClose: () => void;
  onAddLayer: () => void;
};

const LayersBottomSheet = ({
  visible,
  layers,
  selectedLayerId,
  onSelectLayer,
  onRemoveLayer,
  onDuplicateLayer,
  onToggleHidden,
  onUpdateLayerTransform,
  onClose,
  onAddLayer,
}: Props) => {
  const { t } = useI18n();
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const flatListRef = useRef<FlatList<Layer> | null>(null);
  const translateY = useSharedValue(400);
  const opacity = useSharedValue(0);

  useEffect(() => {
    translateY.value = withTiming(visible ? 0 : 400, { duration: 250 });
    opacity.value = withTiming(visible ? 1 : 0, { duration: 200 });
  }, [visible, translateY, opacity]);

  const closeSheet = useCallback(() => {
    translateY.value = withTiming(400, { duration: 250 });
    opacity.value = withTiming(0, { duration: 200 });
    setTimeout(() => onClose(), 250);
  }, [translateY, opacity, onClose]);

  useEffect(() => {
    if (!visible) return;
    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      closeSheet();
      return true;
    });
    return () => backHandler.remove();
  }, [visible, closeSheet]);

  useEffect(() => {
    if (!visible || !selectedLayerId || layers.length === 0) return;
    const selectedIndex = [...layers].reverse().findIndex((layer) => layer.id === selectedLayerId);
    if (selectedIndex >= 0 && flatListRef.current) {
      setTimeout(() => {
        flatListRef.current?.scrollToIndex({ index: selectedIndex, animated: true, viewPosition: 0.5 });
      }, 350);
    }
  }, [selectedLayerId, visible, layers]);

  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: translateY.value }] }));
  const backdropStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  const panGesture = Gesture.Pan()
    .activeOffsetY(10)
    .onUpdate((event) => {
      if (event.translationY > 0) translateY.value = event.translationY;
    })
    .onEnd((event) => {
      if (event.translationY > 150 || event.velocityY > 500) {
        translateY.value = withTiming(400, { duration: 250 });
        opacity.value = withTiming(0, { duration: 200 });
        runOnJS(onClose)();
      } else {
        translateY.value = withTiming(0, { duration: 250 });
      }
    });

  if (!visible) return null;

  return (
    <>
      <Animated.View
        style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0, 0, 0, 0.5)', zIndex: 1000 }, backdropStyle]}
      >
        <Pressable style={{ flex: 1 }} onPress={closeSheet} />
      </Animated.View>

      <Animated.View
        style={[
          {
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            backgroundColor: theme.surface,
            borderTopLeftRadius: 20,
            borderTopRightRadius: 20,
            maxHeight: '60%',
            paddingBottom: insets.bottom,
            zIndex: 1001,
            elevation: 8,
          },
          sheetStyle,
        ]}
      >
        <GestureDetector gesture={panGesture}>
          <View style={{ alignItems: 'center', paddingVertical: 12 }}>
            <View style={{ width: 40, height: 4, backgroundColor: theme.border, borderRadius: 2 }} />
          </View>
        </GestureDetector>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 12 }}>
          <Text style={{ color: theme.text, fontSize: 20, fontWeight: 'bold' }}>{t('layers')}</Text>
          <Pressable
            onPress={onAddLayer}
            style={({ pressed }) => [
              {
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: theme.primary,
                alignItems: 'center',
                justifyContent: 'center',
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <MaterialCommunityIcons name='plus' size={20} color='white' />
          </Pressable>
        </View>

        <FlatList
          ref={flatListRef}
          data={[...layers].reverse()}
          keyExtractor={(item) => item.id}
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingBottom: 16 }}
          onScrollToIndexFailed={(info) => {
            setTimeout(() => {
              flatListRef.current?.scrollToIndex({ index: info.index, animated: true });
            }, 500);
          }}
          renderItem={({ item: layer }) => (
            <LayerSheetRow
              layer={layer}
              layerNumber={layers.length - layers.indexOf(layer)}
              selected={selectedLayerId === layer.id}
              onSelectLayer={onSelectLayer}
              onRemoveLayer={onRemoveLayer}
              onDuplicateLayer={onDuplicateLayer}
              onToggleHidden={onToggleHidden}
              onUpdateLayerTransform={onUpdateLayerTransform}
            />
          )}
          ListEmptyComponent={
            <View style={{ padding: 40, alignItems: 'center' }}>
              <MaterialCommunityIcons name='image-off' size={48} color={theme.textSecondary} />
              <Text style={{ color: theme.textSecondary, fontSize: 16, marginTop: 12 }}>{t('noLayers')}</Text>
              <Text style={{ color: theme.textSecondary, fontSize: 14, marginTop: 4, textAlign: 'center' }}>{t('addLayerHint')}</Text>
            </View>
          }
        />
      </Animated.View>
    </>
  );
};

export default LayersBottomSheet;
