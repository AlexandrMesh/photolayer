import { useEffect, useRef } from 'react';

import { View } from 'react-native';

import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';

import { scheduleInterstitialPreload } from '../ads/saveInterstitial';
import BusyOverlay from '../components/BusyOverlay';
import Header from '../components/Header';
import HomeActionBar from '../components/HomeActionBar';
import ImageCanvas, { type ImageCanvasHandle } from '../components/ImageCanvas';
import LayersBottomSheet from '../components/LayersBottomSheet';
import PickingPlaceholder from '../components/PickingPlaceholder';
import ReviewPrompt from '../components/ReviewPrompt';
import { useI18n } from '../contexts/I18nContext';
import { useTheme } from '../contexts/ThemeContext';
import { useHomeEditor } from '../features/layers/useHomeEditor';
import { checkAndMaybeUpdate } from '../utils/inAppUpdate';

const Index = () => {
  const imageCanvasRef = useRef<ImageCanvasHandle | null>(null);
  const { t } = useI18n();
  const { theme } = useTheme();
  const router = useRouter();
  const editor = useHomeEditor(t, imageCanvasRef);

  useEffect(() => {
    checkAndMaybeUpdate({ flexible: true }).catch(() => {});
  }, []);

  useEffect(() => scheduleInterstitialPreload(), []);

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.background, position: 'relative' }}>
      <Header onSettingsPress={() => router.push('/settings')} />
      <View style={{ flex: 1, padding: 16, paddingTop: 4, gap: 10 }}>
        <View
          style={{ flex: 1, borderRadius: 16, backgroundColor: theme.surface, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}
        >
          {editor.baseImageUri ? (
            <ImageCanvas
              ref={imageCanvasRef}
              baseImageUri={editor.baseImageUri}
              layers={editor.layers}
              onLayersChange={editor.handleLayersChange}
              selectedLayerId={editor.selectedLayerId}
              onSelectLayer={editor.setSelectedLayerId}
              onBaseImageChange={editor.pickBaseImage}
              onAddLayer={editor.pickLayerImage}
              onRemoveLayer={editor.handleRemoveLayer}
              showAddLayerHint={editor.layers.length === 0}
            />
          ) : (
            <PickingPlaceholder picking={editor.picking} onPick={editor.pickBaseImage} />
          )}
        </View>

        {editor.baseImageUri && (
          <HomeActionBar
            saving={editor.saving}
            sharing={editor.sharing}
            layerCount={editor.layers.length}
            onShare={editor.shareImage}
            onSave={editor.saveImage}
            onOpenLayers={() => editor.setLayersSheetVisible(true)}
          />
        )}
      </View>

      {editor.picking && <BusyOverlay label={t('loading')} />}
      {(editor.saving || editor.sharing) && <BusyOverlay label={editor.sharing ? t('sharing') : t('saving')} dim />}

      <LayersBottomSheet
        visible={editor.layersSheetVisible}
        layers={editor.layers}
        selectedLayerId={editor.selectedLayerId}
        onSelectLayer={editor.setSelectedLayerId}
        onRemoveLayer={editor.handleRemoveLayer}
        onDuplicateLayer={editor.handleDuplicateLayer}
        onToggleHidden={editor.handleToggleHidden}
        onUpdateLayerTransform={editor.handleUpdateLayerTransform}
        onClose={() => editor.setLayersSheetVisible(false)}
        onAddLayer={editor.pickLayerImage}
      />

      <Toast />
      <ReviewPrompt />
    </SafeAreaView>
  );
};

export default Index;
