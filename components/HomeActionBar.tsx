import { Pressable, Text, View } from 'react-native';

import { MaterialCommunityIcons } from '@expo/vector-icons';

import { useI18n } from '../contexts/I18nContext';
import { useTheme } from '../contexts/ThemeContext';

type Props = {
  saving: boolean;
  sharing: boolean;
  layerCount: number;
  onShare: () => void;
  onSave: () => void;
  onOpenLayers: () => void;
};

const HomeActionBar = ({ saving, sharing, layerCount, onShare, onSave, onOpenLayers }: Props) => {
  const { t } = useI18n();
  const { theme } = useTheme();
  const busy = saving || sharing;

  return (
    <View style={{ flexDirection: 'row', alignItems: 'stretch', gap: 8 }}>
      <Pressable
        onPress={onShare}
        disabled={busy}
        style={({ pressed }) => [
          {
            flex: 1,
            minHeight: 44,
            paddingHorizontal: 8,
            borderRadius: 12,
            borderWidth: 1.5,
            borderColor: theme.primary,
            backgroundColor: theme.surface,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: busy ? 0.5 : pressed ? 0.85 : 1,
          },
        ]}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <MaterialCommunityIcons name='share-variant-outline' size={18} color={theme.primary} />
          <Text numberOfLines={1} style={{ color: theme.primary, fontSize: 13, fontWeight: '600' }}>
            {sharing ? t('sharing') : t('share')}
          </Text>
        </View>
      </Pressable>

      <Pressable
        onPress={onSave}
        disabled={busy}
        style={({ pressed }) => [
          {
            flex: 1.15,
            minHeight: 44,
            paddingHorizontal: 8,
            borderRadius: 12,
            backgroundColor: saving ? 'rgba(34,197,94,0.5)' : '#34C759',
            alignItems: 'center',
            justifyContent: 'center',
            opacity: busy ? 0.7 : pressed ? 0.85 : 1,
          },
        ]}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <MaterialCommunityIcons name='content-save-outline' size={18} color='white' />
          <Text numberOfLines={1} style={{ color: 'white', fontSize: 13, fontWeight: '700' }}>
            {saving ? t('saving') : t('save')}
          </Text>
        </View>
      </Pressable>

      <Pressable
        onPress={onOpenLayers}
        accessibilityLabel={t('layers')}
        style={({ pressed }) => [
          {
            minWidth: 78,
            minHeight: 44,
            paddingHorizontal: 10,
            borderRadius: 12,
            backgroundColor: theme.primary,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: pressed ? 0.85 : 1,
          },
        ]}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <MaterialCommunityIcons name='layers-outline' size={18} color='white' />
          <Text numberOfLines={1} style={{ color: 'white', fontSize: 13, fontWeight: '700' }}>
            {t('layers')}
            {layerCount > 0 ? ` ${layerCount}` : ''}
          </Text>
        </View>
      </Pressable>
    </View>
  );
};

export default HomeActionBar;
