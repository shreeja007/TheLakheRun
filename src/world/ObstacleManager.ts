import {
  Application,
  Color,
  Entity,
  StandardMaterial,
  Texture,
  Vec2,
} from 'playcanvas';
import { BoundingBox3D, CollisionInfo, LaneIndex, ObstacleType, RathMode, RathVariant, SkillCalloutType } from '../types';
import { RoadView } from './RoadView';
import { BASE_RUN_SPEED, MAX_RUN_SPEED, rowPatternWeightsAt, rowSpacingAt, runSpeedAt } from '../game/Difficulty';
import { batchArticulatedModel } from '../game/Batching';
import { PULU_RIG_JOINTS } from '../runner/RigSchema';
import { ObstacleArt } from './ObstacleArt';
import { gateTravel, crossingTravel, CROSSING_LEAD_TIME, CROSSING_SPEED } from './ObstacleMotion';
import { assetUrl } from '../utils/assetUrl';
import { ANIME_LOOK, applyToon, applyAnimeLookToEntity } from '../fx/AnimeLook';
import { RATH_MOTION, RunwayRathFootprint, RunwayRathManager } from './RunwayRathManager';
import { doesObstacleAffectLane } from './PickupPlacement';
import {
  SpecialCrossingsManager,
  SpecialCrossingCollision,
  BridgeDeckStatus,
} from './SpecialCrossingsManager';

const HAZARD_SPAWN_LOOKAHEAD = 75.0;
const HAZARD_RECYCLE_DISTANCE = 12.0;
const MAX_MATKA_ROLL_SPEED = 2.8;
const MAX_RATH_ADVANCE_SPEED = RATH_MOTION.ONE_LANE_SURGE.speed;
const MATKA_RATH_CLEARANCE = 0.5; // Includes the pot's 0.38 m half-depth.
const PULU_VISUAL_SCALE = 1.3;

export interface ActiveObstacle {
  id: number;
  type: ObstacleType;
  lane: LaneIndex;
  z: number;
  entity: Entity;
  guideTrackEntity?: Entity; // Iron pavement runner rail for sliding gate
  bounds: BoundingBox3D;
  hasTriggeredCollision: boolean;
  hasTriggeredSkillCheck: boolean;

  // Dynamic kinematics for rolling matkas & sliding gates
  rollPitch: number;
  rollSpeedZ: number;
  slideX: number;
  slideCenter: number;
  slideSpeed: number;
  slidePhase: number;
  slideAmplitude: number;
  dustTimer: number;
  flagBreakTime?: number;
  clearedByShield?: boolean;

  // Dynamic kinematics for Pulu Kisi (The White Elephant Crossroad Runner)
  puluDirection?: number; // +1: Left-to-Right (-7.5 to +7.5), -1: Right-to-Left (+7.5 to -7.5)
  puluIsDashing?: boolean;
  puluAnimTime?: number;
  puluBellTimer?: number;
  puluStepTimer?: number;
  // T061 boss charge (D-019): Pulu Kisi waits in a lane searching, locks onto Tuku's lane and charges
  puluMode?: 'CROSS' | 'CHARGE';
  puluChargeState?: 'SEARCH' | 'WINDUP' | 'CHARGE' | 'EXIT';
  puluStateTime?: number;
  puluStartX?: number;
  puluTargetX?: number;
  puluRacePlan?: { lane: LaneIndex; targets: Map<ActiveObstacle, number> };
  puluSmashedCount?: number;
  puluSmashKickTimer?: number;
  puluJoints?: {
    bodyNode?: Entity;
    headNode?: Entity;
    trunkNode?: Entity;
    leftEarNode?: Entity;
    rightEarNode?: Entity;
    bellNode?: Entity;
    tailNode?: Entity;
    flLegNode?: Entity;
    frLegNode?: Entity;
    blLegNode?: Entity;
    brLegNode?: Entity;
  };
}

/** Keep the exact contact so shield clearing cannot remove a neighbouring hazard. */
export interface ObstacleCollisionInfo extends CollisionInfo {
  obstacle?: ActiveObstacle;
  rathVariant?: RathVariant;
  rathSubCause?: 'BODY' | 'HAUL_ROPE';
  specialCollision?: SpecialCrossingCollision;
}

export class ObstacleManager {
  private app: Application;
  private rootEntity: Entity;

  // Pre-allocated object pools
  private lowBarrierPool: ActiveObstacle[] = [];
  private tallBlockPool: ActiveObstacle[] = [];
  private rollingMatkaPool: ActiveObstacle[] = [];
  private slidingGatePool: ActiveObstacle[] = [];
  private overheadBeamPool: ActiveObstacle[] = [];
  private ghatStepsPool: ActiveObstacle[] = [];
  private bridgeRopePool: ActiveObstacle[] = [];
  private prayerFlagGalePool: ActiveObstacle[] = [];
  private puluKisiPool: ActiveObstacle[] = [];
  private activeObstacles: ActiveObstacle[] = [];

  // T038: each pooled Pulu Kisi model is one dynamic batch (37 draw calls → 8). Disabling a batched
  // entity rebuilds its batch, so an idle Pulu Kisi stays enabled, parked far below the road, and its
  // batch is hidden instead.
  private static readonly PULU_PARK_Y = -400;
  private puluBatchGroups = new Map<ActiveObstacle, number>();

  // T061 Pulu Kisi charge tuning. The lane locks when Tuku is CHARGE_REACT_TIME seconds away, giving
  // ample sightline to watch it rear up and smash through obstacles ahead while keeping clean dodge timing.
  public static readonly CHARGE_SPEED = 11.5; // m/s toward Tuku
  public static readonly CHARGE_REACT_TIME = 1.85;
  public static readonly CHARGE_WINDUP_TIME = 0.40;
  public static readonly CHARGE_MIN_DISTANCE = 100; // m before the first charge (reachable inside Cycle 0 Durbar)
  public static readonly CHARGE_ROW_CHANCE = 0.28; // per street row; at most one charge per 420 m cycle
  private static readonly CHARGE_SMASH_REACH = 2.25;
  private static readonly STATIC_SMASH_TYPES = new Set<ObstacleType>([
    'LOW_BARRIER', 'TALL_BLOCK', 'OVERHEAD_BEAM', 'GHAT_STEPS', 'BRIDGE_ROPE', 'PRAYER_FLAG_GALE',
  ]);
  private lastChargeCycle = -1;
  private onPuluKisiChargeCb?: (lane: LaneIndex) => void;
  private onPuluWindupStompCb?: (x: number, z: number) => void;
  private onPuluSmashObstacleCb?: (
    type: ObstacleType,
    x: number,
    y: number,
    z: number,
    smashedCount: number,
    distToPlayer: number
  ) => void;

  /** Fires when a charging Pulu Kisi locks onto a lane (warning callout and sound). */
  public onPuluKisiCharge(cb: (lane: LaneIndex) => void): void {
    this.onPuluKisiChargeCb = cb;
  }

  /** Fires as a charging Pulu Kisi finishes reining up and stomps into its lane charge. */
  public onPuluWindupStomp(cb: (x: number, z: number) => void): void {
    this.onPuluWindupStompCb = cb;
  }

  /** Fires whenever a charging Pulu Kisi obliterates an obstacle along its stampede path. */
  public onPuluSmashObstacle(
    cb: (type: ObstacleType, x: number, y: number, z: number, smashedCount: number, distToPlayer: number) => void
  ): void {
    this.onPuluSmashObstacleCb = cb;
  }
  private animTime = 0;

  // Configurable parameters
  public spawnSpacing = 22.0; // Distance in meters between successive hazard rows
  private initialSpawnZ = -28.0; // Starting Z ahead of runner
  private nextSpawnZ = -28.0;

  // Callbacks for dynamic physical SFX and FX
  private onMatkaRollDustCb?: (x: number, y: number, z: number) => void;
  private onMatkaAudioRumbleCb?: (dist: number) => void;
  private onGateAudioSlideCb?: (dist: number) => void;
  private onWaterSplashCb?: (x: number, y: number, z: number) => void;
  private onWindGaleCb?: (x: number, y: number, z: number) => void;
  private onPuluKisiBellCb?: (dist: number) => void;
  private onPuluKisiGallopCb?: (dist: number) => void;
  private onRunwayRathSpawnCb?: (footprint: RunwayRathFootprint, z: number) => void;
  private onSingleBridgeSpawnCb?: (bridgeLane: LaneIndex, startZ: number) => void;
  private runwayRath: RunwayRathManager;
  private specialCrossings: SpecialCrossingsManager;

  public onPuluKisiBell(cb: (dist: number) => void): void {
    this.onPuluKisiBellCb = cb;
  }

  public onPuluKisiGallop(cb: (dist: number) => void): void {
    this.onPuluKisiGallopCb = cb;
  }

  public onWaterSplash(cb: (x: number, y: number, z: number) => void): void {
    this.onWaterSplashCb = cb;
  }

  public onWindGale(cb: (x: number, y: number, z: number) => void): void {
    this.onWindGaleCb = cb;
  }

  // Seeded Random State
  private seed = 42;
  private raceCourse = false;
  private currentPrngState = 42;

  constructor(app: Application) {
    this.app = app;
    this.rootEntity = new Entity('ObstaclesRoot');
    this.app.root.addChild(this.rootEntity);

    this.runwayRath = new RunwayRathManager(this.app, this.rootEntity);
    this.specialCrossings = new SpecialCrossingsManager(this.app);
    this.createPools();
    this.reset(this.seed);
  }

  public onRiverApproach(cb: (z: number) => void): void {
    this.specialCrossings.onRiverApproach(cb);
  }

  public onBridgeApproach(cb: (lane: LaneIndex, startZ: number) => void): void {
    this.specialCrossings.onBridgeApproach(cb);
  }

  public onSingleBridgeSpawn(cb: (bridgeLane: LaneIndex, startZ: number) => void): void {
    this.onSingleBridgeSpawnCb = cb;
  }

  public getBridgeStatus(playerZ: number): BridgeDeckStatus {
    return this.specialCrossings.getBridgeStatus(playerZ);
  }

  public isRiverOrBridgeSurface(z: number): boolean {
    return this.specialCrossings.isRiverOrBridgeSurface(z);
  }

  public getActiveBridgeFootprint(): { startZ: number; endZ: number; bridgeLane: LaneIndex } | null {
    if (!this.specialCrossings.isBridgeActive()) return null;
    const st = this.specialCrossings.getBridgeStatus(-1e9);
    return { startZ: st.startZ, endZ: st.endZ, bridgeLane: st.bridgeLane };
  }

  public getActiveRiverZ(): number | null {
    return this.specialCrossings.getRiverZ();
  }

  public spawnRiverGap(z: number, cycle = 0): void {
    this.specialCrossings.spawnRiverGap(z, cycle);
  }

  public spawnSingleBridge(startZ: number, bridgeLane: LaneIndex, cycle = 0): { startZ: number; endZ: number; bridgeLane: LaneIndex } {
    const span = this.specialCrossings.spawnSingleBridge(startZ, bridgeLane, cycle);
    if (this.lowBarrierPool.length > 0) this.activateStandardObstacle('LOW_BARRIER', bridgeLane, startZ - 8.5);
    if (this.bridgeRopePool.length > 0) this.activateStandardObstacle('BRIDGE_ROPE', bridgeLane, startZ - 16.5);
    if (this.lowBarrierPool.length > 0) this.activateStandardObstacle('LOW_BARRIER', bridgeLane, startZ - 24.5);
    this.onSingleBridgeSpawnCb?.(bridgeLane, startZ);
    return span;
  }

  public getSpecialCrossingsManager(): SpecialCrossingsManager {
    return this.specialCrossings;
  }

  public onRunwayRathSpawn(cb: (footprint: RunwayRathFootprint, z: number) => void): void {
    this.onRunwayRathSpawnCb = cb;
  }

  public getRunwayRathFootprint(): RunwayRathFootprint | null {
    return this.runwayRath.getFootprint();
  }

  public getRunwayRathManager(): RunwayRathManager {
    return this.runwayRath;
  }

  public spawnRunwayRath(
    z: number,
    mode: RathMode = 'TWO_LANE_ESCAPE',
    variant: RathVariant = 'BHAIRAB',
    openLane: LaneIndex = 1,
    cycleIndex?: number,
  ): RunwayRathFootprint {
    const fp = this.runwayRath.spawn(z, mode, variant, openLane, cycleIndex);
    this.onRunwayRathSpawnCb?.(fp, z);
    return fp;
  }

  public onMatkaRollDust(cb: (x: number, y: number, z: number) => void): void {
    this.onMatkaRollDustCb = cb;
  }

  public onMatkaAudioRumble(cb: (dist: number) => void): void {
    this.onMatkaAudioRumbleCb = cb;
  }

  public onGateAudioSlide(cb: (dist: number) => void): void {
    this.onGateAudioSlideCb = cb;
  }

