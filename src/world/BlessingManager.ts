import {
  Application,
  Color,
  Entity,
  StandardMaterial,
  Vec3,
} from 'playcanvas';
import { BlessingType, LaneIndex } from '../types';
import { RoadView } from './RoadView';
import { ActiveObstacle } from './ObstacleManager';
import { isInChargeStampede, isLaneClearForSpan, isStationaryVaultHurdle, pickSafeLaneForSpan } from './PickupPlacement';
import type { RunwayRathFootprint } from './RunwayRathManager';
import { ANIME_LOOK, applyToon } from '../fx/AnimeLook';
import { BLESSING_TUNING } from '../game/BlessingTuning';

export interface ActiveBlessing {
  id: number;
  type: BlessingType;
  lane: LaneIndex;
  x: number;
  y: number;
  z: number;
  baseY: number;
  entity: Entity;
  shadowEntity: Entity;
  rotator: Entity;
  auraNode?: Entity;
  active: boolean;
  isCollected: boolean;
  spinYaw: number;
  bobPhase: number;
}

export interface BlessingUpdateResult {
  collectedShield: boolean;
  collectedOffering: boolean;
  collectedPosition?: Vec3;
}

/**
 * BlessingManager — Manages in-run food power-ups (everyday-food framing pending cultural review):
 * 1. Sel Roti: Ring-shaped rice bread giving a one-hit shield protection.
 * 2. Samay Baji: Ceremonial brass platter offering of beaten rice and delicacies that distracts Lakhey.
 */
export class BlessingManager {
  private app: Application;
  private rootEntity: Entity;

  // Pre-allocated object pool: 2 Sel Roti shields + 2 Samay Baji offerings
  private pool: ActiveBlessing[] = [];
  private activeBlessings: ActiveBlessing[] = [];

  // Config & Spawning Parameters
  public static readonly COLLECTION_RADIUS = 0.65; // Contact collection distance in meters
  private nextSpawnZ = -BLESSING_TUNING.firstSlotDistance;

  // PRNG
  private currentPrngState = 108;

  constructor(app: Application) {
    this.app = app;
    this.rootEntity = new Entity('BlessingsRoot');
    this.app.root.addChild(this.rootEntity);

    this.createBlessingPool();
  }

