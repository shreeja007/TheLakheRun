import { BLEND_ADDITIVEALPHA, Entity, StandardMaterial, type Texture } from 'playcanvas';
import type { BiomeType } from '../types';

const AMBER = [0.85, 0.58, 0.16] as const;
const RIPPLE = {
  poolSize: 6,
  startWidth: 0.25,
  endWidth: 0.9,
  opacity: 0.35,
  lifeSeconds: 0.45,
  groundOffset: 0.025,
  // The bright core of the shared 128 px mask is about 102 px across.
  planeScale: 128 / 102,
  slowFps: 30,
  recoveryFps: 35,
  frameAverageSeconds: 0.35,
  tint: {
    DURBAR_ALLEY: AMBER,
    RIVER_CAUSEWAY: [0.55, 0.8, 1],
    TEMPLE_HILL: AMBER,
    LAKHEY_DOMAIN: AMBER,
  },
} as const;

type RipplePlace = BiomeType | 'LAKHEY_DOMAIN';

export class TukuStepRipple {
  private readonly pool: { entity: Entity; material: StandardMaterial; age: number }[] = [];
  private footstep = 0;
  private meanFrameSeconds = 1 / 60;
  private slow = false;

  constructor(root: Entity, texture: Texture) {
    const template = new StandardMaterial();
    template.diffuse.set(0, 0, 0);
    template.emissiveMap = texture;
    template.emissiveMapChannel = 'r'; // Use the amber mask's brightness for both tints.
    template.blendType = BLEND_ADDITIVEALPHA;
    template.depthWrite = false;
    template.useLighting = false;
    template.opacity = RIPPLE.opacity;
    template.update();

    for (let i = 0; i < RIPPLE.poolSize; i++) {
      const material = i === 0 ? template : template.clone();
      const entity = new Entity(`TukuStepRipple_${i}`);
      entity.enabled = false;
      entity.addComponent('render', { type: 'plane', castShadows: false, receiveShadows: false, material });
      root.addChild(entity);
      this.pool.push({ entity, material, age: 0 });
    }
  }

  /** Sample render frames before any race simulation substeps. */
  public sampleFrame(dt: number): void {
    const weight = 1 - Math.exp(-dt / RIPPLE.frameAverageSeconds);
    this.meanFrameSeconds += (dt - this.meanFrameSeconds) * weight;
    this.slow = this.slow
      ? this.meanFrameSeconds > 1 / RIPPLE.recoveryFps
      : this.meanFrameSeconds > 1 / RIPPLE.slowFps;
  }

  public onFootstep(x: number, z: number, place: RipplePlace | null): void {
    this.footstep = (this.footstep + 1) % 4;
    if (place === null || this.footstep % (this.slow ? 4 : 2) !== 0) return;

    for (const ring of this.pool) {
      if (ring.entity.enabled) continue;
      ring.age = 0;
      const tint = RIPPLE.tint[place];
      ring.material.emissive.set(tint[0], tint[1], tint[2]);
      ring.material.opacity = RIPPLE.opacity;
      ring.material.update();
      const scale = RIPPLE.startWidth * RIPPLE.planeScale;
      ring.entity.setLocalScale(scale, 1, scale);
      ring.entity.setPosition(x, RIPPLE.groundOffset, z);
      ring.entity.enabled = true;
      return;
    }
  }

  public update(dt: number): void {
    for (const ring of this.pool) {
      if (!ring.entity.enabled) continue;
      ring.age += dt;
      if (ring.age >= RIPPLE.lifeSeconds) {
        ring.entity.enabled = false;
        continue;
      }

      const remaining = 1 - ring.age / RIPPLE.lifeSeconds;
      const ease = 1 - remaining * remaining;
      const scale = (RIPPLE.startWidth + (RIPPLE.endWidth - RIPPLE.startWidth) * ease) * RIPPLE.planeScale;
      ring.entity.setLocalScale(scale, 1, scale);
      ring.material.opacity = RIPPLE.opacity * remaining * remaining;
      ring.material.update();
    }
  }

  public clear(): void {
    for (const ring of this.pool) ring.entity.enabled = false;
  }

  public reset(): void {
    this.clear();
    this.footstep = 0;
  }
}
