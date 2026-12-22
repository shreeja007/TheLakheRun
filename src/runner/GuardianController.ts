import {
  Application,
  BLEND_NONE,
  BLEND_NORMAL,
  Color,
  Entity,
  math,
  MeshInstance,
  StandardMaterial,
  Vec3,
} from 'playcanvas';
import { GuardianState } from '../types';
import { batchArticulatedModel } from '../game/Batching';
import { createSoftGroundShadow } from './GroundShadow';
import { GUARDIAN_RIG_JOINTS } from './RigSchema';
import { assetUrl } from '../utils/assetUrl';
import { ANIME_LOOK, applyToon, applyAnimeLookToEntity } from '../fx/AnimeLook';
import { PULU_SIDE_CATCH } from './PuluSideCatch';

export class GuardianController {
  public static readonly DEFAULT_FOLLOW_DISTANCE = 4.2; // Meters behind runner
  public static readonly CATCH_DISTANCE = 1.2; // Final distance on nonviolent catch
  public static readonly LATERAL_LAG_SPEED = 5.5; // Majestic follower lag speed

  private entity: Entity;
  private shadowEntity: Entity;
  private leftArmEntity: Entity;
  private rightArmEntity: Entity;
  private eyeMat: StandardMaterial;
  private currentOpacity = 1.0;
  private fallbackMaterials: StandardMaterial[] = [];
  private modelMaterials: StandardMaterial[] = [];
  private app: Application;
  private batchGroupId: number | undefined;
  private shadowMat?: StandardMaterial;
  private modelEyeMat?: StandardMaterial;

  private modelRoot?: Entity;
  private leftArmNode?: Entity;
  private rightArmNode?: Entity;
  private leftElbowNode?: Entity;
  private rightElbowNode?: Entity;
  private leftLegNode?: Entity;
  private rightLegNode?: Entity;
  private leftKneeNode?: Entity;
  private rightKneeNode?: Entity;
  private chamaraNode?: Entity;
  private maneNode?: Entity;
  private torsoNode?: Entity;
  private headNode?: Entity;

  private currentX = 0;
  private currentY = 0.9;
  private currentZ = 4.2;
  private followDistance = GuardianController.DEFAULT_FOLLOW_DISTANCE;
  private targetFollowDistance = GuardianController.DEFAULT_FOLLOW_DISTANCE;

  private state: GuardianState = 'TRACKING';
  private runCycleTime = 0;
  private idleTime = 0;
  private readonly idleMotion = matchMedia('(prefers-reduced-motion: reduce)');
  private catchAnimProgress = 0;
  private lastSurgePhase = 0;
  private introStompTriggered = false;
  private onStompCb?: (volume: number, x: number, z: number) => void;

  // T060: three hops (research: the dancer jumps three times at major crossroads, and the teasing
  // boy makes him dance harder). Played at torana milestones and on Tuku's tease.
  public static readonly HOP_COUNT = 3;
  public static readonly HOP_DURATION = 0.4; // seconds per hop
  private hopTimer = 0;
  private hopVisibility = 0;
  private lastHopIndex = 0;
  private domainFury = false;
  private readonly puluStart = new Vec3();
  private puluLandingX = 0;
  private puluLandingZ = 0;

  /** Lakhey's Domain furious stance (355m..418m per cycle): tighter stalk, intense crimson glare, 1.06x fury scale. */
  public setDomainFury(active: boolean): void {
    this.domainFury = active;
    if (active && this.state === 'TRACKING') {
      this.targetFollowDistance = Math.min(this.targetFollowDistance, 2.35);
    }
    const s = active ? 1.06 : 1.0;
    this.entity.setLocalScale(s, s, s);
  }

  public isDomainFury(): boolean {
    return this.domainFury;
  }

  /** Lakhey does his three hops. Ignored while already hopping or once the catch starts. */
  public triggerTripleHop(): void {
    if (this.state !== 'TRACKING' || this.hopTimer > 0) return;
    this.hopTimer = GuardianController.HOP_COUNT * GuardianController.HOP_DURATION;
    this.lastHopIndex = 0;
  }

  public isHopping(): boolean { return this.hopTimer > 0; }

  public onStomp(cb: (volume: number, x: number, z: number) => void): void {
    this.onStompCb = cb;
  }

  public surgeCloser(targetDist = 2.2): void {
    if (this.state !== 'TRACKING') return;
    this.targetFollowDistance = Math.max(1.9, Math.min(this.targetFollowDistance, targetDist));
  }

  /** True once Lakhey has drifted back to (or beyond) his normal follow distance. */
  public hasRecoveredFollowDistance(): boolean {
    return this.state !== 'TRACKING' ||
      this.targetFollowDistance >= GuardianController.DEFAULT_FOLLOW_DISTANCE - 0.05;
  }

  public pushBack(amount = 0.8, maxDistance = 4.8): void {
    if (this.state !== 'TRACKING') return;
    this.targetFollowDistance = Math.min(maxDistance, this.targetFollowDistance + amount);
  }

