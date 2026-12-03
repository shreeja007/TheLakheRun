import {
  Application,
  BLEND_NONE,
  CHUNKAPI_2_8,
  Color,
  CULLFACE_FRONT,
  Entity,
  GraphNode,
  Material,
  MeshInstance,
  RenderComponent,
  SHADERLANGUAGE_GLSL,
  SHADERLANGUAGE_WGSL,
  StandardMaterial,
} from 'playcanvas';

/**
 * T065 Anime Look Spike (Cel-shading toon diffuse + inverted-hull ink outline).
 * Active only when ?anime=1 is present in the URL query string.
 * When false, the module is inert and introduces zero overhead or behavior change.
 */
const ANIME_PARAM = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('anime') : null;
/** ?anime=1 warm festival toon; ?anime=dark same look with darker shade sides (back faces get no light from a light). */
export const ANIME_DARK = ANIME_PARAM === 'dark';
export const ANIME_LOOK = ANIME_PARAM === '1' || ANIME_DARK;

// Cel-shading light band thresholds
export const TOON_THRESHOLD = 0.4;
export const TOON_SMOOTHNESS = 0.02;
export const TOON_SHADE = 0.35;

// Anime rim light constants (T068 character silhouette accent)
export const RIM_START = 0.55;
export const RIM_END = 0.75;
export const RIM_STRENGTH = 0.45; // supervisor: 0.6 washed out dark clothing

const TOON_LOWER = (TOON_THRESHOLD - TOON_SMOOTHNESS).toFixed(4);
const TOON_UPPER = (TOON_THRESHOLD + TOON_SMOOTHNESS).toFixed(4);
const TOON_SHADE_STR = TOON_SHADE.toFixed(4);
// Band expression: warm mode keeps a shade floor from every light; dark mode gives back faces no light.
const TOON_BAND_GLSL = ANIME_DARK ? `ndotl > 0.0 ? mix(${TOON_SHADE_STR}, 1.0, t) : 0.0` : `mix(${TOON_SHADE_STR}, 1.0, t)`;
const TOON_BAND_WGSL = ANIME_DARK ? `select(0.0, mix(${TOON_SHADE_STR}, 1.0, t), ndotl > 0.0)` : `mix(${TOON_SHADE_STR}, 1.0, t)`;

const RIM_START_STR = RIM_START.toFixed(4);
const RIM_END_STR = RIM_END.toFixed(4);
const RIM_STRENGTH_STR = RIM_STRENGTH.toFixed(4);

// Toon diffuse fragment chunk replacement (GLSL)
const TOON_DIFFUSE_GLSL = `
float getLightDiffuse(vec3 worldNormal, vec3 viewDir, vec3 lightDirNorm) {
\tfloat ndotl = dot(worldNormal, -lightDirNorm);
\tfloat t = smoothstep(${TOON_LOWER}, ${TOON_UPPER}, ndotl);
\treturn ${TOON_BAND_GLSL};
}
`;

// Toon diffuse fragment chunk replacement (WGSL)
const TOON_DIFFUSE_WGSL = `
fn getLightDiffuse(worldNormal: vec3f, viewDir: vec3f, lightDirNorm: vec3f) -> f32 {
\tlet ndotl: f32 = dot(worldNormal, -lightDirNorm);
\tlet t: f32 = smoothstep(${TOON_LOWER}, ${TOON_UPPER}, ndotl);
\treturn ${TOON_BAND_WGSL};
}
`;

// Character toon diffuse fragment chunk with rim light (GLSL)
const TOON_RIM_DIFFUSE_GLSL = `
float getLightDiffuse(vec3 worldNormal, vec3 viewDir, vec3 lightDirNorm) {
\tfloat ndotl = dot(worldNormal, -lightDirNorm);
\tfloat t = smoothstep(${TOON_LOWER}, ${TOON_UPPER}, ndotl);
\tfloat toon = ${TOON_BAND_GLSL};
\tfloat rim = smoothstep(${RIM_START_STR}, ${RIM_END_STR}, 1.0 - max(dot(worldNormal, viewDir), 0.0)) * smoothstep(-0.1, 0.2, ndotl) * ${RIM_STRENGTH_STR};
\treturn toon + rim;
}
`;

