/**
 * Pure math helpers for the interactive DragMeter slider control.
 */

export function clampMeterIndex(index: number, count: number): number {
  if (count <= 1) return 0;
  return Math.max(0, Math.min(count - 1, Math.round(index)));
}

export function ratioToMeterIndex(ratio: number, count: number): number {
  if (count <= 1) return 0;
  const clamped = Math.max(0, Math.min(1, ratio));
  return clampMeterIndex(Math.round(clamped * (count - 1)), count);
}

export function meterIndexToPercent(index: number, count: number): number {
  if (count <= 1) return 100;
  const clamped = clampMeterIndex(index, count);
  return (clamped / (count - 1)) * 100;
}

export function stepMeterIndex(current: number, key: string, count: number): number | null {
  if (count <= 0) return null;
  switch (key) {
    case 'ArrowRight':
    case 'ArrowUp':
    case 'PageUp':
      return clampMeterIndex(current + 1, count);
    case 'ArrowLeft':
    case 'ArrowDown':
    case 'PageDown':
      return clampMeterIndex(current - 1, count);
    case 'Home':
      return 0;
    case 'End':
      return count - 1;
    default:
      return null;
  }
}
