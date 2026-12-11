import { Application, Color, Entity, StandardMaterial, Texture, type ContainerResource } from 'playcanvas';
import { assetUrl } from '../utils/assetUrl';
import { ANIME_LOOK, applyAnimeLookToEntity, applyToon } from '../fx/AnimeLook';
import { batchArticulatedModel } from '../game/Batching';
import { mergeStaticRenderHierarchy } from './MeshMerge';
import { BoundingBox3D, LaneIndex, RathMode, RathVariant } from '../types';
import type { ObstacleCollisionInfo } from './ObstacleManager';

export interface RunwayRathFootprint {
  minZ: number;
  maxZ: number;
  blockedLanes: LaneIndex[];
  openLane: LaneIndex;
  mode: RathMode;
  variant: RathVariant;
}

export interface RunwayRathSkillResult {
  type: 'RATH_PROCESSION_SLIP' | 'RATH_ROPE_VAULT' | 'RATH_HAUL_SURGE';
  variant: RathVariant;
  lateralDir: number;
  bonusCoins: number;
}

interface VariantRig {
  variant: RathVariant;
  root: Entity;
  wheels: Entity[];
  loaded: boolean;
  loading: boolean;
  pendingModel?: ContainerResource;
  batchGroupId?: number;
}

const RATH_VARIANTS: RathVariant[] = ['GANESH', 'BHAIRAB', 'KUMARI'];

const LANE_X: Record<LaneIndex, number> = {
  [-1]: -2.0,
  [0]: 0.0,
  [1]: 2.0,
};

/** Front haul-rope offset in TWO_LANE_ESCAPE (+Z ahead of chariot center), giving ~12.9m clearance after vaulting. */
const TWO_LANE_ROPE_Z = 14.5;

export const RATH_MOTION = {
  ONE_LANE_SURGE: { minZOffset: -4.0, maxZOffset: 8.5, speed: 3.4 },
  TWO_LANE_ESCAPE: { minZOffset: -3.0, maxZOffset: TWO_LANE_ROPE_Z + 1.5, speed: 2.4 },
} as const;

const RATH_SCALE: Record<RathMode, Record<RathVariant, number>> = {
  ONE_LANE_SURGE: {
    GANESH: 0.94,
    BHAIRAB: 0.76,
    KUMARI: 0.68,
  },
  TWO_LANE_ESCAPE: {
    GANESH: 1.72,
    BHAIRAB: 1.50,
    KUMARI: 1.32,
  },
};

const WHEEL_RADIUS: Record<RathVariant, number> = {
  GANESH: 0.512,
  BHAIRAB: 0.55,
  KUMARI: 0.64,
};

/**
 * Owns the active Hybrid Runway Rath Procession corridor on Durbar street stretches:
 * - Cycle 0 (`ONE_LANE_SURGE`): 1-lane Ganesh Rath rolling forward with a parallel Haul-Rope Surge lane.
 * - Cycle 1+ (`TWO_LANE_ESCAPE`): 2-lane Bhairab / Kumari Rath with vaultable front haul ropes & 1 escape lane.
 *
 * Sacred Raths never smash or explode; shield saves glide cleanly aside without harming the chariot.
 */
export class RunwayRathManager {
  private app: Application;
  private rootEntity: Entity;
  private containerRoot: Entity;
  private chariotRoot: Entity;
  private oneLaneRigRoot: Entity;
  private twoLaneRigRoot: Entity;

  private rigs: Record<RathVariant, VariantRig>;
  private modelAttachmentDeferred = false;
  private signMaterials = new Map<string, StandardMaterial>();
  private openLaneSigns = new Map<LaneIndex, Entity>();

  private active = false;
  private withinCameraRange = false;
  private mode: RathMode = 'ONE_LANE_SURGE';
  private variant: RathVariant = 'GANESH';
  private z = -90;
  private spawnZ = -90;
  private centerX = -2.0;
  private primaryLane: LaneIndex = -1;
  private openLane: LaneIndex = 0;
  private occupiedLanes: LaneIndex[] = [-1];
  private halfWidth = 0.86;
  private wheelPitch = 0;

