import { Application, Entity, Mat4, Mesh, MeshInstance, StandardMaterial, Vec3 } from 'playcanvas';

/**
 * Merges static child render components beneath `root` into one mesh per material so static
 * props do not inflate draw calls or require dynamic batcher rebuilds when toggled.
 */
export function mergeStaticRenderHierarchy(
  app: Application,
  root: Entity,
  shouldMerge: (entity: Entity) => boolean = () => true,
  uvScaleResolver?: (entity: Entity, material: StandardMaterial) => [number, number] | null
): void {
  if (!root.enabled) throw new Error(`Attach ${root.name} to the enabled scene before merging its geometry`);
  const groups = new Map<StandardMaterial, { positions: number[]; normals: number[]; uvs: number[]; indices: number[] }>();
  const inverse = new Mat4().copy(root.getWorldTransform()).invert();
  const relative = new Mat4();
  const normalMatrix = new Mat4();
  const vector = new Vec3();

  root.forEach(node => {
    const entity = node as Entity;
    if (!entity.render || !entity.enabled || !shouldMerge(entity)) return;
    relative.mul2(inverse, entity.getWorldTransform());
    normalMatrix.copy(relative).invert().transpose();
    for (const instance of entity.render.meshInstances) {
      const source = instance.mesh;
      if (!source) continue;
      const material = instance.material as StandardMaterial;
      let group = groups.get(material);
      if (!group) {
        group = { positions: [], normals: [], uvs: [], indices: [] };
        groups.set(material, group);
      }
      const positions: number[] = [];
      const normals: number[] = [];
      const uvs: number[] = [];
      const indices: number[] = [];
      source.getPositions(positions);
      source.getNormals(normals);
      source.getUvs(0, uvs);
      source.getIndices(indices);
      const base = group.positions.length / 3;
      for (let i = 0; i < positions.length; i += 3) {
        vector.set(positions[i], positions[i + 1], positions[i + 2]);
        relative.transformPoint(vector, vector);
        group.positions.push(vector.x, vector.y, vector.z);
        vector.set(normals[i], normals[i + 1], normals[i + 2]);
        normalMatrix.transformVector(vector, vector).normalize();
        group.normals.push(vector.x, vector.y, vector.z);
      }
      const uvScale = uvScaleResolver ? uvScaleResolver(entity, material) : null;
      if (uvScale) {
        const [su, sv] = uvScale;
        for (let i = 0; i < uvs.length; i += 2) {
          group.uvs.push(uvs[i] * su, uvs[i + 1] * sv);
        }
      } else {
        group.uvs.push(...uvs);
      }
      for (const index of indices) group.indices.push(index + base);
    }
    entity.removeComponent('render');
  });

  const instances: MeshInstance[] = [];
  for (const [material, data] of groups) {
    const mesh = new Mesh(app.graphicsDevice);
    mesh.setPositions(data.positions);
    mesh.setNormals(data.normals);
    mesh.setUvs(0, data.uvs);
    mesh.setIndices(data.indices);
    mesh.update();
    instances.push(new MeshInstance(mesh, material, root));
  }
  if (instances.length > 0) {
    root.addComponent('render', { meshInstances: instances });
  }
}
