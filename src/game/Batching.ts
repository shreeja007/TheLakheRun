import { Application, Entity, GraphNode, StandardMaterial } from 'playcanvas';
import type { MeshInstance } from 'playcanvas';

/** Dynamic PlayCanvas batches render with clones of their original materials. */
export function updateBatchedMaterials(
  app: Application,
  groupId: number | undefined,
  sources: readonly StandardMaterial[],
  update: (material: StandardMaterial, source: StandardMaterial) => void,
): void {
  const batcher = app.batcher as unknown as {
    getBatches(id: number): { origMeshInstances: MeshInstance[]; meshInstance: MeshInstance }[];
  } | undefined;
  if (!batcher || groupId === undefined) return;
  for (const batch of batcher.getBatches(groupId)) {
    const original = batch.origMeshInstances[0]?.material;
    const material = batch.meshInstance?.material;
    const source = sources.find(candidate => candidate === original);
    if (source && material instanceof StandardMaterial && material !== source) {
      update(material, source);
      material.update();
    }
  }
}

/**
 * Puts every render component under `root` into a batch group. PlayCanvas rebuilds a group whenever
 * a member is enabled or disabled, so only batch hierarchies that stay enabled while the game runs.
 */
export function assignBatchGroup(root: GraphNode, groupId: number): void {
  root.forEach((node) => {
    const render = (node as Entity).render;
    if (render) render.batchGroupId = groupId;
  });
}

/**
 * Dynamic batch for one articulated model: parts that share a material are drawn together while each
 * part keeps its own animated transform. Tuku goes from 29 draw calls to a few. Returns the group id.
 */
export function batchArticulatedModel(app: Application, name: string, root: GraphNode): number | undefined {
  if (!app.batcher) return undefined;
  const group = app.batcher.addGroup(name, true, 50);
  if (group) assignBatchGroup(root, group.id);
  return group?.id;
}