// Character toon diffuse fragment chunk with rim light (WGSL)
const TOON_RIM_DIFFUSE_WGSL = `
fn getLightDiffuse(worldNormal: vec3f, viewDir: vec3f, lightDirNorm: vec3f) -> f32 {
\tlet ndotl: f32 = dot(worldNormal, -lightDirNorm);
\tlet t: f32 = smoothstep(${TOON_LOWER}, ${TOON_UPPER}, ndotl);
\tlet toon: f32 = ${TOON_BAND_WGSL};
\tlet rim: f32 = smoothstep(${RIM_START_STR}, ${RIM_END_STR}, 1.0 - max(dot(worldNormal, viewDir), 0.0)) * smoothstep(-0.1, 0.2, ndotl) * ${RIM_STRENGTH_STR};
\treturn toon + rim;
}
`;

// Inverted-hull vertex chunk override for GLSL
function createOutlineTransformCoreGLSL(width: number): string {
  const w = width.toFixed(5);
  return `
attribute vec4 vertex_position;
attribute vec3 vertex_normal;
uniform mat4 matrix_viewProjection;
uniform mat4 matrix_model;
#ifdef MORPHING
\tuniform vec2 morph_tex_params;
\tattribute uint morph_vertex_id;
\tivec2 getTextureMorphCoords() {
\t\tivec2 textureSize = ivec2(morph_tex_params);
\t\tint morphGridV = int(morph_vertex_id) / textureSize.x;
\t\tint morphGridU = int(morph_vertex_id) - (morphGridV * textureSize.x);
\t\t#ifdef WEBGPU
\t\t\tmorphGridV = textureSize.y - morphGridV - 1;
\t\t#endif
\t\treturn ivec2(morphGridU, morphGridV);
\t}
\t#ifdef MORPHING_POSITION
\t\t#ifdef MORPHING_INT
\t\t\tuniform vec3 aabbSize;
\t\t\tuniform vec3 aabbMin;
\t\t\tuniform usampler2D morphPositionTex;
\t\t#else
\t\t\tuniform highp sampler2D morphPositionTex;
\t\t#endif
\t#endif
#endif
#ifdef defined(BATCH)
\t#include "skinBatchVS"
\tmat4 getModelMatrix() {
\t\treturn getBoneMatrix(vertex_boneIndices);
\t}
#elif defined(SKIN)
\t#include "skinVS"
\tmat4 getModelMatrix() {
\t\treturn matrix_model * getSkinMatrix(vertex_boneIndices, vertex_boneWeights);
\t}
#elif defined(INSTANCING)
\t#include "transformInstancingVS"
#else
\tmat4 getModelMatrix() {
\t\treturn matrix_model;
\t}
#endif
vec3 getLocalPosition(vec3 vertexPosition) {
\tfloat outlineScale = ${w};
\t#ifndef INSTANCING
\t\tvec4 clipPos = matrix_viewProjection * (getModelMatrix() * vec4(vertexPosition, 1.0));
\t\toutlineScale *= clamp(clipPos.w * 0.115, 0.60, 1.85);
\t#endif
\tvec3 localPos = vertexPosition + vertex_normal * outlineScale;
\t#ifdef MORPHING_POSITION
\t\tivec2 morphUV = getTextureMorphCoords();
\t\t#ifdef MORPHING_INT
\t\t\tvec3 morphPos = vec3(texelFetch(morphPositionTex, ivec2(morphUV), 0).xyz) / 65535.0 * aabbSize + aabbMin;
\t\t#else
\t\t\tvec3 morphPos = texelFetch(morphPositionTex, ivec2(morphUV), 0).xyz;
\t\t#endif
\t\tlocalPos += morphPos;
\t#endif
\treturn localPos;
}
`;
}

