import { useEffect, useState } from 'react';

import { Image } from 'react-native';

import type { SharedValue } from 'react-native-reanimated';

export function useBaseImageSize(baseImageUri: string, baseImageSizeShared: SharedValue<{ width: number; height: number }>) {
  const [baseImageSize, setBaseImageSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    if (!baseImageUri) {
      setBaseImageSize({ width: 0, height: 0 });
      baseImageSizeShared.value = { width: 0, height: 0 };
      return;
    }
    Image.getSize(
      baseImageUri,
      (width, height) => {
        const size = { width, height };
        setBaseImageSize(size);
        baseImageSizeShared.value = size;
      },
      () => {
        setBaseImageSize({ width: 0, height: 0 });
        baseImageSizeShared.value = { width: 0, height: 0 };
      },
    );
  }, [baseImageUri, baseImageSizeShared]);

  return baseImageSize;
}
