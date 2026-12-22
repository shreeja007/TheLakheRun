import { LAP_LENGTH_M, LAP_START_M } from './Laps';

/**
 * Run difficulty as a function of distance (metres). All tuning numbers live here.
 *
 * 0–392 m keeps the original curve (10.5 → 15.2 m/s, row spacing 24 → 17.5 m). After that the
 * run keeps getting harder until FULL_DIFFICULTY_DISTANCE (~1,840 m, about 2 minutes in):
 * speed climbs to MAX_RUN_SPEED, rows arrive more often, and more rows block two or three lanes.
 * From LAP_START_M, the base speed climbs further and more single rows become double rows.
 */
export const BASE_RUN_SPEED = 10.5;
export const EARLY_TOP_SPEED = 15.2;
export const MAX_RUN_SPEED = 21.0;
/** Fixed race course length: 1,120 m (~75-85s normal play; exactly 8 Torana biome cycles). */
export const RACE_TOTAL_DISTANCE = 1120;
export const FINAL_STRETCH_DISTANCE = 1000;
const EARLY_RAMP_END = 392; // m: where the original curve reached 15.2 m/s
const EARLY_SPEED_RATE = 0.012; // m/s gained per metre in the early ramp
const LATE_SPEED_RATE = 0.004; // m/s gained per metre after the early ramp
export const FULL_DIFFICULTY_DISTANCE = EARLY_RAMP_END + (MAX_RUN_SPEED - EARLY_TOP_SPEED) / LATE_SPEED_RATE;

/** Late-lap speed tuning, in m/s per lap and m/s total. */
const LAP_SPEED_STEP = 1.0;
const LAP_SPEED_MAX_BONUS = 3.0;

/** Share of rows shifted from single to double, per lap and in total. */
const LAP_DOUBLE_SHIFT_PER_LAP = 0.02;
const LAP_DOUBLE_SHIFT_CAP = 0.06;

/** Seconds between hazard rows at the end of the early ramp and at full difficulty. */
const ROW_TIME_EARLY = 1.15;
// A row every 1.0 s still leaves a full jump (0.65 s) plus ~0.35 s to react before the next row.
const ROW_TIME_FULL = 1.0;
const MIN_ROW_SPACING = 17.5;

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));

/** 0 at the start of a run, 1 at full difficulty. */
export function difficultyAt(distance: number): number {
  return clamp01(distance / FULL_DIFFICULTY_DISTANCE);
}

export function lapSpeedBonusAt(distance: number): number {
  return Math.min(LAP_SPEED_MAX_BONUS, Math.max(0, (distance - LAP_START_M) / LAP_LENGTH_M) * LAP_SPEED_STEP);
}

export function runSpeedAt(distance: number): number {
  if (distance < EARLY_RAMP_END) return BASE_RUN_SPEED + distance * EARLY_SPEED_RATE;
  return Math.min(MAX_RUN_SPEED, EARLY_TOP_SPEED + (distance - EARLY_RAMP_END) * LATE_SPEED_RATE) +
    lapSpeedBonusAt(distance);
}

/** Metres between hazard rows for the current distance and speed. */
export function rowSpacingAt(distance: number, speed: number): number {
  if (distance < EARLY_RAMP_END) return Math.max(MIN_ROW_SPACING, 24.0 - distance * 0.018);
  const late = clamp01((distance - EARLY_RAMP_END) / (FULL_DIFFICULTY_DISTANCE - EARLY_RAMP_END));
  const rowTime = ROW_TIME_EARLY + (ROW_TIME_FULL - ROW_TIME_EARLY) * late;
  return Math.max(MIN_ROW_SPACING, speed * rowTime);
}

export interface RowPatternWeights {
  puluKisi: number;
  slidingGate: number;
  single: number; // one lane blocked
  double: number; // two lanes blocked, one open
  squeeze: number; // all three lanes occupied: two tall blocks plus one jump/slide obstacle
}

export function lapDoubleShiftAt(distance: number): number {
  return Math.min(LAP_DOUBLE_SHIFT_CAP, Math.max(0, (distance - LAP_START_M) / LAP_LENGTH_M) * LAP_DOUBLE_SHIFT_PER_LAP);
}

/**
 * Chance of each hazard-row pattern. At distance 0: 7 / 20.5 / 42.5 / 30 / 0 % (the Pulu Kisi
 * crossing was 18 % before T061); by full difficulty single-lane rows are rare and squeeze rows common.
 * Squeeze rows start appearing after ~250 m.
 */
export function rowPatternWeightsAt(distance: number): RowPatternWeights {
  const k = difficultyAt(distance);
  const squeeze = 0.22 * clamp01((distance - 250) / (FULL_DIFFICULTY_DISTANCE - 250));
  // T061 (D-019): the sideways Pulu Kisi crossing is rarer (was 18% → 15%); the rare charge is spawned
  // separately by ObstacleManager.
  const puluKisi = 0.07;
  const slidingGate = 0.205 - 0.025 * k;
  const double = 0.30 + 0.05 * k;
  const single = 1 - puluKisi - slidingGate - double - squeeze;
  const shift = lapDoubleShiftAt(distance);
  return { puluKisi, slidingGate, single: single - shift, double: double + shift, squeeze };
}