  private createBlessingPool(): void {
    // 1. Shared Materials
    // Sel Roti Golden Rice Bread Material
    const selRotiMat = new StandardMaterial();
    selRotiMat.diffuse = new Color(0.96, 0.68, 0.18); // Golden fried amber crust
    selRotiMat.emissive = new Color(0.75, 0.48, 0.10);
    selRotiMat.useMetalness = true;
    selRotiMat.metalness = 0.45;
    selRotiMat.gloss = 0.85;
    selRotiMat.update();

    // Dark sesame/inner center hole cutout
    const holeMat = new StandardMaterial();
    holeMat.diffuse = new Color(0.12, 0.08, 0.04);
    holeMat.update();

    // Sel Roti Golden Aura Glow
    const auraMat = new StandardMaterial();
    auraMat.diffuse = new Color(1.0, 0.88, 0.35);
    auraMat.emissive = new Color(0.95, 0.70, 0.15);
    auraMat.opacity = 0.45;
    auraMat.blendType = 2; // pc.BLEND_NORMAL
    auraMat.cull = 0; // Double-sided
    auraMat.update();

    // Samay Baji Ceremonial Brass Thali Platter Material
    const thaliMat = new StandardMaterial();
    thaliMat.diffuse = new Color(0.88, 0.74, 0.30); // Ashtadhatu polished brass
    thaliMat.useMetalness = true;
    thaliMat.metalness = 0.88;
    thaliMat.gloss = 0.90;
    thaliMat.update();

    // Chiura (Sacred Beaten Rice) Material
    const riceMat = new StandardMaterial();
    riceMat.diffuse = new Color(0.96, 0.94, 0.88);
    riceMat.gloss = 0.25;
    riceMat.update();

    // Festive Spiced Delicacy Material (Bhatmas / Roasted Black Soybeans & Chhwela)
    const delicacyMat = new StandardMaterial();
    delicacyMat.diffuse = new Color(0.65, 0.18, 0.10);
    delicacyMat.gloss = 0.35;
    delicacyMat.update();

    // Ground Drop Shadow Material
    const shadowMat = new StandardMaterial();
    shadowMat.diffuse = new Color(0.04, 0.03, 0.02);
    shadowMat.opacity = 0.50;
    shadowMat.blendType = 2; // pc.BLEND_NORMAL
    shadowMat.update();

    if (ANIME_LOOK) {
      applyToon(selRotiMat);
      applyToon(holeMat);
      applyToon(thaliMat);
      applyToon(riceMat);
      applyToon(delicacyMat);
    }

    // Pre-allocate 2 Sel Roti entities
    for (let i = 0; i < 2; i++) {
      const e = new Entity(`SelRotiBlessing_${i}`);
      const rotator = new Entity('SelRotiRotator');

      // Outer golden bread ring
      const ring = new Entity('SelRotiRing');
      ring.addComponent('render', { type: 'cylinder', material: selRotiMat });
      ring.setLocalScale(0.72, 0.12, 0.72);
      ring.setLocalEulerAngles(90, 0, 0); // Face camera upright
      rotator.addChild(ring);

      // Inner hollow cutout
      const cutout = new Entity('SelRotiCutout');
      cutout.addComponent('render', { type: 'cylinder', material: holeMat });
      cutout.setLocalScale(0.28, 0.14, 0.28);
      cutout.setLocalEulerAngles(90, 0, 0);
      rotator.addChild(cutout);

      // Shimmering Golden Aura Ring
      const aura = new Entity('SelRotiAura');
      aura.addComponent('render', { type: 'cylinder', material: auraMat });
      aura.setLocalScale(0.96, 0.02, 0.96);
      aura.setLocalEulerAngles(90, 0, 0);
      rotator.addChild(aura);

      e.addChild(rotator);
      e.enabled = false;
      this.rootEntity.addChild(e);

      // Ground shadow
      const shadowEntity = new Entity(`SelRotiShadow_${i}`);
      shadowEntity.addComponent('render', { type: 'plane', material: shadowMat });
      shadowEntity.setLocalScale(0.68, 1.0, 0.68);
      shadowEntity.setPosition(0, 0.015, 0);
      shadowEntity.enabled = false;
      this.rootEntity.addChild(shadowEntity);

      this.pool.push({
        id: i,
        type: 'SEL_ROTI_SHIELD',
        lane: 0,
        x: 0,
        y: 0.75,
        z: 0,
        baseY: 0.75,
        entity: e,
        shadowEntity,
        rotator,
        auraNode: aura,
        active: false,
        isCollected: false,
        spinYaw: (i * 45) % 360,
        bobPhase: i * 0.7,
      });
    }

    // Pre-allocate 2 Samay Baji offering entities
    for (let i = 0; i < 2; i++) {
      const e = new Entity(`SamayBajiOffering_${i}`);
      const rotator = new Entity('SamayBajiRotator');

      // Ceremonial Brass Thali Platter
      const plate = new Entity('ThaliPlatter');
      plate.addComponent('render', { type: 'cylinder', material: thaliMat });
      plate.setLocalScale(0.78, 0.08, 0.78);
      rotator.addChild(plate);

      // Mound of Sacred Beaten Rice (Chiura)
      const rice = new Entity('ChiuraMound');
      rice.addComponent('render', { type: 'cylinder', material: riceMat });
      rice.setLocalScale(0.48, 0.08, 0.48);
      rice.setLocalPosition(0, 0.06, 0);
      rotator.addChild(rice);

      // Roasted Soybeans & Delicacy Cluster
      const delicacies = new Entity('DelicacyCluster');
      delicacies.addComponent('render', { type: 'box', material: delicacyMat });
      delicacies.setLocalScale(0.24, 0.10, 0.24);
      delicacies.setLocalPosition(0.12, 0.08, 0.08);
      rotator.addChild(delicacies);

      e.addChild(rotator);
      e.enabled = false;
      this.rootEntity.addChild(e);

      // Ground shadow
      const shadowEntity = new Entity(`SamayBajiShadow_${i}`);
      shadowEntity.addComponent('render', { type: 'plane', material: shadowMat });
      shadowEntity.setLocalScale(0.72, 1.0, 0.72);
      shadowEntity.setPosition(0, 0.015, 0);
      shadowEntity.enabled = false;
      this.rootEntity.addChild(shadowEntity);

      this.pool.push({
        id: 2 + i,
        type: 'SAMAY_BAJI_OFFERING',
        lane: 0,
        x: 0,
        y: 0.65,
        z: 0,
        baseY: 0.65,
        entity: e,
        shadowEntity,
        rotator,
        active: false,
        isCollected: false,
        spinYaw: (i * 60) % 360,
        bobPhase: (i + 1) * 0.8,
      });
    }
  }

