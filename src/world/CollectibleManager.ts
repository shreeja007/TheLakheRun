import {
  Application,
  BLEND_ADDITIVEALPHA,
  ADDRESS_CLAMP_TO_EDGE,
  BUFFER_DYNAMIC,
  Color,
  CULLFACE_NONE,
  Entity,
  GraphNode,
  MeshInstance,
  PIXELFORMAT_RGBA8,
  StandardMaterial,
  Texture,
  Vec3,
  VertexBuffer,
  VertexFormat,
} from 'playcanvas';
import { LaneIndex } from '../types';
import { RoadView } from './RoadView';
import { ActiveObstacle } from './ObstacleManager';
import { isInChargeStampede, isLaneClearForSpan, isStationaryVaultHurdle, pickSafeLaneForSpan } from './PickupPlacement';
import type { RunwayRathFootprint } from './RunwayRathManager';
import { ANIME_LOOK, applyToon } from '../fx/AnimeLook';
import { getSoftShadowTexture } from '../runner/GroundShadow';

export interface ActiveCoin {
  id: number;
  lane: LaneIndex;
  x: number;
  y: number;
  z: number;
  baseY: number;
  entity: Entity;
  shadowEntity: Entity;
  // Transform-only nodes; all coins are drawn with four instanced draw calls (see syncInstances).
  rotator: Entity;
  rimNode: GraphNode;
  holeNode: GraphNode;
  haloNode: GraphNode;
  active: boolean;
  isCollected: boolean;
  spinYaw: number;
  bobPhase: number;
  isBeingPulled: boolean;
}

export interface CoinUpdateResult {
  collectedCount: number;
  collectedPositions: Vec3[];
  comboCount: number;
  pulledCoins: Vec3[];
}

export class CollectibleManager {
  private app: Application;
  private rootEntity: Entity;

  // Pre-allocated object pool of 36 coins
  private static readonly POOL_SIZE = 36;
  private pool: ActiveCoin[] = [];
  private activeCoins: ActiveCoin[] = [];

  // T038: one instanced draw each for every rim, centre hole and drop shadow (was 4 draws per coin)
  private instanceLayers: { meshInstance: MeshInstance; buffer: VertexBuffer; data: Float32Array }[] = [];

  // Musical Combo Streak System
  private comboCount = 0;
  private comboTimer = 0;
  public static readonly COMBO_WINDOW = 0.72; // Seconds before combo resets

  // Config & Spawning Parameters
  public static readonly MAGNETIC_RADIUS = 1.45; // Radius in meters for same-height brass coin magnetic attraction
  public static readonly COLLECTION_RADIUS = 0.48; // Contact collection distance in meters
  public static readonly MAX_DY_ABOVE = 0.45; // Max meters above Tuku center before jumping is required
  public static readonly MAX_DY_BELOW = 0.42; // Max meters below Tuku center so jumping clears ground coins

  private nextSpawnZ = -22.0;
  private spawnSpacing = 28.0;

  // PRNG
  private currentPrngState = 88;

  constructor(app: Application) {
    this.app = app;
    this.rootEntity = new Entity('CollectiblesRoot');
    this.app.root.addChild(this.rootEntity);

    this.createCoinPool();
  }

