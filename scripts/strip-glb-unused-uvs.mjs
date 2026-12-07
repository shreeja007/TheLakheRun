// Strips unused TEXCOORD_* attributes from GLB files that contain no textures or images,
// drops now-unused accessors and bufferViews, repacks the BIN chunk with 4-byte alignment,
// and rewrites all indices and byte lengths in place.
// Usage: node scripts/strip-glb-unused-uvs.mjs [--dry-run] <file1.glb> [file2.glb ...]
import { readFileSync, writeFileSync } from 'node:fs';

const JSON_CHUNK_TYPE = 0x4e4f534a; // 'JSON'
const BIN_CHUNK_TYPE = 0x004e4942;  // 'BIN\0'

const rawArgs = process.argv.slice(2);
const dryRun = rawArgs.includes('--dry-run');
const files = rawArgs.filter((arg) => arg !== '--dry-run');

if (files.length === 0) {
  console.error('Usage: node scripts/strip-glb-unused-uvs.mjs [--dry-run] <file1.glb> [file2.glb ...]');
  process.exit(1);
}

function parseGlb(buf, filePath) {
  if (buf.length < 20 || buf.toString('ascii', 0, 4) !== 'glTF') {
    throw new Error(`${filePath}: not a valid GLB file`);
  }
  const version = buf.readUInt32LE(4);
  if (version !== 2) {
    throw new Error(`${filePath}: expected GLB version 2, got ${version}`);
  }
  const totalLength = buf.readUInt32LE(8);
  if (totalLength > buf.length) {
    throw new Error(`${filePath}: truncated GLB (${buf.length} < ${totalLength})`);
  }

  let offset = 12;
  let jsonChunk = null;
  let binChunk = null;
  const extraChunks = [];

  while (offset + 8 <= totalLength) {
    const chunkLength = buf.readUInt32LE(offset);
    const chunkType = buf.readUInt32LE(offset + 4);
    const dataStart = offset + 8;
    const dataEnd = dataStart + chunkLength;
    if (dataEnd > totalLength) {
      throw new Error(`${filePath}: chunk at ${offset} exceeds GLB length`);
    }
    const chunkData = buf.subarray(dataStart, dataEnd);
    if (chunkType === JSON_CHUNK_TYPE && jsonChunk === null) {
      jsonChunk = chunkData;
    } else if (chunkType === BIN_CHUNK_TYPE && binChunk === null) {
      binChunk = chunkData;
    } else {
      extraChunks.push({ chunkType, chunkData });
    }
    offset = dataEnd;
  }

  if (!jsonChunk) {
    throw new Error(`${filePath}: missing JSON chunk`);
  }

  const json = JSON.parse(jsonChunk.toString('utf8'));
  return { json, binChunk, extraChunks };
}