  constructor(app: Application) {
    this.app = app;
    // Root Guardian entity
    this.entity = new Entity('GuardianFollower');
    this.entity.setPosition(0, 0.9, 4.2);

    // 1. Torso / Robe (Festive Ceremonial Crimson #B91C1C)
    const robeMat = new StandardMaterial();
    robeMat.diffuse = new Color(0.725, 0.11, 0.11);
    robeMat.useMetalness = true;
    robeMat.metalness = 0.1;
    robeMat.gloss = 0.45;
    robeMat.update();

    const torso = new Entity('Torso');
    torso.addComponent('render', { type: 'box' });
    torso.setLocalScale(1.1, 1.4, 0.7);
    torso.setLocalPosition(0, 0, 0);
    if (torso.render) torso.render.material = robeMat;
    this.entity.addChild(torso);

    // 2. Mane / Shroud (Charcoal Slate #1F2429)
    const maneMat = new StandardMaterial();
    maneMat.diffuse = new Color(0.12, 0.14, 0.16);
    maneMat.gloss = 0.2;
    maneMat.update();

    const mane = new Entity('Mane');
    mane.addComponent('render', { type: 'box' });
    mane.setLocalScale(1.3, 0.9, 0.85);
    mane.setLocalPosition(0, 0.55, 0.05);
    if (mane.render) mane.render.material = maneMat;
    this.entity.addChild(mane);

    // 3. Golden Mask / Crest Placeholder (#DEA94B)
    const maskMat = new StandardMaterial();
    maskMat.diffuse = new Color(0.87, 0.66, 0.29);
    maskMat.useMetalness = true;
    maskMat.metalness = 0.3;
    maskMat.gloss = 0.65;
    maskMat.update();

    const mask = new Entity('MaskPlaceholder');
    mask.addComponent('render', { type: 'box' });
    mask.setLocalScale(0.65, 0.55, 0.3);
    mask.setLocalPosition(0, 0.5, -0.42);
    if (mask.render) mask.render.material = maskMat;
    this.entity.addChild(mask);

    // 4. Gold Sash & Belt Trim (#F59E0B)
    const trimMat = new StandardMaterial();
    trimMat.diffuse = new Color(0.96, 0.62, 0.04);
    trimMat.gloss = 0.5;
    trimMat.update();

    const belt = new Entity('BeltTrim');
    belt.addComponent('render', { type: 'box' });
    belt.setLocalScale(1.15, 0.16, 0.75);
    belt.setLocalPosition(0, -0.15, 0);
    if (belt.render) belt.render.material = trimMat;
    this.entity.addChild(belt);

    // 5. Guardian Arms (for walking stride & friendly nonviolent catch gesture)
    this.leftArmEntity = new Entity('LeftArm');
    this.leftArmEntity.addComponent('render', { type: 'box' });
    this.leftArmEntity.setLocalScale(0.25, 0.8, 0.3);
    this.leftArmEntity.setLocalPosition(-0.68, 0.05, 0);
    if (this.leftArmEntity.render) this.leftArmEntity.render.material = robeMat;
    this.entity.addChild(this.leftArmEntity);

    this.rightArmEntity = new Entity('RightArm');
    this.rightArmEntity.addComponent('render', { type: 'box' });
    this.rightArmEntity.setLocalScale(0.25, 0.8, 0.3);
    this.rightArmEntity.setLocalPosition(0.68, 0.05, 0);
    if (this.rightArmEntity.render) this.rightArmEntity.render.material = robeMat;
    this.entity.addChild(this.rightArmEntity);

    // 6. Fierce Glowing Eyes (Dramatic Festival Mask Presence)
    this.eyeMat = new StandardMaterial();
    this.eyeMat.diffuse = new Color(1.0, 0.2, 0.05); // Burning Crimson Amber
    this.eyeMat.emissive = new Color(1.0, 0.25, 0.02);
    this.eyeMat.gloss = 0.9;
    this.eyeMat.update();
    this.fallbackMaterials = [robeMat, maneMat, maskMat, trimMat, this.eyeMat];
    if (ANIME_LOOK) {
      for (const mat of this.fallbackMaterials) {
        applyToon(mat);
      }
    }

    const leftEye = new Entity('LeftEye');
    leftEye.addComponent('render', { type: 'box' });
    leftEye.setLocalScale(0.12, 0.08, 0.08);
    leftEye.setLocalPosition(-0.16, 0.54, -0.58);
    if (leftEye.render) leftEye.render.material = this.eyeMat;
    this.entity.addChild(leftEye);

    const rightEye = new Entity('RightEye');
    rightEye.addComponent('render', { type: 'box' });
    rightEye.setLocalScale(0.12, 0.08, 0.08);
    rightEye.setLocalPosition(0.16, 0.54, -0.58);
    if (rightEye.render) rightEye.render.material = this.eyeMat;
    this.entity.addChild(rightEye);

    // 7. Load Lakhey Articulated 3D Model (v0.2 preferred, with v01 fallback)
    const glbUrl = assetUrl('models/lakhey_blockout_v02.glb');
    app.assets.loadFromUrl(glbUrl, 'container', (err, asset) => {
      const targetAsset = (!err && asset && asset.resource) ? asset : null;
      if (targetAsset) {
        this.initModelEntity(app, targetAsset, torso, mane, mask, belt, leftEye, rightEye);
      } else {
        // Fallback to v01 if v02 fails (network only: v01 is not in the offline snapshot)
        app.assets.loadFromUrl(assetUrl('models/lakhey_blockout_v01.glb'), 'container', (fallbackErr, fallbackAsset) => {
          if (!fallbackErr && fallbackAsset && fallbackAsset.resource) {
            this.initModelEntity(app, fallbackAsset, torso, mane, mask, belt, leftEye, rightEye);
          }
        });
      }
    });

    app.root.addChild(this.entity);

    // 8. Soft radial ground contact shadow (always grounded at Y = 0.01)
    const shadow = createSoftGroundShadow(app, 'GuardianShadow', 2.2, 0.62, 4.2);
    this.shadowMat = shadow.material;
    this.shadowEntity = shadow.entity;
  }