// Inverted-hull vertex chunk override for WGSL
function createOutlineTransformCoreWGSL(width: number): string {
  const w = width.toFixed(5);
  return `
\tattribute vertex_position: vec4f;
\tattribute vertex_normal: vec3f;
\tuniform matrix_viewProjection: mat4x4f;
\t#ifdef MESH_INSTANCE_STORAGE
\t\t#include "meshInstanceStorageVS"
\t#endif
\t
\t#ifdef MORPHING
\t\tuniform morph_tex_params: vec2f;
\t\tattribute morph_vertex_id: u32;
\t\tfn getTextureMorphCoords() -> vec2i {
\t\t\tvar textureSize: vec2i = vec2i(uniform.morph_tex_params);
\t\t\tvar morphGridV: i32 = i32(morph_vertex_id) / textureSize.x;
\t\t\tvar morphGridU: i32 = i32(morph_vertex_id) - (morphGridV * textureSize.x);
\t\t\tmorphGridV = textureSize.y - morphGridV - 1;
\t\t\treturn vec2i(morphGridU, morphGridV);
\t\t}
\t\t#ifdef MORPHING_POSITION
\t\t\t#ifdef MORPHING_INT
\t\t\t\tuniform aabbSize: vec3f;
\t\t\t\tuniform aabbMin: vec3f;
\t\t\t\tvar morphPositionTex: texture_2d<u32>;
\t\t\t#else
\t\t\t\tvar morphPositionTex: texture_2d<f32>;
\t\t\t#endif
\t\t#endif
\t#endif
\t#ifdef defined(BATCH)
\t\t#include "skinBatchVS"
\t\tfn getModelMatrix() -> mat4x4f {
\t\t\treturn getBoneMatrix(vertex_boneIndices);
\t\t}
\t#elif defined(SKIN)
\t\t#include "skinVS"
\t\t#ifdef MESH_INSTANCE_STORAGE
\t\t\tfn getModelMatrix() -> mat4x4f {
\t\t\t\treturn getStoredModelMatrix() * getSkinMatrix(vertex_boneIndices, vertex_boneWeights);
\t\t\t}
\t\t#else
\t\t\tuniform matrix_model: mat4x4f;
\t\t\tfn getModelMatrix() -> mat4x4f {
\t\t\t\treturn uniform.matrix_model * getSkinMatrix(vertex_boneIndices, vertex_boneWeights);
\t\t\t}
\t\t#endif
\t#elif defined(INSTANCING)
\t\tuniform matrix_model: mat4x4f;
\t\t#include "transformInstancingVS"
\t#elif defined(MESH_INSTANCE_STORAGE)
\t\tfn getModelMatrix() -> mat4x4f {
\t\t\treturn getStoredModelMatrix();
\t\t}
\t#else
\t\tuniform matrix_model: mat4x4f;
\t\tfn getModelMatrix() -> mat4x4f {
\t\t\treturn uniform.matrix_model;
\t\t}
\t#endif
\tfn getLocalPosition(vertexPosition: vec3f) -> vec3f {
\t\tvar outlineScale: f32 = ${w};
\t\t#ifndef INSTANCING
\t\t\tvar clipPos: vec4f = uniform.matrix_viewProjection * (getModelMatrix() * vec4f(vertexPosition, 1.0));
\t\t\toutlineScale = outlineScale * clamp(clipPos.w * 0.115, 0.60, 1.85);
\t\t#endif
\t\tvar localPos: vec3f = vertexPosition + vertex_normal * outlineScale;
\t\t#ifdef MORPHING_POSITION
\t\t\tvar morphUV: vec2i = getTextureMorphCoords();
\t\t\t#ifdef MORPHING_INT
\t\t\t\tvar morphPos: vec3f = vec3f(textureLoad(morphPositionTex, morphUV, 0).xyz) / 65535.0 * uniform.aabbSize + uniform.aabbMin;
\t\t\t#else
\t\t\t\tvar morphPos: vec3f = textureLoad(morphPositionTex, morphUV, 0).xyz;
\t\t\t#endif
\t\t\tlocalPos += morphPos;
\t\t#endif
\t\treturn localPos;
\t}
`;
}

// Track tooned materials and outlined entities to guarantee idempotency
const toonedMaterials = new WeakSet<Material>();
const rimMaterials = new WeakSet<Material>();
const outlinedEntities = new WeakSet<Entity>();

export interface ToonOptions {
  rim?: boolean;
}