  private createCoinPool(): void {
    const rimMat = new StandardMaterial();
    rimMat.diffuse = new Color(1.0, 0.92, 0.42); // Brilliant rim edge highlight
    rimMat.emissive = new Color(0.96, 0.68, 0.14);
    rimMat.useMetalness = true;
    rimMat.metalness = 0.92;
    rimMat.gloss = 0.92;
    rimMat.update();

    // Traditional square central hole (chha-paisa style)
    const darkMat = new StandardMaterial();
    darkMat.diffuse = new Color(0.08, 0.06, 0.03);
    darkMat.update();

    if (ANIME_LOOK) {
      applyToon(rimMat);
      applyToon(darkMat);
    }

    // Soft radial drop shadow material (shared 64x64 gradient texture so coins never cast dark squares)
    const shadowTex = getSoftShadowTexture(this.app);
    const shadowMat = new StandardMaterial();
    shadowMat.diffuse = new Color(0.04, 0.05, 0.07);
    shadowMat.diffuseMap = shadowTex;
    shadowMat.opacityMap = shadowTex;
    shadowMat.opacityMapChannel = 'a';
    shadowMat.opacity = 0.56;
    shadowMat.blendType = 2; // pc.BLEND_NORMAL
    shadowMat.depthWrite = false;
    shadowMat.useLighting = false;
    shadowMat.update();

    // The coin used to also have a brass inner disc (0.42 x 0.06), but it sat entirely inside the
    // rim cylinder (0.44 x 0.08) and was never visible, so it is no longer drawn.
    const haloTex = this.createCoinHaloTexture();
    const haloMat = new StandardMaterial();
    haloMat.name = 'CoinHaloMat';
    haloMat.diffuse = new Color(0, 0, 0);
    haloMat.emissiveMap = haloTex;
    haloMat.emissive = new Color(1.0, 0.78, 0.22);
    haloMat.opacityMap = haloTex;
    haloMat.opacityMapChannel = 'a';
    haloMat.opacity = 0.60;
    haloMat.blendType = BLEND_ADDITIVEALPHA;
    haloMat.depthWrite = false;
    haloMat.useLighting = false;
    haloMat.cull = CULLFACE_NONE;
    haloMat.update();

    this.instanceLayers = [
      this.createInstanceLayer('CoinRimInstances', 'cylinder', rimMat),
      this.createInstanceLayer('CoinHoleInstances', 'box', darkMat),
      this.createInstanceLayer('CoinShadowInstances', 'plane', shadowMat),
      this.createInstanceLayer('CoinHaloInstances', 'plane', haloMat),
    ];

    for (let i = 0; i < CollectibleManager.POOL_SIZE; i++) {
      const e = new Entity(`BrassCoin_${i}`);

      // Soft warm golden glow corona facing the chase camera (non-rotating)
      const haloNode = new GraphNode('CoinHalo');
      haloNode.setLocalScale(0.80, 1.0, 0.80);
      haloNode.setLocalEulerAngles(90, 0, 0);
      haloNode.setLocalPosition(0, 0, 0.05);
      e.addChild(haloNode);

      // Internal rotator node for high-speed continuous yaw rotation
      const rotator = new Entity('CoinRotator');

      // Raised rim disc, stood upright facing the camera
      const rim = new GraphNode('CoinRim');
      rim.setLocalScale(0.44, 0.08, 0.44);
      rim.setLocalEulerAngles(90, 0, 0);
      rotator.addChild(rim);

      const centerHole = new GraphNode('CenterCutout');
      centerHole.setLocalScale(0.12, 0.12, 0.09);
      rotator.addChild(centerHole);

      e.addChild(rotator);
      e.enabled = false;
      this.rootEntity.addChild(e);

      // Pre-allocated Ground Drop Shadow Disk (anchors coin depth perception)
      const shadowEntity = new Entity(`CoinShadow_${i}`);
      shadowEntity.setLocalScale(0.42, 1.0, 0.42);
      shadowEntity.setPosition(0, 0.015, 0);
      shadowEntity.enabled = false;
      this.rootEntity.addChild(shadowEntity);

      this.pool.push({
        id: i,
        lane: 0,
        x: 0,
        y: 0.55,
        z: 0,
        baseY: 0.55,
        entity: e,
        shadowEntity,
        rotator,
        rimNode: rim,
        holeNode: centerHole,
        haloNode,
        active: false,
        isCollected: false,
        spinYaw: (i * 25) % 360,
        bobPhase: i * 0.4,
        isBeingPulled: false,
      });
    }
    this.syncInstances();
  }

