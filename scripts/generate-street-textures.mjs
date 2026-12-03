// T064: Procedural Street and Biome Textures Generator
// Generates seamless tileable 512x512 WebP textures (q=0.82) using Playwright Chrome canvas.
// Outputs:
// - tex_brick_dachi.webp: Newar Dachi Appa thin long bricks, running bond, lime mortar, tint variation, subtle speckle.
// - tex_brick_aged.webp: Same bond, weathered dark clay, chipped brick corners, soot weathering.
// - tex_road_sandstone.webp: Large staggered sandstone flags, warm grey-beige, recessed grout, edge wear.
// - tex_road_flagstone.webp: Slate-grey granite setts/flags for running road, dark chiseled mortar, surface grain.
// - tex_stone_mossy.webp: Weathered grey stone masonry blocks with organic moss patches along seams.

import { chromium } from 'playwright';
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const outDir = resolve('public/models/textures');
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});

const page = await browser.newPage();

// Generator function executed in the browser context with full Canvas 2D support
const textures = await page.evaluate(async () => {
  function mulberry32(a) {
    return function () {
      let t = (a += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const results = {};

  // 1. tex_brick_dachi.webp: Newar-style thin long bricks (Dachi Appa)
  {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    const rng = mulberry32(0x13579);

    // Lime mortar background
    ctx.fillStyle = '#c8c2b6';
    ctx.fillRect(0, 0, 512, 512);

    const rows = 32;
    const rowH = 16;
    const brickW = 64;
    const mortar = 2;

    for (let r = 0; r < rows; r++) {
      const y = r * rowH;
      const xOffset = (r % 2) * (brickW / 2);
      const cols = 512 / brickW + 2;

      for (let c = -1; c < cols; c++) {
        const x = c * brickW + xOffset;
        const bRand = rng();

        // Authentic Newar terracotta red-orange hue variation
        const red = Math.floor(168 + (bRand - 0.5) * 36);
        const green = Math.floor(62 + (rng() - 0.5) * 20);
        const blue = Math.floor(40 + (rng() - 0.5) * 16);

        ctx.fillStyle = `rgb(${red}, ${green}, ${blue})`;
        const bx = x + mortar / 2;
        const by = y + mortar / 2;
        const bw = brickW - mortar;
        const bh = rowH - mortar;
        ctx.fillRect(bx, by, bw, bh);

        // Fired ceramic bevel: top/left highlight, bottom/right shadow
        ctx.fillStyle = 'rgba(255, 235, 210, 0.16)';
        ctx.fillRect(bx, by, bw, 1);
        ctx.fillRect(bx, by, 1, bh);
        ctx.fillStyle = 'rgba(40, 10, 5, 0.22)';
        ctx.fillRect(bx, by + bh - 1, bw, 1);
        ctx.fillRect(bx + bw - 1, by, 1, bh);

        // Subtle speckle
        for (let s = 0; s < 10; s++) {
          const sx = bx + rng() * bw;
          const sy = by + rng() * bh;
          ctx.fillStyle = rng() > 0.5 ? 'rgba(255, 220, 190, 0.14)' : 'rgba(60, 20, 10, 0.18)';
          ctx.fillRect(sx, sy, 1.5, 1.5);
        }
      }
    }

    results['tex_brick_dachi.webp'] = canvas.toDataURL('image/webp', 0.82);
  }

  // 2. tex_brick_aged.webp: Darker weathered Newar brick with chipped corners and soot
  {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    const rng = mulberry32(0x2468a);

    // Dark weathered grey mortar
    ctx.fillStyle = '#6e6963';
    ctx.fillRect(0, 0, 512, 512);

    const rows = 32;
    const rowH = 16;
    const brickW = 64;
    const mortar = 2;

    for (let r = 0; r < rows; r++) {
      const y = r * rowH;
      const xOffset = (r % 2) * (brickW / 2);
      const cols = 512 / brickW + 2;

      for (let c = -1; c < cols; c++) {
        const x = c * brickW + xOffset;
        const bRand = rng();

        // Darker smoked terracotta red
        const red = Math.floor(118 + (bRand - 0.5) * 36);
        const green = Math.floor(48 + (rng() - 0.5) * 18);
        const blue = Math.floor(34 + (rng() - 0.5) * 16);

        ctx.fillStyle = `rgb(${red}, ${green}, ${blue})`;
        const bx = x + mortar / 2;
        const by = y + mortar / 2;
        const bw = brickW - mortar;
        const bh = rowH - mortar;
        ctx.fillRect(bx, by, bw, bh);

        // Weathering grime/soot patch
        if (rng() < 0.45) {
          ctx.fillStyle = 'rgba(25, 18, 14, 0.28)';
          ctx.fillRect(bx + rng() * 8, by, bw * 0.6, bh);
        }

        // Chipped brick corners
        if (rng() < 0.25) {
          ctx.fillStyle = '#5c5752';
          const chipCorner = rng();
          if (chipCorner < 0.25) ctx.fillRect(bx, by, 3, 3);
          else if (chipCorner < 0.5) ctx.fillRect(bx + bw - 3, by, 3, 3);
          else if (chipCorner < 0.75) ctx.fillRect(bx, by + bh - 3, 3, 3);
          else ctx.fillRect(bx + bw - 3, by + bh - 3, 3, 3);
        }

        // Aged inner bevel
        ctx.fillStyle = 'rgba(255, 220, 180, 0.10)';
        ctx.fillRect(bx, by, bw, 1);
        ctx.fillRect(bx, by, 1, bh);
        ctx.fillStyle = 'rgba(15, 8, 5, 0.30)';
        ctx.fillRect(bx, by + bh - 1, bw, 1);
        ctx.fillRect(bx + bw - 1, by, 1, bh);

        // Speckle
        for (let s = 0; s < 12; s++) {
          const sx = bx + rng() * bw;
          const sy = by + rng() * bh;
          ctx.fillStyle = rng() > 0.6 ? 'rgba(220, 190, 160, 0.12)' : 'rgba(20, 10, 8, 0.22)';
          ctx.fillRect(sx, sy, 1.5, 1.5);
        }
      }
    }

    results['tex_brick_aged.webp'] = canvas.toDataURL('image/webp', 0.82);
  }

  // 3. tex_road_sandstone.webp: Large staggered sandstone flags (warm grey-beige, NOT red-brown)
  {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    const rng = mulberry32(0x3579b);

    // Recessed dark grout background
    ctx.fillStyle = '#686256';
    ctx.fillRect(0, 0, 512, 512);

    const rows = 8;
    const rowH = 64;
    const slabW = 128;
    const grout = 3;

    for (let r = 0; r < rows; r++) {
      const y = r * rowH;
      const xOffset = (r % 2) * (slabW / 2);
      const cols = 512 / slabW + 2;

      for (let c = -1; c < cols; c++) {
        const x = c * slabW + xOffset;
        const sRand = rng();

        // Warm grey-beige sandstone (clearly not red-brown)
        // One shared value shift per flag (channels independent made pink/green tiles) + slight warmth
        const value = (sRand - 0.5) * 28;
        const warmth = (rng() - 0.5) * 8;
        const red = Math.floor(188 + value + warmth);
        const green = Math.floor(180 + value);
        const blue = Math.floor(164 + value - warmth);

        ctx.fillStyle = `rgb(${red}, ${green}, ${blue})`;
        const sx = x + grout / 2;
        const sy = y + grout / 2;
        const sw = slabW - grout;
        const sh = rowH - grout;
        ctx.fillRect(sx, sy, sw, sh);

        // Carved stone edge relief / bevel
        ctx.fillStyle = 'rgba(255, 250, 240, 0.22)';
        ctx.fillRect(sx, sy, sw, 2);
        ctx.fillRect(sx, sy, 2, sh);
        ctx.fillStyle = 'rgba(50, 45, 38, 0.26)';
        ctx.fillRect(sx, sy + sh - 2, sw, 2);
        ctx.fillRect(sx + sw - 2, sy, 2, sh);

        // Sedimentary flagstone grain streaks
        ctx.fillStyle = 'rgba(150, 142, 126, 0.14)';
        for (let g = 0; g < 4; g++) {
          const gy = sy + 8 + g * 14 + (rng() - 0.5) * 4;
          ctx.fillRect(sx + 4, gy, sw - 8, 2);
        }

        // Mineral flecks
        for (let s = 0; s < 24; s++) {
          const px = sx + rng() * sw;
          const py = sy + rng() * sh;
          ctx.fillStyle = rng() > 0.5 ? 'rgba(255, 255, 250, 0.16)' : 'rgba(80, 75, 68, 0.18)';
          ctx.fillRect(px, py, 2, 2);
        }
      }
    }

    results['tex_road_sandstone.webp'] = canvas.toDataURL('image/webp', 0.82);
  }

  // 4. tex_road_flagstone.webp: Slate-grey stone setts/flags for running road (darker than plazas)
  {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    const rng = mulberry32(0x468ac);

    // Deep slate mortar background
    ctx.fillStyle = '#22252a';
    ctx.fillRect(0, 0, 512, 512);

    const rows = 16;
    const rowH = 32;
    const settW = 64;
    const joint = 2;

    for (let r = 0; r < rows; r++) {
      const y = r * rowH;
      const xOffset = (r % 2) * (settW / 2);
      const cols = 512 / settW + 2;

      for (let c = -1; c < cols; c++) {
        const x = c * settW + xOffset;
        const sRand = rng();

        // Slate-grey granite sett tones
        const red = Math.floor(62 + (sRand - 0.5) * 18);
        const green = Math.floor(66 + (rng() - 0.5) * 18);
        const blue = Math.floor(75 + (rng() - 0.5) * 20);

        ctx.fillStyle = `rgb(${red}, ${green}, ${blue})`;
        const sx = x + joint / 2;
        const sy = y + joint / 2;
        const sw = settW - joint;
        const sh = rowH - joint;
        ctx.fillRect(sx, sy, sw, sh);

        // Chiseled sett relief
        ctx.fillStyle = 'rgba(210, 220, 235, 0.16)';
        ctx.fillRect(sx, sy, sw, 1);
        ctx.fillRect(sx, sy, 1, sh);
        ctx.fillStyle = 'rgba(12, 14, 18, 0.32)';
        ctx.fillRect(sx, sy + sh - 1, sw, 1);
        ctx.fillRect(sx + sw - 1, sy, 1, sh);

        // Granite quartz flecks
        for (let s = 0; s < 14; s++) {
          const px = sx + rng() * sw;
          const py = sy + rng() * sh;
          ctx.fillStyle = rng() > 0.6 ? 'rgba(220, 230, 245, 0.18)' : 'rgba(25, 28, 34, 0.26)';
          ctx.fillRect(px, py, 1.5, 1.5);
        }
      }
    }

    results['tex_road_flagstone.webp'] = canvas.toDataURL('image/webp', 0.82);
  }

  // 5. tex_stone_mossy.webp: Weathered grey stone blocks with moss patches
  {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    const rng = mulberry32(0x579bd);

    // Weathered mortar background
    ctx.fillStyle = '#4a4e4c';
    ctx.fillRect(0, 0, 512, 512);

    const rows = 8;
    const rowH = 64;
    const blockW = 128;
    const joint = 3;

    for (let r = 0; r < rows; r++) {
      const y = r * rowH;
      const xOffset = (r % 2) * (blockW / 2);
      const cols = 512 / blockW + 2;

      for (let c = -1; c < cols; c++) {
        const x = c * blockW + xOffset;
        const bRand = rng();

        // Medium weathered granite stone
        const red = Math.floor(134 + (bRand - 0.5) * 22);
        const green = Math.floor(138 + (rng() - 0.5) * 22);
        const blue = Math.floor(136 + (rng() - 0.5) * 20);

        ctx.fillStyle = `rgb(${red}, ${green}, ${blue})`;
        const bx = x + joint / 2;
        const by = y + joint / 2;
        const bw = blockW - joint;
        const bh = rowH - joint;
        ctx.fillRect(bx, by, bw, bh);

        // Chiseled bevel
        ctx.fillStyle = 'rgba(240, 245, 240, 0.18)';
        ctx.fillRect(bx, by, bw, 1.5);
        ctx.fillRect(bx, by, 1.5, bh);
        ctx.fillStyle = 'rgba(30, 34, 30, 0.28)';
        ctx.fillRect(bx, by + bh - 1.5, bw, 1.5);
        ctx.fillRect(bx + bw - 1.5, by, 1.5, bh);

        // Surface texture
        for (let s = 0; s < 18; s++) {
          const px = bx + rng() * bw;
          const py = by + rng() * bh;
          ctx.fillStyle = rng() > 0.5 ? 'rgba(245, 250, 245, 0.14)' : 'rgba(40, 45, 40, 0.20)';
          ctx.fillRect(px, py, 2, 2);
        }

        // Organic alpine moss patches clustering in crevices/corners
        if (rng() < 0.70) {
          const mossX = bx + (rng() > 0.5 ? 2 : bw - 26);
          const mossY = by + (rng() > 0.5 ? 2 : bh - 18);
          const mw = 18 + rng() * 16;
          const mh = 10 + rng() * 12;

          ctx.fillStyle = 'rgba(56, 88, 38, 0.78)';
          ctx.fillRect(mossX, mossY, mw, mh);

          ctx.fillStyle = 'rgba(82, 126, 52, 0.85)';
          ctx.fillRect(mossX + 2, mossY + 2, mw * 0.7, mh * 0.7);

          ctx.fillStyle = 'rgba(112, 160, 68, 0.65)';
          ctx.fillRect(mossX + 4, mossY + 3, mw * 0.4, mh * 0.4);
        }
      }
    }

    results['tex_stone_mossy.webp'] = canvas.toDataURL('image/webp', 0.82);
  }

  // 6. tex_river_water.webp: Stylized Bagmati river water with seamless flowing ripples & foam flecks
  {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    const rng = mulberry32(0x7799b);

    // Rich deep alpine teal gradient base (wraps top/bottom seamlessly)
    ctx.fillStyle = '#0c313f';
    ctx.fillRect(0, 0, 512, 512);

    // Soft layered current bands along flow direction (Y axis)
    for (let x = 0; x < 512; x += 64) {
      const grad = ctx.createLinearGradient(x, 0, x + 64, 0);
      grad.addColorStop(0.0, 'rgba(18, 72, 90, 0.25)');
      grad.addColorStop(0.5, 'rgba(34, 118, 138, 0.42)');
      grad.addColorStop(1.0, 'rgba(18, 72, 90, 0.25)');
      ctx.fillStyle = grad;
      ctx.fillRect(x, 0, 64, 512);
    }

    // Stylized hand-painted ripple arcs wrapped horizontally and vertically for tile seamlessness
    for (let r = 0; r < 140; r++) {
      const cx = rng() * 512;
      const cy = rng() * 512;
      const w = 18 + rng() * 34;
      const h = 4 + rng() * 7;
      const highlight = rng() > 0.35;
      ctx.strokeStyle = highlight
        ? `rgba(115, 206, 224, ${(0.14 + rng() * 0.18).toFixed(2)})`
        : `rgba(7, 30, 40, ${(0.22 + rng() * 0.18).toFixed(2)})`;
      ctx.lineWidth = highlight ? 2.2 : 3.0;
      for (const ox of [-512, 0, 512]) {
        for (const oy of [-512, 0, 512]) {
          ctx.beginPath();
          ctx.moveTo(cx + ox - w * 0.5, cy + oy);
          ctx.quadraticCurveTo(cx + ox, cy + oy - h, cx + ox + w * 0.5, cy + oy);
          ctx.stroke();
        }
      }
    }

    // Subtle crisp foam glints
    for (let f = 0; f < 90; f++) {
      const fx = rng() * 512;
      const fy = rng() * 512;
      const rad = 1.2 + rng() * 2.4;
      ctx.fillStyle = `rgba(198, 240, 248, ${(0.18 + rng() * 0.24).toFixed(2)})`;
      for (const ox of [-512, 0, 512]) {
        for (const oy of [-512, 0, 512]) {
          ctx.beginPath();
          ctx.ellipse(fx + ox, fy + oy, rad * 2.2, rad * 0.75, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    results['tex_river_water.webp'] = canvas.toDataURL('image/webp', 0.82);
  }

  return results;
});

await browser.close();

const onlyArg = process.argv.find(a => a.startsWith('--only='));
const onlySet = onlyArg ? new Set(onlyArg.slice('--only='.length).split(',')) : null;

// Save generated WebP textures to disk and report exact byte counts
for (const [filename, dataUrl] of Object.entries(textures)) {
  if (onlySet && !onlySet.has(filename)) continue;
  const base64Data = dataUrl.replace(/^data:image\/webp;base64,/, '');
  const buffer = Buffer.from(base64Data, 'base64');
  const filePath = resolve(outDir, filename);
  writeFileSync(filePath, buffer);
  console.log(`${filename}: ${buffer.length} bytes`);
}
