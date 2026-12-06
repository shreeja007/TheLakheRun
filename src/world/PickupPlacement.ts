import { LaneIndex } from '../types';
import { ActiveObstacle } from './ObstacleManager';
import { RoadView } from './RoadView';
import type { RunwayRathFootprint } from './RunwayRathManager';

const ALL_LANES: LaneIndex[] = [-1, 0, 1];

/**
 * Returns whether an active obstacle can physically occupy or intersect `lane`.
 * Accounts for multi-lane sweep of sliding gates and crossroad swings of Pulu Kisi.
 */
export function doesObstacleAffectLane(obs: ActiveObstacle, lane: LaneIndex): boolean {
  if (obs.clearedByShield) return false;
  if (obs.type === 'PULU_KISI_CROSSING') {
    return obs.puluMode === 'CHARGE' ? obs.lane === lane : true;
  }
  if (obs.type === 'SLIDING_GATE') {
    const laneX = RoadView.LANE_X[lane];
    const sweepHalfWidth = obs.slideAmplitude + 0.95;
    return Math.abs(laneX - obs.slideCenter) <= sweepHalfWidth;
  }
  return obs.lane === lane;
}

/**
 * Returns the [minZ, maxZ] corridor along the track reserved for an obstacle,
 * adding generous clearance for rolling pots, charging Pulu Kisi, and overhead structures.
 */
export function getObstacleZInterval(obs: ActiveObstacle): [number, number] {
  if (obs.type === 'ROLLING_MATKA') {
    return [obs.z - 10.0, obs.z + 10.0];
  }
  if (obs.type === 'PULU_KISI_CROSSING') {
    return obs.puluMode === 'CHARGE' ? [obs.z - 3.2, obs.z + 18.0] : [obs.z - 3.2, obs.z + 3.2];
  }
  return [obs.z - 1.6, obs.z + 1.6];
}

/**
 * Checks whether a single lane is clear of all active obstacles across [zMin, zMax].
 */
export function isLaneClearForSpan(
  lane: LaneIndex,
  zMin: number,
  zMax: number,
  activeObstacles: ActiveObstacle[],
  ignoreObstacle?: ActiveObstacle,
  rathFootprint: RunwayRathFootprint | null = null
): boolean {
  const spanMin = Math.min(zMin, zMax);
  const spanMax = Math.max(zMin, zMax);
  if (
    rathFootprint &&
    rathFootprint.blockedLanes.includes(lane) &&
    rathFootprint.maxZ + 3.5 >= spanMin &&
    rathFootprint.minZ - 3.5 <= spanMax
  ) {
    return false;
  }
  for (const obs of activeObstacles) {
    if (obs === ignoreObstacle || obs.clearedByShield) continue;
    if (!doesObstacleAffectLane(obs, lane)) continue;
    const [obsMin, obsMax] = getObstacleZInterval(obs);
    if (obsMax >= spanMin && obsMin <= spanMax) {
      return false;
    }
  }
  return true;
}

/**
 * Picks a single unobstructed lane using one PRNG roll on `preferred`,
 * falling back to another safe lane only if `preferred` is obstructed.
 */
export function pickSafeLaneForSpan(
  zMin: number,
  zMax: number,
  activeObstacles: ActiveObstacle[],
  preferred: LaneIndex,
  random: () => number,
  rathFootprint: RunwayRathFootprint | null = null
): LaneIndex | null {
  if (isLaneClearForSpan(preferred, zMin, zMax, activeObstacles, undefined, rathFootprint)) {
    return preferred;
  }
  const alternatives = ALL_LANES.filter(
    (lane) => lane !== preferred && isLaneClearForSpan(lane, zMin, zMax, activeObstacles, undefined, rathFootprint)
  );
  if (alternatives.length === 0) return null;
  if (alternatives.length === 1) return alternatives[0];
  return alternatives[Math.floor(random() * alternatives.length)];
}

/**
 * Returns true if the obstacle is a stationary jumpable low hurdle safe to arc over.
 */
export function isStationaryVaultHurdle(obs: ActiveObstacle): boolean {
  return !obs.clearedByShield && (obs.type === 'LOW_BARRIER' || obs.type === 'GHAT_STEPS');
}

/**
 * Returns true when an already-spawned ground pickup lies inside the live oncoming
 * stampede path of a charging Pulu Kisi ahead of the runner.
 */
export function isInChargeStampede(lane: LaneIndex, z: number, activeObstacles: ActiveObstacle[]): boolean {
  for (const obs of activeObstacles) {
    if (obs.clearedByShield) continue;
    if (obs.type === 'PULU_KISI_CROSSING' && obs.puluMode === 'CHARGE' && obs.lane === lane) {
      if (z >= obs.z - 2.0 && z <= obs.z + 18.0) return true;
    }
  }
  return false;
}
