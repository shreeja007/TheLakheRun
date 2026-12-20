import {
  Application,
  Color,
  Entity,
  StandardMaterial,
} from 'playcanvas';
import { BoundingBox3D, LaneIndex, SkillCalloutType } from '../types';
import { RoadView } from './RoadView';
import { mergeStaticRenderHierarchy } from './MeshMerge';
import { applyAnimeLookToEntity } from '../fx/AnimeLook';

export interface SpecialCrossingCollision {
  collided: boolean;
  obstacleType: 'RIVER_GAP';
  lane: LaneIndex;
  distance: number;
  fromBridgeEdge?: boolean;
}

export interface BridgeDeckStatus {
  active: boolean;
  approaching: boolean;
  onBridge: boolean;
  bridgeLane: LaneIndex;
  startZ: number;
  endZ: number;
}

/**
 * Manages two rare specialty track encounters without bloating normal 3-lane pooling:
 * 1) Rare Rushing River Surge (RIVER_GAP): turquoise Himalayan torrent cutting across all lanes (JUMP to clear).
 * 2) Single-Lane Jholunge Suspension Bridge: narrows runnable terrain to 1 locked lane over open river rapids
 *    where players strictly JUMP and SLIDE past bridge hazards.
 */
export class SpecialCrossingsManager {
  private app: Application;
  private rootEntity: Entity;

  // Shared materials
  private waterMat!: StandardMaterial;
  private foamMat!: StandardMaterial;
  private bankStoneMat!: StandardMaterial;
  private timberMat!: StandardMaterial;
  private steelCableMat!: StandardMaterial;
  private trimGoldMat!: StandardMaterial;
  private warnSignMat!: StandardMaterial;

  // 1. Rare Rushing River Surge state
  private riverEntity!: Entity;
  private static readonly RIVER_CHANNEL_LENGTH = 2.5;
  private riverFoamStrips: { entity: Entity; baseZ: number; speed: number; offset: number }[] = [];
  private riverActive = false;
  private riverZ = 0;
  private riverHitTriggered = false;
  private riverSkillTriggered = false;
  private riverApproachWarned = false;
  private lastRiverCycle = -1;

  // 2. Single-Lane Suspension Bridge state
  public static readonly BRIDGE_LENGTH = 30.0;
  private static readonly BRIDGE_DECK_OVERHANG = 0.3;
  private bridgeEntity!: Entity;
  private bridgeDeckGroup!: Entity;
  private bridgeFoamStrips: { entity: Entity; baseX: number; baseZ: number; speed: number; offset: number }[] = [];
  private bridgeActive = false;
  private bridgeStartZ = 0; // closer to camera (less negative Z)
  private bridgeEndZ = 0;   // farther ahead (more negative Z = startZ - BRIDGE_LENGTH)
  private bridgeLane: LaneIndex = 0;
  private bridgeHitTriggered = false;
  private bridgeApproachWarned = false;
  private bridgeClearRewarded = false;
  private lastBridgeCycle = -1;

  private animTime = 0;
  private onRiverApproachCb?: (z: number) => void;
  private onBridgeApproachCb?: (lane: LaneIndex, startZ: number) => void;

  constructor(app: Application) {
    this.app = app;
    this.rootEntity = new Entity('SpecialCrossingsRoot');
    app.root.addChild(this.rootEntity);

    this.initMaterials();
    this.buildRiverGapEntity();
    this.buildSingleBridgeEntity();
  }

