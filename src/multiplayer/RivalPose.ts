/** Compact visual-only transforms: world X/Y, forward offset, root quaternion,
 * then local position/quaternion for each existing articulated node. No scale or physics. */
export const RIVAL_JOINTS = ['', 'LeftLegRoot', 'RightLegRoot', 'LeftArmRoot', 'RightArmRoot',
  'SatchelRoot', 'HeadRoot', 'TorsoRoot', 'LeftElbowRoot', 'RightElbowRoot',
  'LeftKneeRoot', 'RightKneeRoot', 'ScarfTailRoot'] as const;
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
}