  private initModelEntity(
    app: Application,
    asset: any,
    torso: Entity,
    mane: Entity,
    mask: Entity,
    belt: Entity,
    leftEye: Entity,
    rightEye: Entity
  ): void {
    const modelEntity = asset.resource.instantiateRenderEntity();
    if (!modelEntity) return;

    modelEntity.name = 'Lakhey_3D_Articulated';
    // Ground feet at world Y = 0 (offset from entity origin at Y = 0.9)
    modelEntity.setLocalPosition(0, -0.9, 0);
    this.entity.addChild(modelEntity);
    this.modelRoot = modelEntity;

    // Wire articulated joint hierarchy from shared RigSchema
    this.leftArmNode = modelEntity.findByName(GUARDIAN_RIG_JOINTS.leftArm) as Entity;
    this.rightArmNode = modelEntity.findByName(GUARDIAN_RIG_JOINTS.rightArm) as Entity;
    this.leftElbowNode = modelEntity.findByName(GUARDIAN_RIG_JOINTS.leftElbow) as Entity;
    this.rightElbowNode = modelEntity.findByName(GUARDIAN_RIG_JOINTS.rightElbow) as Entity;
    this.leftLegNode = modelEntity.findByName(GUARDIAN_RIG_JOINTS.leftLeg) as Entity;
    this.rightLegNode = modelEntity.findByName(GUARDIAN_RIG_JOINTS.rightLeg) as Entity;
    this.leftKneeNode = modelEntity.findByName(GUARDIAN_RIG_JOINTS.leftKnee) as Entity;
    this.rightKneeNode = modelEntity.findByName(GUARDIAN_RIG_JOINTS.rightKnee) as Entity;
    this.chamaraNode = modelEntity.findByName(GUARDIAN_RIG_JOINTS.chamara) as Entity;
    this.maneNode = modelEntity.findByName(GUARDIAN_RIG_JOINTS.mane) as Entity;
    this.torsoNode = modelEntity.findByName(GUARDIAN_RIG_JOINTS.torso) as Entity;
    this.headNode = modelEntity.findByName(GUARDIAN_RIG_JOINTS.head) as Entity;

    // Seamlessly hide primitive placeholder boxes
    torso.enabled = false;
    mane.enabled = false;
    mask.enabled = false;
    belt.enabled = false;
    this.leftArmEntity.enabled = false;
    this.rightArmEntity.enabled = false;
    leftEye.enabled = false;
    rightEye.enabled = false;

    this.modelMaterials.length = 0;
    this.modelEyeMat = undefined;
    modelEntity.forEach((node: any) => {
      const render = node.render;
      if (render) {
        for (const mi of render.meshInstances) {
          const mat = mi.material as StandardMaterial;
          if (mat && !this.modelMaterials.includes(mat)) {
            this.modelMaterials.push(mat);
            if (mat.name === 'Mat_LakheyEyeGlow') this.modelEyeMat = mat;
          }
        }
      }
    });

    if (ANIME_LOOK) {
      // Fade the ink hull with the body; an opaque hull shows through Lakhey's 40% rest opacity.
      const ink = applyAnimeLookToEntity(modelEntity, true, 0.025, undefined, { rim: true });
      if (ink) this.modelMaterials.push(ink);
    }

    this.batchGroupId = batchArticulatedModel(app, 'LakheyBatch', modelEntity);
    if (this.currentOpacity < 0.99) {
      this.setVisualOpacity(this.currentOpacity, true); // QA-09: the early-return used to skip the new model
    }
  }

  public triggerCatch(): void {
    this.state = 'CLOSING';
    this.targetFollowDistance = GuardianController.CATCH_DISTANCE;
    this.catchAnimProgress = 0;
  }

  public startPuluSideCatch(landingX: number, landingZ: number): void {
    this.puluStart.copy(this.entity.getPosition());
    this.puluLandingX = landingX;
    this.puluLandingZ = landingZ;
    this.hopTimer = 0;
  }

  public updatePuluSideCatch(elapsed: number, playerZ: number): void {
    const { approachAt, liftAt, endAt } = PULU_SIDE_CATCH;
    const waitAt = 1.4;
    if (elapsed >= liftAt) {
      const progress = math.clamp((elapsed - liftAt) / (endAt - liftAt), 0, 1);
      this.currentX = this.puluLandingX;
      this.currentZ = this.puluLandingZ - 0.65;
      this.entity.setEulerAngles(0, 180, 0);
      // The approach has already positioned Lakhey for the scoop.
      this.updateCaught(0, progress, this.puluLandingX, this.puluLandingZ, true);
      this.followDistance = Math.abs(this.followDistance); // he faces back from ahead; the meter is a distance
      return;
    }

    const dir = Math.sign(this.puluLandingX);
    const run = Math.min(1, elapsed / waitAt);
    const runMove = math.smoothstep(0, 1, run);
    const walk = math.clamp((elapsed - approachAt) / (liftAt - approachAt), 0, 1);
    const walkMove = math.smoothstep(0, 1, walk);
    const waitX = this.puluLandingX - dir * 0.6;
    this.currentX = math.lerp(math.lerp(this.puluStart.x, waitX, runMove), this.puluLandingX, walkMove);
    this.currentZ = this.puluLandingZ + math.lerp(math.lerp(this.puluStart.z - this.puluLandingZ, -2, runMove), -0.65, walkMove);
    const runStride = Math.sin(run * Math.PI * 8) * Math.sin(run * Math.PI);
    const walkStride = Math.sin(walk * Math.PI * 4) * Math.sin(walk * Math.PI);
    const stride = runStride + walkStride * 0.6;
    this.currentY = math.lerp(this.puluStart.y, 0.95, runMove) + Math.abs(runStride) * 0.12;
    this.followDistance = Math.abs(this.currentZ - playerZ);
    this.setVisualOpacity(1);
    this.entity.setPosition(this.currentX, this.currentY, this.currentZ);
    this.entity.setEulerAngles(0, dir * 180 * math.smoothstep(1.05, waitAt, elapsed), 0);
    this.shadowEntity.setPosition(this.currentX, 0.01, this.currentZ);
    this.applyCaughtPose(0);
    this.modelRoot?.setLocalEulerAngles(6 + Math.abs(runStride) * 8, 0, stride * 5);
    const watch = math.smoothstep(1.05, waitAt, elapsed) * (1 - walkMove);
    this.headNode?.setLocalEulerAngles(8 * watch, dir * 16 * watch, 0);
    this.leftLegNode?.setLocalEulerAngles(stride * 34, 0, 0);
    this.rightLegNode?.setLocalEulerAngles(-stride * 34, 0, 0);
    this.leftKneeNode?.setLocalEulerAngles(-Math.max(stride, 0) * 38, 0, 0);
    this.rightKneeNode?.setLocalEulerAngles(Math.min(stride, 0) * 38, 0, 0);
    this.leftArmNode?.setLocalEulerAngles(-stride * 24, 0, -10);
    this.rightArmNode?.setLocalEulerAngles(stride * 24, 0, 10);
    this.leftArmEntity.setLocalEulerAngles(-stride * 24, 0, 0);
    this.rightArmEntity.setLocalEulerAngles(stride * 24, 0, 0);
  }