  private initMaterials(): void {
    this.waterMat = new StandardMaterial();
    this.waterMat.diffuse = new Color(0.06, 0.44, 0.56);
    this.waterMat.emissive = new Color(0.08, 0.34, 0.44);
    this.waterMat.gloss = 0.78;
    this.waterMat.update();

    this.foamMat = new StandardMaterial();
    this.foamMat.diffuse = new Color(0.84, 0.96, 1.0);
    this.foamMat.emissive = new Color(0.55, 0.78, 0.88);
    this.foamMat.useLighting = false;
    this.foamMat.update();

    this.bankStoneMat = new StandardMaterial();
    this.bankStoneMat.diffuse = new Color(0.28, 0.27, 0.29);
    this.bankStoneMat.gloss = 0.2;
    this.bankStoneMat.update();

    this.timberMat = new StandardMaterial();
    this.timberMat.diffuse = new Color(0.36, 0.22, 0.12);
    this.timberMat.gloss = 0.25;
    this.timberMat.update();

    this.steelCableMat = new StandardMaterial();
    this.steelCableMat.diffuse = new Color(0.86, 0.22, 0.14);
    this.steelCableMat.emissive = new Color(0.24, 0.04, 0.02);
    this.steelCableMat.gloss = 0.45;
    this.steelCableMat.update();

    this.trimGoldMat = new StandardMaterial();
    this.trimGoldMat.diffuse = new Color(0.98, 0.78, 0.16);
    this.trimGoldMat.emissive = new Color(0.55, 0.38, 0.06);
    this.trimGoldMat.useLighting = false;
    this.trimGoldMat.update();

    this.warnSignMat = new StandardMaterial();
    this.warnSignMat.diffuse = new Color(0.14, 0.88, 0.96);
    this.warnSignMat.emissive = new Color(0.12, 0.72, 0.86);
    this.warnSignMat.useLighting = false;
    this.warnSignMat.update();
  }

  private buildRiverGapEntity(): void {
    const root = new Entity('RareRiverGap');
    this.rootEntity.addChild(root);
    this.riverEntity = root;

    const staticParts = new Entity('RiverGap_Static');
    root.addChild(staticParts);

    // Wide roaring glacier-turquoise river sheet spilling across the entire 3-lane causeway
    const riverBody = new Entity('RiverChannel');
    riverBody.addComponent('render', { type: 'box' });
    riverBody.setLocalScale(9.2, 0.08, SpecialCrossingsManager.RIVER_CHANNEL_LENGTH);
    riverBody.setLocalPosition(0, 0.05, 0);
    if (riverBody.render) riverBody.render.material = this.waterMat;
    staticParts.addChild(riverBody);

    // Carved stone bank sills & glowing aqua-gold JUMP warning chevron beacons at the front lip
    for (const lz of [-1.32, 1.32]) {
      const bank = new Entity(`RiverBankLip_${lz}`);
      bank.addComponent('render', { type: 'box' });
      bank.setLocalScale(8.8, 0.12, 0.24);
      bank.setLocalPosition(0, 0.06, lz);
      if (bank.render) bank.render.material = this.bankStoneMat;
      staticParts.addChild(bank);
    }

    for (const bx of [-3.3, 0, 3.3]) {
      const post = new Entity(`RiverWarnBeacon_${bx}`);
      post.addComponent('render', { type: 'box' });
      post.setLocalScale(0.26, 0.85, 0.26);
      post.setLocalPosition(bx, 0.42, 1.48);
      if (post.render) post.render.material = bx === 0 ? this.warnSignMat : this.trimGoldMat;
      staticParts.addChild(post);
    }

    // Approach aqua stripe across the stones 0.9m before the water edge
    const warnStrip = new Entity('RiverWarnStrip');
    warnStrip.addComponent('render', { type: 'box' });
    warnStrip.setLocalScale(6.6, 0.03, 0.22);
    warnStrip.setLocalPosition(0, 0.025, 1.85);
    if (warnStrip.render) warnStrip.render.material = this.warnSignMat;
    staticParts.addChild(warnStrip);

    mergeStaticRenderHierarchy(this.app, staticParts);
    applyAnimeLookToEntity(root);

    // Dynamic lateral foam crests animated rapidly across the channel
    for (let i = 0; i < 4; i++) {
      const fz = -0.85 + i * 0.56;
      const foam = new Entity(`RiverFoamCrest_${i}`);
      foam.addComponent('render', { type: 'box' });
      foam.setLocalScale(2.8, 0.04, 0.16);
      foam.setLocalPosition(0, 0.105, fz);
      if (foam.render) foam.render.material = this.foamMat;
      root.addChild(foam);
      this.riverFoamStrips.push({ entity: foam, baseZ: fz, speed: 5.5 + (i % 2) * 2.2, offset: i * 2.1 });
    }
    root.enabled = false;
  }