/**
 * Override diffuse lighting chunk with stepped cel-shading bands on a StandardMaterial.
 * Optionally includes a silhouette rim light for characters.
 * Idempotent: plain toon can be upgraded to rim, but rim cannot be downgraded.
 * Skips sky dome, particle, UI, and transparent/blended materials.
 */
export function applyToon(material: StandardMaterial, options?: boolean | ToonOptions): void {
  if (!ANIME_LOOK || !material || !(material instanceof StandardMaterial)) return;

  const rim = typeof options === 'boolean' ? options : Boolean(options?.rim);
  if (rimMaterials.has(material)) return;
  if (!rim && toonedMaterials.has(material)) return;

  // Do not toon transparent/additive or sky/UI/particle materials
  if (material.blendType !== BLEND_NONE) return;
  if (material.transparent) return;
  const name = material.name ? material.name.toLowerCase() : '';
  if (name.includes('sky') || name.includes('dome') || name.includes('particle') || name.includes('ui')) return;

  if (rim) {
    rimMaterials.add(material);
    toonedMaterials.add(material);
    material.getShaderChunks(SHADERLANGUAGE_GLSL).set('lightDiffuseLambertPS', TOON_RIM_DIFFUSE_GLSL);
    material.getShaderChunks(SHADERLANGUAGE_WGSL).set('lightDiffuseLambertPS', TOON_RIM_DIFFUSE_WGSL);
  } else {
    toonedMaterials.add(material);
    material.getShaderChunks(SHADERLANGUAGE_GLSL).set('lightDiffuseLambertPS', TOON_DIFFUSE_GLSL);
    material.getShaderChunks(SHADERLANGUAGE_WGSL).set('lightDiffuseLambertPS', TOON_DIFFUSE_WGSL);
  }
  material.shaderChunksVersion = CHUNKAPI_2_8;
  material.update();
}

/**
 * Add inverted-hull dark ink outline to an entity's render components.
 * Idempotent. Outline instances preserve mesh, node, skinInstance and morphInstance.
 */
export function addInkOutline(entity: Entity, width = 0.02, color?: Color): StandardMaterial | null {
  if (!ANIME_LOOK || !entity) return null;
  if (outlinedEntities.has(entity)) return null;

  const outlineMaterial = new StandardMaterial();
  outlineMaterial.name = `${entity.name || 'entity'}_ink_outline`;
  outlineMaterial.cull = CULLFACE_FRONT;
  const ink = color ?? new Color(0.04, 0.04, 0.06, 1.0);
  outlineMaterial.diffuse = ink;
  outlineMaterial.ambient = ink;
  outlineMaterial.emissive = ink;
  outlineMaterial.useLighting = false;
  outlineMaterial.useMetalness = false;
  outlineMaterial.useFog = true;
  outlineMaterial.useSkybox = false;
  outlineMaterial.useTonemap = true;

  outlineMaterial.getShaderChunks(SHADERLANGUAGE_GLSL).set('transformCoreVS', createOutlineTransformCoreGLSL(width));
  outlineMaterial.getShaderChunks(SHADERLANGUAGE_WGSL).set('transformCoreVS', createOutlineTransformCoreWGSL(width));
  outlineMaterial.shaderChunksVersion = CHUNKAPI_2_8;
  outlineMaterial.update();

  const renders = entity.findComponents('render') as RenderComponent[];
  for (const render of renders) {
    // Appended in place: the meshInstances setter would destroy the originals.
    const instances = render.meshInstances as MeshInstance[];
    if (!instances || instances.length === 0) continue;

    const origInstances = instances.filter(
      (mi) => mi.material !== outlineMaterial && !(mi as any)._isAnimeOutline
    );

    for (const origMi of origInstances) {
      if (!origMi.mesh) continue;
      const outlineMi = new MeshInstance(origMi.mesh, outlineMaterial, origMi.node || render.entity);
      if (origMi.skinInstance) outlineMi.skinInstance = origMi.skinInstance;
      if (origMi.morphInstance) outlineMi.morphInstance = origMi.morphInstance;
      outlineMi.castShadow = false;
      outlineMi.receiveShadow = false;
      outlineMi.pick = false;
      (outlineMi as any)._isAnimeOutline = true;

      instances.push(outlineMi);

      const scene = (render as any).system?.app?.scene;
      if (scene?.layers && render.enabled && entity.enabled) {
        for (const layerId of render.layers) {
          const layer = scene.layers.getLayerById(layerId);
          if (layer) {
            layer.addMeshInstances([outlineMi], true);
          }
        }
      }
    }
  }

  outlinedEntities.add(entity);
  return outlineMaterial;
}

