/** Shared articulated node schemas for Tuku, Lakhey, and Pulu Kisi rigs (T063 C-11). */

export const TUKU_RIG_JOINTS = [
  '',
  'LeftLegRoot',
  'RightLegRoot',
  'LeftArmRoot',
  'RightArmRoot',
  'SatchelRoot',
  'HeadRoot',
  'TorsoRoot',
  'LeftElbowRoot',
  'RightElbowRoot',
  'LeftKneeRoot',
  'RightKneeRoot',
  'ScarfTailRoot',
] as const;

export const GUARDIAN_RIG_JOINTS = {
  torso: 'TorsoRoot',
  head: 'HeadRoot',
  mane: 'ManeRoot',
  leftArm: 'LeftArmRoot',
  rightArm: 'RightArmRoot',
  leftElbow: 'LeftElbowRoot',
  rightElbow: 'RightElbowRoot',
  chamara: 'ChamaraRoot',
  leftLeg: 'LeftLegRoot',
  rightLeg: 'RightLegRoot',
  leftKnee: 'LeftKneeRoot',
  rightKnee: 'RightKneeRoot',
} as const;

export const PULU_RIG_JOINTS = {
  body: 'BodyRoot',
  head: 'HeadRoot',
  trunk: 'TrunkRoot',
  leftEar: 'LeftEarRoot',
  rightEar: 'RightEarRoot',
  bell: 'BellRoot',
  tail: 'TailRoot',
  frontLeftLeg: 'FrontLeftLegRoot',
  frontRightLeg: 'FrontRightLegRoot',
  backLeftLeg: 'BackLeftLegRoot',
  backRightLeg: 'BackRightLegRoot',
} as const;