  private createCoinHaloTexture(): Texture {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d')!;
    const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 29);
    g.addColorStop(0.0, 'rgba(255, 240, 165, 0.85)');
    g.addColorStop(0.32, 'rgba(250, 185, 55, 0.36)');
    g.addColorStop(0.68, 'rgba(180, 95, 15, 0.08)');
    g.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new Texture(this.app.graphicsDevice, {
      width: 64,
      height: 64,
      format: PIXELFORMAT_RGBA8,
      mipmaps: false,
      addressU: ADDRESS_CLAMP_TO_EDGE,
      addressV: ADDRESS_CLAMP_TO_EDGE,
    });
    tex.setSource(canvas);
    return tex;
  }

  private createInstanceLayer(name: string, type: 'cylinder' | 'box' | 'plane', material: StandardMaterial) {
    const device = this.app.graphicsDevice;
    const entity = new Entity(name);
    entity.addComponent('render', { type, material });
    this.rootEntity.addChild(entity);
    const data = new Float32Array(CollectibleManager.POOL_SIZE * 16);
    const buffer = new VertexBuffer(device, VertexFormat.getDefaultInstancingFormat(device),
      CollectibleManager.POOL_SIZE, { usage: BUFFER_DYNAMIC, data });
    const meshInstance = entity.render!.meshInstances[0];
    meshInstance.setInstancing(buffer); // instances are not frustum-culled individually
    meshInstance.instancingCount = 0;
    return { meshInstance, buffer, data };
  }

  /** Copies every visible coin's world transforms into the instance buffers. */
  private syncInstances(): void {
    const [rims, holes, shadows, halos] = this.instanceLayers;
    let count = 0;
    for (const coin of this.activeCoins) {
      if (!coin.entity.enabled) continue;
      const offset = count * 16;
      rims.data.set(coin.rimNode.getWorldTransform().data, offset);
      holes.data.set(coin.holeNode.getWorldTransform().data, offset);
      shadows.data.set(coin.shadowEntity.getWorldTransform().data, offset);
      halos.data.set(coin.haloNode.getWorldTransform().data, offset);
      count++;
    }
    // With no coins, still draw one instance parked far below the road. The instanced shaders then
    // compile while the home screen is showing instead of stalling the first frame of the run.
    const drawn = Math.max(1, count);
    for (const layer of this.instanceLayers) {
      if (count === 0) layer.data.set(CollectibleManager.PARKED_INSTANCE);
      layer.buffer.setData(layer.data);
      layer.meshInstance.instancingCount = drawn;
    }
  }

  // Identity rotation, 1 % scale, 500 m below the road.
  private static readonly PARKED_INSTANCE = [0.01, 0, 0, 0, 0, 0.01, 0, 0, 0, 0, 0.01, 0, 0, -500, 0, 1];

  // Mulberry32 deterministic PRNG
  private random(): number {
    let t = (this.currentPrngState += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  public reset(seed = 88, startDistance = 0): void {
    this.currentPrngState = seed;
    this.comboCount = 0;
    this.comboTimer = 0;
    for (const coin of this.pool) {
      coin.active = false;
      coin.isCollected = false;
      coin.isBeingPulled = false;
      coin.entity.enabled = false;
      coin.shadowEntity.enabled = false;
    }
    this.activeCoins = [];
    this.nextSpawnZ = Math.min(-22.0, -startDistance - 22.0);
    this.syncInstances();
  }

  public update(
    dt: number,
    playerX: number,
    playerY: number,
    playerZ: number,
    activeObstacles: ActiveObstacle[] = [],
    rathFootprint: RunwayRathFootprint | null = null,
    bridgeFootprint: { startZ: number; endZ: number; bridgeLane: LaneIndex } | null = null
  ): CoinUpdateResult {
    let collectedCount = 0;
    const collectedPositions: Vec3[] = [];
    const pulledCoins: Vec3[] = [];

    // Combo streak decay window
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.comboCount = 0;
      }
    }

    // 1. Recycle passing coins & update animations & magnetic pull
    const recycleThreshold = playerZ + 8.0;
    for (let i = this.activeCoins.length - 1; i >= 0; i--) {
      const coin = this.activeCoins[i];

      const blockedByRath =
        rathFootprint !== null &&
        rathFootprint.blockedLanes.includes(coin.lane) &&
        coin.z >= rathFootprint.minZ &&
        coin.z <= rathFootprint.maxZ;

      if (
        coin.z > recycleThreshold ||
        coin.isCollected ||
        blockedByRath ||
        (coin.baseY < 1.2 && coin.z < playerZ - 1.0 && isInChargeStampede(coin.lane, coin.z, activeObstacles))
      ) {
        coin.active = false;
        coin.entity.enabled = false;
        coin.shadowEntity.enabled = false;
        this.activeCoins.splice(i, 1);
        continue;
      }

      // Continuous Yaw Spin
      coin.spinYaw = (coin.spinYaw + 220 * dt) % 360;

      // Gentle vertical hover bobbing
      coin.bobPhase += dt * 3.8;
      const hoverY = coin.baseY + Math.sin(coin.bobPhase) * 0.08;

      // Compare against Tuku's torso center (playerY is already GROUND_Y = 0.50 when upright;
      // while crouch-sliding keep a low ground floor so ground coins remain collectible).
      const targetY = Math.max(0.45, playerY);
      const activeCoinY = coin.isBeingPulled ? coin.y : hoverY;
      const coinOffsetY = activeCoinY - targetY;
      const isWithinVerticalReach =
        coinOffsetY >= -CollectibleManager.MAX_DY_BELOW &&
        coinOffsetY <= CollectibleManager.MAX_DY_ABOVE;

      // Vector distance from coin to Tuku's torso center
      const dx = playerX - coin.x;
      const dy = targetY - coin.y;
      const dz = playerZ - coin.z;
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

      // STRICT LANE & VERTICAL ISOLATION:
      // Adjacent lanes are spaced 2.0m apart and vault-arc coins sit above running reach.
      // Only attract or collect coins aligned both laterally (same lane) and vertically.
      const isWithinLane = Math.abs(dx) <= 0.65;
      const isInContactRange =
        isWithinVerticalReach && Math.abs(dx) <= 0.48 && Math.abs(dz) <= 0.52;

      if (isWithinLane && isWithinVerticalReach && dist < CollectibleManager.MAGNETIC_RADIUS) {
        coin.isBeingPulled = true;
        pulledCoins.push(new Vec3(coin.x, coin.y, coin.z));

        // Smooth quadratic acceleration towards player
        const proximity = 1.0 - dist / CollectibleManager.MAGNETIC_RADIUS;
        const pullSpeed = 9.0 + proximity * proximity * 28.0;

        const invDist = 1.0 / (dist + 0.001);
        coin.x += dx * invDist * pullSpeed * dt;
        coin.y += dy * invDist * pullSpeed * dt;
        coin.z += dz * invDist * pullSpeed * dt;

        // Dynamic tilt toward Tuku when caught in magnetic vacuum
        const tiltPitch = (dy * invDist) * 32.0;
        const tiltYaw = -(dx * invDist) * 32.0;
        coin.rotator.setLocalEulerAngles(tiltPitch, coin.spinYaw + tiltYaw, 0);

        // Check Collection Contact
        if (dist < CollectibleManager.COLLECTION_RADIUS || isInContactRange) {
          coin.isCollected = true;
          coin.active = false;
          coin.entity.enabled = false;
          coin.shadowEntity.enabled = false;

          this.comboCount++;
          this.comboTimer = CollectibleManager.COMBO_WINDOW;

          collectedCount++;
          collectedPositions.push(new Vec3(coin.x, coin.y, coin.z));
          this.activeCoins.splice(i, 1);
          continue;
        }
      } else if (isInContactRange) {
        // Direct physical contact collection
        coin.isCollected = true;
        coin.active = false;
        coin.entity.enabled = false;
        coin.shadowEntity.enabled = false;

        this.comboCount++;
        this.comboTimer = CollectibleManager.COMBO_WINDOW;

        collectedCount++;
        collectedPositions.push(new Vec3(coin.x, coin.y, coin.z));
        this.activeCoins.splice(i, 1);
        continue;
      } else {
        coin.isBeingPulled = false;
        coin.y = hoverY;

        // Restore coin to its natural lane center X if it had minor pull drift before runner dodged away
        const targetLaneX = RoadView.LANE_X[coin.lane];
        if (Math.abs(coin.x - targetLaneX) > 0.01) {
          coin.x += (targetLaneX - coin.x) * Math.min(1.0, dt * 10.0);
        }

        coin.rotator.setLocalEulerAngles(0, coin.spinYaw, 0);
      }

      // Apply transform to coin mesh
      coin.entity.setPosition(coin.x, coin.y, coin.z);

      // Position and scale ground drop shadow
      coin.shadowEntity.setPosition(coin.x, 0.015, coin.z);
      const altitude = Math.max(0, coin.y - 0.55);
      const shadowScale = Math.max(0.18, 0.44 - altitude * 0.16);
      coin.shadowEntity.setLocalScale(shadowScale, 1.0, shadowScale);
      coin.shadowEntity.enabled = true;
    }

    // 2. Spawn upcoming formations ahead of runner
    const spawnLookaheadDistance = 65.0;
    while (this.nextSpawnZ > playerZ - spawnLookaheadDistance) {
      this.spawnCoinPattern(this.nextSpawnZ, activeObstacles, rathFootprint, bridgeFootprint);
      this.nextSpawnZ -= this.spawnSpacing;
    }

    this.syncInstances();

    return {
      collectedCount,
      collectedPositions,
      comboCount: this.comboCount,
      pulledCoins,
    };
  }

  private spawnCoinPattern(
    z: number,
    activeObstacles: ActiveObstacle[],
    rathFootprint: RunwayRathFootprint | null = null,
    bridgeFootprint: { startZ: number; endZ: number; bridgeLane: LaneIndex } | null = null
  ): void {
    // Check if there is a stationary low hurdle near this Z with clear airspace above it.
    const hurdle = activeObstacles.find(
      (obs) =>
        isStationaryVaultHurdle(obs) &&
        Math.abs(obs.z - z) < 6.0 &&
        isLaneClearForSpan(obs.lane, obs.z - 3.2, obs.z + 3.2, activeObstacles, obs, rathFootprint)
    );

    if (hurdle) {
      // Spawn airborne vault arc directly over hurdle.
      this.spawnVaultArc(hurdle.lane, hurdle.z);
      return;
    }

    // Keep Single-Lane Bridge coin patterns strictly centered on the single wooden deck lane
    if (bridgeFootprint && z <= bridgeFootprint.startZ + 6.0 && z >= bridgeFootprint.endZ - 6.0) {
      if (isLaneClearForSpan(bridgeFootprint.bridgeLane, z - 7.8, z + 1.2, activeObstacles, undefined, rathFootprint)) {
        this.spawnGroundTrail(bridgeFootprint.bridgeLane, z, 3);
      }
      return;
    }

    const lanes: LaneIndex[] = [-1, 0, 1];
    const preferredLane = lanes[Math.floor(this.random() * 3)];

    // Otherwise pick an unobstructed lane across the 4-coin ground trail [trailZ - 7.8, trailZ + 1.2].
    for (const trailZ of [z, z - 4.0]) {
      const safeLane = pickSafeLaneForSpan(trailZ - 7.8, trailZ + 1.2, activeObstacles, preferredLane, () => this.random(), rathFootprint);
      if (safeLane !== null) {
        this.spawnGroundTrail(safeLane, trailZ, 4);
        return;
      }
    }
  }

  /**
   * Lays down a bright guiding ribbon of Brass Coins along the Rath Procession open corridor.
   */
  public spawnRathGuideTrail(openLane: LaneIndex, startZ: number, count = 5): void {
    this.spawnGroundTrail(openLane, startZ, count);
  }

  /**
   * Spawns a line of brass coins along the ground
   */
  public spawnGroundTrail(lane: LaneIndex, startZ: number, count = 4): void {
    const posX = RoadView.LANE_X[lane];
    const spacing = 2.4;

    for (let i = 0; i < count; i++) {
      const coin = this.getFreeCoin();
      if (!coin) break;

      const coinZ = startZ - i * spacing;
      coin.active = true;
      coin.isCollected = false;
      coin.isBeingPulled = false;
      coin.lane = lane;
      coin.x = posX;
      coin.baseY = 0.55;
      coin.y = 0.55;
      coin.z = coinZ;

      coin.entity.setPosition(coin.x, coin.y, coin.z);
      coin.entity.enabled = true;
      coin.shadowEntity.setPosition(coin.x, 0.015, coin.z);
      coin.shadowEntity.setLocalScale(0.44, 1.0, 0.44);
      coin.shadowEntity.enabled = true;
      this.activeCoins.push(coin);
    }
  }

  /**
   * Spawns a smooth parabolic vault arc over a jumpable barrier:
   * Guides player into the jump and provides rhythmic satisfaction
   */
  public spawnVaultArc(lane: LaneIndex, obstacleZ: number): void {
    const posX = RoadView.LANE_X[lane];
    const offsets = [
      { dz: 2.2, y: 1.52 },
      { dz: 1.1, y: 1.88 },
      { dz: 0.0, y: 2.08 }, // Apex — aligns with Tuku's jump apex (2.10m)
      { dz: -1.1, y: 1.88 },
      { dz: -2.2, y: 1.52 },
    ];

    for (const pt of offsets) {
      const coin = this.getFreeCoin();
      if (!coin) break;

      coin.active = true;
      coin.isCollected = false;
      coin.isBeingPulled = false;
      coin.lane = lane;
      coin.x = posX;
      coin.baseY = pt.y;
      coin.y = pt.y;
      coin.z = obstacleZ + pt.dz;

      coin.entity.setPosition(coin.x, coin.y, coin.z);
      coin.entity.enabled = true;
      coin.shadowEntity.setPosition(coin.x, 0.015, coin.z);
      coin.shadowEntity.enabled = true;
      this.activeCoins.push(coin);
    }
  }

  private getFreeCoin(): ActiveCoin | null {
    for (const c of this.pool) {
      if (!c.active) {
        return c;
      }
    }
    return null;
  }

  public getComboCount(): number {
    return this.comboCount;
  }

  public getActiveCount(): number {
    return this.activeCoins.length;
  }

  public getPoolAvailableCount(): number {
    return this.pool.filter((c) => !c.active).length;
  }
}
