import { Application, BLEND_NORMAL, Entity, Mesh, MeshInstance, Quat,
  type RenderComponent, StandardMaterial, Vec3 } from 'playcanvas';
import type { PlayerController } from '../runner/PlayerController';
import { assignBatchGroup, batchArticulatedModel } from '../game/Batching';
import { RIVAL_JOINTS, type RivalSnapshot } from './RivalPose';

/** A visual-only opponent. No controllers, colliders, audio, score or input ownership. */
export class RivalGhost {
  private root?: Entity;
  private avatar?: Entity;
  private model?: Entity;
  private halo?: Entity;
  private nodes: (Entity | null)[] = [];
  private material?: StandardMaterial;
  private groupId?: number;
  private usesModel = false;
  private active = false;
  private samples: RivalSnapshot[] = [];
  private lastReceived = 0;
  private label = document.createElement('div');
  private q0 = new Quat();
  private q1 = new Quat();
  private rotation = new Quat();
  private head = new Vec3();
  private screen = new Vec3();
  private opacity = -1;

  constructor(private app: Application, private camera: Entity, private player: PlayerController) {
    this.label.id = 'rival-ghost-label';
    this.label.hidden = true;
    this.label.setAttribute('aria-label', 'Live opponent position');
    document.body.append(this.label);
  }

  /** Create/reuse one separate dynamic batch before the countdown, never every packet. */
  public prepare(): void {
    this.samples = []; this.active = false; this.lastReceived = 0;
    if (!this.root) {
      this.root = new Entity('RivalGhost');
      this.root.setPosition(0, -500, 0);
      this.avatar = new Entity('RivalGhostAvatar'); this.root.addChild(this.avatar);
      this.material = new StandardMaterial();
      this.material.name = 'LiveRivalGhostMaterial';
      this.material.useLighting = false;
      this.material.diffuse.set(0.24, 0.92, 1);
      this.material.emissive.set(0.08, 0.28, 0.32);
      this.material.opacity = 0.38;
      this.material.blendType = BLEND_NORMAL;
      this.material.depthWrite = false;
      // Ghosts remain legible through the local runner/guardian without hiding the road.
      this.material.depthTest = false;
      this.material.update();
      this.app.root.addChild(this.root);
      this.makeHalo();
    }
    this.root.enabled = true;
    if (!this.usesModel) {
      const clone = this.player.cloneRaceModel();
      if (clone) {
        this.model?.destroy();
        clone.name = 'LiveRivalTuku';
        clone.setLocalScale(clone.getLocalScale().clone().mulScalar(1.035));
        // Clone geometry is shared; materials and batch membership are independent.
        for (const component of clone.findComponents('render')) {
          const render = component as RenderComponent;
          render.batchGroupId = -1;
          render.enabled = true;
          for (const mi of render.meshInstances) {
            mi.material = this.material!; mi.castShadow = false; mi.receiveShadow = false; mi.visible = true;
          }
        }
        this.avatar!.addChild(clone); this.model = clone; this.usesModel = true;
        this.nodes = RIVAL_JOINTS.map(name => name ? clone.findByName(name) as Entity | null : clone);
        if (this.groupId !== undefined) assignBatchGroup(clone, this.groupId);
      } else if (!this.model) this.makeFallback();
    }
    if (this.groupId === undefined) this.groupId = batchArticulatedModel(this.app, 'RivalGhostBatch', this.root);
    this.root.setPosition(0, -500, 0);
    this.label.hidden = true;
    this.app.fire('race:prepare'); // Reuse the existing off-screen shader warm-up.
  }

  private makeFallback(): void {
    const model = new Entity('LiveRivalFallback');
    const boxes = [
      ['Torso', 0, 0.25, 0, 0.55, 0.7, 0.3], ['Head', 0, 0.8, 0, 0.35, 0.35, 0.35],
      ['ArmL', -0.4, 0.2, 0, 0.16, 0.65, 0.18], ['ArmR', 0.4, 0.2, 0, 0.16, 0.65, 0.18],
      ['LegL', -0.17, -0.2, 0, 0.2, 0.6, 0.22], ['LegR', 0.17, -0.2, 0, 0.2, 0.6, 0.22],
    ] as const;
    for (const [name, x, y, z, sx, sy, sz] of boxes) {
      const part = new Entity(name); part.addComponent('render', { type: 'box', material: this.material! });
      part.setLocalPosition(x, y, z); part.setLocalScale(sx, sy, sz); model.addChild(part);
    }
    this.avatar!.addChild(model); this.model = model;
  }

