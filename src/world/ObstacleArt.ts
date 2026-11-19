import { Application, Color, Entity, Mat4, Mesh, MeshInstance, StandardMaterial, Texture, Vec3 } from 'playcanvas';
import { ANIME_LOOK, applyToon } from '../fx/AnimeLook';

/** Original code-native street props. Materials/sign textures are shared by every pooled instance. */
export class ObstacleArt {
  readonly wood = this.material('Crate timber', new Color(0.33, 0.22, 0.13));
  readonly dark = this.material('Iron and warning ink', new Color(0.055, 0.065, 0.075));
  readonly amber = this.material('Roadwork paint', new Color(0.95, 0.58, 0.08));
  readonly stone = this.material('Crossing stone', new Color(0.42, 0.43, 0.42));
  private signs = new Map<string, StandardMaterial>();

  constructor(private app: Application) {
    if (ANIME_LOOK) {
      applyToon(this.wood);
      applyToon(this.dark);
      applyToon(this.amber);
      applyToon(this.stone);
    }
  }

  private material(name: string, color: Color): StandardMaterial {
    const material = new StandardMaterial();
    material.name = name;
    material.diffuse = color;
    material.gloss = 0.08;
    material.update();
    return material;
  }

  box(parent: Entity, name: string, size: number[], at: number[], material: StandardMaterial): Entity {
    const entity = new Entity(name);
    entity.addComponent('render', { type: 'box', material });
    entity.setLocalScale(size[0], size[1], size[2]);
    entity.setLocalPosition(at[0], at[1], at[2]);
    parent.addChild(entity);
    return entity;
  }

  /** Bake fixed box details into one mesh per material, once at startup. Pool toggles don't rebuild
   * engine batches. Keep transform nodes for inspection; animated parts must be excluded. */
  finish(root: Entity): void {
    if (!root.enabled) throw new Error(`Attach ${root.name} to the enabled scene before merging its geometry`);
    const groups = new Map<StandardMaterial, { positions: number[]; normals: number[]; uvs: number[]; indices: number[] }>();
    const inverse = new Mat4().copy(root.getWorldTransform()).invert();
    const relative = new Mat4(), normalMatrix = new Mat4(), vector = new Vec3();
    root.forEach(node => {
      const entity = node as Entity;
      if (!entity.render || !entity.enabled) return;
      relative.mul2(inverse, entity.getWorldTransform());
      normalMatrix.copy(relative).invert().transpose();
      for (const instance of entity.render.meshInstances) {
        const source = instance.mesh;
        if (!source) continue;
        const material = instance.material as StandardMaterial;
        let group = groups.get(material);
        if (!group) { group = { positions: [], normals: [], uvs: [], indices: [] }; groups.set(material, group); }
        const positions: number[] = [], normals: number[] = [], uvs: number[] = [], indices: number[] = [];
        source.getPositions(positions); source.getNormals(normals);
        source.getUvs(0, uvs); source.getIndices(indices);
        const base = group.positions.length / 3;
        for (let i = 0; i < positions.length; i += 3) {
          vector.set(positions[i], positions[i + 1], positions[i + 2]);
          relative.transformPoint(vector, vector);
          group.positions.push(vector.x, vector.y, vector.z);
          vector.set(normals[i], normals[i + 1], normals[i + 2]);
          normalMatrix.transformVector(vector, vector).normalize();
          group.normals.push(vector.x, vector.y, vector.z);
        }
        group.uvs.push(...uvs);
        for (const index of indices) group.indices.push(index + base);
      }
      entity.removeComponent('render');
    });
    const instances: MeshInstance[] = [];
    for (const [material, data] of groups) {
      const mesh = new Mesh(this.app.graphicsDevice);
      mesh.setPositions(data.positions); mesh.setNormals(data.normals);
      mesh.setUvs(0, data.uvs); mesh.setIndices(data.indices); mesh.update();
      instances.push(new MeshInstance(mesh, material, root));
    }
    root.addComponent('render', { meshInstances: instances });
  }