export interface AnimeLookOptions {
  outline?: boolean;
  outlineWidth?: number;
  outlineColor?: Color;
  rim?: boolean;
}

/**
 * Apply cel-shading to all materials under an entity, and optionally attach an ink outline.
 * Supports character silhouette rim lighting via boolean or options object.
 * Returns the outline material (so callers that fade the model can fade the outline too).
 */
export function applyAnimeLookToEntity(
  entity: Entity,
  outlineOrOptions: boolean | AnimeLookOptions = false,
  outlineWidth = 0.02,
  outlineColorOrOptions?: Color | ToonOptions | boolean,
  rimOrOptions: boolean | ToonOptions = false
): StandardMaterial | null {
  if (!ANIME_LOOK || !entity) return null;

  let outline = false;
  let width = outlineWidth;
  let color: Color | undefined;
  let rim = false;

  if (typeof outlineOrOptions === 'object' && outlineOrOptions !== null) {
    outline = outlineOrOptions.outline ?? false;
    width = outlineOrOptions.outlineWidth ?? outlineWidth;
    color = outlineOrOptions.outlineColor;
    rim = outlineOrOptions.rim ?? false;
  } else {
    outline = Boolean(outlineOrOptions);
    if (outlineColorOrOptions instanceof Color) {
      color = outlineColorOrOptions;
    } else if (typeof outlineColorOrOptions === 'boolean') {
      rim = outlineColorOrOptions;
    } else if (outlineColorOrOptions && typeof outlineColorOrOptions === 'object') {
      rim = Boolean(outlineColorOrOptions.rim);
    }

    if (!rim) {
      if (typeof rimOrOptions === 'boolean') {
        rim = rimOrOptions;
      } else if (rimOrOptions && typeof rimOrOptions === 'object') {
        rim = Boolean(rimOrOptions.rim);
      }
    }
  }

  const renders = entity.findComponents('render') as RenderComponent[];
  for (const render of renders) {
    if (render.meshInstances) {
      for (const mi of render.meshInstances) {
        if (mi.material instanceof StandardMaterial) {
          applyToon(mi.material, { rim });
        }
      }
    }
  }

  return outline ? addInkOutline(entity, width, color) : null;
}

/**
 * Recursively walk an entity hierarchy and apply toon shading to all StandardMaterials.
 */
export function applyToonToHierarchy(root: GraphNode, options?: boolean | ToonOptions): void {
  if (!ANIME_LOOK || !root) return;
  root.forEach((node) => {
    const render = (node as Entity).render;
    if (render?.meshInstances) {
      for (const mi of render.meshInstances) {
        if (mi.material instanceof StandardMaterial) {
          applyToon(mi.material, options);
        }
      }
    }
  });
}

/**
 * Initialize Anime Look globally for the application:
 * - Hooks asset loading to cel-shade newly loaded materials and GLB containers.
 * - Walks existing root entities.
 */
export function initAnimeLook(app: Application): void {
  if (!ANIME_LOOK) return;

  const processAsset = (asset: any) => {
    if (!asset || !asset.resource) return;
    if (asset.type === 'material' && asset.resource instanceof StandardMaterial) {
      applyToon(asset.resource);
    } else if (asset.type === 'container' && asset.resource?.materials) {
      for (const mat of asset.resource.materials) {
        if (mat instanceof StandardMaterial) {
          applyToon(mat);
        }
      }
    }
  };

  app.assets.on('load', processAsset);
  app.assets.on('add', (asset: any) => {
    if (asset.loaded) processAsset(asset);
  });
  app.assets.list().forEach(processAsset);

  applyToonToHierarchy(app.root);
}