  private ropeVaultTriggered = false;
  private slipTriggered = false;
  private shieldBypassed = false;
  private collisionTriggered = false;
  private lastSpawnCycle = -1;

  constructor(app: Application, parentRoot: Entity) {
    this.app = app;
    this.rootEntity = parentRoot;

    this.containerRoot = new Entity('RunwayRathRoot');
    this.rootEntity.addChild(this.containerRoot);

    this.chariotRoot = new Entity('RunwayRath_ChariotPivot');
    this.containerRoot.addChild(this.chariotRoot);

    this.rigs = {
      GANESH: this.createVariantRig('GANESH'),
      BHAIRAB: this.createVariantRig('BHAIRAB'),
      KUMARI: this.createVariantRig('KUMARI'),
    };

    this.oneLaneRigRoot = this.buildOneLaneSurgeRig();
    this.twoLaneRigRoot = this.buildTwoLaneEscapeRig();
    this.oneLaneRigRoot.enabled = false;
    this.twoLaneRigRoot.enabled = false;
    // Keep containerRoot permanently enabled so batched rath rigs never re-enable and trigger mid-run batch rebuilds.
    this.containerRoot.enabled = true;
    this.containerRoot.setPosition(0, -120, 0);

    if (typeof window === 'undefined' || (window as unknown as { __game?: unknown }).__game) {
      this.prepareAllVariants();
    } else {
      window.addEventListener('lakhey-ready', () => this.prepareAllVariants(), { once: true });
    }
  }

  /** Preload every rath variant so its model can be batched outside the run. */
  public prepareAllVariants(): void {
    for (const variant of RATH_VARIANTS) {
      this.ensureVariantModel(variant);
    }
  }

  public setModelAttachmentDeferred(deferred: boolean): void {
    this.modelAttachmentDeferred = deferred;
    if (deferred) return;
    for (const variant of RATH_VARIANTS) {
      this.attachPendingModel(this.rigs[variant]);
    }
  }

  private createVariantRig(variant: RathVariant): VariantRig {
    const root = new Entity(`RunwayRath_${variant}`);
    root.enabled = false;
    this.chariotRoot.addChild(root);

    // Lightweight painted placeholder shrine while cached GLB swaps in
    const fallback = new Entity(`RunwayRathFallback_${variant}`);
    const bodyMat = this.makeMat(
      `RathFB_Wood_${variant}`,
      variant === 'KUMARI'
        ? new Color(0.56, 0.24, 0.14)
        : variant === 'BHAIRAB'
        ? new Color(0.50, 0.10, 0.10)
        : new Color(0.46, 0.22, 0.12),
    );
    const roofMat = this.makeMat(
      `RathFB_Gold_${variant}`,
      variant === 'KUMARI' ? new Color(0.92, 0.72, 0.22) : new Color(0.76, 0.56, 0.18),
      new Color(0.18, 0.10, 0.02),
    );
    const body = this.box(fallback, 'FB_Body', [1.9, 1.5, 2.2], [0, 1.35, 0], bodyMat);
    body.enabled = true;
    this.box(fallback, 'FB_Roof', [2.2, 0.45, 2.4], [0, 2.6, 0], roofMat);
    this.box(fallback, 'FB_Spire', [0.45, 0.9, 0.45], [0, 3.25, 0], roofMat);
    root.addChild(fallback);

    return { variant, root, wheels: [], loaded: false, loading: false };
  }