  sign(parent: Entity, label: string, y: number, width: number, z = 0.43): void {
    let material = this.signs.get(label);
    if (!material) {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 192;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = label === '! JUMP' ? '#a72b20' : '#e7a832';
      ctx.fillRect(0, 0, 512, 192);
      ctx.strokeStyle = '#171c20';
      ctx.lineWidth = 18;
      ctx.strokeRect(9, 9, 494, 174);
      ctx.fillStyle = label === '! JUMP' ? '#fff5df' : '#171c20';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 94px sans-serif';
      ctx.fillText(label, 256, 103);
      const texture = new Texture(this.app.graphicsDevice, { mipmaps: true });
      texture.setSource(canvas);
      material = this.material(`Instruction: ${label}`, new Color(1, 1, 1));
      material.diffuseMap = texture;
      material.emissiveMap = texture;
      material.emissive = new Color(0.25, 0.25, 0.25);
      material.update();
      this.signs.set(label, material);
    }
    this.box(parent, `Cue_${label}`, [width, width * 0.375, 0.025], [0, y, z], material);
  }

  barricade(parent: Entity): void {
    // Replace the ambiguous single rail with a recognisable two-foot temporary barricade.
    for (const x of [-0.7, 0.7]) {
      this.box(parent, 'BarricadeFoot', [0.32, 0.06, 0.55], [x, 0.03, 0], this.dark);
    }
    this.sign(parent, 'JUMP', 0.3, 0.72, 0.145);
    for (const x of [-0.6, -0.42, 0.42, 0.6]) {
      const stripe = this.box(parent, 'WarningStripe', [0.08, 0.23, 0.012], [x, 0.31, 0.135], this.dark);
      stripe.setLocalEulerAngles(0, 0, -25);
    }
  }

  crates(parent: Entity): void {
    for (let level = 0; level < 3; level++) {
      const y = 0.36 + level * 0.73;
      this.box(parent, 'ShippingCrate', [1.5, 0.68, 0.78], [0, y, 0], this.wood);
      for (const x of [-0.64, 0.64]) {
        this.box(parent, 'CrateBatten', [0.12, 0.66, 0.08], [x, y, 0.42], this.dark);
      }
      const brace = this.box(parent, 'CrateBrace', [1.34, 0.11, 0.06], [0, y, 0.43], this.wood);
      brace.setLocalEulerAngles(0, 0, level % 2 ? -23 : 23);
    }
    this.sign(parent, 'DODGE', 1.1, 1.0, 0.48);
  }

  gateFrame(parent: Entity): void {
    for (const x of [-1.95, 1.95]) {
      this.box(parent, 'FixedGatePost', [0.16, 2.8, 0.24], [x, 1.4, -0.35], this.wood);
    }
    this.box(parent, 'FixedGateHeader', [4.06, 0.2, 0.28], [0, 2.8, -0.35], this.wood);
    this.box(parent, 'GateRunnerRail', [3.7, 0.025, 0.18], [0, 0.025, 0], this.dark);
  }

  crossing(parent: Entity): void {
    // A shallow stone junction apron and side markers identify the crossing without adding hazards.
    this.box(parent, 'CrossingApron', [6.3, 0.012, 3.2], [0, 0.012, 0], this.stone);
    for (const x of [-3.4, 3.4]) {
      this.box(parent, 'CrossingSidePost', [0.16, 2.8, 0.2], [x, 1.4, 0], this.wood);
      this.box(parent, 'SideEntryLintel', [2.0, 0.16, 0.22], [x + Math.sign(x) * 0.85, 2.75, 0], this.wood);
    }
    this.sign(parent, 'CROSSING', 2.5, 1.65, 0.15);
    // Put the sign beside the running corridor rather than across it like a finish banner.
    parent.findByName('Cue_CROSSING')?.setLocalPosition(-3.6, 2.5, 0.15);
  }
}