  private makeHalo(): void {
    const positions: number[] = [], normals: number[] = [], indices: number[] = [];
    for (let i = 0; i <= 32; i++) for (const radius of [0.48, 0.55]) {
      const angle = i / 32 * Math.PI * 2;
      positions.push(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
      normals.push(0, 1, 0);
    }
    for (let i = 0; i < 32; i++) { const a = i * 2; indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const mesh = new Mesh(this.app.graphicsDevice);
    mesh.setPositions(positions); mesh.setNormals(normals); mesh.setIndices(indices); mesh.update();
    this.halo = new Entity('RivalFootRing');
    this.halo.addComponent('render', { meshInstances: [new MeshInstance(mesh, this.material!)] });
    this.root!.addChild(this.halo);
  }

  public start(): void { this.active = true; }

  public receive(snapshot: RivalSnapshot): void {
    if (!this.active || !this.root || snapshot.sampleTime <= (this.samples.at(-1)?.sampleTime ?? 0)) return;
    this.samples.push(snapshot); if (this.samples.length > 8) this.samples.shift();
    this.lastReceived = performance.now();
  }

  public hide(): void {
    this.active = false; this.samples = []; this.label.hidden = true;
    if (this.root) { this.root.enabled = false; this.root.setPosition(0, -500, 0); }
  }

  private setOpacity(value: number): void {
    value = Math.round(value * 100) / 100;
    if (!this.material || value === this.opacity) return;
    this.opacity = value;
    this.material.opacity = value;
    this.material.update();

    const batches = (this.app.batcher as unknown as {
      _batchList?: { batchGroupId: number; meshInstance: MeshInstance | null }[];
    } | null)?._batchList;
    if (this.groupId !== undefined && batches) {
      for (const batch of batches) {
        if (batch.batchGroupId !== this.groupId || !batch.meshInstance) continue;
        const mat = batch.meshInstance.material as StandardMaterial;
        mat.opacity = value;
        mat.update();
      }
    }
  }

  private text(value: string): void { if (this.label.textContent !== value) this.label.textContent = value; }

  public update(
    serverNow: number,
    localDistance: number,
    spectateCamera?: (x: number, y: number, distance: number) => void,
  ): void {
    if (!this.active || !this.root || !this.camera.camera) return;
    const latest = this.samples.at(-1);
    if (!latest) { this.placeEdge('Friend · syncing…'); return; }
    this.root.setPosition(0, 0, 0);
    const age = performance.now() - this.lastReceived;
    const stale = !latest.finished && age > 600;
    const time = serverNow - 100; // Short interpolation buffer for real joint/lane changes.
    let a = this.samples[0], b = a;
    for (const sample of this.samples) {
      if (sample.sampleTime <= time) a = sample;
      b = sample;
      if (sample.sampleTime >= time) break;
    }
    const mix = a === b ? 0 : Math.max(0, Math.min(1, (time - a.sampleTime) / (b.sampleTime - a.sampleTime)));
    const previous = this.samples.at(-2);
    const speed = previous ? Math.max(0, Math.min(28, (latest.distance - previous.distance) * 1000 /
      Math.max(1, latest.sampleTime - previous.sampleTime))) : 0;
    // Tiny bounded visual prediction; never feeds back into score, collisions or results.
    const prediction = latest.finished || stale ? 0 : Math.max(0, Math.min(0.12, (time - latest.sampleTime) / 1000));
    const distance = a.distance + (b.distance - a.distance) * mix + prediction * speed;
    const blend = (index: number) => a.pose[index] + (b.pose[index] - a.pose[index]) * mix;
    const rx = blend(0), ry = blend(1);
    this.avatar!.setPosition(rx, ry, -distance + blend(2));
    this.applyRotation(this.avatar!, a.pose, b.pose, 3, mix, false);
    if (this.usesModel && latest.hasRig && a.hasRig && b.hasRig) for (let i = 0; i < this.nodes.length; i++) {
      const node = this.nodes[i]; if (!node) continue;
      const base = 7 + i * 7;
      node.setLocalPosition(blend(base), blend(base + 1), blend(base + 2));
      this.applyRotation(node, a.pose, b.pose, base + 3, mix, true);
    }
    this.halo!.setPosition(rx, 0.025, -distance);
    if (spectateCamera) spectateCamera(rx, ry, distance);
    const gap = latest.distance - localDistance;
    const overlap = !spectateCamera && Math.abs(gap) < 2 && Math.abs(rx - this.player.getTelemetry().x) < 0.8;
    const fade = stale ? Math.max(0, 1 - (age - 600) / 400) : spectateCamera ? 0.92 : latest.finished ? 0.18 : overlap ? 0.28 : 0.46;
    this.setOpacity(fade);
    const relative = Math.abs(gap) < 2 ? 'alongside' : `${Math.round(Math.abs(gap))} m ${gap > 0 ? 'ahead ↑' : 'behind ↓'}`;
    const text = stale
      ? 'Friend · syncing…'
      : spectateCamera
      ? (latest.boosted ? `SPECTATING ⚡ · ${Math.round(distance)} m` : `SPECTATING FRIEND · ${Math.round(distance)} m`)
      : latest.finished
      ? (latest.distance >= 1120 ? `Friend finished · ${relative}` : `Friend caught · ${relative}`)
      : latest.boosted ? `FRIEND BOOSTING ⚡ · ${relative}` : `LIVE FRIEND · ${relative}`;
    if (stale || (!spectateCamera && Math.abs(gap) > 55)) { this.placeEdge(text); return; }
    // Anchor high above the rival head so LIVE FRIEND stays clear of the local runner and lane hazards.
    const headNode = this.nodes[6];
    if (headNode && this.usesModel) { this.head.copy(headNode.getPosition()); this.head.y += 0.68; }
    else this.head.set(rx, ry + 2.05, -distance);
    const cameraPosition = this.camera.getPosition(), forward = this.camera.forward;
    const inFront = (this.head.x - cameraPosition.x) * forward.x + (this.head.y - cameraPosition.y) * forward.y +
      (this.head.z - cameraPosition.z) * forward.z > 0;
    this.camera.camera.worldToScreen(this.head, this.screen);
    if (!inFront || this.screen.x < 0 || this.screen.x > innerWidth || this.screen.y < 65 || this.screen.y > innerHeight - 145) {
      this.placeEdge(text); return;
    }
    this.label.dataset.edge = 'false'; this.label.dataset.state = spectateCamera ? 'spectate' : latest.finished ? 'caught' : 'live';
    this.label.style.opacity = spectateCamera ? '0.96' : Math.abs(gap) < 6 ? '0.72' : '0.96';
    this.text(text); this.label.hidden = false;
    const labelX = Math.max(110, Math.min(innerWidth - 110, this.screen.x));
    this.label.style.transform = `translate(${Math.round(labelX)}px, ${Math.round(this.screen.y)}px) translate(-50%, -145%)`;
  }

  private placeEdge(text: string): void {
    this.text(text); this.label.dataset.edge = 'true'; this.label.dataset.state = 'edge';
    this.label.style.opacity = '0.96';
    this.label.style.transform = ''; this.label.hidden = false;
  }

  private applyRotation(node: Entity, a: number[], b: number[], index: number, mix: number, local: boolean): void {
    this.q0.set(a[index], a[index + 1], a[index + 2], a[index + 3]).normalize();
    this.q1.set(b[index], b[index + 1], b[index + 2], b[index + 3]).normalize();
    this.rotation.slerp(this.q0, this.q1, mix);
    if (local) node.setLocalRotation(this.rotation); else node.setRotation(this.rotation);
  }
}