function stripUnusedUvs(buf, filePath) {
  const { json, binChunk, extraChunks } = parseGlb(buf, filePath);

  const imageCount = Array.isArray(json.images) ? json.images.length : 0;
  const textureCount = Array.isArray(json.textures) ? json.textures.length : 0;
  if (imageCount > 0 || textureCount > 0) {
    return { skipped: true, reason: `has ${imageCount} images and ${textureCount} textures`, outBuf: buf, removedAttrs: 0 };
  }

  let removedAttrs = 0;
  for (const mesh of json.meshes ?? []) {
    for (const primitive of mesh.primitives ?? []) {
      if (primitive.attributes) {
        for (const key of Object.keys(primitive.attributes)) {
          if (key.startsWith('TEXCOORD_')) {
            delete primitive.attributes[key];
            removedAttrs++;
          }
        }
      }
      for (const target of primitive.targets ?? []) {
        for (const key of Object.keys(target)) {
          if (key.startsWith('TEXCOORD_')) {
            delete target[key];
            removedAttrs++;
          }
        }
      }
    }
  }

  // Collect every still-referenced accessor index
  const usedAccessors = new Set();
  const markAccessor = (idx) => {
    if (Number.isInteger(idx) && idx >= 0) usedAccessors.add(idx);
  };

  for (const mesh of json.meshes ?? []) {
    for (const primitive of mesh.primitives ?? []) {
      markAccessor(primitive.indices);
      for (const idx of Object.values(primitive.attributes ?? {})) markAccessor(idx);
      for (const target of primitive.targets ?? []) {
        for (const idx of Object.values(target)) markAccessor(idx);
      }
      const gpuInst = primitive.extensions?.EXT_mesh_gpu_instancing?.attributes;
      if (gpuInst) {
        for (const idx of Object.values(gpuInst)) markAccessor(idx);
      }
    }
  }
  for (const node of json.nodes ?? []) {
    const gpuInst = node.extensions?.EXT_mesh_gpu_instancing?.attributes;
    if (gpuInst) {
      for (const idx of Object.values(gpuInst)) markAccessor(idx);
    }
  }
  for (const skin of json.skins ?? []) {
    markAccessor(skin.inverseBindMatrices);
  }
  for (const anim of json.animations ?? []) {
    for (const sampler of anim.samplers ?? []) {
      markAccessor(sampler.input);
      markAccessor(sampler.output);
    }
  }

  const oldAccessors = json.accessors ?? [];
  const accessorMap = new Map();
  const newAccessors = [];
  for (let i = 0; i < oldAccessors.length; i++) {
    if (usedAccessors.has(i)) {
      accessorMap.set(i, newAccessors.length);
      newAccessors.push({ ...oldAccessors[i] });
    }
  }
  const droppedAccessors = oldAccessors.length - newAccessors.length;
  if (json.accessors) json.accessors = newAccessors;

  const remapAccessor = (idx) => (idx !== undefined ? accessorMap.get(idx) : undefined);
  for (const mesh of json.meshes ?? []) {
    for (const primitive of mesh.primitives ?? []) {
      if (primitive.indices !== undefined) primitive.indices = remapAccessor(primitive.indices);
      if (primitive.attributes) {
        for (const key of Object.keys(primitive.attributes)) {
          primitive.attributes[key] = remapAccessor(primitive.attributes[key]);
        }
      }
      for (const target of primitive.targets ?? []) {
        for (const key of Object.keys(target)) {
          target[key] = remapAccessor(target[key]);
        }
      }
      const gpuInst = primitive.extensions?.EXT_mesh_gpu_instancing?.attributes;
      if (gpuInst) {
        for (const key of Object.keys(gpuInst)) gpuInst[key] = remapAccessor(gpuInst[key]);
      }
    }
  }
  for (const node of json.nodes ?? []) {
    const gpuInst = node.extensions?.EXT_mesh_gpu_instancing?.attributes;
    if (gpuInst) {
      for (const key of Object.keys(gpuInst)) gpuInst[key] = remapAccessor(gpuInst[key]);
    }
  }
  for (const skin of json.skins ?? []) {
    if (skin.inverseBindMatrices !== undefined) {
      skin.inverseBindMatrices = remapAccessor(skin.inverseBindMatrices);
    }
  }
  for (const anim of json.animations ?? []) {
    for (const sampler of anim.samplers ?? []) {
      if (sampler.input !== undefined) sampler.input = remapAccessor(sampler.input);
      if (sampler.output !== undefined) sampler.output = remapAccessor(sampler.output);
    }
  }

  // Collect every still-referenced bufferView index
  const usedBufferViews = new Set();
  const markView = (idx) => {
    if (Number.isInteger(idx) && idx >= 0) usedBufferViews.add(idx);
  };
  for (const acc of newAccessors) {
    markView(acc.bufferView);
    markView(acc.sparse?.indices?.bufferView);
    markView(acc.sparse?.values?.bufferView);
  }
  for (const img of json.images ?? []) {
    markView(img.bufferView);
  }
  for (const mesh of json.meshes ?? []) {
    for (const primitive of mesh.primitives ?? []) {
      markView(primitive.extensions?.KHR_draco_mesh_compression?.bufferView);
    }
  }

  const oldViews = json.bufferViews ?? [];
  const droppedViews = oldViews.length - usedBufferViews.size;
  if (removedAttrs === 0 && droppedAccessors === 0 && droppedViews === 0) {
    return { skipped: true, reason: 'already clean (no TEXCOORD_* removed)', outBuf: buf, removedAttrs: 0 };
  }

  // Repack bufferViews and BIN chunk with 4-byte alignment
  const bufferViewMap = new Map();
  const newBufferViews = [];
  const binParts = [];
  let binOffset = 0;

  for (let i = 0; i < oldViews.length; i++) {
    if (!usedBufferViews.has(i)) continue;
    const view = { ...oldViews[i] };
    const bufIdx = view.buffer ?? 0;
    if (bufIdx !== 0 || !binChunk) {
      bufferViewMap.set(i, newBufferViews.length);
      newBufferViews.push(view);
      continue;
    }
    const pad = (4 - (binOffset % 4)) % 4;
    if (pad > 0) {
      binParts.push(Buffer.alloc(pad, 0));
      binOffset += pad;
    }
    const srcOffset = view.byteOffset ?? 0;
    const srcLength = view.byteLength;
    if (srcOffset + srcLength > binChunk.length) {
      throw new Error(`${filePath}: bufferView ${i} [${srcOffset}..${srcOffset + srcLength}) exceeds BIN length ${binChunk.length}`);
    }
    binParts.push(binChunk.subarray(srcOffset, srcOffset + srcLength));
    view.buffer = 0;
    view.byteOffset = binOffset;
    binOffset += srcLength;

    bufferViewMap.set(i, newBufferViews.length);
    newBufferViews.push(view);
  }

  if (json.bufferViews) json.bufferViews = newBufferViews;

  const binEndPad = (4 - (binOffset % 4)) % 4;
  if (binEndPad > 0) {
    binParts.push(Buffer.alloc(binEndPad, 0));
    binOffset += binEndPad;
  }
  const newBin = binParts.length > 0 ? Buffer.concat(binParts) : Buffer.alloc(0);

  if (Array.isArray(json.buffers) && json.buffers.length > 0 && !json.buffers[0].uri) {
    json.buffers[0] = { ...json.buffers[0], byteLength: newBin.length };
  }

  for (const acc of newAccessors) {
    if (acc.bufferView !== undefined) acc.bufferView = bufferViewMap.get(acc.bufferView);
    if (acc.sparse) {
      acc.sparse = { ...acc.sparse };
      if (acc.sparse.indices) {
        acc.sparse.indices = { ...acc.sparse.indices, bufferView: bufferViewMap.get(acc.sparse.indices.bufferView) };
      }
      if (acc.sparse.values) {
        acc.sparse.values = { ...acc.sparse.values, bufferView: bufferViewMap.get(acc.sparse.values.bufferView) };
      }
    }
  }
  for (const img of json.images ?? []) {
    if (img.bufferView !== undefined) img.bufferView = bufferViewMap.get(img.bufferView);
  }
  for (const mesh of json.meshes ?? []) {
    for (const primitive of mesh.primitives ?? []) {
      const draco = primitive.extensions?.KHR_draco_mesh_compression;
      if (draco && draco.bufferView !== undefined) {
        draco.bufferView = bufferViewMap.get(draco.bufferView);
      }
    }
  }

  const jsonRaw = Buffer.from(JSON.stringify(json), 'utf8');
  const jsonPad = (4 - (jsonRaw.length % 4)) % 4;
  const jsonOut = jsonPad > 0 ? Buffer.concat([jsonRaw, Buffer.alloc(jsonPad, 0x20)]) : jsonRaw;

  const jsonHeader = Buffer.alloc(8);
  jsonHeader.writeUInt32LE(jsonOut.length, 0);
  jsonHeader.writeUInt32LE(JSON_CHUNK_TYPE, 4);

  const chunks = [jsonHeader, jsonOut];
  if (newBin.length > 0 || binChunk !== null) {
    const binHeader = Buffer.alloc(8);
    binHeader.writeUInt32LE(newBin.length, 0);
    binHeader.writeUInt32LE(BIN_CHUNK_TYPE, 4);
    chunks.push(binHeader, newBin);
  }
  for (const extra of extraChunks) {
    const pad = (4 - (extra.chunkData.length % 4)) % 4;
    const data = pad > 0 ? Buffer.concat([extra.chunkData, Buffer.alloc(pad, 0)]) : extra.chunkData;
    const hdr = Buffer.alloc(8);
    hdr.writeUInt32LE(data.length, 0);
    hdr.writeUInt32LE(extra.chunkType, 4);
    chunks.push(hdr, data);
  }

  const totalOutLength = 12 + chunks.reduce((sum, c) => sum + c.length, 0);
  const glbHeader = Buffer.alloc(12);
  glbHeader.write('glTF', 0, 'ascii');
  glbHeader.writeUInt32LE(2, 4);
  glbHeader.writeUInt32LE(totalOutLength, 8);

  return {
    skipped: false,
    outBuf: Buffer.concat([glbHeader, ...chunks]),
    removedAttrs,
    droppedAccessors,
    droppedViews,
  };
}

for (const filePath of files) {
  const beforeBuf = Buffer.from(readFileSync(filePath));
  const res = stripUnusedUvs(beforeBuf, filePath);
  const beforeBytes = beforeBuf.length;
  const afterBytes = res.outBuf.length;

  if (res.skipped) {
    console.log(`${filePath}: ${beforeBytes} B -> ${afterBytes} B (${res.reason})${dryRun ? ' [dry-run]' : ''}`);
    continue;
  }

  if (!dryRun) {
    writeFileSync(filePath, res.outBuf);
  }
  console.log(
    `${filePath}: ${beforeBytes} B -> ${afterBytes} B (saved ${beforeBytes - afterBytes} B, removed ${res.removedAttrs} TEXCOORD_* attrs, ${res.droppedAccessors} accessors, ${res.droppedViews} bufferViews)${dryRun ? ' [dry-run]' : ''}`
  );
}
