/** Gate moves, rests at its stop, then returns. Derivative is zero at each stop. */
export function gateTravel(phase: number): number {
  const cycle = ((phase / (Math.PI * 2)) % 1 + 1) % 1;
  const ease = (t: number) => t * t * (3 - 2 * t);
  if (cycle < 0.15) return -1;
  if (cycle < 0.5) return -1 + 2 * ease((cycle - 0.15) / 0.35);
  if (cycle < 0.65) return 1;
  return 1 - 2 * ease((cycle - 0.65) / 0.35);
}

export const CROSSING_SPEED = 5.4;
const CROSSING_ACCEL_TIME = 0.22;
/** Short, bounded takeoff rather than an instantaneous sideways velocity change. */
export function crossingTravel(time: number): number {
  if (time < CROSSING_ACCEL_TIME) return CROSSING_SPEED * time * time / (2 * CROSSING_ACCEL_TIME);
  return CROSSING_SPEED * (time - CROSSING_ACCEL_TIME / 2);
}
export const CROSSING_LEAD_TIME = 7.5 / CROSSING_SPEED + CROSSING_ACCEL_TIME / 2;
