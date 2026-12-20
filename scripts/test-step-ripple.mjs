import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Application, BLEND_ADDITIVEALPHA, NullGraphicsDevice, Texture } from 'playcanvas';
import { TukuStepRipple } from '../src/fx/TukuStepRipple.ts';

test('Tuku ripples follow stride count, fade, and reuse a six-ring pool', (t) => {
  const canvas = { width: 1, height: 1 };
  const app = new Application(canvas, { graphicsDevice: new NullGraphicsDevice(canvas) });
  const texture = new Texture(app.graphicsDevice);
  t.after(() => {
    texture.destroy();
    app.destroy();
  });

  const ripples = new TukuStepRipple(app.root, texture);
  const rings = app.root.children.slice();
  const live = () => rings.filter(ring => ring.enabled);
  assert.equal(rings.length, 6);

  for (let step = 1; step <= 20; step++) {
    ripples.onFootstep(-2, -step, 'DURBAR_ALLEY');
    assert.equal(live().length, Math.min(Math.floor(step / 2), 6), `after footstep ${step}`);
  }
  assert.deepEqual(live().map(ring => ring.getPosition().z), [-2, -4, -6, -8, -10, -12]);
  assert.deepEqual(app.root.children, rings);

  const first = rings[0];
  const material = first.render.meshInstances[0].material;
  const initialWidth = first.getLocalScale().x;
  assert.equal(material.blendType, BLEND_ADDITIVEALPHA);
  assert.equal(material.emissiveMap, texture);
  assert.equal(material.opacity, 0.35);
  assert.equal(first.getPosition().x, -2);
  ripples.update(0.225);
  assert.ok(first.getLocalScale().x > initialWidth);
  assert.ok(material.opacity > 0 && material.opacity < 0.35);
  ripples.update(0.224);
  assert.ok(material.opacity < 0.00001 && first.enabled);
  ripples.update(0.002);
  assert.equal(live().length, 0);

  ripples.reset();
  ripples.onFootstep(0, -145, 'RIVER_CAUSEWAY');
  ripples.onFootstep(0, -146, null);
  assert.equal(live().length, 0);
  ripples.onFootstep(0, -147, 'RIVER_CAUSEWAY');
  ripples.onFootstep(0, -148, 'RIVER_CAUSEWAY');
  assert.equal(live()[0], first);
  assert.ok(material.emissive.b > material.emissive.r);
  assert.equal(material.opacity, 0.35);

  ripples.reset();
  for (let frame = 0; frame < 40; frame++) ripples.sampleFrame(1 / 20);
  for (let step = 1; step <= 8; step++) {
    ripples.onFootstep(0, -step, 'TEMPLE_HILL');
    assert.equal(live().length, Math.floor(step / 4), `after slow-mode footstep ${step}`);
  }

  ripples.reset();
  for (let frame = 0; frame < 60; frame++) ripples.sampleFrame(1 / 60);
  ripples.onFootstep(0, -356, 'LAKHEY_DOMAIN');
  ripples.onFootstep(0, -357, 'LAKHEY_DOMAIN');
  assert.equal(live().length, 1);
  assert.ok(material.emissive.r > material.emissive.b);
});