  private buildSingleBridgeEntity(): void {
    const root = new Entity('SingleLaneBridge');
    this.rootEntity.addChild(root);
    this.bridgeEntity = root;

    const L = SpecialCrossingsManager.BRIDGE_LENGTH;

    // 1. Wide rushing river floor spanning from startZ (0) down to endZ (-L), covering non-bridge lanes
    const waterFloor = new Entity('BridgeChasmWater');
    waterFloor.addComponent('render', { type: 'box' });
    waterFloor.setLocalScale(10.8, 0.06, L);
    waterFloor.setLocalPosition(0, 0.035, -L / 2);
    if (waterFloor.render) waterFloor.render.material = this.waterMat;
    root.addChild(waterFloor);

    // Subtle foaming water streaks across the open chasm sides
    for (let f = 0; f < 5; f++) {
      const fz = -3.0 - f * 5.8;
      const fx = (f % 2 === 0 ? -1 : 1) * 1.4;
      const foam = new Entity(`BridgeChasmFoam_${f}`);
      foam.addComponent('render', { type: 'box' });
      foam.setLocalScale(3.6, 0.03, 0.35);
      foam.setLocalPosition(fx, 0.075, fz);
      if (foam.render) foam.render.material = this.foamMat;
      root.addChild(foam);
      this.bridgeFoamStrips.push({ entity: foam, baseX: fx, baseZ: fz, speed: 4.5 + (f % 3) * 1.4, offset: f * 1.7 });
    }

    // 2. Single-Lane Timber & Steel-Cable Suspension Plank Deck (moves to LANE_X[bridgeLane])
    const deck = new Entity('BridgeDeckGroup');
    root.addChild(deck);
    this.bridgeDeckGroup = deck;

    const deckStatic = new Entity('BridgeDeckStatic');
    deck.addChild(deckStatic);

    // Main timber boardwalk planks over the single safe lane (width = 2.02m)
    const mainPlank = new Entity('BridgeMainDeck');
    mainPlank.addComponent('render', { type: 'box' });
    mainPlank.setLocalScale(2.02, 0.14, L + 2 * SpecialCrossingsManager.BRIDGE_DECK_OVERHANG);
    mainPlank.setLocalPosition(0, 0.085, -L / 2);
    if (mainPlank.render) mainPlank.render.material = this.timberMat;
    deckStatic.addChild(mainPlank);

    // High-contrast golden guide rails along both edges of the single deck
    for (const side of [-1, 1]) {
      const edgeTrim = new Entity(`BridgeEdgeTrim_${side}`);
      edgeTrim.addComponent('render', { type: 'box' });
      edgeTrim.setLocalScale(0.14, 0.18, L + 0.6);
      edgeTrim.setLocalPosition(side * 0.96, 0.12, -L / 2);
      if (edgeTrim.render) edgeTrim.render.material = this.trimGoldMat;
      deckStatic.addChild(edgeTrim);

      // Continuous crimson suspension handrail cable along the single-lane bridge
      const handrail = new Entity(`BridgeCable_${side}`);
      handrail.addComponent('render', { type: 'box' });
      handrail.setLocalScale(0.07, 0.08, L);
      handrail.setLocalPosition(side * 0.96, 0.98, -L / 2);
      if (handrail.render) handrail.render.material = this.steelCableMat;
      deckStatic.addChild(handrail);

      const lowerCable = new Entity(`BridgeMidCable_${side}`);
      lowerCable.addComponent('render', { type: 'box' });
      lowerCable.setLocalScale(0.05, 0.05, L);
      lowerCable.setLocalPosition(side * 0.96, 0.56, -L / 2);
      if (lowerCable.render) lowerCable.render.material = this.trimGoldMat;
      deckStatic.addChild(lowerCable);
    }

    // Cross planks & side stanchion posts every 2.5m
    const steps = Math.floor(L / 2.5);
    for (let s = 0; s <= steps; s++) {
      const pz = -s * 2.5;
      const slat = new Entity(`PlankRib_${s}`);
      slat.addComponent('render', { type: 'box' });
      slat.setLocalScale(1.86, 0.04, 0.22);
      slat.setLocalPosition(0, 0.165, pz);
      if (slat.render) slat.render.material = this.bankStoneMat;
      deckStatic.addChild(slat);

      if (s % 2 === 0) {
        for (const side of [-1, 1]) {
          const stanchion = new Entity(`Post_${s}_${side}`);
          stanchion.addComponent('render', { type: 'box' });
          stanchion.setLocalScale(0.12, 1.05, 0.12);
          stanchion.setLocalPosition(side * 0.96, 0.56, pz);
          if (stanchion.render) stanchion.render.material = this.steelCableMat;
          deckStatic.addChild(stanchion);
        }
      }
    }

    // Entry & exit Jholunge suspension gantry towers framing the single open bridge lane
    for (const tz of [-0.25, -L + 0.25]) {
      for (const side of [-1, 1]) {
        const tower = new Entity(`BridgeTower_${tz}_${side}`);
        tower.addComponent('render', { type: 'box' });
        tower.setLocalScale(0.24, 3.6, 0.24);
        tower.setLocalPosition(side * 1.04, 1.8, tz);
        if (tower.render) tower.render.material = this.steelCableMat;
        deckStatic.addChild(tower);
      }
      const header = new Entity(`BridgeHeader_${tz}`);
      header.addComponent('render', { type: 'box' });
      header.setLocalScale(2.38, 0.28, 0.28);
      header.setLocalPosition(0, 3.45, tz);
      if (header.render) header.render.material = this.trimGoldMat;
      deckStatic.addChild(header);
    }

    // Luminous entry pad right ahead of the single-lane bridge entrance
    const entryBeacon = new Entity('BridgeEntryPad');
    entryBeacon.addComponent('render', { type: 'box' });
    entryBeacon.setLocalScale(1.7, 0.04, 2.2);
    entryBeacon.setLocalPosition(0, 0.03, 1.4);
    if (entryBeacon.render) entryBeacon.render.material = this.trimGoldMat;
    deckStatic.addChild(entryBeacon);

    mergeStaticRenderHierarchy(this.app, deckStatic);
    applyAnimeLookToEntity(root);
    root.enabled = false;
  }