  public update(dt: number, playerX: number, playerZ: number, isRunning: boolean): void {
    if (!isRunning && document.hidden) return;
    if (!isRunning && this.state === 'TRACKING') this.idleTime += dt;
    // 1. Follow distance interpolation
    const distDiff = this.targetFollowDistance - this.followDistance;
    if (Math.abs(distDiff) > 0.02) {
      const closingSpeed = this.state === 'CLOSING' ? 9.5 : 4.0;
      this.followDistance += Math.sign(distDiff) * Math.min(Math.abs(distDiff), closingSpeed * dt);
      if (this.state === 'CLOSING' && this.followDistance <= GuardianController.CATCH_DISTANCE + 0.05) {
        this.state = 'CAUGHT';
      }
    } else {
      this.followDistance = this.targetFollowDistance;
      if (this.state === 'CLOSING') {
        this.state = 'CAUGHT';
      }
    }

    // Proximity tension ratio: 0.0 at far safety (4.5m) to 1.0 at intense danger (2.2m)
    const proximityRatio = this.domainFury
      ? 1.0
      : Math.max(0, Math.min(1.0, (4.5 - this.followDistance) / 2.3));

    // Inside Lakhey's Domain, Lakhey holds tight behind Tuku; otherwise recovers smoothly to default distance
    if (this.domainFury && isRunning && this.state === 'TRACKING') {
      this.targetFollowDistance = Math.min(this.targetFollowDistance, 2.35);
    } else if (isRunning && this.state === 'TRACKING' && Math.abs(this.targetFollowDistance - GuardianController.DEFAULT_FOLLOW_DISTANCE) > 0.05) {
      const recoverySpeed = this.targetFollowDistance < GuardianController.DEFAULT_FOLLOW_DISTANCE ? 0.33 : 0.22;
      const driftDir = Math.sign(GuardianController.DEFAULT_FOLLOW_DISTANCE - this.targetFollowDistance);
      this.targetFollowDistance += driftDir * Math.min(Math.abs(GuardianController.DEFAULT_FOLLOW_DISTANCE - this.targetFollowDistance), recoverySpeed * dt);
    }

    // Dynamic glowing eye flare intensity based on guardian proximity
    const flare = (0.25 + proximityRatio * 1.6) * (this.domainFury ? 1.45 : 1.0);
    if (this.eyeMat) {
      this.eyeMat.emissive.set(1.0 * flare, 0.25 * flare * 0.45, 0.02);
    }
    if (this.modelEyeMat) {
      this.modelEyeMat.emissive.set(0.35 + proximityRatio * 0.9 * (this.domainFury ? 1.35 : 1.0), 0.08 + proximityRatio * 0.25, 0.02);
    }

    // 2. Lateral follow with majestic inertia
    const dx = playerX - this.currentX;
    if (Math.abs(dx) > 0.01) {
      this.currentX += Math.sign(dx) * Math.min(Math.abs(dx), GuardianController.LATERAL_LAG_SPEED * dt);
    } else {
      this.currentX = playerX;
    }

    // 3. Stride and bobbing animation
    let verticalBob = 0;
    let armSwing = 0;
    let dynamicSurge = 0;
    // T060 crouched, swaying dance-run (research: wild, crouching, unpredictable movement).
    // Two sines at unrelated rates give a sway that never quite repeats.
    const swayPhase = this.runCycleTime * 0.5;
    const sway = isRunning && this.state === 'TRACKING'
      ? Math.sin(swayPhase) * 0.7 + Math.sin(swayPhase * 2.3 + 1.1) * 0.3 : 0;
    let hop = 0; // 0..1 height of the current hop
    if (this.hopTimer > 0 && this.state === 'TRACKING') {
      this.hopTimer = Math.max(0, this.hopTimer - dt);
      const elapsed = GuardianController.HOP_COUNT * GuardianController.HOP_DURATION - this.hopTimer;
      const index = Math.min(GuardianController.HOP_COUNT, Math.floor(elapsed / GuardianController.HOP_DURATION));
      hop = this.hopTimer > 0 ? Math.sin(((elapsed / GuardianController.HOP_DURATION) % 1) * Math.PI) : 0;
      if (index > this.lastHopIndex) { // landed a hop: heavy stomp
        this.lastHopIndex = index;
        this.onStompCb?.(0.7, this.currentX, this.currentZ);
      }
    }

    if (isRunning && this.state === 'TRACKING') {
      // Stride cadence quickens as Lakhey charges closer or rages in Lakhey Domain
      const cadenceSpeed = 10.5 + proximityRatio * 3.2 + (this.domainFury ? 2.6 : 0);
      this.runCycleTime += dt * cadenceSpeed;
      verticalBob = Math.abs(Math.sin(this.runCycleTime)) * 0.22; // Heavy majestic stride bob
      armSwing = Math.sin(this.runCycleTime) * 34; // Powerful arm swings

      // Dynamic forward charging surge on heavy drum downbeats (lunges ±0.36m)
      const surgePulse = Math.sin(this.runCycleTime * 2.0);
      dynamicSurge = surgePulse * 0.36;

      // Heavy footstep stomp audio & particle shockwave event on downward plant
      if (surgePulse < -0.85 && this.lastSurgePhase >= -0.85) {
        if (this.onStompCb) {
          const stompVol = Math.max(0.25, (4.5 - this.followDistance) / 3.5);
          this.onStompCb(stompVol, this.currentX, this.currentZ);
        }
      }
      // Provoked reaction stomp right at the start of chase when Tuku leaps
      if (!this.introStompTriggered && this.runCycleTime >= 0.18) {
        this.introStompTriggered = true;
        if (this.onStompCb) {
          this.onStompCb(0.85, this.currentX, this.currentZ);
        }
      }
      this.lastSurgePhase = surgePulse;
    } else if (this.state === 'CLOSING' || this.state === 'CAUGHT') {
      // Nonviolent challenge conclusion: gentle raising of guardian arms
      if (this.catchAnimProgress < 1.0) {
        this.catchAnimProgress = Math.min(1.0, this.catchAnimProgress + dt * 2.5);
      }
      armSwing = -this.catchAnimProgress * 35; // Arms raise gently forward
      verticalBob = (1 - this.catchAnimProgress) * 0.05;
      dynamicSurge = 0;
    }

    // S-2: Visual-only near-camera avoidance so Lakhey's mask does not obstruct the road or controls.
    // Gameplay followDistance and guardian meter remain completely unchanged.
    let visualYDrop = 0;
    let visualOpacity = 1.0;

    // C-03: Ease visualYDrop to 0 and opacity to 1 while hopping, and back afterwards
    const targetHopVis = (this.hopTimer > 0 && this.state === 'TRACKING') ? 1.0 : 0.0;
    const hopVisRate = targetHopVis > 0.5 ? 12.0 : 5.0;
    this.hopVisibility += (targetHopVis - this.hopVisibility) * (1.0 - Math.exp(-hopVisRate * dt));

    if (this.state === 'CLOSING' || this.state === 'CAUGHT' || !isRunning || this.domainFury) {
      visualYDrop = 0;
      visualOpacity = 1.0;
    } else {
      // Keep Lakhey visibly framing the trailing chase even at safe follow distance (4.2m),
      // while ramping up opacity & posture cleanly as he surges close.
      const dangerRatio = Math.max(0, Math.min(1.0, (3.8 - this.followDistance) / 1.4));
      const baseDrop = (1.0 - dangerRatio) * 0.22;
      visualYDrop = baseDrop * (1.0 - this.hopVisibility);
      const baseOpacity = 0.72 + 0.28 * dangerRatio;
      visualOpacity = baseOpacity + (1.0 - baseOpacity) * this.hopVisibility;
    }

    // T063 C-01: when close he sinks into a lower reaching crouch (visual only) so the chase camera
    // still shows Tuku's head and shoulders above the mane; his beat surge is damped for the same reason.
    const closeFactor = Math.max(0, Math.min(1.0, (3.4 - this.followDistance) / 2.2));
    const closeTracking = isRunning && this.state === 'TRACKING' ? closeFactor : 0;

    // T060: crouched sway + three-hop height and surge damping
    this.currentY = 0.9 + verticalBob * (1.0 - hop) - visualYDrop - (isRunning && this.state === 'TRACKING' ? 0.05 : 0) + hop * 0.3 - 0.3 * closeTracking;
    if (!isRunning && this.state === 'TRACKING') {
      const phase = this.idleTime * Math.PI * 2 / 3.2;
      const motion = this.idleMotion.matches ? 0.2 : 1;
      this.currentY += (1 - Math.cos(phase * 2)) * 0.045 * motion;
      this.currentX = playerX + Math.sin(phase) * 0.18 * motion;
    }
    this.currentZ = playerZ + this.followDistance - dynamicSurge * (1.0 - hop) * (1.0 - 0.6 * closeTracking);

    // C-01: Lakhey small visual-only sideways & forward framing bias when far so his crown/mask remain visible in chase cam
    const dangerRatioVis = Math.max(0, Math.min(1.0, (4.2 - this.followDistance) / 1.8));
    const visualForwardBias = (isRunning && this.state === 'TRACKING') ? (1.0 - dangerRatioVis) * 0.55 : 0;
    const visualCenterOffset = (this.state === 'TRACKING' && isRunning) ? -this.currentX * 0.12 * closeFactor : 0;

    // Apply positions (the sway shifts him a little sideways without changing his lane-follow target)
    this.entity.setPosition(
      this.currentX + sway * 0.12 * (1.0 - 0.3 * closeFactor) + visualCenterOffset,
      this.currentY,
      this.currentZ - visualForwardBias
    );
    this.setVisualOpacity(visualOpacity);

    // Apply arm rotations to fallback boxes
    this.leftArmEntity.setEulerAngles(armSwing, 0, 0);
    this.rightArmEntity.setEulerAngles(-armSwing, 0, 0);

    // 4. Procedural Joint Articulation for Lakhey 3D Mesh
    if (this.modelRoot) {
      if (isRunning && this.state === 'TRACKING') {
        const legPhase = this.runCycleTime;
        const reachFactor = Math.max(0, Math.min(1.0, (3.5 - this.followDistance) / 1.6));

        // Forward charge lean pitches forward aggressively when close (5.0° -> 16.5°)
        const pitchX = 5.0 + reachFactor * 11.5;
        // Rhythmic lateral roll into each heavy ground strike (±4.2°), plus the dance sway
        const rollZ = Math.sin(legPhase) * 4.2 + sway * 7.0;
        this.modelRoot.setLocalEulerAngles(pitchX * (1.0 - hop), sway * (10.0 * (1.0 - 0.35 * closeFactor)), rollZ * (1.0 - hop));

        // A. Heavy festival stride from a crouch: legs swing from hip with knee recovery flexion.
        // During a hop both knees tuck.
        const legSwing = Math.sin(legPhase) * 28.0 * (1.0 - hop);
        this.leftLegNode?.setLocalEulerAngles(legSwing + 8.0 + hop * 22.0, 0, 0);
        this.rightLegNode?.setLocalEulerAngles(-legSwing + 8.0 + hop * 22.0, 0, 0);

        // Knee recovery flexion: bend knee backward when swinging forward, lock firm on ground plant
        const leftRecovery = Math.max(0, Math.sin(legPhase));
        const leftKneeAngle = -Math.pow(leftRecovery, 0.8) * 52.0 * (1.0 - hop) - 14.0 - hop * 46.0;
        this.leftKneeNode?.setLocalEulerAngles(leftKneeAngle, 0, 0);

        const rightRecovery = Math.max(0, -Math.sin(legPhase));
        const rightKneeAngle = -Math.pow(rightRecovery, 0.8) * 52.0 * (1.0 - hop) - 14.0 - hop * 46.0;
        this.rightKneeNode?.setLocalEulerAngles(rightKneeAngle, 0, 0);

        // B. Left Arm: Powerful bent-elbow athletic drive with reach surge
        // During a hop both arms fling up and out, spreading the striped arm cloth like wings.
        // C-06: Outward roll/flare on backswing prevents the rigid striped cloth from intersecting the robe.
        const leftBackswing = Math.max(0, Math.sin(legPhase));
        const leftFlare = leftBackswing * 10.0;
        const leftShoulderPitch = (-legSwing * 0.95 + 24.0 + reachFactor * 32.0) * (1.0 - hop) + 135.0 * hop;
        const leftShoulderRoll = (-14.0 - leftFlare + reachFactor * 6.0) * (1.0 - hop) - 40.0 * hop;
        this.leftArmNode?.setLocalEulerAngles(leftShoulderPitch, 0, leftShoulderRoll);

        const leftElbowAngle = (58.0 + Math.sin(legPhase) * 20.0 + reachFactor * 18.0) * (1.0 - hop) + 20.0 * hop;
        this.leftElbowNode?.setLocalEulerAngles(leftElbowAngle, 0, 0);

        // C. Right Arm: Holds Chāmara (fly-whisk) aloft in authoritative ceremonial flourish
        // C-06: Outward roll/flare on backswing prevents the rigid striped cloth from intersecting the robe.
        const rightBackswing = Math.max(0, -Math.sin(legPhase));
        const rightFlare = rightBackswing * 10.0;
        const rightShoulderPitch = (legSwing * 0.6 + 22.0 + reachFactor * 16.0) * (1.0 - hop) + 135.0 * hop;
        const rightShoulderRoll = (16.0 + rightFlare - reachFactor * 6.0) * (1.0 - hop) + 40.0 * hop;
        this.rightArmNode?.setLocalEulerAngles(rightShoulderPitch, 0, rightShoulderRoll);

        const rightElbowAngle = (66.0 + Math.cos(legPhase) * 16.0) * (1.0 - hop) + 20.0 * hop;
        this.rightElbowNode?.setLocalEulerAngles(rightElbowAngle, 0, 0);

        // Chamara fluid trailing wave arcs
        const chamaraWave = Math.sin(legPhase * 1.1);
        const chamaraSway = Math.cos(legPhase * 1.1);
        this.chamaraNode?.setLocalEulerAngles(-18.0 + chamaraWave * 16.0, chamaraSway * 14.0, chamaraWave * 10.0);

        // D. Cascading mane secondary inertia: lags the head swings and flies up on each hop
        const maneWobble = Math.sin(legPhase * 1.5 - 0.4) * 8.0 - hop * 18.0;
        const swayLag = Math.sin(swayPhase - 0.5) * 0.7 + Math.sin((swayPhase - 0.5) * 2.3 + 1.1) * 0.3;
        this.maneNode?.setLocalEulerAngles(maneWobble, -swayLag * 12.0, -swayLag * 9.0);

        // E. Head nod synchronized with drum cadence, swinging side to side with the sway
        const headNod = 3.0 + Math.sin(legPhase * 2.0) * 4.5 + reachFactor * 4.5 - hop * 10.0;
        this.headNode?.setLocalEulerAngles(headNod, -sway * 16.0, sway * 6.0);

        // F. Pelvic / torso counter-twist
        const torsoTwist = Math.sin(legPhase) * 4.2 - sway * 4.0;
        this.torsoNode?.setLocalEulerAngles(0, torsoTwist, 0);

      } else if (this.state === 'CLOSING' || this.state === 'CAUGHT') {
        const progress = this.catchAnimProgress;
        this.modelRoot.setLocalEulerAngles(-5.0 * progress, 0, 0);

        // Friendly, nonviolent challenge conclusion: gentle guardian tag
        const catchPitch = progress * 42.0;
        this.leftArmNode?.setLocalEulerAngles(catchPitch, 0, -12);
        this.leftElbowNode?.setLocalEulerAngles(45.0 * progress, 0, 0);

        this.rightArmNode?.setLocalEulerAngles(catchPitch, 0, 12);
        this.rightElbowNode?.setLocalEulerAngles(52.0 * progress, 0, 0);

        // Chamara sweeps across in ceremonial salute
        this.chamaraNode?.setLocalEulerAngles(-35.0 * progress, -20.0 * progress, 0);

        // Legs settle to a stable, dignified standing halt with slight knee absorption
        this.leftLegNode?.setLocalEulerAngles(0, 0, 0);
        this.rightLegNode?.setLocalEulerAngles(0, 0, 0);
        this.leftKneeNode?.setLocalEulerAngles(-12.0 * progress, 0, 0);
        this.rightKneeNode?.setLocalEulerAngles(-12.0 * progress, 0, 0);

        this.maneNode?.setLocalEulerAngles(0, 0, 0);
        this.headNode?.setLocalEulerAngles(4.0 * progress, 0, 0);
        this.torsoNode?.setLocalEulerAngles(0, 0, 0);

      } else {
        // Fictional, non-ritual play: weight shifts, knee bounce, free-hand beckon.
        // The existing carried prop stays still; no ceremonial movement is authored here.
        const motion = this.idleMotion.matches ? 0.2 : 1;
        const phase = this.idleTime * Math.PI * 2 / 3.2;
        const sway = Math.sin(phase) * motion;
        const call = Math.max(0, Math.sin(phase));
        this.modelRoot.setLocalEulerAngles(2.0, 0, sway * 7);
        this.leftArmNode?.setLocalEulerAngles(28 + call * 28 * motion, 0, -24);
        this.leftElbowNode?.setLocalEulerAngles(54 + Math.sin(phase * 4) * call * 28 * motion, 0, 0);
        this.rightArmNode?.setLocalEulerAngles(12, 0, 12);
        this.rightElbowNode?.setLocalEulerAngles(20, 0, 0);
        this.chamaraNode?.setLocalEulerAngles(0, 0, 0);
        this.leftLegNode?.setLocalEulerAngles(4 + sway * 10, 0, -3);
        this.rightLegNode?.setLocalEulerAngles(-4 - sway * 10, 0, 3);
        this.leftKneeNode?.setLocalEulerAngles(-8 - call * 16 * motion, 0, 0);
        this.rightKneeNode?.setLocalEulerAngles(-8 - Math.max(0, -Math.sin(phase)) * 16 * motion, 0, 0);
        this.maneNode?.setLocalEulerAngles(Math.sin(phase * 3) * 10 * motion, 0, sway * 8);
        this.headNode?.setLocalEulerAngles(4 + Math.sin(phase * 2) * 6 * motion, -4 - sway * 10, 0);
        this.torsoNode?.setLocalEulerAngles(0, sway * 8, 0);
      }
    }

    // Apply ground shadow
    this.shadowEntity.setPosition(this.currentX, 0.01, this.currentZ);
  }

