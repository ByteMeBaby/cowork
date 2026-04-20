export const ANGLE_STEP = 30;
export const GRID_STEP = 10;

export function getAngleTickSet(dataLength: number): Set<string> {
  const ticks = new Set<string>();
  for (let i = 0; i < dataLength; i += ANGLE_STEP) {
    ticks.add(`${String(i)}°`);
  }
  return ticks;
}

export function formatRadiusTick(
  value: number,
  maxAttenuation: number,
): string {
  return `${String(maxAttenuation - value)} dB`;
}
