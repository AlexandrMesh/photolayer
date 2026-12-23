import { useEffect, useState } from 'react';

import { Image } from 'react-native';

import type { Layer, LayerSize } from './layerTypes';

export function useLayerImageSizes(layers: Layer[]): Record<string, LayerSize> {
  const [layerSizes, setLayerSizes] = useState<Record<string, LayerSize>>({});

  useEffect(() => {
    const layerIds = new Set(layers.map((layer) => layer.id));
    const loadedIds = new Set(Object.keys(layerSizes));

    layers
      .filter((layer) => !loadedIds.has(layer.id))
      .forEach((layer) => {
        Image.getSize(
          layer.uri,
          (width, height) => {
            setLayerSizes((prev) => (prev[layer.id] ? prev : { ...prev, [layer.id]: { width, height } }));
          },
          () => {
            setLayerSizes((prev) => (prev[layer.id] ? prev : { ...prev, [layer.id]: { width: 0, height: 0 } }));
          },
        );
      });

    const idsToRemove = Array.from(loadedIds).filter((id) => !layerIds.has(id));
    if (idsToRemove.length > 0) {
      setLayerSizes((prev) => {
        const next = { ...prev };
        idsToRemove.forEach((id) => delete next[id]);
        return next;
      });
    }
  }, [layers, layerSizes]);

  return layerSizes;
}