  /**
   * Dramatic Friendly Guardian Scoop & Hoist Choreography
   * Progress runs from 0.0 to 1.0 during the caught cinematic sequence.
   * Lakhey sweeps in right behind Tuku, scoops him aloft with protective arms,
   * performs a celebratory festival turn, and holds him proudly.
   */
  public updateCaught(dt: number, progress: number, playerX: number, playerZ: number, fromSeated = false): void {
    this.state = 'CAUGHT';
    this.setVisualOpacity(1.0); // review F-04: never stay faded during the catch
    this.catchAnimProgress = progress;

    // 1. Lateral smooth alignment to player lane (C-04: dt-independent exponential decay)
    const dx = playerX - this.currentX;
    this.currentX += dx * (1.0 - Math.exp(-10.0 * dt));

    // 2. Proximity: glide right up to Tuku to scoop under him (Z offset 0.38m)
    const targetZ = playerZ + 0.38;
    this.currentZ += (targetZ - this.currentZ) * (1.0 - Math.exp(-8.0 * dt));
    this.followDistance = this.currentZ - playerZ;

    // 3. Stature & Height based on sequence phase
    // Phase 1 (0.0 -> 0.35): Reaching/scooping down slightly
    // Phase 2 (0.35 -> 0.75): Hoisting high aloft with proud chest
    // Phase 3 (0.75 -> 1.0): Settle into stable dignified stance
    let verticalLift = 0;
    if (progress < 0.35) {
      const p1 = progress / 0.35;
      verticalLift = -(fromSeated ? 0.24 : 0.06) * Math.sin(p1 * Math.PI);
    } else if (progress < 0.75) {
      const p2 = (progress - 0.35) / 0.40;
      verticalLift = 0.16 * Math.sin(p2 * Math.PI); // majestic lift surge
    } else {
      verticalLift = 0.08;
    }
    this.currentY = 0.95 + verticalLift;

    // Glowing eyes with golden festival flare
    if (this.eyeMat) {
      this.eyeMat.emissive.set(2.2, 1.1, 0.08);
    }
    if (this.modelEyeMat) {
      this.modelEyeMat.emissive.set(1.2, 0.55, 0.06);
    }

    this.applyCaughtPose(progress, fromSeated ? Math.max(0, -verticalLift) * 70 : 0);

    // Apply entity position
    this.entity.setPosition(this.currentX, this.currentY, this.currentZ);
    this.shadowEntity.setPosition(this.currentX, 0.01, this.currentZ);

    // Update fallback boxes
    this.leftArmEntity.setLocalEulerAngles(-60, 0, 0);
    this.rightArmEntity.setLocalEulerAngles(-60, 0, 0);
  }