  public onRiverApproach(cb: (z: number) => void): void {
    this.onRiverApproachCb = cb;
  }

  public onBridgeApproach(cb: (lane: LaneIndex, startZ: number) => void): void {
    this.onBridgeApproachCb = cb;
  }

  public spawnRiverGap(z: number, cycle = 0): void {
    this.riverActive = true;
    this.riverZ = z;
    this.riverHitTriggered = false;
    this.riverSkillTriggered = false;
    this.riverApproachWarned = false;
    this.lastRiverCycle = cycle;
    this.riverEntity.setPosition(0, 0, z);
    this.riverEntity.enabled = true;
  }

  public spawnSingleBridge(startZ: number, bridgeLane: LaneIndex, cycle = 0): { startZ: number; endZ: number; bridgeLane: LaneIndex } {
    this.bridgeActive = true;
    this.bridgeStartZ = startZ;
    this.bridgeEndZ = startZ - SpecialCrossingsManager.BRIDGE_LENGTH;
    this.bridgeLane = bridgeLane;
    this.bridgeHitTriggered = false;
    this.bridgeApproachWarned = false;
    this.bridgeClearRewarded = false;
    this.lastBridgeCycle = cycle;

    this.bridgeEntity.setPosition(0, 0, startZ);
    this.bridgeDeckGroup.setLocalPosition(RoadView.LANE_X[bridgeLane], 0, 0);
    this.bridgeEntity.enabled = true;
    return { startZ: this.bridgeStartZ, endZ: this.bridgeEndZ, bridgeLane };
  }

