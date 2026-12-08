import { TUKU_RIG_JOINTS } from '../runner/RigSchema';

/** Compact visual-only transforms: world X/Y, forward offset, root quaternion,
 * then local position/quaternion for each existing articulated node. No scale or physics. */
export const RIVAL_JOINTS = TUKU_RIG_JOINTS;
export const RIVAL_POSE_SIZE = 7 + RIVAL_JOINTS.length * 7; // 98 bounded numbers; stays under 1 KiB.

export interface RivalSnapshot {
  type: 'rival';
  round: number;
  playerId: string;
  distance: number;
  finished: boolean;
  sampleTime: number;
  pose: number[];
  hasRig: boolean;
  boosted?: boolean;
  hearts?: number;
}