  private buildOneLaneSurgeRig(): Entity {
    const root = new Entity('RunwayRath_OneLaneRig');
    this.containerRoot.addChild(root);

    const stripMat = this.makeMat('RathSurge_Carpet', new Color(0.95, 0.68, 0.16), new Color(0.42, 0.24, 0.04));
    stripMat.opacity = 0.58;
    stripMat.blendType = 2; // BLEND_NORMAL
    stripMat.update();

    const ropeMat = this.makeMat('RathHaul_Hemp', new Color(0.84, 0.66, 0.34), new Color(0.20, 0.12, 0.03));
    const brassMat = this.makeMat('RathHaul_Brass', new Color(0.94, 0.74, 0.22), new Color(0.32, 0.20, 0.04));
    const postMat = this.makeMat('RathHaul_Post', new Color(0.22, 0.15, 0.12));

    // Surge lane glow runner centered at local X = 0 relative to openLane
    const carpet = new Entity('SurgeCarpet');
    carpet.setLocalPosition(0, 0.03, -2.5);
    root.addChild(carpet);
    this.box(carpet, 'SurgeFloor', [1.32, 0.02, 11.5], [0, 0, 0], stripMat);

    // Parallel braided haul rope edge & brass bollards beside the chariot
    const ropeOffset = new Entity('SurgeRopeEdge');
    carpet.addChild(ropeOffset);
    this.box(ropeOffset, 'ParallelRope', [0.09, 0.09, 11.2], [0, 0.56, -2.5], ropeMat);
    for (const bz of [2.6, -2.5, -7.6]) {
      this.box(ropeOffset, `Bollard_${bz}`, [0.16, 0.72, 0.16], [0, 0.36, bz], postMat);
      this.box(ropeOffset, `BollardCap_${bz}`, [0.22, 0.16, 0.22], [0, 0.76, bz], brassMat);
    }
    mergeStaticRenderHierarchy(this.app, ropeOffset);

    // Subtle floating chevron sign above the surge lane
    const cueMat = this.getSignMaterial('SURGE', '#d97706', '#fffbeb');
    this.box(carpet, 'Cue_SURGE', [1.1, 0.42, 0.04], [0, 1.55, 5.2], cueMat);

    return root;
  }

  private buildTwoLaneEscapeRig(): Entity {
    const root = new Entity('RunwayRath_TwoLaneRig');
    this.containerRoot.addChild(root);

    const ropeMat = this.makeMat('RathFrontRope_Hemp', new Color(0.88, 0.70, 0.36), new Color(0.24, 0.14, 0.03));
    const bandMat = this.makeMat('RathFrontRope_Ribbon', new Color(0.84, 0.18, 0.14), new Color(0.30, 0.04, 0.04));
    const postMat = this.makeMat('RathFrontPost', new Color(0.20, 0.14, 0.12));
    const goldMat = this.makeMat('RathEscape_Gold', new Color(0.98, 0.78, 0.20), new Color(0.45, 0.30, 0.05));

    // Front vaultable haul-rope assembly mounted at chariot center (X = 0 -> covers [-1.72, +1.72])
    const frontRopes = new Entity('FrontHaulRopes');
    root.addChild(frontRopes);
    // Twin horizontal taut haul ropes across the 2 lanes (top at y = 0.42m to match collision height)
    this.box(frontRopes, 'HaulRopeTop', [3.35, 0.11, 0.11], [0, 0.365, TWO_LANE_ROPE_Z], ropeMat);
    this.box(frontRopes, 'HaulRopeLow', [3.25, 0.08, 0.08], [0, 0.21, TWO_LANE_ROPE_Z], ropeMat);

    // Diagonal twin lead-ropes tying back from front crossbar toward chariot beams
    for (const side of [-1, 1]) {
      const diag = this.box(frontRopes, `HaulDiag_${side}`, [0.09, 0.09, 11.1], [side * 0.92, 0.365, 9.0], ropeMat);
      diag.setLocalEulerAngles(0, side * 6, 0);
      this.box(frontRopes, `RopePost_${side}`, [0.20, 0.64, 0.20], [side * 1.62, 0.32, TWO_LANE_ROPE_Z], postMat);
      this.box(frontRopes, `RopeCap_${side}`, [0.26, 0.18, 0.26], [side * 1.62, 0.69, TWO_LANE_ROPE_Z], goldMat);
      this.box(frontRopes, `Ribbon_${side}`, [0.32, 0.13, 0.13], [side * 0.65, 0.365, TWO_LANE_ROPE_Z], bandMat);
    }

    const cueMat = this.getSignMaterial('JUMP + DODGE', '#a72b20', '#fff5df');
    this.box(frontRopes, 'Cue_RATH_ROPE', [1.55, 0.54, 0.04], [0, 1.32, TWO_LANE_ROPE_Z], cueMat);

    for (const lane of [-1, 1] as const) {
      const signMat = this.getSignMaterial('OPEN', '#1d7a3c', '#fff5df', lane);
      const name = lane === -1 ? 'Cue_RATH_OPEN_LEFT' : 'Cue_RATH_OPEN_RIGHT';
      const sign = this.box(root, name, [1.55, 0.54, 0.04], [LANE_X[lane], 1.32, TWO_LANE_ROPE_Z], signMat);
      sign.enabled = false;
      this.openLaneSigns.set(lane, sign);
    }

    // Subtle glowing gold lantern bollards framing the adjacent open escape lane
    const escapeStrip = new Entity('EscapeLanternStrip');
    root.addChild(escapeStrip);
    for (const bz of [-1.8, 3.4, 8.6, 13.8]) {
      this.box(escapeStrip, `EscPost_${bz}`, [0.16, 0.68, 0.16], [0, 0.34, bz], postMat);
      this.box(escapeStrip, `EscGlow_${bz}`, [0.24, 0.26, 0.24], [0, 0.78, bz], goldMat);
    }

    mergeStaticRenderHierarchy(this.app, frontRopes);
    mergeStaticRenderHierarchy(this.app, escapeStrip);
    return root;
  }

