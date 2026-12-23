export type LayerTransform = {
  x: number;
  y: number;
  scale: number;
  rotation: number;
  opacity: number;
  /** Mirror the overlay left-right. Omitted means not flipped. */
  flipX?: boolean;
};

export type Layer = {
  id: string;
  uri: string;
  transform: LayerTransform;
  /** Hidden layers stay in the stack but are skipped on canvas and export. */
  hidden?: boolean;
};

export type LayerSize = { width: number; height: number };

export type Bounds = { x: number; y: number; width: number; height: number };

export const DEFAULT_LAYER_TRANSFORM: LayerTransform = {
  x: 0,
  y: 0,
  scale: 1,
  rotation: 0,
  opacity: 1,
  flipX: false,
};

export function isLayerHidden(layer: Layer): boolean {
  return layer.hidden === true;
}