  private createPools(): void {
    const art = new ObstacleArt(this.app);
    // -------------------------------------------------------------------------
    // 1. LOW BARRIER (Warm Amber Timber Hurdle)
    // -------------------------------------------------------------------------
    const lowMat = new StandardMaterial();
    lowMat.diffuse = new Color(0.85, 0.47, 0.05);
    lowMat.gloss = 0.2;
    lowMat.update();

    const legMat = new StandardMaterial();
    legMat.diffuse = new Color(0.35, 0.2, 0.1);
    legMat.gloss = 0.1;
    legMat.update();

    for (let i = 0; i < 12; i++) {
      const e = new Entity(`LowBarrier_${i}`);
      const beam = new Entity('Beam');
      beam.addComponent('render', { type: 'box' });
      beam.setLocalScale(1.6, 0.28, 0.25);
      beam.setLocalPosition(0, 0.31, 0);
      if (beam.render) beam.render.material = lowMat;
      e.addChild(beam);

      const legL = new Entity('LegL');
      legL.addComponent('render', { type: 'box' });
      legL.setLocalScale(0.12, 0.45, 0.35);
      legL.setLocalPosition(-0.7, 0.225, 0);
      if (legL.render) legL.render.material = legMat;
      e.addChild(legL);

      const legR = new Entity('LegR');
      legR.addComponent('render', { type: 'box' });
      legR.setLocalScale(0.12, 0.45, 0.35);
      legR.setLocalPosition(0.7, 0.225, 0);
      if (legR.render) legR.render.material = legMat;
      e.addChild(legR);

      art.barricade(e);
      this.rootEntity.addChild(e);
      art.finish(e);
      e.enabled = false;
      this.lowBarrierPool.push({
        id: i,
        type: 'LOW_BARRIER',
        lane: 0,
        z: 0,
        entity: e,
        bounds: { minX: 0, maxX: 0, minY: 0, maxY: 0, minZ: 0, maxZ: 0 },
        hasTriggeredCollision: false,
        hasTriggeredSkillCheck: false,
        rollPitch: 0,
        rollSpeedZ: 0,
        slideX: 0,
        slideCenter: 0,
        slideSpeed: 0,
        slidePhase: 0,
        slideAmplitude: 0,
        dustTimer: 0,
      });
    }

    // -------------------------------------------------------------------------
    // 2. TALL BLOCK (ordinary stacked shipping crates; no ritual props)
    // -------------------------------------------------------------------------
    for (let i = 0; i < 12; i++) { // squeeze rows use two tall blocks each
      const e = new Entity(`TallBlock_${i}`);
      art.crates(e);
      this.rootEntity.addChild(e);
      art.finish(e);
      e.enabled = false;
      this.tallBlockPool.push({
        id: 100 + i,
        type: 'TALL_BLOCK',
        lane: 0,
        z: 0,
        entity: e,
        bounds: { minX: 0, maxX: 0, minY: 0, maxY: 0, minZ: 0, maxZ: 0 },
        hasTriggeredCollision: false,
        hasTriggeredSkillCheck: false,
        rollPitch: 0,
        rollSpeedZ: 0,
        slideX: 0,
        slideCenter: 0,
        slideSpeed: 0,
        slidePhase: 0,
        slideAmplitude: 0,
        dustTimer: 0,
      });
    }

    // -------------------------------------------------------------------------
    // 3. ROLLING CLAY MATKA POT (Terracotta Clay Vessel Hazard)
    // -------------------------------------------------------------------------
    const potClayMat = new StandardMaterial();
    potClayMat.diffuse = new Color(0.56, 0.19, 0.08);
    potClayMat.gloss = 0.05;
    potClayMat.update();

    const potBandMat = new StandardMaterial();
    potBandMat.diffuse = new Color(0.65, 0.07, 0.035); // Hazard paint, distinct from gold pickups
    potBandMat.gloss = 0.05;
    potBandMat.update();

    const potRimMat = new StandardMaterial();
    potRimMat.diffuse = new Color(0.52, 0.18, 0.05); // Dark glazed ceramic rim
    potRimMat.gloss = 0.45;
    potRimMat.update();

    for (let i = 0; i < 8; i++) {
      const e = new Entity(`RollingMatka_${i}`);

      // Internal rotator node so pitch rotation and physical roll wobble operate cleanly
      const rotator = new Entity('PotRotator');
      rotator.setLocalPosition(0, 0.35, 0);

      // Bulbous round clay body (0.7m diameter sphere)
      const body = new Entity('PotBody');
      body.addComponent('render', { type: 'sphere' });
      body.setLocalScale(0.7, 0.68, 0.7);
      body.setLocalPosition(0, 0, 0);
      if (body.render) body.render.material = potClayMat;
      rotator.addChild(body);

      // Plain red hazard band, without a gold/collectible sheen
      const waistBand = new Entity('WaistBand');
      waistBand.addComponent('render', { type: 'cylinder' });
      waistBand.setLocalScale(0.72, 0.1, 0.72);
      waistBand.setLocalPosition(0, 0, 0);
      if (waistBand.render) waistBand.render.material = potBandMat;
      rotator.addChild(waistBand);

      // Flanged top opening rim / neck
      const neckRim = new Entity('NeckRim');
      neckRim.addComponent('render', { type: 'cylinder' });
      neckRim.setLocalScale(0.42, 0.12, 0.42);
      neckRim.setLocalPosition(0, 0.34, 0);
      if (neckRim.render) neckRim.render.material = potRimMat;
      rotator.addChild(neckRim);

      e.addChild(rotator);
      for (const angle of [-40, 40]) {
        const mark = art.box(rotator, 'PaintedHazardCross', [0.34, 0.07, 0.02], [0, 0, 0.36], art.dark);
        mark.setLocalEulerAngles(0, 0, angle);
      }
      art.sign(e, '! JUMP', 1.05, 0.86, 0.05);
      e.enabled = false;
      this.rootEntity.addChild(e);

      this.rollingMatkaPool.push({
        id: 200 + i,
        type: 'ROLLING_MATKA',
        lane: 0,
        z: 0,
        entity: e,
        bounds: { minX: 0, maxX: 0, minY: 0, maxY: 0, minZ: 0, maxZ: 0 },
        hasTriggeredCollision: false,
        hasTriggeredSkillCheck: false,
        rollPitch: 0,
        rollSpeedZ: -2.2, // Rolls towards runner down alley
        slideX: 0,
        slideCenter: 0,
        slideSpeed: 0,
        slidePhase: 0,
        slideAmplitude: 0,
        dustTimer: 0,
      });
    }

    // -------------------------------------------------------------------------
    // 4. SLIDING STREET GATE BARRIER (Newar Courtyard Lattice Gate - Dha)
    // -------------------------------------------------------------------------
    const gateWoodMat = new StandardMaterial();
    gateWoodMat.diffuse = new Color(0.24, 0.14, 0.08); // Dark Newar Sal timber
    gateWoodMat.gloss = 0.25;
    gateWoodMat.update();

    const latticeMat = new StandardMaterial();
    latticeMat.diffuse = new Color(0.36, 0.22, 0.12);
    latticeMat.gloss = 0.2;
    latticeMat.update();

    const brassBossMat = new StandardMaterial();
    brassBossMat.diffuse = new Color(0.85, 0.7, 0.22); // Antique brass central latch
    brassBossMat.useMetalness = true;
    brassBossMat.metalness = 0.7;
    brassBossMat.gloss = 0.65;
    brassBossMat.update();

    const ironRailMat = new StandardMaterial();
    ironRailMat.diffuse = new Color(0.18, 0.18, 0.2); // Weathered dark iron runner track
    ironRailMat.useMetalness = true;
    ironRailMat.metalness = 0.6;
    ironRailMat.gloss = 0.4;
    ironRailMat.update();

    const lanternMat = new StandardMaterial();
    lanternMat.diffuse = new Color(0.95, 0.8, 0.3); // Warm brass hanging oil lamp
    lanternMat.emissive = new Color(0.5, 0.35, 0.1);
    lanternMat.useMetalness = true;
    lanternMat.metalness = 0.8;
    lanternMat.gloss = 0.7;
    lanternMat.update();

    for (let i = 0; i < 6; i++) {
      const e = new Entity(`SlidingGate_${i}`);

      // Heavy vertical timber posts (Left & Right)
      const postL = new Entity('PostL');
      postL.addComponent('render', { type: 'box' });
      postL.setLocalScale(0.18, 2.3, 0.24);
      postL.setLocalPosition(-0.66, 1.15, 0);
      if (postL.render) postL.render.material = gateWoodMat;
      e.addChild(postL);

      const postR = new Entity('PostR');
      postR.addComponent('render', { type: 'box' });
      postR.setLocalScale(0.18, 2.3, 0.24);
      postR.setLocalPosition(0.66, 1.15, 0);
      if (postR.render) postR.render.material = gateWoodMat;
      e.addChild(postR);

      // Carved top horizontal lintel beam
      const lintel = new Entity('Lintel');
      lintel.addComponent('render', { type: 'box' });
      lintel.setLocalScale(1.58, 0.26, 0.32);
      lintel.setLocalPosition(0, 2.22, 0);
      if (lintel.render) lintel.render.material = gateWoodMat;
      e.addChild(lintel);

      // Bottom threshold runner beam
      const threshold = new Entity('Threshold');
      threshold.addComponent('render', { type: 'box' });
      threshold.setLocalScale(1.5, 0.16, 0.28);
      threshold.setLocalPosition(0, 0.1, 0);
      if (threshold.render) threshold.render.material = gateWoodMat;
      e.addChild(threshold);

      // Decorative central wooden lattice panels
      for (let bar = -2; bar <= 2; bar++) {
        const vBar = new Entity(`VBar_${bar}`);
        vBar.addComponent('render', { type: 'box' });
        vBar.setLocalScale(0.08, 1.9, 0.1);
        vBar.setLocalPosition(bar * 0.22, 1.15, 0);
        if (vBar.render) vBar.render.material = latticeMat;
        e.addChild(vBar);
      }

      // 3 horizontal crossbars
      for (let h = 0; h < 3; h++) {
        const hBar = new Entity(`HBar_${h}`);
        hBar.addComponent('render', { type: 'box' });
        hBar.setLocalScale(1.35, 0.08, 0.1);
        hBar.setLocalPosition(0, 0.55 + h * 0.6, 0);
        if (hBar.render) hBar.render.material = latticeMat;
        e.addChild(hBar);
      }

      // Ornamental center brass medallion boss
      const brassBoss = new Entity('BrassBoss');
      brassBoss.addComponent('render', { type: 'cylinder' });
      brassBoss.setLocalScale(0.24, 0.12, 0.24);
      brassBoss.setLocalPosition(0, 1.15, 0);
      brassBoss.setLocalEulerAngles(90, 0, 0);
      if (brassBoss.render) brassBoss.render.material = brassBossMat;
      e.addChild(brassBoss);

      // Dynamic swinging brass oil lamps (hang from top lintel, swing with slide inertia)
      const lampL = new Entity('LampL');
      lampL.addComponent('render', { type: 'cylinder' });
      lampL.setLocalScale(0.12, 0.22, 0.12);
      lampL.setLocalPosition(-0.42, 2.05, 0);
      if (lampL.render) lampL.render.material = lanternMat;
      e.addChild(lampL);

      const lampR = new Entity('LampR');
      lampR.addComponent('render', { type: 'cylinder' });
      lampR.setLocalScale(0.12, 0.22, 0.12);
      lampR.setLocalPosition(0.42, 2.05, 0);
      if (lampR.render) lampR.render.material = lanternMat;
      e.addChild(lampR);

      e.enabled = false;
      this.rootEntity.addChild(e);

      // Separate Ground Runner Track Rail (Stationary on cobblestone, spans both lanes)
      const guideTrackEntity = new Entity(`GuideTrack_${i}`);
      const ironRail = new Entity('IronRail');
      ironRail.addComponent('render', { type: 'box' });
      ironRail.setLocalScale(2.5, 0.03, 0.22); // Spans 2.5m across sliding lane pair
      ironRail.setLocalPosition(0, 0.015, 0);
      if (ironRail.render) ironRail.render.material = ironRailMat;
      guideTrackEntity.addChild(ironRail);
      ironRail.enabled = false; // replaced by the full-width runner rail below
      art.gateFrame(guideTrackEntity);
      art.sign(e, 'DODGE', 1.5, 1.0, 0.2);

      this.rootEntity.addChild(guideTrackEntity);
      art.finish(guideTrackEntity);
      guideTrackEntity.enabled = false;

      this.slidingGatePool.push({
        id: 300 + i,
        type: 'SLIDING_GATE',
        lane: 0,
        z: 0,
        entity: e,
        guideTrackEntity,
        bounds: { minX: 0, maxX: 0, minY: 0, maxY: 0, minZ: 0, maxZ: 0 },
        hasTriggeredCollision: false,
        hasTriggeredSkillCheck: false,
        rollPitch: 0,
        rollSpeedZ: 0,
        slideX: 0,
        slideCenter: 0,
        slideSpeed: 2.4,
        slidePhase: 0,
        slideAmplitude: 1.05,
        dustTimer: 0,
      });
    }

    // -------------------------------------------------------------------------
    // 5. OVERHEAD BEAM (Carved Ancient Newari Timber Beam with Bells)
    // -------------------------------------------------------------------------
    const timberBeamMat = new StandardMaterial();
    timberBeamMat.diffuse = new Color(0.24, 0.15, 0.09); // Dark carved wood
    timberBeamMat.gloss = 0.25;
    timberBeamMat.update();

    const beamGarlandMat = new StandardMaterial();
    beamGarlandMat.diffuse = new Color(0.95, 0.58, 0.08); // Festive Marigold
    beamGarlandMat.gloss = 0.3;
    beamGarlandMat.update();

    const bellMat = new StandardMaterial();
    bellMat.diffuse = new Color(0.85, 0.68, 0.22); // Gilded Bronze Bell
    bellMat.useMetalness = true;
    bellMat.metalness = 0.6;
    bellMat.gloss = 0.7;
    bellMat.update();

    for (let i = 0; i < 10; i++) {
      const e = new Entity(`OverheadBeam_${i}`);

      // Left Pillar Post
      const pillarL = new Entity('PillarL');
      pillarL.addComponent('render', { type: 'box' });
      pillarL.setLocalScale(0.18, 2.3, 0.25);
      pillarL.setLocalPosition(-0.95, 1.15, 0);
      if (pillarL.render) pillarL.render.material = timberBeamMat;
      e.addChild(pillarL);

      // Right Pillar Post
      const pillarR = new Entity('PillarR');
      pillarR.addComponent('render', { type: 'box' });
      pillarR.setLocalScale(0.18, 2.3, 0.25);
      pillarR.setLocalPosition(0.95, 1.15, 0);
      if (pillarR.render) pillarR.render.material = timberBeamMat;
      e.addChild(pillarR);

      // Heavy Carved Horizontal Beam spanning lane at Y = 1.25m
      const crossbeam = new Entity('Crossbeam');
      crossbeam.addComponent('render', { type: 'box' });
      crossbeam.setLocalScale(2.0, 0.38, 0.32);
      crossbeam.setLocalPosition(0, 1.26, 0);
      if (crossbeam.render) crossbeam.render.material = timberBeamMat;
      e.addChild(crossbeam);
      // Solid upper panel closes the tempting false jump opening.
      art.box(e, 'SolidUpperPanel', [2.0, 1.05, 0.32], [0, 1.95, 0], timberBeamMat);
      art.sign(e, 'SLIDE', 1.65, 1.2, 0.18);

      // Hanging marigold garland festoon underneath
      const garland = new Entity('Garland');
      garland.addComponent('render', { type: 'box' });
      garland.setLocalScale(1.7, 0.12, 0.1);
      garland.setLocalPosition(0, 1.01, 0);
      if (garland.render) garland.render.material = beamGarlandMat;
      e.addChild(garland);

      // 3 Hanging Ceremonial Bells underneath (clearance under bell rim is 0.76m)
      const bellX = [-0.5, 0, 0.5];
      for (const bx of bellX) {
        const bell = new Entity(`Bell_${bx}`);
        bell.addComponent('render', { type: 'cylinder' });
        bell.setLocalScale(0.14, 0.18, 0.14);
        bell.setLocalPosition(bx, 0.86, 0);
        if (bell.render) bell.render.material = bellMat;
        e.addChild(bell);
      }

      this.rootEntity.addChild(e);
      art.finish(e);
      e.enabled = false;
      this.overheadBeamPool.push({
        id: 400 + i,
        type: 'OVERHEAD_BEAM',
        lane: 0,
        z: 0,
        entity: e,
        bounds: { minX: 0, maxX: 0, minY: 0, maxY: 0, minZ: 0, maxZ: 0 },
        hasTriggeredCollision: false,
        hasTriggeredSkillCheck: false,
        rollPitch: 0,
        rollSpeedZ: 0,
        slideX: 0,
        slideCenter: 0,
        slideSpeed: 0,
        slidePhase: 0,
        slideAmplitude: 0,
        dustTimer: 0,
      });
    }

    // -------------------------------------------------------------------------
    // 6. GHAT WOODEN STEPS (Sacred River Causeway - Stepped Timber Hurdle)
    // -------------------------------------------------------------------------
    const ghatWoodMat = new StandardMaterial();
    ghatWoodMat.diffuse = new Color(0.28, 0.18, 0.11); // Dark Sal timber
    ghatWoodMat.gloss = 0.22;
    ghatWoodMat.update();

    const ghatRiserMat = new StandardMaterial();
    ghatRiserMat.diffuse = new Color(0.68, 0.38, 0.12); // Warm carved amber-teak upper hurdle for instant contrast
    ghatRiserMat.emissive = new Color(0.08, 0.04, 0.01);
    ghatRiserMat.gloss = 0.22;
    ghatRiserMat.update();

    const ghatBrassMat = new StandardMaterial();
    ghatBrassMat.diffuse = new Color(0.95, 0.78, 0.24); // Luminous antique brass corner brackets
    ghatBrassMat.useMetalness = true;
    ghatBrassMat.metalness = 0.65;
    ghatBrassMat.gloss = 0.65;
    ghatBrassMat.update();

    const riverFoamMat = new StandardMaterial();
    riverFoamMat.diffuse = new Color(0.80, 0.94, 1.0); // Shimmering water foam underneath
    riverFoamMat.emissive = new Color(0.25, 0.45, 0.60);
    riverFoamMat.opacity = 0.75;
    riverFoamMat.blendType = 2;
    riverFoamMat.update();

    for (let i = 0; i < 6; i++) {
      const e = new Entity(`GhatSteps_${i}`);

      // Stepped Timber Boardwalk Plinth
      const step1 = new Entity('StepBase');
      step1.addComponent('render', { type: 'box' });
      step1.setLocalScale(1.65, 0.22, 0.55);
      step1.setLocalPosition(0, 0.11, 0);
      if (step1.render) step1.render.material = ghatWoodMat;
      e.addChild(step1);

      // Upper Stepped Hurdle Plank (Total hurdle height reaches 0.44m)
      const step2 = new Entity('StepTop');
      step2.addComponent('render', { type: 'box' });
      step2.setLocalScale(1.72, 0.22, 0.32);
      step2.setLocalPosition(0, 0.33, -0.08);
      if (step2.render) step2.render.material = ghatRiserMat;
      e.addChild(step2);

      // Brass Corner Protector Brackets
      for (const bx of [-0.8, 0.8]) {
        const bracket = new Entity(`Bracket_${bx}`);
        bracket.addComponent('render', { type: 'box' });
        bracket.setLocalScale(0.12, 0.42, 0.34);
        bracket.setLocalPosition(bx, 0.22, -0.06);
        if (bracket.render) bracket.render.material = ghatBrassMat;
        e.addChild(bracket);
      }

      // River Water Foam Strip underneath the bridge plank gap
      const foam = new Entity('RiverFoamGap');
      foam.addComponent('render', { type: 'box' });
      foam.setLocalScale(1.58, 0.04, 0.22);
      foam.setLocalPosition(0, 0.02, 0.22);
      if (foam.render) foam.render.material = riverFoamMat;
      e.addChild(foam);

      art.sign(e, 'JUMP', 0.33, 0.72, 0.10);

      e.enabled = false;
      this.rootEntity.addChild(e);
      this.ghatStepsPool.push({
        id: 500 + i,
        type: 'GHAT_STEPS',
        lane: 0,
        z: 0,
        entity: e,
        bounds: { minX: 0, maxX: 0, minY: 0, maxY: 0, minZ: 0, maxZ: 0 },
        hasTriggeredCollision: false,
        hasTriggeredSkillCheck: false,
        rollPitch: 0,
        rollSpeedZ: 0,
        slideX: 0,
        slideCenter: 0,
        slideSpeed: 0,
        slidePhase: 0,
        slideAmplitude: 0,
        dustTimer: 0,
      });
    }

    // -------------------------------------------------------------------------
    // 7. SUSPENSION BRIDGE ROPE (Sacred River Causeway - Low Drooped Hemp Cables)
    // -------------------------------------------------------------------------
    const bridgePylonMat = new StandardMaterial();
    bridgePylonMat.diffuse = new Color(0.22, 0.14, 0.09); // Dark suspension tower timber
    bridgePylonMat.gloss = 0.25;
    bridgePylonMat.update();

    const hempCableMat = new StandardMaterial();
    hempCableMat.diffuse = new Color(0.58, 0.44, 0.26); // Braided hemp suspension rope
    hempCableMat.gloss = 0.15;
    hempCableMat.update();

    const lanternBronzeMat = new StandardMaterial();
    lanternBronzeMat.diffuse = new Color(0.92, 0.78, 0.28); // Hanging river brass lanterns
    lanternBronzeMat.emissive = new Color(0.55, 0.38, 0.10);
    lanternBronzeMat.useMetalness = true;
    lanternBronzeMat.metalness = 0.75;
    lanternBronzeMat.gloss = 0.7;
    lanternBronzeMat.update();

    // Shared river blue sign material for bridge rope (distinct from amber street beam)
    const ropeSignMat = new StandardMaterial();
    ropeSignMat.name = 'Instruction: BRIDGE_ROPE_SLIDE';
    const ropeCanvas = document.createElement('canvas');
    ropeCanvas.width = 512;
    ropeCanvas.height = 192;
    const ropeCtx = ropeCanvas.getContext('2d')!;
    ropeCtx.fillStyle = '#1565c0'; // Distinct river blue, clearly different from beam's amber
    ropeCtx.fillRect(0, 0, 512, 192);
    ropeCtx.strokeStyle = '#ffffff';
    ropeCtx.lineWidth = 18;
    ropeCtx.strokeRect(9, 9, 494, 174);
    ropeCtx.fillStyle = '#ffffff';
    ropeCtx.textAlign = 'center';
    ropeCtx.textBaseline = 'middle';
    ropeCtx.font = '900 94px sans-serif';
    ropeCtx.fillText('SLIDE', 256, 103);
    const ropeTex = new Texture(this.app.graphicsDevice, { mipmaps: true });
    ropeTex.setSource(ropeCanvas);
    ropeSignMat.diffuseMap = ropeTex;
    ropeSignMat.emissiveMap = ropeTex;
    ropeSignMat.emissive = new Color(0.2, 0.3, 0.4);
    ropeSignMat.gloss = 0.08;
    ropeSignMat.update();

    for (let i = 0; i < 6; i++) {
      const e = new Entity(`BridgeRope_${i}`);

      // Left Suspension Pylon Post
      const pylonL = new Entity('PylonL');
      pylonL.addComponent('render', { type: 'box' });
      pylonL.setLocalScale(0.18, 2.4, 0.22);
      pylonL.setLocalPosition(-0.95, 1.2, 0);
      if (pylonL.render) pylonL.render.material = bridgePylonMat;
      e.addChild(pylonL);

      // Right Suspension Pylon Post
      const pylonR = new Entity('PylonR');
      pylonR.addComponent('render', { type: 'box' });
      pylonR.setLocalScale(0.18, 2.4, 0.22);
      pylonR.setLocalPosition(0.95, 1.2, 0);
      if (pylonR.render) pylonR.render.material = bridgePylonMat;
      e.addChild(pylonR);

      // Top Timber Stabilizer Strut
      const strut = new Entity('Strut');
      strut.addComponent('render', { type: 'box' });
      strut.setLocalScale(1.95, 0.12, 0.14);
      strut.setLocalPosition(0, 2.32, 0);
      if (strut.render) strut.render.material = bridgePylonMat;
      e.addChild(strut);

      // Low-Slung Sagging Braided Hemp Suspension Rope Cable (spanning lane at Y = 1.22m)
      const cable = new Entity('HempCable');
      cable.addComponent('render', { type: 'box' });
      cable.setLocalScale(1.9, 0.14, 0.16);
      cable.setLocalPosition(0, 1.22, 0);
      if (cable.render) cable.render.material = hempCableMat;
      e.addChild(cable);

      // 2 Hanging Fisherman Oil Lamps (Clearance underneath is 0.74m)
      for (const lx of [-0.45, 0.45]) {
        const lamp = new Entity(`RiverLamp_${lx}`);
        lamp.addComponent('render', { type: 'cylinder' });
        lamp.setLocalScale(0.14, 0.24, 0.14);
        lamp.setLocalPosition(lx, 0.92, 0);
        if (lamp.render) lamp.render.material = lanternBronzeMat;
        e.addChild(lamp);
      }

      // Distinct Bridge Rope Action Cue Sign (River blue SLIDE sign)
      const ropeSign = new Entity('Cue_SLIDE');
      ropeSign.addComponent('render', { type: 'box', material: ropeSignMat });
      ropeSign.setLocalScale(1.15, 1.15 * 0.375, 0.025);
      ropeSign.setLocalPosition(0, 1.48, 0.12);
      e.addChild(ropeSign);

      // Clearer silhouette at clearance height (0.72m):
      // Upper suspension drape cables from pylons to central strut
      const drapeL = new Entity('SuspensionDrapeL');
      drapeL.addComponent('render', { type: 'box', material: hempCableMat });
      drapeL.setLocalScale(1.1, 0.06, 0.06);
      drapeL.setLocalPosition(-0.48, 1.82, 0);
      drapeL.setLocalEulerAngles(0, 0, -32);
      e.addChild(drapeL);

      const drapeR = new Entity('SuspensionDrapeR');
      drapeR.addComponent('render', { type: 'box', material: hempCableMat });
      drapeR.setLocalScale(1.1, 0.06, 0.06);
      drapeR.setLocalPosition(0.48, 1.82, 0);
      drapeR.setLocalEulerAngles(0, 0, 32);
      e.addChild(drapeR);

      e.enabled = false;
      this.rootEntity.addChild(e);
      this.bridgeRopePool.push({
        id: 600 + i,
        type: 'BRIDGE_ROPE',
        lane: 0,
        z: 0,
        entity: e,
        bounds: { minX: 0, maxX: 0, minY: 0, maxY: 0, minZ: 0, maxZ: 0 },
        hasTriggeredCollision: false,
        hasTriggeredSkillCheck: false,
        rollPitch: 0,
        rollSpeedZ: 0,
        slideX: 0,
        slideCenter: 0,
        slideSpeed: 0,
        slidePhase: 0,
        slideAmplitude: 0,
        dustTimer: 0,
      });
    }

    // -------------------------------------------------------------------------
    // 8. PRAYER FLAG GALE (Himalayan Temple Hill - Fluttering Wind Pennants)
    // -------------------------------------------------------------------------
    const bambooPoleMat = new StandardMaterial();
    bambooPoleMat.diffuse = new Color(0.68, 0.54, 0.30); // Weathered golden bamboo
    bambooPoleMat.gloss = 0.25;
    bambooPoleMat.update();

    const prayerRopeMat = new StandardMaterial();
    prayerRopeMat.diffuse = new Color(0.52, 0.42, 0.26);
    prayerRopeMat.gloss = 0.15;
    prayerRopeMat.update();

    // 5 Traditional Tibetan Lung-ta Flag Colors
    const lungTaColors = [
      new Color(0.18, 0.45, 0.92), // Blue (Sky)
      new Color(0.92, 0.92, 0.92), // White (Air)
      new Color(0.88, 0.18, 0.15), // Red (Fire)
      new Color(0.15, 0.72, 0.28), // Green (Water)
      new Color(0.95, 0.82, 0.14), // Yellow (Earth)
    ];
    const flagMats: StandardMaterial[] = lungTaColors.map((c) => {
      const m = new StandardMaterial();
      m.diffuse = c;
      m.gloss = 0.3;
      m.update();
      return m;
    });

    const windStreamerMat = new StandardMaterial();
    windStreamerMat.diffuse = new Color(0.80, 0.96, 1.0); // Translucent mountain wind ribbon (signals soft brush hazard)
    windStreamerMat.emissive = new Color(0.45, 0.78, 1.0);
    windStreamerMat.opacity = 0.58;
    windStreamerMat.blendType = 2; // pc.BLEND_NORMAL
    windStreamerMat.update();

    for (let i = 0; i < 6; i++) {
      const e = new Entity(`PrayerFlagGale_${i}`);

      // Left Bamboo Flagpole
      const poleL = new Entity('PoleL');
      poleL.addComponent('render', { type: 'cylinder' });
      poleL.setLocalScale(0.12, 2.6, 0.12);
      poleL.setLocalPosition(-0.95, 1.3, 0);
      if (poleL.render) poleL.render.material = bambooPoleMat;
      e.addChild(poleL);

      // Right Bamboo Flagpole
      const poleR = new Entity('PoleR');
      poleR.addComponent('render', { type: 'cylinder' });
      poleR.setLocalScale(0.12, 2.6, 0.12);
      poleR.setLocalPosition(0.95, 1.3, 0);
      if (poleR.render) poleR.render.material = bambooPoleMat;
      e.addChild(poleR);

      // Tension Cord spanning lane at Y = 1.3m
      const rope = new Entity('FlagCord');
      rope.addComponent('render', { type: 'box' });
      rope.setLocalScale(1.95, 0.04, 0.04);
      rope.setLocalPosition(0, 1.3, 0);
      if (rope.render) rope.render.material = prayerRopeMat;
      e.addChild(rope);

      // 5 Fluttering Tibetan Prayer Flags
      const flagX = [-0.64, -0.32, 0.0, 0.32, 0.64];
      for (let f = 0; f < 5; f++) {
        const flag = new Entity(`Flag_${f}`);
        flag.addComponent('render', { type: 'box' });
        flag.setLocalScale(0.24, 0.36, 0.02);
        flag.setLocalPosition(flagX[f], 1.08, 0);
        if (flag.render) flag.render.material = flagMats[f];
        e.addChild(flag);
      }

      // Mountain Crosswind Gust Shimmer Ribbon across flags
      const windRibbon = new Entity('WindRibbon');
      windRibbon.addComponent('render', { type: 'box' });
      windRibbon.setLocalScale(1.85, 0.42, 0.04);
      windRibbon.setLocalPosition(0, 1.12, 0);
      if (windRibbon.render) windRibbon.render.material = windStreamerMat;
      e.addChild(windRibbon);

      art.sign(e, 'SLIDE', 1.62, 1.05, 0.05);

      e.enabled = false;
      this.rootEntity.addChild(e);
      this.prayerFlagGalePool.push({
        id: 700 + i,
        type: 'PRAYER_FLAG_GALE',
        lane: 0,
        z: 0,
        entity: e,
        bounds: { minX: 0, maxX: 0, minY: 0, maxY: 0, minZ: 0, maxZ: 0 },
        hasTriggeredCollision: false,
        hasTriggeredSkillCheck: false,
        rollPitch: 0,
        rollSpeedZ: 0,
        slideX: 0,
        slideCenter: 0,
        slideSpeed: 0,
        slidePhase: 0,
        slideAmplitude: 0,
        dustTimer: 0,
      });
    }

    // -------------------------------------------------------------------------
    // 9. PULU KISI — THE WHITE ELEPHANT (Dynamic Crossroad Runner Hazard)
    // -------------------------------------------------------------------------
    const pkClothMat = new StandardMaterial();
    pkClothMat.diffuse = new Color(0.95, 0.94, 0.91); // Woven white cloth frame
    pkClothMat.gloss = 0.2;
    pkClothMat.update();

    const pkCrimsonMat = new StandardMaterial();
    pkCrimsonMat.diffuse = new Color(0.82, 0.12, 0.18); // Ceremonial Jhula saddle blanket
    pkCrimsonMat.gloss = 0.45;
    pkCrimsonMat.update();

    const pkGoldMat = new StandardMaterial();
    pkGoldMat.diffuse = new Color(0.96, 0.78, 0.22); // Golden brocade border trim
    pkGoldMat.useMetalness = true;
    pkGoldMat.metalness = 0.65;
    pkGoldMat.gloss = 0.6;
    pkGoldMat.update();

    const pkBellMat = new StandardMaterial();
    pkBellMat.diffuse = new Color(0.92, 0.76, 0.16); // Resonant neck Ghangla bell
    pkBellMat.useMetalness = true;
    pkBellMat.metalness = 0.85;
    pkBellMat.gloss = 0.7;
    pkBellMat.update();

    if (ANIME_LOOK) {
      applyToon(pkClothMat);
      applyToon(pkCrimsonMat);
      applyToon(pkGoldMat);
      applyToon(pkBellMat);
    }

    for (let i = 0; i < 4; i++) {
      const e = new Entity(`PuluKisi_${i}`);
      // This ground-level pivot scales both visuals without changing the world-space collider.
      e.setLocalScale(PULU_VISUAL_SCALE, PULU_VISUAL_SCALE, PULU_VISUAL_SCALE);

      // Stylized Procedural Fallback Elephant (Guarantees instant visibility while GLB parses)
      const fallback = new Entity('ProceduralFallback');

      // Wicker Barrel Torso
      const torso = new Entity('Torso');
      torso.addComponent('render', { type: 'cylinder' });
      torso.setLocalScale(1.08, 1.35, 1.08);
      torso.setLocalEulerAngles(90, 0, 0);
      torso.setLocalPosition(0, 0.85, 0);
      if (torso.render) torso.render.material = pkClothMat;
      fallback.addChild(torso);

      // Head Dome
      const head = new Entity('Head');
      head.addComponent('render', { type: 'sphere' });
      head.setLocalScale(0.92, 0.88, 0.88);
      head.setLocalPosition(0, 1.12, -0.72);
      if (head.render) head.render.material = pkClothMat;
      fallback.addChild(head);

      // Curved Trunk
      const trunk = new Entity('Trunk');
      trunk.addComponent('render', { type: 'cylinder' });
      trunk.setLocalScale(0.24, 0.62, 0.24);
      trunk.setLocalEulerAngles(-24, 0, 0);
      trunk.setLocalPosition(0, 0.68, -1.18);
      if (trunk.render) trunk.render.material = pkClothMat;
      fallback.addChild(trunk);

      // Crimson Saddle Blanket (Jhula)
      const saddle = new Entity('Saddle');
      saddle.addComponent('render', { type: 'box' });
      saddle.setLocalScale(1.16, 0.52, 1.15);
      saddle.setLocalPosition(0, 0.92, 0);
      if (saddle.render) saddle.render.material = pkCrimsonMat;
      fallback.addChild(saddle);

      // Golden Neck Bell
      const bell = new Entity('Bell');
      bell.addComponent('render', { type: 'sphere' });
      bell.setLocalScale(0.24, 0.28, 0.24);
      bell.setLocalPosition(0, 0.54, -0.74);
      if (bell.render) bell.render.material = pkBellMat;
      fallback.addChild(bell);

      // 4 Legs
      for (const lx of [-0.34, 0.34]) {
        for (const lz of [-0.48, 0.48]) {
          const leg = new Entity(`Leg_${lx}_${lz}`);
          leg.addComponent('render', { type: 'cylinder' });
          leg.setLocalScale(0.26, 0.58, 0.26);
          leg.setLocalPosition(lx, 0.29, lz);
          if (leg.render) leg.render.material = pkClothMat;
          fallback.addChild(leg);
        }
      }

      e.addChild(fallback);
      e.setPosition(0, ObstacleManager.PULU_PARK_Y, 0); // parked, stays enabled (see PULU_PARK_Y)
      this.rootEntity.addChild(e);

      const obstacleRecord: ActiveObstacle = {
        id: 800 + i,
        type: 'PULU_KISI_CROSSING',
        lane: 0,
        z: 0,
        entity: e,
        bounds: { minX: 0, maxX: 0, minY: 0, maxY: 0, minZ: 0, maxZ: 0 },
        hasTriggeredCollision: false,
        hasTriggeredSkillCheck: false,
        rollPitch: 0,
        rollSpeedZ: 0,
        slideX: 0,
        slideCenter: 0,
        slideSpeed: 5.4,
        slidePhase: 0,
        slideAmplitude: 0,
        dustTimer: 0,
        puluDirection: 1,
        puluIsDashing: false,
        puluAnimTime: 0,
        puluBellTimer: 0,
        puluStepTimer: 0,
      };

      // Asynchronously load the detailed stylized 3D rigged model
      this.app.assets.loadFromUrl(assetUrl('models/pulu_kisi.glb'), 'container', (err, asset) => {
        if (!err && asset && asset.resource) {
          const modelEntity = (asset.resource as any).instantiateRenderEntity();
          if (modelEntity) {
            modelEntity.name = 'PuluKisi_3D_Rig';
            e.addChild(modelEntity);
            fallback.enabled = false;
            if (ANIME_LOOK) {
              applyAnimeLookToEntity(modelEntity, true, 0.025, undefined, { rim: true });
            }
            const groupId = batchArticulatedModel(this.app, `PuluKisiBatch_${i}`, modelEntity);
            if (groupId !== undefined) this.puluBatchGroups.set(obstacleRecord, groupId);
            this.updatePuluBatchVisibility();

            obstacleRecord.puluJoints = {
              bodyNode: modelEntity.findByName(PULU_RIG_JOINTS.body) as Entity,
              headNode: modelEntity.findByName(PULU_RIG_JOINTS.head) as Entity,
              trunkNode: modelEntity.findByName(PULU_RIG_JOINTS.trunk) as Entity,
              leftEarNode: modelEntity.findByName(PULU_RIG_JOINTS.leftEar) as Entity,
              rightEarNode: modelEntity.findByName(PULU_RIG_JOINTS.rightEar) as Entity,
              bellNode: modelEntity.findByName(PULU_RIG_JOINTS.bell) as Entity,
              tailNode: modelEntity.findByName(PULU_RIG_JOINTS.tail) as Entity,
              flLegNode: modelEntity.findByName(PULU_RIG_JOINTS.frontLeftLeg) as Entity,
              frLegNode: modelEntity.findByName(PULU_RIG_JOINTS.frontRightLeg) as Entity,
              blLegNode: modelEntity.findByName(PULU_RIG_JOINTS.backLeftLeg) as Entity,
              brLegNode: modelEntity.findByName(PULU_RIG_JOINTS.backRightLeg) as Entity,
            };
          }
        }
      });

      this.puluKisiPool.push(obstacleRecord);
      const crossing = new Entity(`CrossingContext_${i}`);
      art.crossing(crossing);
      this.rootEntity.addChild(crossing);
      art.finish(crossing);
      crossing.enabled = false;
      obstacleRecord.guideTrackEntity = crossing;
    }

    this.loadObstacleTextures([
      { url: 'models/textures/tex_hazard_chevron.webp', mat: lowMat, repeat: new Vec2(2, 1) },
      { url: 'models/textures/tex_timber_sal.webp', mat: legMat, repeat: new Vec2(1, 2) },
      { url: 'models/textures/tex_matka_pottery.webp', mat: potClayMat, repeat: new Vec2(1, 1), tint: new Color(0.55, 0.35, 0.25) },
      { url: 'models/textures/tex_timber_sal.webp', mat: potRimMat, repeat: new Vec2(1, 1) },
      { url: 'models/textures/tex_timber_sal.webp', mat: gateWoodMat, repeat: new Vec2(1, 3) },
      { url: 'models/textures/tex_window_akijhya.webp', mat: latticeMat, repeat: new Vec2(1, 2) },
      { url: 'models/textures/tex_bronze_wheel.webp', mat: brassBossMat, repeat: new Vec2(1, 1), metalness: 0.7, gloss: 0.65 },
      { url: 'models/textures/tex_stone_bridge.webp', mat: ironRailMat, repeat: new Vec2(2, 1) },
      { url: 'models/textures/tex_lantern_amber.webp', mat: lanternMat, repeat: new Vec2(1, 1), emissive: true, emissiveColor: new Color(0.9, 0.6, 0.15) },
      { url: 'models/textures/tex_timber_sal.webp', mat: timberBeamMat, repeat: new Vec2(2, 1) },
      { url: 'models/textures/tex_bronze_wheel.webp', mat: bellMat, repeat: new Vec2(1, 1), metalness: 0.6, gloss: 0.7 },
      { url: 'models/textures/tex_timber_sal.webp', mat: ghatWoodMat, repeat: new Vec2(2, 1) },
      { url: 'models/textures/tex_timber_sal.webp', mat: ghatRiserMat, repeat: new Vec2(2, 1) },
      { url: 'models/textures/tex_bronze_wheel.webp', mat: ghatBrassMat, repeat: new Vec2(1, 1), metalness: 0.65, gloss: 0.6 },
      { url: 'models/textures/tex_timber_sal.webp', mat: bridgePylonMat, repeat: new Vec2(1, 4) },
      { url: 'models/textures/tex_timber_sal.webp', mat: hempCableMat, repeat: new Vec2(3, 1) },
      { url: 'models/textures/tex_lantern_amber.webp', mat: lanternBronzeMat, repeat: new Vec2(1, 1), emissive: true, emissiveColor: new Color(0.9, 0.6, 0.15) },
      { url: 'models/textures/tex_timber_sal.webp', mat: bambooPoleMat, repeat: new Vec2(1, 4) },
    ]);
  }

