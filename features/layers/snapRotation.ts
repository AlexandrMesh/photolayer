const ROTATION_SNAP_DEGREES = 90;
const ROTATION_SNAP_THRESHOLD = 4;

export function snapRotationToRightAngle(angle: number): number {
  const normalized = ((angle % 360) + 360) % 360;
  const remainder = normalized % ROTATION_SNAP_DEGREES;
  if (remainder < ROTATION_SNAP_THRESHOLD) {
    return angle - remainder;
  }
  const remainingToNext = ROTATION_SNAP_DEGREES - remainder;
  if (remainingToNext < ROTATION_SNAP_THRESHOLD) {
    return angle + remainingToNext;
  }
  return angle;
}