  private applyCaughtPose(progress: number, forwardBend = 0): void {
    if (this.modelRoot) {
      if (progress < 0.35) {
        // Phase 1: The Gentle Scoop
        const p1 = progress / 0.35;
        const easeP1 = p1 * p1 * (3.0 - 2.0 * p1);

        // Body pitches forward slightly to reach under runner
        this.modelRoot.setLocalEulerAngles(6.0 * (1.0 - easeP1) - 4.0 * easeP1 + forwardBend, 0, 0);

        // Left arm wraps under Tuku's chest
        this.leftArmNode?.setLocalEulerAngles(58.0 * easeP1, 14.0 * easeP1, -10.0);
        this.leftElbowNode?.setLocalEulerAngles(48.0 * easeP1, 0, 0);

        // Right arm scoops under Tuku's legs/waist
        this.rightArmNode?.setLocalEulerAngles(64.0 * easeP1, -14.0 * easeP1, 10.0);
        this.rightElbowNode?.setLocalEulerAngles(54.0 * easeP1, 0, 0);

        this.chamaraNode?.setLocalEulerAngles(-28.0 * easeP1, 0, 0);
        this.leftKneeNode?.setLocalEulerAngles(-18.0 * easeP1, 0, 0);
        this.rightKneeNode?.setLocalEulerAngles(-18.0 * easeP1, 0, 0);
        this.leftLegNode?.setLocalEulerAngles(0, 0, 0);
        this.rightLegNode?.setLocalEulerAngles(0, 0, 0);
        this.maneNode?.setLocalEulerAngles(0, 0, 0);
        this.headNode?.setLocalEulerAngles(6.0 * easeP1, 0, 0);
      } else if (progress < 0.75) {
        // Phase 2: Majestic Hoist & Joyous Festival Twirl
        const p2 = (progress - 0.35) / 0.40;
        const twirlAngle = Math.sin(p2 * Math.PI * 2.0) * 16.0;
        const hoistLift = Math.sin(p2 * Math.PI) * 12.0;

        // Torso rolls into celebratory dance pivot
        this.modelRoot.setLocalEulerAngles(-4.0, twirlAngle, 0);

        // Arms hold Tuku securely hoisted high at chest/shoulder level
        this.leftArmNode?.setLocalEulerAngles(72.0 + hoistLift, 10.0, -8.0);
        this.leftElbowNode?.setLocalEulerAngles(62.0, 0, 0);

        this.rightArmNode?.setLocalEulerAngles(78.0 + hoistLift, -10.0, 8.0);
        this.rightElbowNode?.setLocalEulerAngles(68.0, 0, 0);

        // Chamara (fly-whisk) waves grandly overhead in celebratory salute!
        this.chamaraNode?.setLocalEulerAngles(-52.0 + Math.sin(progress * 16.0) * 18.0, 0, 0);

        // Mane flows with momentum
        this.maneNode?.setLocalEulerAngles(Math.sin(progress * 12.0) * 12.0, 0, 0);
        this.headNode?.setLocalEulerAngles(6.0 + Math.sin(progress * 8.0) * 4.0, 0, 0);

        this.leftKneeNode?.setLocalEulerAngles(-10.0, 0, 0);
        this.rightKneeNode?.setLocalEulerAngles(-10.0, 0, 0);
        this.leftLegNode?.setLocalEulerAngles(0, 0, 0);
        this.rightLegNode?.setLocalEulerAngles(0, 0, 0);
      } else {
        // Phase 3: Grand Festival Guardian Tableau
        this.modelRoot.setLocalEulerAngles(-2.0, 0, 0);

        this.leftArmNode?.setLocalEulerAngles(70.0, 8.0, -8.0);
        this.leftElbowNode?.setLocalEulerAngles(58.0, 0, 0);

        this.rightArmNode?.setLocalEulerAngles(76.0, -8.0, 8.0);
        this.rightElbowNode?.setLocalEulerAngles(64.0, 0, 0);

        this.chamaraNode?.setLocalEulerAngles(-42.0, 0, 0);
        this.maneNode?.setLocalEulerAngles(0, 0, 0);
        this.headNode?.setLocalEulerAngles(4.0, 0, 0);

        this.leftKneeNode?.setLocalEulerAngles(-8.0, 0, 0);
        this.rightKneeNode?.setLocalEulerAngles(-8.0, 0, 0);
        this.leftLegNode?.setLocalEulerAngles(0, 0, 0);
        this.rightLegNode?.setLocalEulerAngles(0, 0, 0);
      }
    }
  }