  private makeMat(name: string, diffuse: Color, emissive?: Color): StandardMaterial {
    const m = new StandardMaterial();
    m.name = name;
    m.diffuse = diffuse;
    if (emissive) m.emissive = emissive;
    if (ANIME_LOOK) applyToon(m, false);
    m.update();
    return m;
  }

  private getSignMaterial(label: string, bg: string, fg: string, arrow?: -1 | 1): StandardMaterial {
    const key = arrow === undefined ? label : `${label}_${arrow}`;
    const existing = this.signMaterials.get(key);
    if (existing) return existing;

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 192;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 192);
    ctx.strokeStyle = '#171c20';
    ctx.lineWidth = 18;
    ctx.strokeRect(9, 9, 494, 174);
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 58px sans-serif';
    ctx.fillText(label, 256 - (arrow ?? 0) * 48, 98);
    if (arrow !== undefined) {
      ctx.translate(256 + arrow * 125, 96);
      ctx.scale(arrow, 1);
      ctx.beginPath();
      ctx.moveTo(34, 0);
      ctx.lineTo(0, -30);
      ctx.lineTo(0, -12);
      ctx.lineTo(-34, -12);
      ctx.lineTo(-34, 12);
      ctx.lineTo(0, 12);
      ctx.lineTo(0, 30);
      ctx.closePath();
      ctx.fill();
    }

