import { Application, BLEND_NORMAL, Color, Entity, StandardMaterial, Texture } from 'playcanvas';

let cachedShadowTexture: WeakMap<Application, Texture> = new WeakMap();

export function getSoftShadowTexture(app: Application): Texture {
  const existing = cachedShadowTexture.get(app);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  grad.addColorStop(0.0, 'rgba(8, 10, 14, 0.92)');
  grad.addColorStop(0.55, 'rgba(8, 10, 14, 0.48)');
  grad.addColorStop(1.0, 'rgba(8, 10, 14, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);

  const tex = new Texture(app.graphicsDevice, { mipmaps: true });
  tex.setSource(canvas);
  cachedShadowTexture.set(app, tex);
  return tex;
}

/** Creates a soft radial contact shadow plane grounded at Y = 0.01 (never a hard dark square). */
export function createSoftGroundShadow(
  app: Application,
  name: string,
  scale: number,
  opacity: number,
  z = 0
): { entity: Entity; material: StandardMaterial } {
  const tex = getSoftShadowTexture(app);
  const material = new StandardMaterial();
  material.diffuse = new Color(0.04, 0.05, 0.07);
  material.diffuseMap = tex;
  material.opacityMap = tex;
  material.opacityMapChannel = 'a';
  material.opacity = opacity;
  material.blendType = BLEND_NORMAL;
  material.depthWrite = false;
  material.useLighting = false;
  material.update();

  const entity = new Entity(name);
  entity.addComponent('render', { type: 'plane', material, castShadows: false, receiveShadows: false });
  entity.setLocalScale(scale, 1, scale);
  entity.setPosition(0, 0.01, z);
  app.root.addChild(entity);
  return { entity, material };
}
