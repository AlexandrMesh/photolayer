import { Image, Pressable, Text, View } from 'react-native';

import { MaterialCommunityIcons } from '@expo/vector-icons';

import LayerControlSlider from './LayerControlSlider';
import { isLayerHidden } from './layerTypes';
import { useI18n } from '../../contexts/I18nContext';
import { useTheme } from '../../contexts/ThemeContext';

import type { Layer, LayerTransform } from './layerTypes';

type Props = {
  layer: Layer;
  layerNumber: number;
  selected: boolean;
  onSelectLayer: (layerId: string | null) => void;
  onRemoveLayer: (layerId: string) => void;
  onDuplicateLayer: (layerId: string) => void;
  onToggleHidden: (layerId: string) => void;
  onUpdateLayerTransform: (layerId: string, transform: Partial<LayerTransform>) => void;
};

const SCALE_MIN = 0.3;
const SCALE_MAX = 2;
const ROTATION_MIN = -180;
const ROTATION_MAX = 180;

const LayerSheetRow = ({
  layer,
  layerNumber,
  selected,
  onSelectLayer,
  onRemoveLayer,
  onDuplicateLayer,
  onToggleHidden,
  onUpdateLayerTransform,
}: Props) => {
  const { t } = useI18n();
  const { theme } = useTheme();
  const hidden = isLayerHidden(layer);
  const opacityValue = typeof layer.transform.opacity === 'number' ? layer.transform.opacity : 1;
  const opacityPercent = Math.round(opacityValue * 100);

  return (
    <View
      style={{
        padding: 12,
        marginHorizontal: 16,
        marginBottom: 8,
        borderRadius: 12,
        backgroundColor: selected ? theme.primary + '20' : theme.background,
        borderWidth: selected ? 2 : 1,
        borderColor: selected ? theme.primary : theme.border,
        opacity: hidden ? 0.7 : 1,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Pressable
          onPress={() => onSelectLayer(selected ? null : layer.id)}
          style={({ pressed }) => [{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, opacity: pressed ? 0.75 : 1 }]}
        >
          <Image source={{ uri: layer.uri }} style={{ width: 44, height: 44, borderRadius: 8 }} resizeMode='cover' />
          <View style={{ flex: 1 }}>
            <Text style={{ color: theme.text, fontSize: 15, fontWeight: '600' }}>
              {t('layer')} {layerNumber}
            </Text>
            <Text style={{ color: theme.textSecondary, fontSize: 12, marginTop: 2 }}>
              {hidden
                ? t('layerHidden')
                : `${Math.round(layer.transform.rotation)}° • ${Math.round(layer.transform.scale * 100)}% • ${opacityPercent}% ${t('opacity')}`}
            </Text>
          </View>
        </Pressable>

        <Pressable
          onPress={() => onToggleHidden(layer.id)}
          accessibilityLabel={hidden ? t('showLayer') : t('hideLayer')}
          style={({ pressed }) => [
            {
              width: 34,
              height: 34,
              borderRadius: 17,
              backgroundColor: hidden ? theme.primary : theme.surface,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? 0.8 : 1,
            },
          ]}
        >
          <MaterialCommunityIcons name={hidden ? 'eye-off-outline' : 'eye-outline'} size={18} color={hidden ? 'white' : theme.text} />
        </Pressable>

        {selected && (
          <>
            <Pressable
              onPress={() => onDuplicateLayer(layer.id)}
              accessibilityLabel={t('duplicateLayer')}
              style={({ pressed }) => [
                {
                  width: 34,
                  height: 34,
                  borderRadius: 17,
                  backgroundColor: theme.primary,
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <MaterialCommunityIcons name='content-copy' size={16} color='white' />
            </Pressable>
            <Pressable
              onPress={() => onRemoveLayer(layer.id)}
              style={({ pressed }) => [
                {
                  width: 34,
                  height: 34,
                  borderRadius: 17,
                  backgroundColor: '#FF3B30',
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <MaterialCommunityIcons name='delete' size={16} color='white' />
            </Pressable>
          </>
        )}
      </View>

      {selected && !hidden && (
        <View style={{ width: '100%', marginTop: 12, gap: 12 }}>
          <Pressable
            onPress={() => onUpdateLayerTransform(layer.id, { flipX: !layer.transform.flipX })}
            accessibilityLabel={t('flipLayer')}
            style={({ pressed }) => [
              {
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                paddingVertical: 10,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: layer.transform.flipX ? theme.primary : theme.border,
                backgroundColor: layer.transform.flipX ? theme.primary + '22' : theme.background,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <MaterialCommunityIcons name='flip-horizontal' size={18} color={layer.transform.flipX ? theme.primary : theme.text} />
            <Text style={{ color: layer.transform.flipX ? theme.primary : theme.text, fontSize: 14, fontWeight: '600' }}>{t('flipLayer')}</Text>
          </Pressable>
          <LayerControlSlider
            label={t('size')}
            displayValue={`${Math.round(layer.transform.scale * 100)}%`}
            value={layer.transform.scale}
            min={SCALE_MIN}
            max={SCALE_MAX}
            step={0.01}
            buttonStep={0.1}
            defaultValue={1}
            resetLabel={t('reset')}
            onChange={(next) => onUpdateLayerTransform(layer.id, { scale: Math.max(SCALE_MIN, Math.min(SCALE_MAX, next)) })}
            theme={theme}
          />
          <LayerControlSlider
            label={t('angle')}
            displayValue={`${Math.round(layer.transform.rotation)}°`}
            value={layer.transform.rotation}
            min={ROTATION_MIN}
            max={ROTATION_MAX}
            step={1}
            buttonStep={15}
            defaultValue={0}
            resetLabel={t('reset')}
            onChange={(next) => onUpdateLayerTransform(layer.id, { rotation: Math.max(ROTATION_MIN, Math.min(ROTATION_MAX, next)) })}
            theme={theme}
          />
          <LayerControlSlider
            label={t('opacity')}
            displayValue={`${opacityPercent}%`}
            value={opacityValue}
            min={0}
            max={1}
            step={0.01}
            buttonStep={0.1}
            defaultValue={1}
            resetLabel={t('reset')}
            onChange={(next) => onUpdateLayerTransform(layer.id, { opacity: Math.max(0, Math.min(1, next)) })}
            theme={theme}
          />
        </View>
      )}
    </View>
  );
};

export default LayerSheetRow;
