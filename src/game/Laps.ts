export const LAP_START_M = 2100;
export const LAP_LENGTH_M = 420;
export const LAP_BONUS_POINTS = 500;

type EmissiveRgb = readonly [number, number, number];
export type LapPalette = { lantern: EmissiveRgb; window: EmissiveRgb; arch: EmissiveRgb };

// RGB emissives at Grand Lamp Procession intensity.
export const LAP_PALETTES: readonly LapPalette[] = [
  { lantern: [1.35, 0.46, 0.66], window: [1.08, 0.66, 0.19], arch: [1.40, 0.88, 0.30] }, // Rose-marigold
  { lantern: [0.62, 0.91, 1.35], window: [0.88, 0.98, 1.08], arch: [0.76, 1.01, 1.40] }, // Lotus blue-white
  { lantern: [1.35, 0.77, 0.19], window: [1.08, 0.47, 0.12], arch: [1.40, 0.45, 0.23] }, // Saffron-red
];

export function lapAt(distance: number): number {
  return distance >= LAP_START_M ? Math.floor((distance - LAP_START_M) / LAP_LENGTH_M) + 1 : 0;
}

export function parsePracticeStart(value: string | null): number | undefined {
  if (value === null || !/^\d+(?:\.\d+)?$/.test(value)) return undefined;
  const distance = Number(value);
  return distance <= 20000 ? distance : undefined;
}