  private loadObstacleTextures(targets: {
    url: string;
    mat: StandardMaterial;
    repeat?: Vec2;
    emissive?: boolean;
    emissiveColor?: Color;
    metalness?: number;
    gloss?: number;
    tint?: Color;
  }[]): void {
    for (const t of targets) {
      this.app.assets.loadFromUrl(assetUrl(t.url), 'texture', (err, asset) => {
        if (!err && asset && asset.resource) {
          const tex = asset.resource as Texture;
          t.mat.diffuseMap = tex;
          t.mat.diffuse = t.tint ?? new Color(1, 1, 1);
          if (t.repeat) {
            t.mat.diffuseMapTiling = t.repeat;
          }
          if (t.emissive) {
            t.mat.emissiveMap = tex;
            if (t.repeat) t.mat.emissiveMapTiling = t.repeat;
            t.mat.emissive = t.emissiveColor || new Color(0.85, 0.55, 0.15);
          }
          if (t.metalness !== undefined) {
            t.mat.useMetalness = true;
            t.mat.metalness = t.metalness;
          }
          if (t.gloss !== undefined) {
            t.mat.gloss = t.gloss;
          }
          t.mat.update();
        }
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

  public setSeed(newSeed: number): void {
    this.seed = newSeed;
    this.reset(newSeed);
  }

  public setRaceCourse(enabled: boolean): void { this.raceCourse = enabled; }

  public reset(seed = this.seed, startDistance = 0): void {
    this.seed = seed;
    this.currentPrngState = seed;
    this.animTime = 0;
    this.lastChargeCycle = -1;

    // Return all active obstacles to pool
    for (const obs of this.activeObstacles) {
      this.deactivateEntity(obs);
      obs.hasTriggeredSkillCheck = false;
      if (obs.guideTrackEntity) {
        obs.guideTrackEntity.enabled = false;
      }
      if (obs.type === 'LOW_BARRIER') {
        this.lowBarrierPool.push(obs);
      } else if (obs.type === 'TALL_BLOCK') {
        this.tallBlockPool.push(obs);
      } else if (obs.type === 'ROLLING_MATKA') {
        this.rollingMatkaPool.push(obs);
      } else if (obs.type === 'SLIDING_GATE') {
        this.slidingGatePool.push(obs);
      } else if (obs.type === 'OVERHEAD_BEAM') {
        this.overheadBeamPool.push(obs);
      } else if (obs.type === 'GHAT_STEPS') {
        this.ghatStepsPool.push(obs);
      } else if (obs.type === 'BRIDGE_ROPE') {
        this.bridgeRopePool.push(obs);
      } else if (obs.type === 'PRAYER_FLAG_GALE') {
        this.prayerFlagGalePool.push(obs);
      } else if (obs.type === 'PULU_KISI_CROSSING') {
        this.puluKisiPool.push(obs);
      }
    }
    this.activeObstacles = [];

    this.nextSpawnZ = Math.min(this.initialSpawnZ, -startDistance - 18);
    this.runwayRath.reset();
    this.specialCrossings.reset();
    this.updatePuluBatchVisibility();
  }

  private deactivateEntity(obs: ActiveObstacle): void {
    if (obs.type === 'PULU_KISI_CROSSING') {
      obs.puluRacePlan = undefined;
      obs.entity.setPosition(0, ObstacleManager.PULU_PARK_Y, obs.z);
    } else obs.entity.enabled = false;
  }

  /** Hide the batch of every parked Pulu Kisi (re-applied each update, so it survives a rebuild). */
  private updatePuluBatchVisibility(): void {
    if (!this.app.batcher) return;
    // getBatches is public in the engine but marked private in its type definitions.
    const batcher = this.app.batcher as unknown as { getBatches(id: number): { meshInstance: { visible: boolean } }[] };
    for (const [obs, groupId] of this.puluBatchGroups) {
      const visible = this.activeObstacles.includes(obs) && !obs.clearedByShield;
      for (const batch of batcher.getBatches(groupId)) batch.meshInstance.visible = visible;
    }
  }

  public update(dt: number, playerZ: number, runSpeed = 10.5, playerX = 0): void {
    this.animTime += dt;
    this.runwayRath.update(dt, playerZ);
    this.specialCrossings.update(dt, playerZ);
    const rath = this.runwayRath.getFootprint();

    // 1. Update dynamic kinematics for all active obstacles
    for (const obs of this.activeObstacles) {
      if (obs.clearedByShield) continue;
      const distToPlayer = Math.abs(obs.z - playerZ);

      if (obs.type === 'ROLLING_MATKA' && obs.rollSpeedZ !== 0) {
        const nextZ = obs.z + obs.rollSpeedZ * dt;
        if (rath && obs.lane === rath.openLane && obs.bounds.maxZ >= rath.minZ) {
          // Leave room for the oncoming rath to advance even after the pot stops.
          const secondsToRecycle = Math.max(0, playerZ + HAZARD_RECYCLE_DISTANCE - nextZ) / BASE_RUN_SPEED;
          const corridorEnd = rath.maxZ + MAX_RATH_ADVANCE_SPEED * secondsToRecycle;
          if (nextZ <= corridorEnd + MATKA_RATH_CLEARANCE) {
            obs.rollSpeedZ = 0;
            continue;
          }
        }
        obs.z = nextZ;

        // Realistic pitch rotation: dTheta = (speed / radius) * dt
        // Radius is 0.35m
        const angularVelocity = (Math.abs(obs.rollSpeedZ) / 0.35) * (180 / Math.PI);
        obs.rollPitch = (obs.rollPitch + angularVelocity * dt) % 360;

        // Realistic roll wobble (earthen pots have organic asymmetries)
        const wobbleRoll = Math.sin(obs.rollPitch * (Math.PI / 180) * 2.0) * 4.2;
        const wobbleYaw = Math.cos(obs.rollPitch * (Math.PI / 180)) * 2.0;

        const posX = RoadView.LANE_X[obs.lane];
        obs.entity.setPosition(posX, 0, obs.z);

        const rotator = obs.entity.findByName('PotRotator');
        if (rotator) {
          rotator.setLocalEulerAngles(obs.rollPitch, wobbleYaw, wobbleRoll);
        }

        // Pavement rolling dust puff emission
        obs.dustTimer += dt;
        if (obs.dustTimer >= 0.14) {
          obs.dustTimer = 0;
          if (this.onMatkaRollDustCb) {
            this.onMatkaRollDustCb(posX, 0.04, obs.z);
          }
        }

        // Rolling audio rumble feedback
        if (distToPlayer <= 16.0 && obs.z < playerZ && this.onMatkaAudioRumbleCb) {
          this.onMatkaAudioRumbleCb(distToPlayer);
        }

        // Update bounds
        const b = obs.bounds;
        b.minX = posX - 0.45;
        b.maxX = posX + 0.45;
        b.minY = 0.0;
        b.maxY = 0.72; // Jumpable! Tuku vault reaches 1.6m easily clearing 0.72m
        b.minZ = obs.z - 0.38;
        b.maxZ = obs.z + 0.38;
      } else if (obs.type === 'SLIDING_GATE') {
        // Smooth sinusoidal lateral oscillation between adjacent lanes
        obs.slidePhase += obs.slideSpeed * dt;
        const previousX = obs.slideX;
        obs.slideX = obs.slideCenter + gateTravel(obs.slidePhase) * obs.slideAmplitude;

        obs.entity.setPosition(obs.slideX, 0, obs.z);

        // Dynamic lantern inertia sway (swings opposite to acceleration)
        const lateralVel = dt > 0 ? (obs.slideX - previousX) / dt : 0;
        const swingAngle = -lateralVel * 12.0;

        const lampL = obs.entity.findByName('LampL');
        const lampR = obs.entity.findByName('LampR');
        if (lampL) lampL.setLocalEulerAngles(0, 0, swingAngle);
        if (lampR) lampR.setLocalEulerAngles(0, 0, swingAngle);

        // Proximity friction sound cue
        if (distToPlayer <= 14.0 && obs.z < playerZ && Math.abs(lateralVel) > 1.8 && this.onGateAudioSlideCb) {
          this.onGateAudioSlideCb(distToPlayer);
        }

        // Update bounds
        const b = obs.bounds;
        b.minX = obs.slideX - 0.74;
        b.maxX = obs.slideX + 0.74;
        b.minY = 0.0;
        b.maxY = 2.3; // Full height! Cannot jump over; must time dodge
        b.minZ = obs.z - 0.25;
        b.maxZ = obs.z + 0.25;
      } else if (obs.type === 'BRIDGE_ROPE') {
        // Dynamic suspension cable & hanging river oil lamp sway
        const lamp0 = obs.entity.findByName('RiverLamp_-0.45');
        const lamp1 = obs.entity.findByName('RiverLamp_0.45');
        const ropeSway = Math.sin(this.animTime * 2.8 + obs.id) * 14.0;
        if (lamp0) lamp0.setLocalEulerAngles(0, 0, ropeSway);
        if (lamp1) lamp1.setLocalEulerAngles(0, 0, -ropeSway);
      } else if (obs.type === 'PRAYER_FLAG_GALE') {
        if (obs.flagBreakTime !== undefined) {
          obs.flagBreakTime += dt;
          const t = Math.min(obs.flagBreakTime, 0.65);
          for (let f = 0; f < 5; f++) {
            const flag = obs.entity.findByName(`Flag_${f}`);
            flag?.setLocalPosition(-0.64 + f * 0.32, Math.max(0.04, 1.08 - 4 * t * t), t * 0.5);
            flag?.setLocalEulerAngles(t * 130, 0, (f - 2) * t * 20);
          }
          continue;
        }
        // Dynamic fluttering Tibetan Lung-ta prayer flags in mountain crosswind
        for (let f = 0; f < 5; f++) {
          const flag = obs.entity.findByName(`Flag_${f}`);
          if (flag) {
            const flutter = Math.sin(this.animTime * 8.5 + f * 1.3 + obs.id) * 22.0;
            const wave = Math.cos(this.animTime * 6.0 + f * 0.9) * 12.0;
            flag.setLocalEulerAngles(flutter, wave, 0);
          }
        }
        const ribbon = obs.entity.findByName('WindRibbon');
        if (ribbon) {
          const ribbonRoll = Math.sin(this.animTime * 7.0 + obs.id) * 8.0;
          ribbon.setLocalEulerAngles(0, 0, ribbonRoll);
        }

        // Crosswind gust ribbon particle timer
        obs.dustTimer += dt;
        if (obs.dustTimer >= 0.25 && distToPlayer <= 30.0) {
          obs.dustTimer = 0;
          if (this.onWindGaleCb) {
            const posX = RoadView.LANE_X[obs.lane];
            this.onWindGaleCb(posX, 1.15, obs.z);
          }
        }
      } else if (obs.type === 'PULU_KISI_CROSSING' && obs.puluMode === 'CHARGE') {
        this.updatePuluCharge(obs, dt, playerZ, playerX, runSpeed);
      } else if (obs.type === 'PULU_KISI_CROSSING') {
        // Dynamic Crossroad Runner Kinematics
        const distToPlayer = playerZ - obs.z; // Positive when runner is approaching ahead of crossing

        // Cross at the player's arrival time at every run speed. Advance only the part of the
        // first frame after the trigger, so a low frame rate doesn't start the crossing early.
        let dashDt = dt;
        if (!obs.puluIsDashing && distToPlayer / runSpeed <= CROSSING_LEAD_TIME) {
          obs.puluIsDashing = true;
          dashDt = Math.min(dt, Math.max(0, CROSSING_LEAD_TIME - distToPlayer / runSpeed));
        }
        if (!obs.puluIsDashing && distToPlayer / runSpeed <= 2.6) {
          obs.puluBellTimer = (obs.puluBellTimer || 0) + dt;
          if (obs.puluBellTimer >= 0.55) {
            obs.puluBellTimer = 0;
            this.onPuluKisiBellCb?.(Math.abs(distToPlayer));
          }
        }

        if (obs.puluIsDashing) {
          const dir = obs.puluDirection || 1;
          obs.puluAnimTime = (obs.puluAnimTime || 0) + dashDt;
          obs.slideX = dir * (-7.5 + Math.min(17, crossingTravel(obs.puluAnimTime)));

          obs.entity.setPosition(obs.slideX, 0, obs.z);

          // Update 3D AABB bounds dynamically with moving lateral position
          const b = obs.bounds;
          b.minX = obs.slideX - 1.05;
          b.maxX = obs.slideX + 1.05;
          b.minY = 0.0;
          b.maxY = 1.85;
          b.minZ = obs.z - 0.65;
          b.maxZ = obs.z + 0.65;

          // Existing fictional articulated character; cultural review remains pending.
          if (obs.puluJoints) {
            const j = obs.puluJoints;
            const t = (obs.puluAnimTime || 0) * 8.5; // High-tempo festival gallop cadence

            // Energetic body bobbing & pitching
            const bodyBob = Math.sin(t * 2.0) * 0.055;
            const bodyPitch = Math.sin(t) * 4.5;
            const bodyRoll = Math.cos(t * 0.5) * 3.5;
            j.bodyNode?.setLocalPosition(0, 0.85 + bodyBob, 0);
            j.bodyNode?.setLocalEulerAngles(bodyPitch, 0, bodyRoll);

            // Head bounce
            j.headNode?.setLocalEulerAngles(-bodyPitch * 0.8, Math.sin(t * 0.5) * 6.0, 0);

            // Dynamic 4-Leg Gallop Gait (representing two human runners inside)
            const legSwing = Math.sin(t) * 28.0;
            j.flLegNode?.setLocalEulerAngles(legSwing, 0, 0);
            j.brLegNode?.setLocalEulerAngles(legSwing * 0.9, 0, 0);
            j.frLegNode?.setLocalEulerAngles(-legSwing, 0, 0);
            j.blLegNode?.setLocalEulerAngles(-legSwing * 0.9, 0, 0);

            // Trunk swinging playfully
            const trunkSwing = Math.sin(t * 1.2) * 26.0;
            const trunkPitch = -Math.abs(Math.sin(t * 1.2)) * 12.0;
            j.trunkNode?.setLocalEulerAngles(trunkPitch, trunkSwing, 0);

            // Flapping fan ears
            const earFlap = Math.abs(Math.sin(t * 1.5)) * 18.0;
            j.leftEarNode?.setLocalEulerAngles(0, -earFlap, 0);
            j.rightEarNode?.setLocalEulerAngles(0, earFlap, 0);

            // Bell swing
            const bellSwing = Math.sin(t * 2.4) * 20.0;
            j.bellNode?.setLocalEulerAngles(bellSwing, 0, 0);

            // Wagging tail
            j.tailNode?.setLocalEulerAngles(0, Math.sin(t * 1.8) * 22.0, 0);
          }

          // Audio Trigger 1: Neck Ghangla Brass Bell Jingle Chime
          obs.puluBellTimer = (obs.puluBellTimer || 0) + dt;
          if (obs.puluBellTimer >= 0.36) {
            obs.puluBellTimer = 0;
            if (this.onPuluKisiBellCb && distToPlayer >= -8.0 && distToPlayer <= 42.0) {
              this.onPuluKisiBellCb(Math.abs(distToPlayer));
            }
          }

          // Audio Trigger 2: Rhythmic Gallop Footfall Patter
          obs.puluStepTimer = (obs.puluStepTimer || 0) + dt;
          if (obs.puluStepTimer >= 0.37) {
            obs.puluStepTimer = 0;
            if (this.onPuluKisiGallopCb && distToPlayer >= -8.0 && distToPlayer <= 38.0) {
              this.onPuluKisiGallopCb(Math.abs(distToPlayer));
            }
          }

          // Pavement gallop dust puffs
          obs.dustTimer += dt;
          if (obs.dustTimer >= 0.16) {
            obs.dustTimer = 0;
            if (this.onMatkaRollDustCb) {
              this.onMatkaRollDustCb(obs.slideX, 0.05, obs.z);
            }
          }
        }
      }
    }

    // 2. Recycle obstacles that have passed behind the camera
    const recycleThreshold = playerZ + HAZARD_RECYCLE_DISTANCE;
    for (let i = this.activeObstacles.length - 1; i >= 0; i--) {
      if (this.activeObstacles[i].z > recycleThreshold) this.recycleObstacle(i);
    }

    // 3. Spawn next hazard row if runner is approaching
    while (this.nextSpawnZ > playerZ - HAZARD_SPAWN_LOOKAHEAD) {
      const prevCount = this.activeObstacles.length;
      this.spawnHazardRow(this.nextSpawnZ, playerZ);
      // During live runs, accompany a charging Pulu Kisi with a breakable street blockade at z + 8.5
      // so every charge visibly blasts through real obstacles in its path without skewing single-row tests.
      if (this.activeObstacles.length > prevCount) {
        const latest = this.activeObstacles[this.activeObstacles.length - 1];
        if (latest.type === 'PULU_KISI_CROSSING' && latest.puluMode === 'CHARGE') {
          const barricadeZ = latest.z + 8.5;
          const spaceFree =
            !this.runwayRath.overlapsZ(barricadeZ, 12.0) &&
            !this.specialCrossings.overlapsZ(barricadeZ, 12.0) &&
            !this.activeObstacles.some((o) => o !== latest &&
              !(this.raceCourse && o.type === 'ROLLING_MATKA') && Math.abs(o.z - barricadeZ) < 6.0);
          if (spaceFree && this.lowBarrierPool.length >= 2 && this.overheadBeamPool.length >= 1) {
            this.activateStandardObstacle('LOW_BARRIER', -1, barricadeZ);
            this.activateStandardObstacle('OVERHEAD_BEAM', 0, barricadeZ);
            this.activateStandardObstacle('LOW_BARRIER', 1, barricadeZ);
            if (this.raceCourse) this.planRacePuluSmashTargets(latest);
          }
        }
      }
      // Solo retains its existing curve. In races the row's position determines its
      // spacing, independently of the frame in which it enters the lookahead window.
      const rowDistance = Math.max(0, -this.nextSpawnZ - HAZARD_SPAWN_LOOKAHEAD);
      this.nextSpawnZ -= this.raceCourse
        ? rowSpacingAt(rowDistance, runSpeedAt(rowDistance)) : this.spawnSpacing;
    }
    this.updatePuluBatchVisibility();
  }

  private recycleObstacle(index: number): void {
    const obs = this.activeObstacles[index];
    this.deactivateEntity(obs);
    if (obs.guideTrackEntity) obs.guideTrackEntity.enabled = false;
    if (obs.type === 'LOW_BARRIER') {
      this.lowBarrierPool.push(obs);
    } else if (obs.type === 'TALL_BLOCK') {
      this.tallBlockPool.push(obs);
    } else if (obs.type === 'ROLLING_MATKA') {
      this.rollingMatkaPool.push(obs);
    } else if (obs.type === 'SLIDING_GATE') {
      this.slidingGatePool.push(obs);
    } else if (obs.type === 'OVERHEAD_BEAM') {
      this.overheadBeamPool.push(obs);
    } else if (obs.type === 'GHAT_STEPS') {
      this.ghatStepsPool.push(obs);
    } else if (obs.type === 'BRIDGE_ROPE') {
      this.bridgeRopePool.push(obs);
    } else if (obs.type === 'PRAYER_FLAG_GALE') {
      this.prayerFlagGalePool.push(obs);
    } else if (obs.type === 'PULU_KISI_CROSSING') {
      this.puluKisiPool.push(obs);
    }
    this.activeObstacles.splice(index, 1);
  }

  private clearRathOpenLane(z: number, mode: RathMode, preferred: LaneIndex, alternate: LaneIndex, playerZ: number): LaneIndex {
    const { minZOffset, maxZOffset, speed } = RATH_MOTION[mode];
    const overlapsBeforePass = (obs: ActiveObstacle): boolean => {
      if (obs.type !== 'ROLLING_MATKA' || obs.clearedByShield || obs.bounds.maxZ < z + minZOffset || obs.bounds.minZ > playerZ) {
        return false;
      }
      // Use the base runner pace and the pot's current roll speed to bound how far they can close.
      const secondsToPass = Math.max(0, playerZ - obs.bounds.minZ) / (BASE_RUN_SPEED + obs.rollSpeedZ);
      const corridorEnd = z + maxZOffset + (speed - obs.rollSpeedZ) * secondsToPass;
      return obs.z <= corridorEnd + MATKA_RATH_CLEARANCE;
    };

    if (!this.activeObstacles.some((obs) => obs.lane === preferred && overlapsBeforePass(obs))) return preferred;
    if (!this.activeObstacles.some((obs) => obs.lane === alternate && overlapsBeforePass(obs))) return alternate;

    // Both routes have a conflict. Recycle the preferred lane's pots while they're still far ahead
    // so a stopped pot can't end up beside the advancing rath when Tuku arrives.
    for (let i = this.activeObstacles.length - 1; i >= 0; i--) {
      const obs = this.activeObstacles[i];
      if (obs.lane === preferred && overlapsBeforePass(obs)) this.recycleObstacle(i);
    }
    return preferred;
  }

  private spawnHazardRow(z: number, playerZ = z + HAZARD_SPAWN_LOOKAHEAD): void {
    // Keep final stretch and finish line open for a clean race sprint
    if (this.raceCourse && -z >= 1085 && -z <= 1135) return;

    // Guaranteed fairness rules:
    // - Never block all 3 lanes.
    // - At least 1 lane is guaranteed open, or accessible via jump/slide.
    const roll = this.random();
    const lanes: LaneIndex[] = [-1, 0, 1];

    // Determine current biome index from road coordinate Z (420m total loop)
    const dist = Math.max(0, -z);
    const cycleDist = ((dist % RoadView.TOTAL_CYCLE_LENGTH) + RoadView.TOTAL_CYCLE_LENGTH) % RoadView.TOTAL_CYCLE_LENGTH;
    const biomeIdx = Math.floor(cycleDist / RoadView.BIOME_LENGTH); // 0 = Durbar, 1 = Causeway, 2 = Temple Hill
    const cycle = Math.floor(dist / RoadView.TOTAL_CYCLE_LENGTH);

    // Hybrid Runway Rath corridor & Specialty River/Bridge corridors keep clean separation
    if (this.runwayRath.overlapsZ(z, 15.5) || this.specialCrossings.overlapsZ(z, 14.0)) {
      return;
    }

    // Rare Rushing River Surge between biomes (jump across to survive; Cycle 0 ~150m & rare Cycle 1+ biome borders)
    const canSpawnRiver =
      cycle !== this.specialCrossings.getLastRiverCycle() &&
      !this.runwayRath.overlapsZ(z, 18.0) &&
      !this.specialCrossings.overlapsZ(z, 20.0) &&
      !(this.raceCourse && dist >= 1060) &&
      ((cycle === 0 && cycleDist >= 145 && cycleDist < 164) ||
        (cycle >= 1 && ((cycleDist >= 136 && cycleDist < 160) || (cycleDist >= 274 && cycleDist < 296)) && this.random() < 0.55));
    if (canSpawnRiver) {
      this.spawnRiverGap(z, cycle);
      return;
    }

    // Single-Lane Suspension Bridge corridor inside River Causeway (192m..226m per cycle -> Jump & Slide only!)
    const canSpawnBridge =
      biomeIdx === 1 &&
      cycleDist >= 192 &&
      cycleDist < 226 &&
      cycle !== this.specialCrossings.getLastBridgeCycle() &&
      !this.runwayRath.overlapsZ(z, 24.0) &&
      !this.runwayRath.overlapsZ(z - 15.0, 24.0) &&
      !this.specialCrossings.overlapsZ(z, 18.0) &&
      !this.specialCrossings.overlapsZ(z - 15.0, 20.0) &&
      !(this.raceCourse && dist >= 1035);
    if (canSpawnBridge) {
      const clearLanes = lanes.filter(
        (l) => !this.activeObstacles.some((o) => o.z <= z + 18.0 && o.z >= z - 4.0 && doesObstacleAffectLane(o, l))
      );
      if (clearLanes.length > 0) {
        const bridgeLane = clearLanes[Math.floor(this.random() * clearLanes.length)];
        this.spawnSingleBridge(z, bridgeLane, cycle);
        return;
      }
    }

    if (biomeIdx === 0 && cycle !== this.runwayRath.getLastSpawnCycle()) {
      const openLaneChoice: LaneIndex = this.random() < 0.5 ? -1 : 1;
      if (cycle === 0 && cycleDist >= 78 && cycleDist < 105) {
        const rathZ = z - 8.0;
        if (
          !this.specialCrossings.overlapsZ(rathZ, 16.0) &&
          !this.activeObstacles.some((o) => o.z <= rathZ + 16.0 && o.z >= rathZ - 10.0)
        ) {
          // The gold strip stays in the center lane beside the chariot (two lanes stay free here),
          // so pots the advancing rath would sweep onto the strip are recycled instead of moving it.
          this.clearRathOpenLane(rathZ, 'ONE_LANE_SURGE', 0, 0, playerZ);
          this.spawnRunwayRath(rathZ, 'ONE_LANE_SURGE', 'GANESH', openLaneChoice, cycle);
          return;
        }
      }
      if (cycle >= 1 && cycleDist >= 56 && cycleDist < 95 && !(this.raceCourse && dist >= 1065)) {
        const rathZ = z - 12.0;
        if (
          !this.specialCrossings.overlapsZ(rathZ, 24.0) &&
          !this.activeObstacles.some((o) => o.z <= rathZ + 24.0 && o.z >= rathZ - 12.0)
        ) {
          const variant: RathVariant = cycle % 2 === 1 ? 'BHAIRAB' : 'KUMARI';
          const otherLane = openLaneChoice === -1 ? 1 : -1;
          const openLane = this.clearRathOpenLane(rathZ, 'TWO_LANE_ESCAPE', openLaneChoice, otherLane, playerZ);
          this.spawnRunwayRath(rathZ, 'TWO_LANE_ESCAPE', variant, openLane, cycle);
          return;
        }
      }
    }

    // Pattern mix tightens with distance (see Difficulty.ts)
    const weights = rowPatternWeightsAt(dist);
    const gateEnd = weights.puluKisi + weights.slidingGate;
    const singleEnd = gateEnd + weights.single;
    const doubleEnd = singleEnd + weights.double;

    // Entrances/crossings belong to the street, not to the bridge or mountain track.
    if (biomeIdx !== 0 && roll < gateEnd) {
      this.activateStandardObstacle(this.pickThematicHazard(biomeIdx), lanes[Math.floor(this.random() * 3)], z);
      return;
    }

    // Option 0 (T061): Pulu Kisi charge on the street, guaranteed once per 420 m cycle once >= 100 m
    if (biomeIdx === 0 && dist >= ObstacleManager.CHARGE_MIN_DISTANCE && cycle !== this.lastChargeCycle &&
      !this.runwayRath.overlapsZ(z, 26.0) &&
      this.puluKisiPool.length > 0 && (this.random() < ObstacleManager.CHARGE_ROW_CHANCE || cycleDist >= 112)) {
      this.lastChargeCycle = cycle;
      this.activatePuluCharge(z, lanes[Math.floor(this.random() * 3)]);
      return;
    }

    // Option 1: Pulu Kisi Dynamic Crossroad Runner Hazard (intersections/courtyards)
    if (roll < weights.puluKisi && this.puluKisiPool.length > 0) {
      const dir = this.random() < 0.5 ? 1 : -1;
      this.activatePuluKisi(z, dir);
      return;
    }

    if (roll < gateEnd) {
      // Pattern 1: Dynamic Sliding Gate (Oscillates between lane -1 & 0 or lane 0 & 1)
      const isRightPair = this.random() < 0.5;
      const slideCenter = isRightPair
        ? (RoadView.LANE_X[0] + RoadView.LANE_X[1]) / 2
        : (RoadView.LANE_X[-1] + RoadView.LANE_X[0]) / 2;
      const primaryLane: LaneIndex = isRightPair ? 0 : -1;

      this.activateSlidingGate(primaryLane, z, slideCenter);

      // On the far safe lane, optionally spawn a biome-thematic hurdle or pot (30% chance)
      const oppositeLane: LaneIndex = isRightPair ? -1 : 1;
      if (this.random() < 0.3) {
        let type: ObstacleType;
        if (biomeIdx === 1) {
          type = this.random() < 0.6 ? 'GHAT_STEPS' : 'BRIDGE_ROPE';
        } else if (biomeIdx === 2) {
          type = this.random() < 0.6 ? 'PRAYER_FLAG_GALE' : 'ROLLING_MATKA';
        } else {
          type = this.random() < 0.6 ? 'ROLLING_MATKA' : 'LOW_BARRIER';
        }
        this.activateStandardObstacle(type, oppositeLane, z);
      }
    } else if (roll < singleEnd) {
      // Pattern 2: Single hazard (1 lane blocked, 2 lanes completely open)
      const laneIndex = Math.floor(this.random() * 3);
      const lane = lanes[laneIndex];
      const type = this.pickThematicHazard(biomeIdx);
      this.activateStandardObstacle(type, lane, z);
    } else if (roll < doubleEnd) {
      // Pattern 3: Double hazard (1 lane guaranteed completely open, 2 lanes obstructed)
      // Pick the open lane first
      const openLaneIndex = Math.floor(this.random() * 3);
      const openLane = lanes[openLaneIndex];
      const blockedLanes = lanes.filter((l) => l !== openLane);

      for (const lane of blockedLanes) {
        const type = this.pickThematicHazard(biomeIdx);
        this.activateStandardObstacle(type, lane, z);
      }
    } else {
      // Pattern 4: Squeeze (later in the run) — two tall blocks and one lane that needs a jump or slide
      const passLane = lanes[Math.floor(this.random() * 3)];
      if (this.tallBlockPool.length < 2) {
        // Not enough pooled blocks: fall back to a fair single hazard rather than a partial wall
        this.activateStandardObstacle(this.pickPassableHazard(biomeIdx), passLane, z);
        return;
      }
      for (const lane of lanes) {
        this.activateStandardObstacle(lane === passLane ? this.pickPassableHazard(biomeIdx) : 'TALL_BLOCK', lane, z);
      }
    }
  }

  /** A biome-themed obstacle that can always be cleared by a jump or a slide. */
  private pickPassableHazard(biomeIdx: number): ObstacleType {
    const r = this.random();
    if (biomeIdx === 1) return r < 0.5 ? 'GHAT_STEPS' : 'BRIDGE_ROPE';
    if (biomeIdx === 2) return r < 0.5 ? 'PRAYER_FLAG_GALE' : 'LOW_BARRIER';
    return r < 0.5 ? 'LOW_BARRIER' : 'OVERHEAD_BEAM';
  }

  private pickThematicHazard(biomeIdx: number): ObstacleType {
    const r = this.random();
    if (biomeIdx === 1) {
      // Biome 1: Sacred River Causeway (Boardwalk Ghat Steps, Suspension Bridge Ropes, Low Hurdles)
      if (r < 0.35) return 'GHAT_STEPS';
      if (r < 0.65) return 'BRIDGE_ROPE';
      if (r < 0.85) return 'LOW_BARRIER';
      return 'TALL_BLOCK';
    } else if (biomeIdx === 2) {
      // Biome 2: Himalayan Temple Hill (Lung-ta Prayer Flag Gale, Mountain Boulders, Timber Hurdles)
      if (r < 0.38) return 'PRAYER_FLAG_GALE';
      if (r < 0.65) return 'ROLLING_MATKA';
      if (r < 0.85) return 'OVERHEAD_BEAM';
      return 'TALL_BLOCK';
    } else {
      // Biome 0: Durbar Royal Alley (Rolling Matkas, Street Hurdles, Overhead Beams, Tall Blocks)
      if (r < 0.30) return 'ROLLING_MATKA';
      if (r < 0.55) return 'LOW_BARRIER';
      if (r < 0.78) return 'OVERHEAD_BEAM';
      return 'TALL_BLOCK';
    }
  }

  public activateStandardObstacle(type: ObstacleType, lane: LaneIndex, z: number): void {
    let pool: ActiveObstacle[];
    if (type === 'LOW_BARRIER') pool = this.lowBarrierPool;
    else if (type === 'TALL_BLOCK') pool = this.tallBlockPool;
    else if (type === 'ROLLING_MATKA') pool = this.rollingMatkaPool;
    else if (type === 'OVERHEAD_BEAM') pool = this.overheadBeamPool;
    else if (type === 'GHAT_STEPS') pool = this.ghatStepsPool;
    else if (type === 'BRIDGE_ROPE') pool = this.bridgeRopePool;
    else if (type === 'PRAYER_FLAG_GALE') pool = this.prayerFlagGalePool;
    else return;

    if (pool.length === 0) return;

    // Take the usual speed draw even if the pot will be skipped so later rows keep their random sequence.
    const rollSpeedZ = type === 'ROLLING_MATKA' ? -(1.8 + this.random() * 1.0) : 0;
    if (type === 'ROLLING_MATKA') {
      const rath = this.runwayRath.getFootprint();
      if (rath && lane === rath.openLane && z + MATKA_RATH_CLEARANCE >= rath.minZ) {
        // At the slowest running pace and fastest roll, this bounds the time to catch a pot.
        const approachTime = HAZARD_SPAWN_LOOKAHEAD / (BASE_RUN_SPEED - MAX_MATKA_ROLL_SPEED);
        const halfSweep = (Math.abs(rollSpeedZ) + MAX_RATH_ADVANCE_SPEED) * approachTime / 2;
        if (this.runwayRath.overlapsZ(z - halfSweep, MATKA_RATH_CLEARANCE + halfSweep)) return;
      }
    }

    const obs = pool.pop()!;
    const posX = RoadView.LANE_X[lane];
    obs.entity.setPosition(posX, 0, z);
    obs.entity.enabled = true;
    obs.lane = lane;
    obs.z = z;
    obs.hasTriggeredCollision = false;
    obs.hasTriggeredSkillCheck = false;
    obs.clearedByShield = false;
    obs.rollPitch = 0;
    obs.rollSpeedZ = rollSpeedZ;
    obs.dustTimer = 0;
    if (type === 'PRAYER_FLAG_GALE') {
      obs.flagBreakTime = undefined;
      obs.entity.findByName('FlagCord')!.enabled = true;
      obs.entity.findByName('WindRibbon')!.enabled = true;
      const flagCue = obs.entity.findByName('Cue_SLIDE'); if (flagCue) flagCue.enabled = true;
      for (let f = 0; f < 5; f++) {
        const flag = obs.entity.findByName(`Flag_${f}`)!;
        flag.setLocalPosition(-0.64 + f * 0.32, 1.08, 0);
        flag.setLocalEulerAngles(0, 0, 0);
      }
    }

    // Mutate pre-allocated AABB bounds in-place
    const b = obs.bounds;
    if (type === 'OVERHEAD_BEAM') {
      b.minX = posX - 0.95;
      b.maxX = posX + 0.95;
      b.minY = 0.72; // Player standing is 0..1.0 (hits!). Sliding player is 0..0.38 (clears!).
      b.maxY = 2.48; // Solid upper panel: there is no jump-through opening.
      b.minZ = z - 0.35;
      b.maxZ = z + 0.35;
    } else if (type === 'BRIDGE_ROPE') {
      b.minX = posX - 0.95;
      b.maxX = posX + 0.95;
      b.minY = 0.72; // Suspension bridge cable hanging down to 0.72m; sliding clears!
      b.maxY = 1.65;
      b.minZ = z - 0.35;
      b.maxZ = z + 0.35;
    } else if (type === 'PRAYER_FLAG_GALE') {
      b.minX = posX - 0.95;
      b.maxX = posX + 0.95;
      b.minY = 0.70; // Fluttering pennants down to 0.70m; sliding clears!
      b.maxY = 1.65;
      b.minZ = z - 0.35;
      b.maxZ = z + 0.35;
    } else if (type === 'GHAT_STEPS') {
      b.minX = posX - 0.85;
      b.maxX = posX + 0.85;
      b.minY = 0.0;
      b.maxY = 0.44; // Stepped boardwalk timber hurdle; jump reaches 1.6m clearing easily
      b.minZ = z - 0.35;
      b.maxZ = z + 0.35;
    } else {
      b.minX = posX - (type === 'ROLLING_MATKA' ? 0.45 : 0.75);
      b.maxX = posX + (type === 'ROLLING_MATKA' ? 0.45 : 0.75);
      b.minY = 0.0;
      b.maxY = type === 'LOW_BARRIER' ? 0.45 : type === 'ROLLING_MATKA' ? 0.72 : 2.2;
      b.minZ = z - (type === 'LOW_BARRIER' ? 0.2 : type === 'ROLLING_MATKA' ? 0.38 : 0.4);
      b.maxZ = z + (type === 'LOW_BARRIER' ? 0.2 : type === 'ROLLING_MATKA' ? 0.38 : 0.4);
    }

    this.activeObstacles.push(obs);
  }

  public activateSlidingGate(lane: LaneIndex, z: number, slideCenter: number): void {
    if (this.slidingGatePool.length === 0) return;

    const obs = this.slidingGatePool.pop()!;
    obs.entity.setPosition(slideCenter, 0, z);
    obs.entity.enabled = true;
    obs.lane = lane;
    obs.z = z;
    obs.hasTriggeredCollision = false;
    obs.hasTriggeredSkillCheck = false;
    obs.clearedByShield = false;
    obs.slideCenter = slideCenter;
    obs.slideX = slideCenter;
    obs.slidePhase = this.random() * Math.PI * 2;
    obs.slideSpeed = 2.0 + this.random() * 0.8;
    obs.slideAmplitude = 1.05;
    obs.slideX = slideCenter + gateTravel(obs.slidePhase) * obs.slideAmplitude;
    obs.entity.setPosition(obs.slideX, 0, z);

    // Enable ground guide runner rail
    if (obs.guideTrackEntity) {
      obs.guideTrackEntity.setPosition(slideCenter, 0.015, z);
      obs.guideTrackEntity.enabled = true;
    }

    const b = obs.bounds;
    b.minX = obs.slideX - 0.74;
    b.maxX = obs.slideX + 0.74;
    b.minY = 0.0;
    b.maxY = 2.3;
    b.minZ = z - 0.25;
    b.maxZ = z + 0.25;

    this.activeObstacles.push(obs);
  }

  public activatePuluKisi(z: number, dir: number): void {
    if (this.puluKisiPool.length === 0) return;

    const obs = this.puluKisiPool.pop()!;
    const startX = dir > 0 ? -7.5 : 7.5;
    obs.entity.setPosition(startX, 0, z);
    // Face direction of travel:
    // Left-to-right (dir = +1) faces +X (Euler angles [0, -90, 0])
    // Right-to-left (dir = -1) faces -X (Euler angles [0, 90, 0])
    obs.entity.setLocalEulerAngles(0, dir > 0 ? -90 : 90, 0);
    obs.entity.enabled = true;
    obs.lane = 0; // Crossroad hazard sweeps across all three lanes
    obs.z = z;
    obs.hasTriggeredCollision = false;
    obs.hasTriggeredSkillCheck = false;
    obs.clearedByShield = false;
    obs.slideX = startX;
    obs.slideSpeed = CROSSING_SPEED;
    obs.puluDirection = dir;
    obs.puluIsDashing = false;
    obs.puluAnimTime = 0;
    obs.puluBellTimer = 0;
    obs.puluStepTimer = 0;
    obs.puluMode = 'CROSS';
    obs.puluSmashedCount = 0;
    obs.puluSmashKickTimer = 0;
    obs.dustTimer = 0;
    if (obs.guideTrackEntity) {
      obs.guideTrackEntity.setPosition(0, 0, z);
      obs.guideTrackEntity.enabled = true;
    }

    const b = obs.bounds;
    b.minX = startX - 1.05;
    b.maxX = startX + 1.05;
    b.minY = 0.0;
    b.maxY = 1.85;
    b.minZ = z - 0.65;
    b.maxZ = z + 0.65;

    this.activeObstacles.push(obs);
  }

  /** Clear protected contacts visually and physically; normal recycling still owns the pool. */
  public clearShieldHit(obs?: ActiveObstacle, obstacleType?: ObstacleType, specialHit?: SpecialCrossingCollision): void {
    if (obstacleType === 'RIVER_GAP') {
      this.specialCrossings.clearShieldHit(specialHit);
      return;
    }
    if (!obs || obstacleType === 'RATH_PROCESSION') {
      this.runwayRath.clearShieldHit();
      return;
    }
    obs.clearedByShield = true;
    obs.hasTriggeredCollision = true;
    obs.hasTriggeredSkillCheck = true;
    this.deactivateEntity(obs);
    if (obs.guideTrackEntity) obs.guideTrackEntity.enabled = false;
    // Pulu Kisi stays enabled below the road to preserve its existing dynamic batch.
    this.updatePuluBatchVisibility();
  }

  /** T061: Pulu Kisi stands in a lane facing Tuku, searching, until it locks on and charges. */
  public activatePuluCharge(z: number, lane: LaneIndex): void {
    if (this.puluKisiPool.length === 0) return;
    const obs = this.puluKisiPool.pop()!;
    const x = RoadView.LANE_X[lane];
    obs.entity.setPosition(x, 0, z);
    obs.entity.setLocalEulerAngles(0, 180, 0); // face Tuku (+Z)
    obs.entity.enabled = true;
    obs.lane = lane;
    obs.z = z;
    obs.hasTriggeredCollision = false;
    obs.hasTriggeredSkillCheck = false;
    obs.slideX = x;
    obs.puluMode = 'CHARGE';
    obs.clearedByShield = false; // QA-01: a shield-cleared Pulu Kisi from the pool must not come back invisible but solid
    obs.puluChargeState = 'SEARCH';
    obs.puluStateTime = 0;
    obs.puluStartX = x;
    obs.puluTargetX = x;
    obs.puluAnimTime = 0;
    obs.puluBellTimer = 0;
    obs.puluStepTimer = 0;
    obs.puluSmashedCount = 0;
    obs.puluSmashKickTimer = 0;
    obs.dustTimer = 0;
    this.setChargeBounds(obs);
    this.activeObstacles.push(obs);
    if (this.raceCourse) this.planRacePuluSmashTargets(obs);
  }

  private planRacePuluSmashTargets(pulu: ActiveObstacle): void {
    const rowDistance = Math.max(0, -pulu.z);
    const hash = Math.imul(this.seed ^ Math.round(-pulu.z * 10), 2654435761) >>> 0;
    const lane = ([-1, 0, 1] as const)[hash % 3];

    // GameManager allows +3.5 m/s from Tease or +2.6 surge and +0.9 Domain together.
    // This planner is race-only. Keep the pre-lap bound even a little past the 1,120 m finish.
    const maxRunnerSpeed = MAX_RUN_SPEED + 3.5;
    const raceStep = 1 / 120; // GameManager's fixed race timestep.
    const chargeSpeed = ObstacleManager.CHARGE_SPEED;
    const warningGap = ObstacleManager.CHARGE_REACT_TIME * (runSpeedAt(rowDistance) + chargeSpeed);
    // Allow one tick each for warning and windup rounding. Reserve the smash reach,
    // the widest target's 0.8 m depth and the runner's 0.55 m sliding reach.
    const launchGap = warningGap - maxRunnerSpeed * (ObstacleManager.CHARGE_WINDUP_TIME + 2 * raceStep);
    const contactGap = ObstacleManager.CHARGE_SMASH_REACH + 0.8 + 0.55;
    const chargeTime = Math.max(0, (launchGap - contactGap) / (maxRunnerSpeed + chargeSpeed) - raceStep);
    const maxSmashZ = pulu.z + chargeSpeed * chargeTime + ObstacleManager.CHARGE_SMASH_REACH;

    const targets = new Map<ActiveObstacle, number>();
    for (const target of this.activeObstacles) {
      if (ObstacleManager.STATIC_SMASH_TYPES.has(target.type) &&
        target.lane === lane && target.z > pulu.z && target.bounds.minZ <= maxSmashZ) {
        targets.set(target, target.z);
      }
    }
    pulu.puluRacePlan = { lane, targets };
  }

  private setChargeBounds(obs: ActiveObstacle): void {
    const b = obs.bounds;
    b.minX = obs.slideX - 0.9;
    b.maxX = obs.slideX + 0.9;
    b.minY = 0.0;
    b.maxY = 3.2; // too tall to jump
    b.minZ = obs.z - 1.0;
    b.maxZ = obs.z + 1.0;
  }

  private updatePuluCharge(obs: ActiveObstacle, dt: number, playerZ: number, playerX: number, runSpeed: number): void {
    const distToPlayer = playerZ - obs.z; // positive while Tuku is still approaching
    const effectiveRunSpeed = this.raceCourse ? runSpeedAt(Math.max(0, -obs.z)) : runSpeed;
    const closing = effectiveRunSpeed + ObstacleManager.CHARGE_SPEED;
    obs.puluStateTime = (obs.puluStateTime || 0) + dt;
    obs.puluAnimTime = (obs.puluAnimTime || 0) + dt;

    if (obs.puluChargeState === 'SEARCH' && distToPlayer / closing <= ObstacleManager.CHARGE_REACT_TIME) {
      let lane: LaneIndex = 0;
      if (this.raceCourse) {
        lane = obs.puluRacePlan!.lane;
      } else {
        // Solo: lock onto the lane Tuku is in right now
        if (playerX < -1.0) lane = -1; else if (playerX > 1.0) lane = 1;
      }
      obs.lane = lane;
      obs.puluStartX = obs.slideX;
      obs.puluTargetX = RoadView.LANE_X[lane];
      obs.puluChargeState = 'WINDUP';
      obs.puluStateTime = 0;
      this.onPuluKisiChargeCb?.(lane);
      this.onPuluWindupStompCb?.(obs.slideX, obs.z);
    } else if (obs.puluChargeState === 'WINDUP' && (obs.puluStateTime || 0) >= ObstacleManager.CHARGE_WINDUP_TIME) {
      obs.puluChargeState = 'CHARGE';
      obs.puluStateTime = 0;
      this.onPuluWindupStompCb?.(obs.slideX, obs.z);
    } else if (obs.puluChargeState === 'CHARGE' && obs.z > playerZ + 1.2) {
      // Past Tuku: veer off toward the nearer roadside and keep searching elsewhere
      obs.puluChargeState = 'EXIT';
      obs.puluStateTime = 0;
      obs.puluStartX = obs.slideX;
      obs.puluTargetX = obs.slideX >= 0 ? 7.5 : -7.5;
    }

    const state = obs.puluChargeState;
    const j = obs.puluJoints;
    const t = obs.puluAnimTime || 0;
    let yaw = 180;

    if (state === 'SEARCH') {
      // Frantic searching: restless sway on the spot, head and trunk swinging to look around
      obs.slideX = (obs.puluStartX || 0) + Math.sin(t * 2.3) * 0.18;
      yaw = 180 + Math.sin(t * 1.7) * 14 + Math.sin(t * 4.1) * 6;
      if (j) {
        j.bodyNode?.setLocalPosition(0, 0.85 + Math.abs(Math.sin(t * 5.0)) * 0.03, 0);
        j.bodyNode?.setLocalEulerAngles(Math.sin(t * 2.5) * 3.0, 0, Math.sin(t * 2.3) * 5.0);
        j.headNode?.setLocalEulerAngles(-8 + Math.sin(t * 3.7) * 6.0, Math.sin(t * 3.1) * 32 + Math.sin(t * 7.3) * 9, 0);
        j.trunkNode?.setLocalEulerAngles(-30 + Math.sin(t * 4.4) * 14, Math.sin(t * 3.3) * 30, 0);
        const step = Math.sin(t * 6.0) * 10;
        j.flLegNode?.setLocalEulerAngles(step, 0, 0);
        j.brLegNode?.setLocalEulerAngles(step, 0, 0);
        j.frLegNode?.setLocalEulerAngles(-step, 0, 0);
        j.blLegNode?.setLocalEulerAngles(-step, 0, 0);
      }
    } else if (state === 'WINDUP') {
      // Rears up forcefully, slides into Tuku's lane, and slams front hooves down on launch
      const p = Math.min(1, (obs.puluStateTime || 0) / ObstacleManager.CHARGE_WINDUP_TIME);
      const ease = p * p * (3 - 2 * p);
      obs.slideX = (obs.puluStartX || 0) + ((obs.puluTargetX || 0) - (obs.puluStartX || 0)) * ease;
      if (j) {
        const rear = Math.sin(p * Math.PI);
        const stompSwing = p > 0.72 ? -34 * rear + (p - 0.72) * 140 : -34 * rear;
        j.bodyNode?.setLocalPosition(0, 0.85 + rear * 0.22, 0);
        j.bodyNode?.setLocalEulerAngles(-18 * rear, 0, 0);
        j.headNode?.setLocalEulerAngles(-20 * rear, 0, 0);
        j.trunkNode?.setLocalEulerAngles(-78 * rear, 0, 0); // high war-trumpet raise
        j.flLegNode?.setLocalEulerAngles(stompSwing, 0, 0);
        j.frLegNode?.setLocalEulerAngles(stompSwing, 0, 0);
      }
    } else {
      // CHARGE / EXIT: thunder toward +Z and smash any obstacle in the charging lane
      obs.z += ObstacleManager.CHARGE_SPEED * dt;
      if (obs.puluSmashKickTimer && obs.puluSmashKickTimer > 0) {
        obs.puluSmashKickTimer = Math.max(0, obs.puluSmashKickTimer - dt);
      }
      if (state === 'CHARGE') {
        const smashMaxZ = obs.z + ObstacleManager.CHARGE_SMASH_REACH;
        if (this.raceCourse) {
          const { targets } = obs.puluRacePlan!;
          for (const [target, plannedZ] of targets) {
            // A pooled obstacle may have passed out of play or been reused since planning.
            if (target.clearedByShield || target.hasTriggeredCollision || target.z !== plannedZ ||
              !this.activeObstacles.includes(target)) {
              targets.delete(target);
            } else if (target.bounds.minZ <= smashMaxZ) {
              targets.delete(target);
              this.smashObstacleByPulu(obs, target, playerZ);
            }
          }
        } else {
          const smashMinX = obs.slideX - 0.9;
          const smashMaxX = obs.slideX + 0.9;
          const smashMinZ = obs.z - 1.25;
          for (const other of this.activeObstacles) {
            if (other === obs || other.clearedByShield || other.hasTriggeredCollision) continue;
            if (other.type === 'PULU_KISI_CROSSING') continue;
            const ob = other.bounds;
            if (ob.maxX >= smashMinX && ob.minX <= smashMaxX && ob.maxZ >= smashMinZ && ob.minZ <= smashMaxZ) {
              this.smashObstacleByPulu(obs, other, playerZ);
            }
          }
        }
      }
      if (state === 'EXIT') {
        const p = Math.min(1, (obs.puluStateTime || 0) / 1.2);
        obs.slideX = (obs.puluStartX || 0) + ((obs.puluTargetX || 0) - (obs.puluStartX || 0)) * p;
        yaw = 180 - Math.sign(obs.puluTargetX || 1) * 35 * Math.sin(Math.min(1, p * 2) * Math.PI * 0.5);
      }
      if (j) {
        const g = t * 13.0;
        const kick = obs.puluSmashKickTimer ? Math.sin((obs.puluSmashKickTimer / 0.18) * Math.PI) : 0;
        j.bodyNode?.setLocalPosition(0, 0.85 + Math.sin(g * 2.0) * 0.08 + kick * 0.06, 0);
        j.bodyNode?.setLocalEulerAngles(Math.sin(g) * 6.5 + kick * 12.0, 0, Math.cos(g * 0.5) * 5.0);
        j.headNode?.setLocalEulerAngles(-10 + Math.sin(g) * 5.0 + kick * 16.0, Math.sin(g * 0.7) * 10.0, 0);
        j.trunkNode?.setLocalEulerAngles(-14 - Math.abs(Math.sin(g * 1.2)) * 14 + kick * 18.0, Math.sin(g * 1.2) * 20, 0);
        const legSwing = Math.sin(g) * 38;
        j.flLegNode?.setLocalEulerAngles(legSwing, 0, 0);
        j.brLegNode?.setLocalEulerAngles(legSwing * 0.9, 0, 0);
        j.frLegNode?.setLocalEulerAngles(-legSwing, 0, 0);
        j.blLegNode?.setLocalEulerAngles(-legSwing * 0.9, 0, 0);
      }
      obs.dustTimer += dt;
      if (obs.dustTimer >= 0.09) {
        obs.dustTimer = 0;
        this.onMatkaRollDustCb?.(obs.slideX, 0.05, obs.z);
      }
      obs.puluStepTimer = (obs.puluStepTimer || 0) + dt;
      if (obs.puluStepTimer >= 0.24) {
        obs.puluStepTimer = 0;
        if (Math.abs(distToPlayer) <= 36) this.onPuluKisiGallopCb?.(Math.abs(distToPlayer));
      }
    }
    if (j) {
      const earFlap = Math.abs(Math.sin(t * (state === 'SEARCH' ? 5.0 : 9.0))) * 20.0;
      j.leftEarNode?.setLocalEulerAngles(0, -earFlap, 0);
      j.rightEarNode?.setLocalEulerAngles(0, earFlap, 0);
      j.bellNode?.setLocalEulerAngles(Math.sin(t * 9.0) * 22.0, 0, 0);
      j.tailNode?.setLocalEulerAngles(0, Math.sin(t * 6.0) * 24.0, 0);
    }

    // The single bell warns of its approach (research: bystanders are warned to make room)
    obs.puluBellTimer = (obs.puluBellTimer || 0) + dt;
    if (obs.puluBellTimer >= (state === 'SEARCH' ? 0.5 : 0.3)) {
      obs.puluBellTimer = 0;
      if (distToPlayer >= -8.0 && distToPlayer <= 45.0) this.onPuluKisiBellCb?.(Math.abs(distToPlayer));
    }

    obs.entity.setPosition(obs.slideX, 0, obs.z);
    obs.entity.setLocalEulerAngles(0, yaw, 0);
    this.setChargeBounds(obs);
  }

  private smashObstacleByPulu(pulu: ActiveObstacle, target: ActiveObstacle, playerZ: number): void {
    target.clearedByShield = true;
    target.hasTriggeredCollision = true;
    target.hasTriggeredSkillCheck = true;
    this.deactivateEntity(target);
    if (target.guideTrackEntity) target.guideTrackEntity.enabled = false;

    pulu.puluSmashedCount = (pulu.puluSmashedCount || 0) + 1;
    pulu.puluSmashKickTimer = 0.18;

    const hitX = target.type === 'SLIDING_GATE' ? target.slideX : RoadView.LANE_X[target.lane];
    const hitY = Math.max(0.35, (target.bounds.minY + target.bounds.maxY) * 0.5);
    this.onPuluSmashObstacleCb?.(
      target.type,
      hitX,
      hitY,
      target.z,
      pulu.puluSmashedCount,
      Math.abs(playerZ - target.z)
    );
  }

  // Check 3D AABB intersection with player
  public checkCollisions(playerBounds: BoundingBox3D, distance: number): ObstacleCollisionInfo | null {
    for (const obs of this.activeObstacles) {
      if (obs.hasTriggeredCollision) continue;

      const ob = obs.bounds;
      const overlaps =
        playerBounds.minX <= ob.maxX &&
        playerBounds.maxX >= ob.minX &&
        playerBounds.minY <= ob.maxY &&
        playerBounds.maxY >= ob.minY &&
        playerBounds.minZ <= ob.maxZ &&
        playerBounds.maxZ >= ob.minZ;

      if (overlaps) {
        obs.hasTriggeredCollision = true;
        if (obs.type === 'PRAYER_FLAG_GALE') {
          obs.flagBreakTime = 0;
          obs.hasTriggeredSkillCheck = true;
          obs.entity.findByName('FlagCord')!.enabled = false;
          obs.entity.findByName('WindRibbon')!.enabled = false;
          const flagCue = obs.entity.findByName('Cue_SLIDE'); if (flagCue) flagCue.enabled = false;
        }
        return {
          collided: true,
          obstacle: obs,
          obstacleType: obs.type,
          lane: obs.lane,
          distance,
        };
      }
    }
    const rathHit = this.runwayRath.checkCollision(playerBounds, distance);
    if (rathHit) return rathHit;
    const specialHit = this.specialCrossings.checkCollision(playerBounds, distance);
    if (specialHit) {
      return {
        collided: true,
        obstacleType: 'RIVER_GAP',
        lane: specialHit.lane,
        distance,
        specialCollision: specialHit,
      };
    }
    return null;
  }

  /**
   * Check skill events: Clean vaults, clean slides, wind gust evasion, near-miss brush dodges, sliding gate slips
   */
  public checkSkills(
    playerX: number,
    playerY: number,
    playerZ: number,
    isJumping: boolean,
    isSliding = false
  ): {
    type: SkillCalloutType;
    obstacleType: ObstacleType;
    lateralDir: number;
    puluWasCharge?: boolean;
    puluSmashedCount?: number;
    rathVariant?: RathVariant;
    bonusCoins?: number;
  } | null {
    const rathSkill = this.runwayRath.checkSkill(playerX, playerY, playerZ, isJumping);
    if (rathSkill) {
      return {
        type: rathSkill.type,
        obstacleType: 'RATH_PROCESSION',
        lateralDir: rathSkill.lateralDir,
        rathVariant: rathSkill.variant,
        bonusCoins: rathSkill.bonusCoins,
      };
    }
    const specialSkill = this.specialCrossings.checkSkill(playerX, playerY, playerZ, isJumping);
    if (specialSkill) {
      return {
        type: specialSkill.type,
        obstacleType: 'RIVER_GAP',
        lateralDir: specialSkill.lateralDir,
      };
    }
    for (const obs of this.activeObstacles) {
      if (obs.hasTriggeredCollision || obs.hasTriggeredSkillCheck) continue;

      const dz = playerZ - obs.z;
      // Evaluate only within tight crossing threshold: player right next to or just past obstacle
      if (Math.abs(dz) > 0.65) continue;

      // 1. CLEAN VAULT / RAZOR VAULT: Vault cleanly over Low Hurdle, Rolling Pot, or Ghat Boardwalk Steps
      if (obs.type === 'LOW_BARRIER' || obs.type === 'ROLLING_MATKA' || obs.type === 'GHAT_STEPS') {
        const obsX = RoadView.LANE_X[obs.lane];
        const dx = Math.abs(playerX - obsX);
        if (dx <= 0.45 && isJumping && playerY >= 0.92) {
          obs.hasTriggeredSkillCheck = true;
          if (obs.type === 'GHAT_STEPS' && this.onWaterSplashCb) {
            this.onWaterSplashCb(obsX, 0.05, obs.z);
          }
          // Split-second razor-thin clearance: lower half of jump arc (<1.45m center / <0.95m feet)
          const isRazor = playerY < 1.45;
          return { type: isRazor ? 'RAZOR_VAULT' : 'CLEAN_VAULT', obstacleType: obs.type, lateralDir: 0 };
        }
      }

      // 2. CLEAN SLIDE: Slid cleanly under Overhead Timber Beam or Suspension Bridge Cable
      if (obs.type === 'OVERHEAD_BEAM' || obs.type === 'BRIDGE_ROPE') {
        const obsX = RoadView.LANE_X[obs.lane];
        const dx = Math.abs(playerX - obsX);
        if (dx <= 0.45 && isSliding) {
          obs.hasTriggeredSkillCheck = true;
          return { type: 'CLEAN_SLIDE', obstacleType: obs.type, lateralDir: 0 };
        }
      }

      // 3. WIND GUST EVADED: Ducked beneath mountain pass Lung-ta prayer flags in Himalayan gale
      if (obs.type === 'PRAYER_FLAG_GALE') {
        const obsX = RoadView.LANE_X[obs.lane];
        const dx = Math.abs(playerX - obsX);
        if (dx <= 0.45 && isSliding) {
          obs.hasTriggeredSkillCheck = true;
          if (this.onWindGaleCb) {
            this.onWindGaleCb(obsX, 1.1, obs.z);
          }
          return { type: 'WIND_GUST_EVADED', obstacleType: obs.type, lateralDir: 0 };
        }
      }

      // 4. GATE EVADED: Slipping closely past a dynamic sliding gate
      if (obs.type === 'SLIDING_GATE') {
        const dxGate = Math.abs(playerX - obs.slideX);
        if (dxGate >= 0.74 && dxGate <= 1.45) {
          obs.hasTriggeredSkillCheck = true;
          const lateralDir = Math.sign(playerX - obs.slideX) || 1;
          return { type: 'GATE_EVADED', obstacleType: obs.type, lateralDir };
        }
      }

      // 5. CLOSE CALL: Brushing adjacent hazard lane within close lateral proximity
      if (
        obs.type === 'TALL_BLOCK' ||
        obs.type === 'LOW_BARRIER' ||
        obs.type === 'ROLLING_MATKA' ||
        obs.type === 'OVERHEAD_BEAM' ||
        obs.type === 'GHAT_STEPS' ||
        obs.type === 'BRIDGE_ROPE' ||
        obs.type === 'PRAYER_FLAG_GALE'
      ) {
        const obsX = RoadView.LANE_X[obs.lane];
        const dx = Math.abs(playerX - obsX);
        if (dx >= 0.70 && dx <= 1.38 && (!isJumping || playerY < 0.92)) {
          obs.hasTriggeredSkillCheck = true;
          const lateralDir = Math.sign(playerX - obsX) || 1;
          return { type: 'CLOSE_CALL', obstacleType: obs.type, lateralDir };
        }
      }

      // 6. PULU KISI EVADED: Weaving closely past the lively festival white elephant
      if (obs.type === 'PULU_KISI_CROSSING') {
        const dx = Math.abs(playerX - obs.slideX);
        // A charge is dodged from the next lane (2 m away), so its window is wider (T061)
        if (dx >= 0.85 && dx <= (obs.puluMode === 'CHARGE' ? 2.7 : 1.95)) {
          obs.hasTriggeredSkillCheck = true;
          const lateralDir = Math.sign(playerX - obs.slideX) || 1;
          return {
            type: 'PULU_KISI_EVADED',
            obstacleType: obs.type,
            lateralDir,
            puluWasCharge: obs.puluMode === 'CHARGE',
            puluSmashedCount: obs.puluSmashedCount || 0,
          };
        }
      }
    }
    return null;
  }

  public getActiveObstacles(): ActiveObstacle[] {
    return this.activeObstacles;
  }

  public getActiveCount(): number {
    return this.activeObstacles.length;
  }

  public getPoolCounts(): {
    lowAvailable: number;
    tallAvailable: number;
    matkaAvailable: number;
    gateAvailable: number;
    beamAvailable: number;
    ghatAvailable: number;
    ropeAvailable: number;
    flagAvailable: number;
    puluKisiAvailable: number;
    active: number;
  } {
    return {
      lowAvailable: this.lowBarrierPool.length,
      tallAvailable: this.tallBlockPool.length,
      matkaAvailable: this.rollingMatkaPool.length,
      gateAvailable: this.slidingGatePool.length,
      beamAvailable: this.overheadBeamPool.length,
      ghatAvailable: this.ghatStepsPool.length,
      ropeAvailable: this.bridgeRopePool.length,
      flagAvailable: this.prayerFlagGalePool.length,
      puluKisiAvailable: this.puluKisiPool.length,
      active: this.activeObstacles.length,
    };
  }

  public getSeed(): number {
    return this.seed;
  }
}