  public hideForSpectate(): void {
    this.entity.setPosition(0, -500, this.currentZ);
    this.shadowEntity.setPosition(0, -500, this.currentZ);
  }

  public reset(playerZ = 0): void {
    this.currentX = 0;
    this.currentY = 0.9;
    this.currentZ = playerZ + 4.2;
    this.followDistance = 4.2;
    this.targetFollowDistance = GuardianController.DEFAULT_FOLLOW_DISTANCE;
    this.state = 'TRACKING';
    this.runCycleTime = 0;
    this.idleTime = 0;
    this.catchAnimProgress = 0;
    this.lastSurgePhase = 0;
    this.introStompTriggered = false;
    this.hopTimer = 0;
    this.hopVisibility = 0;
    this.lastHopIndex = 0;
    this.domainFury = false;
    this.entity.setLocalScale(1.0, 1.0, 1.0);

    this.entity.setPosition(0, 0.9, this.currentZ);
    this.entity.setEulerAngles(0, 0, 0);
    this.leftArmEntity.setEulerAngles(0, 0, 0);
    this.rightArmEntity.setEulerAngles(0, 0, 0);
    if (this.modelRoot) {
      this.modelRoot.setLocalEulerAngles(2.0, 0, 0);
      this.leftArmNode?.setLocalEulerAngles(-32.0, 0, -22.0);
      this.leftElbowNode?.setLocalEulerAngles(-48.0, 0, 0);
      this.rightArmNode?.setLocalEulerAngles(-36.0, 0, 24.0);
      this.rightElbowNode?.setLocalEulerAngles(-72.0, 0, 0);
      this.chamaraNode?.setLocalEulerAngles(32.0, 0, 0);
      this.leftLegNode?.setLocalEulerAngles(4.0, 0, -3.0);
      this.rightLegNode?.setLocalEulerAngles(-4.0, 0, 3.0);
      this.leftKneeNode?.setLocalEulerAngles(8.0, 0, 0);
      this.rightKneeNode?.setLocalEulerAngles(8.0, 0, 0);
      this.maneNode?.setLocalEulerAngles(0, 0, 0);
      this.headNode?.setLocalEulerAngles(4.0, -4.0, 0);
      this.torsoNode?.setLocalEulerAngles(0, 0, 0);
    }
    this.shadowEntity.setPosition(0, 0.01, this.currentZ);
    // QA-03: let setVisualOpacity see the faded value so the materials really return to opaque
    this.setVisualOpacity(1.0);
  }