  public isRiverActive(): boolean {
    return this.riverActive;
  }

  public getRiverZ(): number | null {
    return this.riverActive ? this.riverZ : null;
  }

  public getLastRiverCycle(): number {
    return this.lastRiverCycle;
  }

  public isBridgeActive(): boolean {
    return this.bridgeActive;
  }

  public getLastBridgeCycle(): number {
    return this.lastBridgeCycle;
  }

  public isRiverOrBridgeSurface(z: number): boolean {
    const overhang = SpecialCrossingsManager.BRIDGE_DECK_OVERHANG;
    return (this.riverActive && Math.abs(z - this.riverZ) <= SpecialCrossingsManager.RIVER_CHANNEL_LENGTH / 2) ||
      (this.bridgeActive && z <= this.bridgeStartZ + overhang && z >= this.bridgeEndZ - overhang);
  }

  public overlapsZ(z: number, margin = 7.0): boolean {
    if (this.riverActive && Math.abs(z - this.riverZ) <= 4.5 + margin) {
      return true;
    }
    if (this.bridgeActive && z <= this.bridgeStartZ + margin && z >= this.bridgeEndZ - margin) {
      return true;
    }
    return false;
  }

  public getBridgeStatus(playerZ: number): BridgeDeckStatus {
    if (!this.bridgeActive) {
      return {
        active: false,
        approaching: false,
        onBridge: false,
        bridgeLane: 0,
        startZ: 0,
        endZ: 0,
      };
    }
    const approaching = playerZ <= this.bridgeStartZ + 20.0 && playerZ > this.bridgeStartZ;
    const onBridge = playerZ <= this.bridgeStartZ - 0.3 && playerZ >= this.bridgeEndZ + 0.3;
    return {
      active: true,
      approaching,
      onBridge,
      bridgeLane: this.bridgeLane,
      startZ: this.bridgeStartZ,
      endZ: this.bridgeEndZ,
    };
  }

  public update(dt: number, playerZ: number): void {
    this.animTime += dt;

    if (this.riverActive) {
      for (const f of this.riverFoamStrips) {
        const fx = ((this.animTime * f.speed + f.offset) % 8.4) - 4.2;
        f.entity.setLocalPosition(fx, 0.105, f.baseZ);
      }
      if (!this.riverApproachWarned && playerZ <= this.riverZ + 22.0 && playerZ > this.riverZ) {
        this.riverApproachWarned = true;
        this.onRiverApproachCb?.(this.riverZ);
      }
      if (playerZ < this.riverZ - 14.0) {
        this.riverActive = false;
        this.riverEntity.enabled = false;
      }
    }

    if (this.bridgeActive) {
      for (const f of this.bridgeFoamStrips) {
        const fx = ((this.animTime * f.speed + f.offset) % 8.4) - 4.2;
        f.entity.setLocalPosition(fx, 0.075, f.baseZ);
      }
      if (!this.bridgeApproachWarned && playerZ <= this.bridgeStartZ + 22.0 && playerZ > this.bridgeStartZ) {
        this.bridgeApproachWarned = true;
        this.onBridgeApproachCb?.(this.bridgeLane, this.bridgeStartZ);
      }
      if (playerZ < this.bridgeEndZ - 14.0) {
        this.bridgeActive = false;
        this.bridgeEntity.enabled = false;
      }
    }
  }