  // Mulberry32 deterministic PRNG
  private random(): number {
    let t = (this.currentPrngState += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  public reset(seed = 108, startDistance = 0): void {
    this.currentPrngState = seed;
    for (const item of this.pool) {
      item.active = false;
      item.isCollected = false;
      item.entity.enabled = false;
      item.shadowEntity.enabled = false;
    }
    this.activeBlessings = [];
    const { firstSlotDistance, slotSpacing } = BLESSING_TUNING;
    const skippedSlots = Math.max(0, Math.ceil((startDistance - firstSlotDistance) / slotSpacing));
    this.nextSpawnZ = -(firstSlotDistance + skippedSlots * slotSpacing);
  }

  public update(
    dt: number,
    playerX: number,
    playerY: number,
    playerZ: number,
    activeObstacles: ActiveObstacle[] = [],
    rathFootprint: RunwayRathFootprint | null = null,
    bridgeFootprint: { startZ: number; endZ: number; bridgeLane: LaneIndex } | null = null,
    riverZ: number | null = null
  ): BlessingUpdateResult {
    let collectedShield = false;
    let collectedOffering = false;
    let collectedPosition: Vec3 | undefined;

    // 1. Recycle passing blessings & update animations & contact checks
    const recycleThreshold = playerZ + 8.0;
    for (let i = this.activeBlessings.length - 1; i >= 0; i--) {
      const blessing = this.activeBlessings[i];
      const blockedByRath =
        rathFootprint !== null &&
        rathFootprint.blockedLanes.includes(blessing.lane) &&
        blessing.z >= rathFootprint.minZ &&
        blessing.z <= rathFootprint.maxZ;
      const offSingleBridge =
        bridgeFootprint !== null &&
        blessing.z <= bridgeFootprint.startZ + 2.0 &&
        blessing.z >= bridgeFootprint.endZ - 2.0 &&
        blessing.lane !== bridgeFootprint.bridgeLane;

      if (
        blessing.z > recycleThreshold ||
        blessing.isCollected ||
        blockedByRath ||
        offSingleBridge ||
        (blessing.baseY < 1.2 && blessing.z < playerZ - 1.0 && isInChargeStampede(blessing.lane, blessing.z, activeObstacles))
      ) {
        blessing.active = false;
        blessing.entity.enabled = false;
        blessing.shadowEntity.enabled = false;
        this.activeBlessings.splice(i, 1);
        continue;
      }

      // Smooth continuous yaw spin
      blessing.spinYaw = (blessing.spinYaw + 150 * dt) % 360;

      // Gentle vertical hover bobbing
      blessing.bobPhase += dt * 3.2;
      blessing.y = blessing.baseY + Math.sin(blessing.bobPhase) * 0.08;

      // Update mesh transforms
      blessing.entity.setPosition(blessing.x, blessing.y, blessing.z);
      blessing.rotator.setLocalEulerAngles(0, blessing.spinYaw, 0);

      // Soft ground drop shadow projection
      blessing.shadowEntity.setPosition(blessing.x, 0.015, blessing.z);
      const altitude = Math.max(0, blessing.y - blessing.baseY);
      const shadowScale = Math.max(0.35, 0.70 - altitude * 0.15);
      blessing.shadowEntity.setLocalScale(shadowScale, 1.0, shadowScale);
      blessing.shadowEntity.enabled = true;

      // Collection Contact Detection
      const dx = playerX - blessing.x;
      const dy = (playerY + 0.5) - blessing.y; // Aim for chest height
      const dz = playerZ - blessing.z;
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

      const isWithinLane = Math.abs(dx) <= 0.65;
      const isInContactRange = isWithinLane && Math.abs(dz) <= 0.60 && Math.abs(dy) <= 1.25;

      if (dist < BlessingManager.COLLECTION_RADIUS || isInContactRange) {
        blessing.isCollected = true;
        blessing.active = false;
        blessing.entity.enabled = false;
        blessing.shadowEntity.enabled = false;

        collectedPosition = new Vec3(blessing.x, blessing.y, blessing.z);
        if (blessing.type === 'SEL_ROTI_SHIELD') {
          collectedShield = true;
        } else if (blessing.type === 'SAMAY_BAJI_OFFERING') {
          collectedOffering = true;
        }

        this.activeBlessings.splice(i, 1);
        continue;
      }
    }

    // 2. Spawn upcoming blessings ahead of runner
    const spawnLookaheadDistance = 65.0;
    while (this.nextSpawnZ > playerZ - spawnLookaheadDistance) {
      this.spawnNextBlessing(this.nextSpawnZ, activeObstacles, rathFootprint, bridgeFootprint, riverZ);
      this.nextSpawnZ -= BLESSING_TUNING.slotSpacing;
    }

    return {
      collectedShield,
      collectedOffering,
      collectedPosition,
    };
  }

  private spawnNextBlessing(
    z: number,
    activeObstacles: ActiveObstacle[],
    rathFootprint: RunwayRathFootprint | null = null,
    bridgeFootprint: { startZ: number; endZ: number; bridgeLane: LaneIndex } | null = null,
    riverZ: number | null = null
  ): void {
    const roll = this.random();
    const isSelRoti = roll > BLESSING_TUNING.offeringChance;
    const type: BlessingType = isSelRoti ? 'SEL_ROTI_SHIELD' : 'SAMAY_BAJI_OFFERING';
    const groundY = isSelRoti ? 0.75 : 0.65;
    const empty = roll >= BLESSING_TUNING.offeringChance + BLESSING_TUNING.shieldChance;
    // Keep the placement rolls even for empty slots so seeded Samay Baji slots and lanes stay the same.
    const placeBlessing = (lane: LaneIndex, targetZ: number, y: number): void => {
      if (!empty) this.spawnBlessing(type, lane, targetZ, y);
    };

    const isInBridgeCorridor = (targetZ: number): boolean =>
      bridgeFootprint !== null && targetZ <= bridgeFootprint.startZ + 6.0 && targetZ >= bridgeFootprint.endZ - 6.0;
    const isInRiverGap = (targetZ: number): boolean =>
      riverZ !== null && Math.abs(targetZ - riverZ) <= 4.5;

    if (isInRiverGap(z)) return;

    // On the single-lane bridge corridor, food may only spawn on the bridge deck lane itself.
    if (isInBridgeCorridor(z) && bridgeFootprint) {
      const bridgeHurdle = activeObstacles.find(
        (obs) =>
          obs.lane === bridgeFootprint.bridgeLane &&
          isStationaryVaultHurdle(obs) &&
          Math.abs(obs.z - z) < 5.0 &&
          isLaneClearForSpan(obs.lane, obs.z - 2.6, obs.z + 2.6, activeObstacles, obs, rathFootprint)
      );
      if (bridgeHurdle) {
        placeBlessing(bridgeHurdle.lane, bridgeHurdle.z, 1.65);
        return;
      }
      for (const offset of [0, -4.0, -8.0, 4.0]) {
        const targetZ = z + offset;
        if (targetZ > bridgeFootprint.startZ - 1.5 || targetZ < bridgeFootprint.endZ + 1.5) continue;
        if (isLaneClearForSpan(bridgeFootprint.bridgeLane, targetZ - 2.2, targetZ + 2.2, activeObstacles, undefined, rathFootprint)) {
          placeBlessing(bridgeFootprint.bridgeLane, targetZ, groundY);
          return;
        }
      }
      return;
    }

    const lanes: LaneIndex[] = [-1, 0, 1];
    const preferredLane = lanes[Math.floor(this.random() * 3)];

    // If preferred lane has a stationary low hurdle near z, elevate blessing over the hurdle.
    const preferredHurdle = activeObstacles.find(
      (obs) =>
        obs.lane === preferredLane &&
        isStationaryVaultHurdle(obs) &&
        Math.abs(obs.z - z) < 5.0 &&
        !isInRiverGap(obs.z) &&
        (!isInBridgeCorridor(obs.z) || obs.lane === bridgeFootprint?.bridgeLane) &&
        isLaneClearForSpan(obs.lane, obs.z - 2.6, obs.z + 2.6, activeObstacles, obs, rathFootprint)
    );
    if (preferredHurdle) {
      placeBlessing(preferredHurdle.lane, preferredHurdle.z, 1.65);
      return;
    }

    for (const offset of [0, -4.0, -8.0, 4.0]) {
      const targetZ = z + offset;
      if (isInRiverGap(targetZ) || isInBridgeCorridor(targetZ)) continue;
      const safeLane = pickSafeLaneForSpan(targetZ - 2.2, targetZ + 2.2, activeObstacles, preferredLane, () => this.random(), rathFootprint);
      if (safeLane !== null) {
        placeBlessing(safeLane, targetZ, groundY);
        return;
      }
    }

    const fallbackHurdle = activeObstacles.find(
      (obs) =>
        isStationaryVaultHurdle(obs) &&
        Math.abs(obs.z - z) < 5.0 &&
        !isInRiverGap(obs.z) &&
        (!isInBridgeCorridor(obs.z) || obs.lane === bridgeFootprint?.bridgeLane) &&
        isLaneClearForSpan(obs.lane, obs.z - 2.6, obs.z + 2.6, activeObstacles, obs, rathFootprint)
    );
    if (fallbackHurdle) {
      placeBlessing(fallbackHurdle.lane, fallbackHurdle.z, 1.65);
    }
  }

  public spawnBlessing(
    type: BlessingType,
    lane: LaneIndex,
    z: number,
    y?: number
  ): ActiveBlessing | null {
    const blessing = this.pool.find((b) => !b.active && b.type === type);
    if (!blessing) return null;

    const posX = RoadView.LANE_X[lane];
    const finalY = y !== undefined ? y : (type === 'SEL_ROTI_SHIELD' ? 0.75 : 0.65);

    blessing.active = true;
    blessing.isCollected = false;
    blessing.lane = lane;
    blessing.x = posX;
    blessing.baseY = finalY;
    blessing.y = finalY;
    blessing.z = z;

    blessing.entity.setPosition(blessing.x, blessing.y, blessing.z);
    blessing.entity.enabled = true;
    blessing.shadowEntity.setPosition(blessing.x, 0.015, blessing.z);
    blessing.shadowEntity.enabled = true;

    this.activeBlessings.push(blessing);
    return blessing;
  }

  public getActiveCount(): number {
    return this.activeBlessings.length;
  }

  public getActiveBlessings(): ActiveBlessing[] {
    return this.activeBlessings;
  }
}

