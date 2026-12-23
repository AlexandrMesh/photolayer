import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

import * as ImagePicker from 'expo-image-picker';
import * as Sharing from 'expo-sharing';
import Toast from 'react-native-toast-message';

import { maybeInterstitialAfterSave } from '../../ads/saveInterstitial';
import { saveToGallery } from '../../utils/saveToGallery';
import { useScreenshotParams } from '../../utils/screenshotMode';
import type { Translations } from '../../locales/en';
import { DEFAULT_LAYER_TRANSFORM, type Layer, type LayerTransform } from './layerTypes';
import { loadScreenshotMocks } from './screenshotMocks';

type CanvasHandle = { capture: () => Promise<string | undefined> };
type Translate = (key: keyof Translations) => string;

export function useHomeEditor(t: Translate, imageCanvasRef: RefObject<CanvasHandle | null>) {
  const [baseImageUri, setBaseImageUri] = useState<string | null>(null);
  const [layers, setLayers] = useState<Layer[]>([]);
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [picking, setPicking] = useState(false);
  const [layersSheetVisible, setLayersSheetVisible] = useState(false);
  const shot = useScreenshotParams();

  useEffect(() => {
    if (!shot.enabled) return;
    if (shot.scene === 'idle' || shot.scene === 'settings') {
      setBaseImageUri(null);
      setLayers([]);
      setSelectedLayerId(null);
      setLayersSheetVisible(false);
      return;
    }
    let cancelled = false;
    void loadScreenshotMocks(shot.scene === 'layers').then((mocks) => {
      if (cancelled) return;
      setBaseImageUri(mocks.baseUri);
      setLayers(mocks.layers);
      setSelectedLayerId(shot.scene === 'layers' ? 'shot-stamp' : 'shot-overlay');
      setLayersSheetVisible(shot.scene === 'layers');
    });
    return () => {
      cancelled = true;
    };
  }, [shot.enabled, shot.scene]);

  const pickBaseImage = async () => {
    if (picking || shot.enabled) return;
    try {
      setPicking(true);
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
      if (!result.canceled) {
        setBaseImageUri(result.assets[0].uri);
        setLayers([]);
        setSelectedLayerId(null);
      }
    } finally {
      setPicking(false);
    }
  };

  const pickLayerImage = async () => {
    if (!baseImageUri || picking) {
      if (!baseImageUri) {
        Toast.show({ type: 'info', text1: t('addBasePhoto'), text2: t('selectBaseImage'), position: 'top', visibilityTime: 2500 });
      }
      return;
    }
    try {
      setPicking(true);
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
      if (!result.canceled) {
        const newLayer: Layer = {
          id: `layer-${Date.now()}-${Math.random()}`,
          uri: result.assets[0].uri,
          transform: { ...DEFAULT_LAYER_TRANSFORM },
        };
        setLayers((prev) => [...prev, newLayer]);
        setSelectedLayerId(newLayer.id);
        setLayersSheetVisible(true);
      }
    } finally {
      setPicking(false);
    }
  };

  const handleLayersChange = useCallback((newLayers: Layer[]) => {
    setLayers(newLayers);
  }, []);

  const handleUpdateLayerTransform = useCallback((layerId: string, transform: Partial<LayerTransform>) => {
    setLayers((prev) => prev.map((layer) => (layer.id === layerId ? { ...layer, transform: { ...layer.transform, ...transform } } : layer)));
  }, []);

  const handleRemoveLayer = useCallback(
    (layerId: string) => {
      setLayers((prev) => prev.filter((layer) => layer.id !== layerId));
      if (selectedLayerId === layerId) setSelectedLayerId(null);
    },
    [selectedLayerId],
  );

  const handleToggleHidden = useCallback((layerId: string) => {
    setLayers((prev) => prev.map((layer) => (layer.id === layerId ? { ...layer, hidden: !layer.hidden } : layer)));
  }, []);

  const handleDuplicateLayer = useCallback(
    (layerId: string) => {
      const source = layers.find((layer) => layer.id === layerId);
      if (!source) return;
      const copy: Layer = {
        id: `layer-${Date.now()}-${Math.random()}`,
        uri: source.uri,
        hidden: false,
        transform: { ...source.transform, x: source.transform.x + 24, y: source.transform.y + 24 },
      };
      setLayers((prev) => [...prev, copy]);
      setSelectedLayerId(copy.id);
      Toast.show({ type: 'success', text1: t('layerDuplicated'), position: 'top', visibilityTime: 1800 });
    },
    [layers, t],
  );

  const captureCompositionUri = async (): Promise<string> => {
    const uri = await imageCanvasRef.current?.capture();
    if (!uri) throw new Error('capture_failed');
    return uri;
  };

  const saveImage = async () => {
    if (!baseImageUri || saving || sharing) return;
    try {
      setSaving(true);
      const uri = await captureCompositionUri();
      await saveToGallery(uri);
      Toast.show({ type: 'success', text1: t('saved'), text2: t('savedMessage'), position: 'top', visibilityTime: 3000 });
      setSaving(false);
      await maybeInterstitialAfterSave();
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: t('error'),
        text2: error instanceof Error ? error.message : t('saveFailed'),
        position: 'top',
        visibilityTime: 3000,
      });
    } finally {
      setSaving(false);
    }
  };

  const shareImage = async () => {
    if (!baseImageUri || saving || sharing) return;
    try {
      setSharing(true);
      const available = await Sharing.isAvailableAsync();
      if (!available) throw new Error(t('shareFailed'));
      const uri = await captureCompositionUri();
      await Sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png' });
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: t('shareFailed'),
        text2: error instanceof Error ? error.message : undefined,
        position: 'top',
        visibilityTime: 3000,
      });
    } finally {
      setSharing(false);
    }
  };

  return {
    baseImageUri,
    layers,
    selectedLayerId,
    saving,
    sharing,
    picking,
    layersSheetVisible,
    setSelectedLayerId,
    setLayersSheetVisible,
    pickBaseImage,
    pickLayerImage,
    handleLayersChange,
    handleUpdateLayerTransform,
    handleRemoveLayer,
    handleToggleHidden,
    handleDuplicateLayer,
    saveImage,
    shareImage,
  };
}