  private setVisualOpacity(opacity: number, force = false): void {
    if (!force && Math.abs(this.currentOpacity - opacity) < 0.01) return;
    this.currentOpacity = opacity;

    const blendType = opacity < 0.98 ? BLEND_NORMAL : BLEND_NONE; // QA-08: 0 is BLEND_SUBTRACTIVE, not opaque
    for (const mat of this.fallbackMaterials) {
      mat.blendType = blendType;
      mat.opacity = opacity;
      mat.update();
    }
    for (const mat of this.modelMaterials) {
      mat.blendType = blendType;
      mat.opacity = opacity;
      mat.update();
    }
    // QA-09: dynamic batches draw *clones* of these materials (PlayCanvas BatchManager clones per
    // dynamic batch), so the fade above never reached the screen. Update the clones of Lakhey's group.
    // BatchManager has no public batch accessor; _batchList is read defensively.
    const batches = (this.app.batcher as unknown as { _batchList?: { batchGroupId: number; meshInstance: MeshInstance | null }[] } | null)?._batchList; // R3-01 guard
    if (this.batchGroupId !== undefined && batches) {
      for (const batch of batches) {
        if (batch.batchGroupId !== this.batchGroupId || !batch.meshInstance) continue;
        const mat = batch.meshInstance.material as StandardMaterial;
        mat.blendType = blendType;
        mat.opacity = opacity;
        mat.update();
      }
    }
    if (this.shadowMat) {
      this.shadowMat.opacity = 0.6 * opacity;
      this.shadowMat.update();
    }
  }

  public getOpacity(): number {
    return this.currentOpacity;
  }

  public getEntity(): Entity {
    return this.entity;
  }

  public getFollowDistance(): number {
    return this.followDistance;
  }

  public getTargetFollowDistance(): number {
    return this.targetFollowDistance;
  }

  public getGuardianState(): GuardianState {
    return this.state;
  }

  public getX(): number {
    return this.currentX;
  }

  public getZ(): number {
    return this.currentZ;
  }
}