  public checkCollision(playerBounds: BoundingBox3D, distance: number): SpecialCrossingCollision | null {
    if (this.riverActive && !this.riverHitTriggered) {
      const overlapsZ = playerBounds.minZ <= this.riverZ + 0.95 && playerBounds.maxZ >= this.riverZ - 0.95;
      const inWaterHeight = playerBounds.minY <= 0.44;
      if (overlapsZ && inWaterHeight) {
        this.riverHitTriggered = true;
        const px = (playerBounds.minX + playerBounds.maxX) * 0.5;
        const lane: LaneIndex = px < -1.0 ? -1 : px > 1.0 ? 1 : 0;
        return {
          collided: true,
          obstacleType: 'RIVER_GAP',
          lane,
          distance,
        };
      }
    }

    if (this.bridgeActive && !this.bridgeHitTriggered) {
      const deckZOverlap = playerBounds.minZ <= this.bridgeStartZ - 0.9 && playerBounds.maxZ >= this.bridgeEndZ + 0.9;
      if (deckZOverlap) {
        const deckCenterX = RoadView.LANE_X[this.bridgeLane];
        const px = (playerBounds.minX + playerBounds.maxX) * 0.5;
        const offBridge = Math.abs(px - deckCenterX) > 1.15;
        if (offBridge && playerBounds.minY <= 0.65) {
          this.bridgeHitTriggered = true;
          const lane: LaneIndex = px < -1.0 ? -1 : px > 1.0 ? 1 : 0;
          return {
            collided: true,
            obstacleType: 'RIVER_GAP',
            lane,
            distance,
            fromBridgeEdge: true,
          };
        }
      }
    }

    return null;
  }

  public checkSkill(
    playerX: number,
    playerY: number,
    playerZ: number,
    isJumping: boolean
  ): { type: SkillCalloutType; obstacleType: 'RIVER_GAP'; lateralDir: number; points: number } | null {
    if (this.riverActive && !this.riverHitTriggered && !this.riverSkillTriggered) {
      if (Math.abs(playerZ - this.riverZ) <= 0.95 && isJumping && playerY >= 0.96) {
        this.riverSkillTriggered = true;
        return {
          type: 'RIVER_CLEARED',
          obstacleType: 'RIVER_GAP',
          lateralDir: 0,
          points: 75,
        };
      }
    }

    if (this.bridgeActive && !this.bridgeClearRewarded) {
      if (playerZ < this.bridgeEndZ - 0.3 && Math.abs(playerZ - this.bridgeEndZ) <= 2.2) {
        const deckCenterX = RoadView.LANE_X[this.bridgeLane];
        if (Math.abs(playerX - deckCenterX) <= 1.2) {
          this.bridgeClearRewarded = true;
          return {
            type: 'SINGLE_BRIDGE_CLEARED',
            obstacleType: 'RIVER_GAP',
            lateralDir: 0,
            points: 120,
          };
        }
      }
    }

    return null;
  }

  public clearShieldHit(hit?: SpecialCrossingCollision): void {
    if (!hit) return;
    if (hit.fromBridgeEdge) {
      this.bridgeHitTriggered = true;
    } else {
      this.riverHitTriggered = true;
      this.riverSkillTriggered = true;
    }
  }

  public reset(): void {
    this.riverActive = false;
    this.riverHitTriggered = false;
    this.riverSkillTriggered = false;
    this.riverApproachWarned = false;
    this.lastRiverCycle = -1;
    this.riverEntity.enabled = false;

    this.bridgeActive = false;
    this.bridgeHitTriggered = false;
    this.bridgeApproachWarned = false;
    this.bridgeClearRewarded = false;
    this.lastBridgeCycle = -1;
    this.bridgeEntity.enabled = false;
    this.animTime = 0;
  }
}