    const texture = new Texture(this.app.graphicsDevice, { mipmaps: true });
    texture.setSource(canvas);
    const mat = new StandardMaterial();
    mat.name = `RathCue_${key}`;
    mat.diffuse = new Color(1, 1, 1);
    mat.diffuseMap = texture;
    mat.emissiveMap = texture;
    mat.emissive = new Color(0.32, 0.32, 0.32);
    mat.update();
    this.signMaterials.set(key, mat);
    return mat;
  }

  private box(parent: Entity, name: string, scale: [number, number, number], pos: [number, number, number], mat: StandardMaterial): Entity {
    const e = new Entity(name);
    e.addComponent('render', { type: 'box' });
    e.setLocalScale(scale[0], scale[1], scale[2]);
    e.setLocalPosition(pos[0], pos[1], pos[2]);
    if (e.render) e.render.material = mat;
    parent.addChild(e);
    return e;
  }

  private ensureVariantModel(variant: RathVariant): void {
    const rig = this.rigs[variant];
    if (rig.loaded || rig.loading || rig.pendingModel) return;
    rig.loading = true;

    const fileMap: Record<RathVariant, string> = {
      GANESH: 'models/ganesh_rath.glb',
      BHAIRAB: 'models/bhairab_rath.glb',
      KUMARI: 'models/kumari_rath.glb',
    };
    const url = assetUrl(fileMap[variant]);

    // PlayCanvas reuses RoadView's asset for this URL, even if its request is still in flight.
    this.app.assets.loadFromUrl(url, 'container', (err, asset) => {
      rig.loading = false;
      if (err || !asset?.resource) return;
      rig.pendingModel = asset.resource as ContainerResource;
      if (!this.modelAttachmentDeferred) this.attachPendingModel(rig);
    });
  }

  private attachPendingModel(rig: VariantRig): void {
    const resource = rig.pendingModel;
    if (!resource) return;
    rig.pendingModel = undefined;

    const modelEntity = resource.instantiateRenderEntity();
    if (!modelEntity) return;
    const variant = rig.variant;
    modelEntity.name = `Runway_${variant}_GLB`;
    rig.root.addChild(modelEntity);
    const fallback = rig.root.findByName(`RunwayRathFallback_${variant}`);
    if (fallback) fallback.enabled = false;

    if (ANIME_LOOK) {
      applyAnimeLookToEntity(modelEntity, true, 0.022, undefined, { rim: true });
    }
    modelEntity.forEach((node) => {
      if (node.name.startsWith('Wheel_')) rig.wheels.push(node as Entity);
    });
    if (this.active && this.variant === variant) {
      for (const wheel of rig.wheels) wheel.setLocalEulerAngles(this.wheelPitch, 0, 0);
    }

    rig.batchGroupId = batchArticulatedModel(this.app, `RunwayRathBatch_${variant}`, modelEntity);
    if (rig.batchGroupId !== undefined) {
      rig.root.enabled = true;
      // Generate now so an instant retry cannot move the rebuild into its first running frame.
      this.app.batcher?.generate([rig.batchGroupId]);
    }
    rig.loaded = true;
    this.syncBatchVisibility();
  }

  private syncBatchVisibility(): void {
    const batcher = (
      this.app as unknown as {
        batcher?: { getBatches(id: number): { meshInstance: { visible: boolean } }[] };
      }
    ).batcher;
    const withinRange = this.active && this.withinCameraRange;
    this.oneLaneRigRoot.enabled = withinRange && this.mode === 'ONE_LANE_SURGE';
    this.twoLaneRigRoot.enabled = withinRange && this.mode === 'TWO_LANE_ESCAPE';
    for (const variant of RATH_VARIANTS) {
      const rig = this.rigs[variant];
      const showRig = withinRange && this.variant === variant;
      if (rig.batchGroupId !== undefined && batcher) {
        // Keep dynamic batch enabled in scene to avoid rebuilds; park off-screen and hide batch instances.
        rig.root.enabled = true;
        rig.root.setLocalPosition(0, showRig ? 0 : -120, 0);
        for (const batch of batcher.getBatches(rig.batchGroupId)) {
          batch.meshInstance.visible = showRig;
        }
      } else {
        rig.root.enabled = showRig;
        rig.root.setLocalPosition(0, 0, 0);
      }
    }
  }

  public getLastSpawnCycle(): number {
    return this.lastSpawnCycle;
  }

  public isActive(): boolean {
    return this.active;
  }

  public overlapsZ(z: number, margin = 16.0): boolean {
    if (!this.active) return false;
    const minCorridor = Math.min(this.z, this.spawnZ) - margin;
    const maxCorridor = Math.max(this.z, this.spawnZ) + margin + RATH_MOTION[this.mode].maxZOffset;
    return z >= minCorridor && z <= maxCorridor;
  }

  public getFootprint(): RunwayRathFootprint | null {
    if (!this.active) return null;
    const { minZOffset, maxZOffset } = RATH_MOTION[this.mode];
    return {
      minZ: this.z + minZOffset,
      maxZ: this.z + maxZOffset,
      blockedLanes: [...this.occupiedLanes],
      openLane: this.openLane,
      mode: this.mode,
      variant: this.variant,
    };
  }

  public getOpenLaneSignDebug(): { lane: LaneIndex; enabled: boolean; x: number } | null {
    if (!this.active || this.mode !== 'TWO_LANE_ESCAPE') return null;
    const sign = this.openLaneSigns.get(this.openLane);
    return sign ? { lane: this.openLane, enabled: sign.enabled, x: sign.getLocalPosition().x } : null;
  }

  public spawn(
    z: number,
    mode: RathMode,
    variant: RathVariant,
    openLane: LaneIndex,
    cycleIndex?: number,
  ): RunwayRathFootprint {
    if (cycleIndex !== undefined) this.lastSpawnCycle = cycleIndex;

    this.active = true;
    this.mode = mode;
    this.variant = variant;
    this.z = z;
    this.spawnZ = z;
    this.openLane = openLane;
    this.wheelPitch = 0;
    this.ropeVaultTriggered = false;
    this.slipTriggered = false;
    this.shieldBypassed = false;
    this.collisionTriggered = false;

    this.withinCameraRange = true;
    this.containerRoot.setPosition(0, 0, this.z);
    this.ensureVariantModel(variant);

    const scale = RATH_SCALE[mode][variant];
    this.chariotRoot.setLocalScale(scale, scale, scale);

    if (mode === 'ONE_LANE_SURGE') {
      this.primaryLane = openLane === -1 ? 1 : openLane === 1 ? -1 : -1;
      // Surge strip always uses the lane immediately adjacent to the oncoming 1-lane chariot.
      this.openLane = 0;
      this.occupiedLanes = [this.primaryLane];
      this.centerX = LANE_X[this.primaryLane];
      this.halfWidth = 0.88;

      // Face directly toward Tuku (+Z) so the approaching twin beams & lantern crown loom head-on
      this.chariotRoot.setLocalPosition(this.centerX, 0, 0);
      this.chariotRoot.setLocalEulerAngles(0, 0, 0);

      this.oneLaneRigRoot.enabled = true;
      this.twoLaneRigRoot.enabled = false;
      const carpet = this.oneLaneRigRoot.findByName('SurgeCarpet');
      if (carpet) carpet.setLocalPosition(LANE_X[this.openLane], 0.03, 2.2);
      const ropeEdge = this.oneLaneRigRoot.findByName('SurgeRopeEdge');
      if (ropeEdge) {
        ropeEdge.setLocalPosition(this.primaryLane < 0 ? -0.92 : 0.92, 0, 0);
      }
    } else {
      // Two contiguous lanes covered, leaving openLane (-1 or +1) open
      const safeEdgeLane: LaneIndex = openLane === 1 ? 1 : -1;
      this.openLane = safeEdgeLane;
      this.primaryLane = 0;
      this.occupiedLanes = safeEdgeLane === 1 ? [-1, 0] : [0, 1];
      this.centerX = safeEdgeLane === 1 ? -1.0 : 1.0;
      this.halfWidth = 1.72;

      // Monumental facade & taut front haul ropes face the approaching runner (+Z)
      this.chariotRoot.setLocalPosition(this.centerX, 0, 0);
      this.chariotRoot.setLocalEulerAngles(0, 0, 0);

      this.oneLaneRigRoot.enabled = false;
      this.twoLaneRigRoot.enabled = true;
      for (const [lane, sign] of this.openLaneSigns) {
        sign.enabled = lane === this.openLane;
        if (sign.enabled) sign.setLocalPosition(LANE_X[this.openLane], 1.32, TWO_LANE_ROPE_Z);
      }
      const frontRopes = this.twoLaneRigRoot.findByName('FrontHaulRopes');
      if (frontRopes) frontRopes.setLocalPosition(this.centerX, 0, 0);
      const escapeStrip = this.twoLaneRigRoot.findByName('EscapeLanternStrip');
      if (escapeStrip) {
        const edgeSideX = safeEdgeLane === 1 ? LANE_X[1] + 0.86 : LANE_X[-1] - 0.86;
        escapeStrip.setLocalPosition(edgeSideX, 0, 0);
      }
    }

    this.syncBatchVisibility();

    return this.getFootprint()!;
  }

  public update(dt: number, playerZ: number): void {
    if (!this.active) return;

    // Both 1-Lane and 2-Lane Sacred Raths advance purposefully toward Tuku (+Z) just like oncoming traffic
    const linearSpeed = RATH_MOTION[this.mode].speed;
    this.z += linearSpeed * dt;
    this.containerRoot.setPosition(0, 0, this.z);

    // Rotate spoked wheels authentically matching ground travel distance
    const wheelR = WHEEL_RADIUS[this.variant] * RATH_SCALE[this.mode][this.variant];
    const degDelta = (Math.abs(linearSpeed) / Math.max(0.25, wheelR)) * (180 / Math.PI) * dt;
    // Both rigs spin wheels visually forward in travel direction
    this.wheelPitch = (this.wheelPitch + degDelta) % 360;
    const wheels = this.rigs[this.variant].wheels;
    for (let i = 0; i < wheels.length; i++) {
      wheels[i].setLocalEulerAngles(this.wheelPitch, 0, 0);
    }

    // Despawn cleanly once well behind camera (player runs toward -Z)
    if (this.z > playerZ + 18.0) {
      this.deactivate();
      return;
    }

    const nearCamera = Math.abs(this.z - playerZ) < 105.0;
    if (this.withinCameraRange !== nearCamera) {
      this.withinCameraRange = nearCamera;
      this.syncBatchVisibility();
    }
  }

  public checkCollision(bounds: BoundingBox3D, _distance: number): ObstacleCollisionInfo | null {
    if (!this.active || this.collisionTriggered || this.shieldBypassed) return null;

    const runnerMinX = bounds.minX;
    const runnerMaxX = bounds.maxX;
    const margin = this.mode === 'TWO_LANE_ESCAPE' ? 0.22 : 0.14;
    const bodyMinX = this.centerX - this.halfWidth + margin;
    const bodyMaxX = this.centerX + this.halfWidth - margin;
    const overlapsBodyX = runnerMaxX > bodyMinX && runnerMinX < bodyMaxX;
    if (!overlapsBodyX) return null;

    const laneGuess: LaneIndex =
      Math.abs((runnerMinX + runnerMaxX) * 0.5) < 1.0
        ? 0
        : (runnerMinX + runnerMaxX) * 0.5 < 0
        ? -1
        : 1;

    // 1. Two-lane taut front haul ropes (top y = 0.42m, z = z + TWO_LANE_ROPE_Z) - cleanly vaultable!
    if (this.mode === 'TWO_LANE_ESCAPE' && !this.ropeVaultTriggered) {
      const ropeMinZ = this.z + TWO_LANE_ROPE_Z - 0.3;
      const ropeMaxZ = this.z + TWO_LANE_ROPE_Z + 0.3;
      if (bounds.maxZ > ropeMinZ && bounds.minZ < ropeMaxZ && bounds.minY < 0.42) {
        this.collisionTriggered = true;
        return {
          collided: true,
          obstacleType: 'RATH_PROCESSION',
          rathVariant: this.variant,
          rathSubCause: 'HAUL_ROPE',
          lane: laneGuess,
        };
      }
    }

    // 2. Main sacred Rath chassis (gentle nonviolent reverence stop)
    const bodyHalfZ = this.mode === 'ONE_LANE_SURGE' ? 1.45 : 1.55;
    if (bounds.maxZ > this.z - bodyHalfZ && bounds.minZ < this.z + bodyHalfZ && bounds.minY < 3.4) {
      this.collisionTriggered = true;
      return {
        collided: true,
        obstacleType: 'RATH_PROCESSION',
        rathVariant: this.variant,
        rathSubCause: 'BODY',
        lane: laneGuess,
      };
    }

    return null;
  }

  public getLastCollisionMeta(): { variant: RathVariant; subCause: 'BODY' | 'HAUL_ROPE' } {
    const subCause = this.mode === 'TWO_LANE_ESCAPE' && !this.ropeVaultTriggered && this.z > -1e8
      ? 'BODY'
      : 'BODY';
    return { variant: this.variant, subCause };
  }

  public checkCollisionSubCause(playerZ: number): 'BODY' | 'HAUL_ROPE' {
    if (this.mode === 'TWO_LANE_ESCAPE' && playerZ > this.z + TWO_LANE_ROPE_Z - 1.4) {
      return 'HAUL_ROPE';
    }
    return 'BODY';
  }

  public clearShieldHit(): void {
    // Sacred Raths are never shattered or hidden; grant single-pass grace cleanly.
    this.shieldBypassed = true;
    this.collisionTriggered = false;
  }

  public checkSkill(
    playerX: number,
    playerY: number,
    playerZ: number,
    isJumping: boolean,
  ): RunwayRathSkillResult | null {
    if (!this.active || this.collisionTriggered) return null;

    // 1. Two-Lane Heroic Front Haul-Rope Vault
    if (
      this.mode === 'TWO_LANE_ESCAPE' &&
      !this.ropeVaultTriggered &&
      Math.abs(playerZ - (this.z + TWO_LANE_ROPE_Z)) <= 0.85 &&
      Math.abs(playerX - this.centerX) <= this.halfWidth &&
      isJumping &&
      playerY >= 0.92
    ) {
      this.ropeVaultTriggered = true;
      return {
        type: 'RATH_ROPE_VAULT',
        variant: this.variant,
        lateralDir: Math.sign(LANE_X[this.openLane] - playerX) || 1,
        bonusCoins: 2,
      };
    }

    // 2. Procession Slip / Haul-Rope Speed Surge
    if (!this.slipTriggered && Math.abs(playerZ - this.z) <= 0.85) {
      const outsideRath = Math.abs(playerX - this.centerX) >= this.halfWidth + 0.15;
      if (!outsideRath) return null;

      this.slipTriggered = true;
      const inHighlightLane = Math.abs(playerX - LANE_X[this.openLane]) <= 0.78;
      if (this.mode === 'ONE_LANE_SURGE' && inHighlightLane) {
        return {
          type: 'RATH_HAUL_SURGE',
          variant: this.variant,
          lateralDir: Math.sign(playerX - this.centerX) || 1,
          bonusCoins: 3,
        };
      }

      return {
        type: 'RATH_PROCESSION_SLIP',
        variant: this.variant,
        lateralDir: Math.sign(playerX - this.centerX) || 1,
        bonusCoins: this.mode === 'TWO_LANE_ESCAPE' ? 4 : 2,
      };
    }

    return null;
  }

  public deactivate(): void {
    this.active = false;
    this.withinCameraRange = false;
    this.containerRoot.setPosition(0, -120, 0);
    this.syncBatchVisibility();
  }

  public reset(): void {
    this.deactivate();
    this.lastSpawnCycle = -1;
    this.ropeVaultTriggered = false;
    this.slipTriggered = false;
    this.shieldBypassed = false;
    this.collisionTriggered = false;
  }
}
