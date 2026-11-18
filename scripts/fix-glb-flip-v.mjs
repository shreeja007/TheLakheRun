// Flips TEXCOORD_0 V (v -> 1 - v) in every primitive of a GLB, in place or to a new file.
// T063 C-07: tuku_refined_v03.glb was exported with Blender-style bottom-left UV origin, so in glTF
// (top-left origin) every part sampled the palette's dark filler rows instead of its swatches.
// Usage: node scripts/fix-glb-flip-v.mjs <in.glb> [out.glb]
import { readFileSync, writeFileSync } from 'node:fs';

const [input, output = input] = process.argv.slice(2);
if (!input) throw new Error('usage: node scripts/fix-glb-flip-v.mjs <in.glb> [out.glb]');
const glb = Buffer.from(readFileSync(input));
if (glb.toString('ascii', 0, 4) !== 'glTF') throw new Error('not a GLB');
const jsonLength = glb.readUInt32LE(12);
const json = JSON.parse(glb.toString('utf8', 20, 20 + jsonLength));
const binStart = 20 + jsonLength + 8; // skip BIN chunk header
const flipped = new Set();
let count = 0;

for (const mesh of json.meshes ?? []) {
  for (const primitive of mesh.primitives) {
    const index = primitive.attributes.TEXCOORD_0;
    if (index === undefined || flipped.has(index)) continue;
    flipped.add(index);
    const accessor = json.accessors[index];
    if (accessor.type !== 'VEC2' || accessor.componentType !== 5126) throw new Error(`accessor ${index}: expected float VEC2`);
    const view = json.bufferViews[accessor.bufferView];
    const stride = view.byteStride || 8;
    const base = binStart + (view.byteOffset || 0) + (accessor.byteOffset || 0);
    for (let i = 0; i < accessor.count; i++) {
      const at = base + i * stride + 4;
      glb.writeFloatLE(1 - glb.readFloatLE(at), at);
    }
    if (accessor.min && accessor.max) {
      const [minV, maxV] = [accessor.min[1], accessor.max[1]];
      accessor.min[1] = 1 - maxV;
      accessor.max[1] = 1 - minV;
    }
    count += accessor.count;
  }
}

// Rewrite the JSON chunk (min/max changed); keep it padded to 4 bytes with spaces.
let text = JSON.stringify(json);
while (Buffer.byteLength(text) % 4) text += ' ';
const newJson = Buffer.from(text);
const rest = glb.subarray(20 + jsonLength);
const header = Buffer.alloc(20);
header.write('glTF', 0, 'ascii');
header.writeUInt32LE(2, 4);
header.writeUInt32LE(20 + newJson.length + rest.length, 8);
header.writeUInt32LE(newJson.length, 12);
header.write('JSON', 16, 'ascii');
writeFileSync(output, Buffer.concat([header, newJson, rest]));
console.log(`flipped V on ${flipped.size} UV accessors (${count} vertices) -> ${output}`);
