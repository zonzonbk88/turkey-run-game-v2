// Turkey Escape — the art kit: small canvas helpers plus a factory of
// pre-rendered sprites. Every detailed prop (barn, windmill, trees, oven,
// corn, chickens…) is painted ONCE onto an offscreen canvas at 2x and
// blitted each frame, so the world can be rich without paying the paint
// cost sixty times a second. The two heroes (turkey, farmer) are drawn
// live in characters.js because they squash, flap and stride; everything
// here is scenery and props.
import { createRandom } from './random.js';

export function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function clamp01(value) {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

/** Deterministic 0..1 hash of an integer — set dressing is placed by
 * segment index, so the same stretch of farm always grows the same tree. */
export function hash1(n) {
  let x = (n | 0) ^ 0x9e3779b9;
  x = Math.imul(x ^ (x >>> 16), 0x21f0aaad);
  x = Math.imul(x ^ (x >>> 15), 0x735a2d97);
  return ((x ^ (x >>> 15)) >>> 0) / 4294967296;
}

/** Mix two #rrggbb colours; t=0 is `a`, t=1 is `b`. */
export function mixColor(a, b, t) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const r = Math.round(lerp(pa >> 16, pb >> 16, t));
  const g = Math.round(lerp((pa >> 8) & 255, (pb >> 8) & 255, t));
  const bl = Math.round(lerp(pa & 255, pb & 255, t));
  return `rgb(${r},${g},${bl})`;
}

const SS = 2; // supersample: sprites are painted at 2x, drawn at 1x

function makeCanvas(w, h, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(w * SS);
  canvas.height = Math.ceil(h * SS);
  const ctx = canvas.getContext('2d');
  ctx.scale(SS, SS);
  paint(ctx, w, h);
  return { canvas, w, h };
}

function vGrad(ctx, x, y, w, h, stops) {
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  for (const [at, colour] of stops) grad.addColorStop(at, colour);
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);
  return grad;
}

export function createSprites() {
  const rng = createRandom(20261127);
  const sprites = {};

  // ---- sky life -------------------------------------------------------
  sprites.cloudA = makeCanvas(190, 74, (ctx) => {
    ctx.fillStyle = 'rgba(255, 250, 238, 0.95)';
    ellipse(ctx, 62, 48, 52, 20);
    ellipse(ctx, 104, 40, 44, 24);
    ellipse(ctx, 140, 50, 38, 16);
    ctx.fillStyle = 'rgba(214, 178, 140, 0.35)';
    ellipse(ctx, 100, 56, 62, 13);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ellipse(ctx, 88, 36, 34, 13);
  });
  sprites.cloudB = makeCanvas(130, 54, (ctx) => {
    ctx.fillStyle = 'rgba(255, 246, 230, 0.88)';
    ellipse(ctx, 44, 36, 36, 14);
    ellipse(ctx, 76, 30, 30, 16);
    ellipse(ctx, 102, 38, 24, 11);
    ctx.fillStyle = 'rgba(214, 178, 140, 0.3)';
    ellipse(ctx, 70, 42, 42, 9);
  });

  // ---- trees ----------------------------------------------------------
  function paintCanopy(ctx, cx, cy, r, dark, mid, light) {
    ctx.fillStyle = dark;
    ellipse(ctx, cx, cy, r, r * 0.86);
    ellipse(ctx, cx - r * 0.55, cy + r * 0.18, r * 0.62, r * 0.52);
    ellipse(ctx, cx + r * 0.55, cy + r * 0.18, r * 0.62, r * 0.52);
    ctx.fillStyle = mid;
    ellipse(ctx, cx - r * 0.18, cy - r * 0.16, r * 0.72, r * 0.6);
    ellipse(ctx, cx + r * 0.4, cy + r * 0.08, r * 0.5, r * 0.42);
    ctx.fillStyle = light;
    ellipse(ctx, cx - r * 0.3, cy - r * 0.34, r * 0.4, r * 0.3);
  }
  sprites.treeRound = makeCanvas(170, 230, (ctx) => {
    vGrad(ctx, 78, 128, 15, 102, [[0, '#7a4c22'], [1, '#5d3a1a']]);
    ctx.fillStyle = '#5d3a1a';
    ctx.beginPath();
    ctx.moveTo(80, 140);
    ctx.lineTo(58, 108);
    ctx.lineTo(68, 104);
    ctx.lineTo(84, 128);
    ctx.closePath();
    ctx.fill();
    paintCanopy(ctx, 85, 74, 62, '#4e7a3a', '#63914a', '#86b364');
    ctx.fillStyle = '#c94f32';
    for (const [x, y] of [[52, 66], [104, 52], [122, 88], [70, 96], [96, 84]]) ellipse(ctx, x, y, 4.5, 4.5);
  });
  sprites.treeAutumn = makeCanvas(170, 230, (ctx) => {
    vGrad(ctx, 78, 128, 15, 102, [[0, '#6e4526'], [1, '#4a2c14']]);
    paintCanopy(ctx, 85, 74, 62, '#b35c1e', '#d9822e', '#f2a541');
  });
  sprites.treePine = makeCanvas(130, 250, (ctx) => {
    vGrad(ctx, 59, 168, 12, 82, [[0, '#6e4526'], [1, '#4a2c14']]);
    const tiers = [[150, 96], [112, 108], [74, 116], [38, 124]];
    for (const [top, w] of tiers) {
      const grad = ctx.createLinearGradient(0, top - 34, 0, top + 34);
      grad.addColorStop(0, '#5d8a48');
      grad.addColorStop(1, '#3d662e');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(65, top - 36);
      ctx.lineTo(65 + w / 2, top + 30);
      ctx.lineTo(65 - w / 2, top + 30);
      ctx.closePath();
      ctx.fill();
    }
  });
  sprites.bush = makeCanvas(120, 62, (ctx) => {
    paintCanopy(ctx, 60, 38, 40, '#446e30', '#557f3c', '#74a355');
    ctx.fillStyle = '#7a3a5e';
    for (const [x, y] of [[34, 30], [66, 22], [88, 38], [50, 42]]) ellipse(ctx, x, y, 3.4, 3.4);
  });

  // ---- farm buildings ---------------------------------------------------
  sprites.barn = makeCanvas(280, 210, (ctx) => {
    // Body with vertical plank shading.
    vGrad(ctx, 30, 74, 220, 136, [[0, '#b0402f'], [1, '#8c2f22']]);
    ctx.strokeStyle = 'rgba(90, 20, 12, 0.35)';
    ctx.lineWidth = 2;
    for (let x = 52; x < 250; x += 22) {
      ctx.beginPath(); ctx.moveTo(x, 76); ctx.lineTo(x, 208); ctx.stroke();
    }
    // Gambrel roof.
    ctx.fillStyle = '#5d3a26';
    ctx.beginPath();
    ctx.moveTo(14, 78); ctx.lineTo(66, 22); ctx.lineTo(104, 6); ctx.lineTo(176, 6);
    ctx.lineTo(214, 22); ctx.lineTo(266, 78); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255, 220, 170, 0.16)';
    ctx.beginPath();
    ctx.moveTo(66, 22); ctx.lineTo(104, 6); ctx.lineTo(176, 6); ctx.lineTo(150, 22); ctx.closePath(); ctx.fill();
    // Hayloft window + door with white X brace.
    ctx.fillStyle = '#3a2415';
    ctx.fillRect(122, 34, 36, 30);
    ctx.strokeStyle = '#fff6e3'; ctx.lineWidth = 3; ctx.strokeRect(122, 34, 36, 30);
    ctx.fillStyle = '#6e2a1e';
    ctx.fillRect(104, 118, 72, 92);
    ctx.strokeStyle = '#fff6e3'; ctx.lineWidth = 5; ctx.strokeRect(104, 118, 72, 92);
    ctx.beginPath();
    ctx.moveTo(104, 118); ctx.lineTo(176, 210); ctx.moveTo(176, 118); ctx.lineTo(104, 210);
    ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(238, 74, 12, 136);
  });
  sprites.farmhouse = makeCanvas(250, 185, (ctx) => {
    // Chimney first (behind roof), its top is the smoke source.
    vGrad(ctx, 178, 6, 26, 62, [[0, '#9a8a7a'], [1, '#6e5c4c']]);
    ctx.fillStyle = '#57483c';
    ctx.fillRect(174, 2, 34, 10);
    vGrad(ctx, 26, 62, 198, 123, [[0, '#f2e3c2'], [1, '#dec9a0']]);
    ctx.fillStyle = '#7c4a2d';
    ctx.beginPath();
    ctx.moveTo(8, 66); ctx.lineTo(125, 14); ctx.lineTo(242, 66); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath();
    ctx.moveTo(125, 14); ctx.lineTo(242, 66); ctx.lineTo(196, 66); ctx.lineTo(125, 30); ctx.closePath(); ctx.fill();
    // Windows with warm light, door, porch step.
    for (const x of [48, 168]) {
      ctx.fillStyle = '#57402a'; ctx.fillRect(x, 92, 34, 42);
      ctx.fillStyle = '#ffd98a'; ctx.fillRect(x + 4, 96, 26, 34);
      ctx.strokeStyle = '#57402a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x + 17, 96); ctx.lineTo(x + 17, 130); ctx.stroke();
    }
    ctx.fillStyle = '#8c4a2a'; ctx.fillRect(108, 96, 34, 89);
    ctx.fillStyle = '#ffd23e'; ellipse(ctx, 134, 142, 3, 3);
    ctx.fillStyle = '#b09a78'; ctx.fillRect(100, 181, 50, 6);
  });
  sprites.farmhouse.chimney = { x: 191, y: 4 };
  // Windmill: a tapered tower; the blades are a separate sprite the
  // scenery rotates around the hub.
  sprites.windmillTower = makeCanvas(110, 240, (ctx) => {
    ctx.strokeStyle = '#6e5638';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(38, 240); ctx.lineTo(52, 30);
    ctx.moveTo(72, 240); ctx.lineTo(58, 30);
    ctx.moveTo(42, 170); ctx.lineTo(68, 170);
    ctx.moveTo(46, 100); ctx.lineTo(64, 100);
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(40, 205); ctx.lineTo(70, 140); ctx.moveTo(70, 205); ctx.lineTo(40, 140);
    ctx.moveTo(44, 135); ctx.lineTo(66, 70); ctx.moveTo(66, 135); ctx.lineTo(44, 70);
    ctx.stroke();
    ctx.fillStyle = '#8c6a3e';
    ctx.fillRect(40, 16, 30, 22);
  });
  sprites.windmillBlades = makeCanvas(150, 150, (ctx) => {
    ctx.translate(75, 75);
    for (let i = 0; i < 4; i += 1) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 2 + 0.4);
      const grad = ctx.createLinearGradient(0, 0, 0, -70);
      grad.addColorStop(0, '#d9c9a3');
      grad.addColorStop(1, '#b09a78');
      ctx.fillStyle = grad;
      ctx.fillRect(-5, -70, 20, 62);
      ctx.strokeStyle = '#8c7a5c'; ctx.lineWidth = 2; ctx.strokeRect(-5, -70, 20, 62);
      ctx.restore();
    }
    ctx.fillStyle = '#57402a';
    ellipse(ctx, 0, 0, 9, 9);
  });
  sprites.windmillHub = { x: 55, y: 27 };
  sprites.fenceSeg = makeCanvas(150, 58, (ctx) => {
    const wood = ctx.createLinearGradient(0, 0, 0, 58);
    wood.addColorStop(0, '#a5763e');
    wood.addColorStop(1, '#7c5527');
    ctx.fillStyle = wood;
    ctx.fillRect(4, 12, 142, 9);
    ctx.fillRect(4, 34, 142, 9);
    for (const x of [8, 66, 124]) {
      ctx.fillRect(x, 2, 11, 56);
      ctx.fillStyle = 'rgba(255,235,200,0.2)';
      ctx.fillRect(x, 2, 3, 56);
      ctx.fillStyle = wood;
    }
  });
  sprites.hayBale = makeCanvas(96, 68, (ctx) => {
    const grad = ctx.createLinearGradient(0, 0, 0, 68);
    grad.addColorStop(0, '#f2d06b');
    grad.addColorStop(1, '#c9a227');
    ctx.fillStyle = grad;
    roundRectPath(ctx, 4, 6, 88, 58, 26);
    ctx.fill();
    ctx.strokeStyle = 'rgba(150, 110, 20, 0.55)';
    ctx.lineWidth = 3;
    for (const x of [26, 48, 70]) {
      ctx.beginPath(); ctx.moveTo(x, 8); ctx.lineTo(x, 62); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255, 240, 180, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(10, 16); ctx.lineTo(86, 16); ctx.stroke();
  });

  // ---- game props (also the world's items) ------------------------------
  sprites.haystack = makeCanvas(118, 98, (ctx) => {
    const grad = ctx.createLinearGradient(0, 0, 0, 98);
    grad.addColorStop(0, '#f2d06b');
    grad.addColorStop(1, '#d9ae2e');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(2, 96);
    ctx.quadraticCurveTo(59, -18, 116, 96);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(160, 118, 22, 0.6)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i += 1) {
      const x = 18 + i * 17;
      ctx.beginPath();
      ctx.moveTo(x, 92);
      ctx.quadraticCurveTo(x + 4, 46, x + 9, 30 + (i % 3) * 8);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255, 244, 190, 0.65)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i += 1) {
      const x = 28 + i * 20;
      ctx.beginPath();
      ctx.moveTo(x, 88);
      ctx.quadraticCurveTo(x + 3, 58, x + 7, 44);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(120, 84, 10, 0.35)';
    ellipse(ctx, 59, 94, 52, 6);
  });
  sprites.oven = makeCanvas(120, 96, (ctx) => {
    const body = ctx.createLinearGradient(0, 0, 0, 96);
    body.addColorStop(0, '#4c4c58');
    body.addColorStop(1, '#2c2c34');
    ctx.fillStyle = body;
    roundRectPath(ctx, 0, 0, 120, 96, 10);
    ctx.fill();
    ctx.fillStyle = '#63636f';
    ctx.fillRect(8, 6, 104, 8);
    // Stove pipe.
    ctx.fillStyle = '#3a3a44';
    ctx.fillRect(88, -0, 16, 10);
    // Door window (the fire glow itself is drawn live, so it can flicker).
    ctx.fillStyle = '#180c04';
    roundRectPath(ctx, 26, 34, 68, 44, 8);
    ctx.fill();
    ctx.strokeStyle = '#83838f'; ctx.lineWidth = 3; ctx.stroke();
    // Knobs and label plate.
    ctx.fillStyle = '#c8ccd4';
    for (const x of [22, 46, 70, 94]) ellipse(ctx, x, 22, 5, 5);
    ctx.fillStyle = '#9aa0aa';
    roundRectPath(ctx, 30, 84, 60, 9, 3);
    ctx.fill();
  });
  sprites.corn = makeCanvas(36, 38, (ctx) => {
    ctx.save();
    ctx.translate(18, 19);
    ctx.rotate(0.5);
    const cob = ctx.createLinearGradient(-10, 0, 10, 0);
    cob.addColorStop(0, '#f2b705');
    cob.addColorStop(0.5, '#ffd94d');
    cob.addColorStop(1, '#e09e00');
    ctx.fillStyle = cob;
    ellipse(ctx, 0, -2, 10, 15);
    ctx.fillStyle = 'rgba(190, 130, 0, 0.5)';
    for (let r = -2; r <= 2; r += 1) {
      for (let c = -1; c <= 1; c += 1) ellipse(ctx, c * 5.4, r * 5.6 - 2, 1.6, 1.6);
    }
    ctx.fillStyle = '#4e7a3a';
    ctx.beginPath();
    ctx.moveTo(-6, 10); ctx.quadraticCurveTo(-16, 18, -13, 22); ctx.quadraticCurveTo(-4, 18, -1, 12);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(6, 10); ctx.quadraticCurveTo(15, 16, 12, 21); ctx.quadraticCurveTo(3, 17, 1, 12);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  });
  sprites.gravy = makeCanvas(44, 46, (ctx) => {
    ctx.fillStyle = '#e8e2d4';
    ellipse(ctx, 22, 40, 17, 4);
    const boat = ctx.createLinearGradient(0, 12, 0, 40);
    boat.addColorStop(0, '#fffaf0');
    boat.addColorStop(1, '#cfc4ae');
    ctx.fillStyle = boat;
    ctx.beginPath();
    ctx.moveTo(4, 18);
    ctx.quadraticCurveTo(22, 44, 40, 18);
    ctx.lineTo(36, 15);
    ctx.quadraticCurveTo(22, 30, 8, 15);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#a06828';
    ellipse(ctx, 22, 15.5, 13.5, 4.4);
    ctx.fillStyle = '#c68b3c';
    ellipse(ctx, 19, 14.5, 7, 2.4);
    ctx.strokeStyle = '#b8ab90'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(38, 17); ctx.quadraticCurveTo(45, 15, 42, 10); ctx.stroke();
  });
  sprites.feather = makeCanvas(32, 34, (ctx) => {
    ctx.save();
    ctx.translate(16, 17);
    ctx.rotate(0.6);
    const plume = ctx.createLinearGradient(0, -15, 0, 15);
    plume.addColorStop(0, '#fff8e6');
    plume.addColorStop(1, '#e3d3ac');
    ctx.fillStyle = plume;
    ellipse(ctx, 0, 0, 7, 15);
    ctx.strokeStyle = 'rgba(160, 132, 84, 0.6)';
    ctx.lineWidth = 1.4;
    for (let i = -3; i <= 3; i += 1) {
      ctx.beginPath(); ctx.moveTo(0, i * 4); ctx.lineTo(i % 2 ? 6 : -6, i * 4 - 4); ctx.stroke();
    }
    ctx.strokeStyle = '#b39b62'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -15); ctx.lineTo(0, 16); ctx.stroke();
    ctx.restore();
  });

  // ---- small life -------------------------------------------------------
  function paintChicken(headDown) {
    return makeCanvas(56, 46, (ctx) => {
      ctx.fillStyle = '#e8862e';
      ctx.fillRect(24, 36, 3.4, 9);
      ctx.fillRect(33, 36, 3.4, 9);
      const bodyGrad = ctx.createRadialGradient(24, 18, 4, 28, 24, 26);
      bodyGrad.addColorStop(0, '#fffaf0');
      bodyGrad.addColorStop(1, '#ddd2bc');
      ctx.fillStyle = bodyGrad;
      ellipse(ctx, 28, 24, 20, 14);
      ctx.fillStyle = '#efe6d2';
      ctx.beginPath();
      ctx.moveTo(12, 18); ctx.lineTo(2, 6); ctx.lineTo(8, 20); ctx.lineTo(3, 12); ctx.lineTo(14, 24);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e3d8c2';
      ellipse(ctx, 30, 24, 11, 8);
      const hx = headDown ? 46 : 44;
      const hy = headDown ? 30 : 15;
      ctx.fillStyle = '#f7efdd';
      ellipse(ctx, hx, hy, 8, 7);
      ctx.fillStyle = '#d9382b';
      ellipse(ctx, hx - 1, hy - 8 + (headDown ? 4 : 0), 3.4, 3);
      ellipse(ctx, hx + 1, hy + 6, 2.2, 3.4);
      ctx.fillStyle = '#f2a541';
      ctx.beginPath();
      ctx.moveTo(hx + 6, hy - 1); ctx.lineTo(hx + 13, hy + 1.4); ctx.lineTo(hx + 6, hy + 3.6);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#2a1a0e';
      ellipse(ctx, hx + 2, hy - 1.6, 1.5, 1.5);
    });
  }
  sprites.chickenUp = paintChicken(false);
  sprites.chickenDown = paintChicken(true);
  sprites.deer = makeCanvas(150, 110, (ctx) => {
    ctx.fillStyle = 'rgba(58, 36, 20, 0.88)';
    ellipse(ctx, 70, 58, 40, 20);
    ctx.beginPath(); // neck + head
    ctx.moveTo(100, 48); ctx.lineTo(122, 22); ctx.lineTo(130, 26); ctx.lineTo(112, 54);
    ctx.closePath(); ctx.fill();
    ellipse(ctx, 128, 24, 10, 6);
    ctx.strokeStyle = 'rgba(58, 36, 20, 0.88)'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(124, 18); ctx.lineTo(118, 4); ctx.moveTo(124, 18); ctx.lineTo(130, 2);
    ctx.moveTo(132, 18); ctx.lineTo(140, 6);
    ctx.stroke();
    ctx.fillRect(40, 70, 6, 36);
    ctx.fillRect(56, 72, 6, 34);
    ctx.fillRect(88, 72, 6, 34);
    ctx.fillRect(102, 70, 6, 36);
    ctx.beginPath();
    ctx.moveTo(32, 50); ctx.lineTo(20, 38); ctx.lineTo(34, 42);
    ctx.closePath(); ctx.fill();
  });
  sprites.squirrel = makeCanvas(46, 36, (ctx) => {
    ctx.fillStyle = '#a05a28';
    ellipse(ctx, 24, 24, 13, 8);
    ellipse(ctx, 36, 17, 6.4, 5.6);
    ctx.beginPath(); // the great curled tail
    ctx.moveTo(12, 26);
    ctx.quadraticCurveTo(-2, 10, 8, 2);
    ctx.quadraticCurveTo(16, 10, 14, 24);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c47a3a';
    ellipse(ctx, 25, 22, 8, 5);
    ctx.fillStyle = '#2a1a0e';
    ellipse(ctx, 38, 16, 1.4, 1.4);
  });
  sprites.leaf = makeCanvas(18, 14, (ctx) => {
    ctx.save();
    ctx.translate(9, 7);
    ctx.rotate(0.5);
    ctx.fillStyle = '#e07a2e';
    ctx.beginPath();
    ctx.moveTo(-8, 0); ctx.quadraticCurveTo(0, -7, 8, 0); ctx.quadraticCurveTo(0, 7, -8, 0);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#b35c1e'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(9, 0); ctx.stroke();
    ctx.restore();
  });
  sprites.pan = makeCanvas(40, 58, (ctx) => {
    ctx.fillStyle = '#3a3f46';
    ctx.fillRect(17, 0, 6, 20);
    const pan = ctx.createRadialGradient(16, 32, 3, 20, 36, 20);
    pan.addColorStop(0, '#5c646e');
    pan.addColorStop(1, '#2c3036');
    ctx.fillStyle = pan;
    ellipse(ctx, 20, 37, 18, 17);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ellipse(ctx, 13, 29, 6, 4);
  });
  sprites.lantern = makeCanvas(30, 48, (ctx) => {
    ctx.strokeStyle = '#2c2118'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(15, 8); ctx.stroke();
    ctx.fillStyle = '#2c2118';
    roundRectPath(ctx, 5, 8, 20, 6, 3); ctx.fill();
    roundRectPath(ctx, 4, 38, 22, 5, 3); ctx.fill();
    ctx.fillStyle = '#ffd98a';
    roundRectPath(ctx, 8, 14, 14, 24, 4); ctx.fill();
    ctx.fillStyle = '#fff3b0';
    ellipse(ctx, 15, 26, 4.6, 8);
  });

  // ---- ground life ------------------------------------------------------
  function paintTuft(blades, flowers) {
    return makeCanvas(44, 30, (ctx) => {
      ctx.strokeStyle = '#5d8a3c';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      for (let i = 0; i < blades; i += 1) {
        const x = 5 + i * (34 / Math.max(1, blades - 1)) + rng.range(-2, 2);
        const h = rng.range(13, 26);
        ctx.beginPath();
        ctx.moveTo(x, 29);
        ctx.quadraticCurveTo(x + rng.range(-3, 3), 29 - h * 0.6, x + rng.range(-6, 6), 29 - h);
        ctx.stroke();
      }
      if (flowers) {
        for (const [x, y, c] of [[10, 12, '#e87a9a'], [24, 7, '#ffd94d'], [35, 14, '#fff6e3']]) {
          ctx.fillStyle = c;
          for (let p = 0; p < 5; p += 1) {
            const a = (p / 5) * Math.PI * 2;
            ellipse(ctx, x + Math.cos(a) * 3, y + Math.sin(a) * 3, 2.4, 2.4);
          }
          ctx.fillStyle = '#f2a541';
          ellipse(ctx, x, y, 1.8, 1.8);
        }
      }
    });
  }
  sprites.tuftA = paintTuft(6, false);
  sprites.tuftB = paintTuft(5, true);
  sprites.tuftC = paintTuft(7, false);
  sprites.stones = makeCanvas(64, 20, (ctx) => {
    for (const [x, y, rx, ry, tone] of [[12, 14, 11, 5, '#9a8a76'], [32, 16, 8, 4, '#857461'], [50, 13, 12, 6, '#a89880']]) {
      ctx.fillStyle = tone;
      ellipse(ctx, x, y, rx, ry);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ellipse(ctx, x - rx * 0.3, y - ry * 0.35, rx * 0.5, ry * 0.4);
    }
  });

  // ---- soft round puffs (dust / steam / smoke), tinted ------------------
  function paintPuff(colour) {
    return makeCanvas(36, 36, (ctx) => {
      const grad = ctx.createRadialGradient(18, 18, 2, 18, 18, 17);
      grad.addColorStop(0, colour);
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 36, 36);
    });
  }
  sprites.puffDust = paintPuff('rgba(216, 192, 150, 0.55)');
  sprites.puffSteam = paintPuff('rgba(255, 252, 246, 0.6)');
  sprites.puffSmoke = paintPuff('rgba(120, 110, 100, 0.5)');

  // ---- floor strips (512 wide, tile horizontally) -----------------------
  function speckle(ctx, rng2, count, y0, y1, draw) {
    for (let i = 0; i < count; i += 1) {
      const x = rng2.range(0, 512);
      const y = rng2.range(y0, y1);
      draw(x, y);
      if (x < 30) draw(x + 512, y);
      if (x > 482) draw(x - 512, y);
    }
  }
  sprites.floorDirt = makeCanvas(512, 120, (ctx) => {
    vGrad(ctx, 0, 0, 512, 120, [[0, '#d29a58'], [0.25, '#c98f4e'], [1, '#b57a3e']]);
    const r2 = createRandom(777);
    speckle(ctx, r2, 90, 6, 114, (x, y) => {
      ctx.fillStyle = `rgba(120, 78, 32, ${r2.range(0.12, 0.3)})`;
      ellipse(ctx, x, y, r2.range(5, 17), r2.range(2, 4.4));
    });
    speckle(ctx, r2, 40, 4, 110, (x, y) => {
      ctx.fillStyle = `rgba(255, 226, 170, ${r2.range(0.1, 0.22)})`;
      ellipse(ctx, x, y, r2.range(3, 9), r2.range(1.4, 3));
    });
    speckle(ctx, r2, 26, 8, 112, (x, y) => {
      ctx.fillStyle = 'rgba(140, 128, 110, 0.5)';
      ellipse(ctx, x, y, r2.range(2.4, 5), r2.range(1.8, 3.4));
    });
  });
  sprites.floorPlanks = makeCanvas(512, 120, (ctx) => {
    vGrad(ctx, 0, 0, 512, 120, [[0, '#a8743e'], [1, '#8a5a2c']]);
    const r2 = createRandom(4242);
    for (let row = 0; row < 4; row += 1) {
      const y = row * 30;
      ctx.fillStyle = 'rgba(60, 34, 12, 0.55)';
      ctx.fillRect(0, y, 512, 2.6);
      ctx.fillStyle = 'rgba(255, 220, 160, 0.13)';
      ctx.fillRect(0, y + 2.6, 512, 2);
      const joint = (row % 2) * 170 + 60;
      ctx.fillStyle = 'rgba(60, 34, 12, 0.5)';
      ctx.fillRect(joint, y, 2.6, 30);
      ctx.fillRect((joint + 256) % 512, y, 2.6, 30);
      for (let g = 0; g < 7; g += 1) {
        ctx.strokeStyle = `rgba(110, 70, 28, ${r2.range(0.15, 0.3)})`;
        ctx.lineWidth = 1.4;
        const gy = y + r2.range(6, 26);
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.bezierCurveTo(150, gy + r2.range(-2.4, 2.4), 340, gy + r2.range(-2.4, 2.4), 512, gy);
        ctx.stroke();
      }
    }
  });
  sprites.floorTiles = makeCanvas(512, 120, (ctx) => {
    const r2 = createRandom(9182);
    for (let row = 0; row < 3; row += 1) {
      for (let col = 0; col < 8; col += 1) {
        const light = (row + col) % 2 === 0;
        ctx.fillStyle = light ? '#cfc0a4' : '#b3a284';
        ctx.fillRect(col * 64, row * 40, 64, 40);
        ctx.fillStyle = 'rgba(255,255,255,0.1)';
        ctx.fillRect(col * 64, row * 40, 64, 5);
      }
    }
    ctx.strokeStyle = 'rgba(90, 76, 56, 0.6)';
    ctx.lineWidth = 2;
    for (let x = 0; x <= 512; x += 64) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 120); ctx.stroke(); }
    for (let y = 0; y <= 120; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke(); }
    speckle(ctx, r2, 30, 4, 116, (x, y) => {
      ctx.fillStyle = `rgba(96, 80, 58, ${r2.range(0.08, 0.2)})`;
      ellipse(ctx, x, y, r2.range(4, 12), r2.range(2, 4));
    });
  });
  sprites.floorForest = makeCanvas(512, 120, (ctx) => {
    vGrad(ctx, 0, 0, 512, 120, [[0, '#86b364'], [0.3, '#7a9a4a'], [1, '#5d7f36']]);
    const r2 = createRandom(5150);
    speckle(ctx, r2, 60, 6, 114, (x, y) => {
      ctx.fillStyle = `rgba(70, 100, 40, ${r2.range(0.15, 0.32)})`;
      ellipse(ctx, x, y, r2.range(6, 15), r2.range(2, 4));
    });
    speckle(ctx, r2, 34, 6, 114, (x, y) => {
      ctx.fillStyle = r2.pick(['rgba(224, 122, 46, 0.5)', 'rgba(242, 165, 65, 0.5)', 'rgba(179, 92, 30, 0.45)']);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(r2.range(0, 3));
      ellipse(ctx, 0, 0, r2.range(4, 7), r2.range(2, 3));
      ctx.restore();
    });
  });
  // Kitchen wall tiles + barn wall planks, for the interior backdrops.
  sprites.wallTiles = makeCanvas(512, 512, (ctx) => {
    vGrad(ctx, 0, 0, 512, 512, [[0, '#efe6d2'], [1, '#e2d4b8']]);
    ctx.strokeStyle = 'rgba(150, 132, 102, 0.5)';
    ctx.lineWidth = 2;
    for (let x = 0; x <= 512; x += 64) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 512); ctx.stroke(); }
    for (let y = 0; y <= 512; y += 64) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    for (let y = 0; y < 512; y += 64) ctx.fillRect(0, y, 512, 8);
  });
  sprites.wallPlanks = makeCanvas(512, 512, (ctx) => {
    vGrad(ctx, 0, 0, 512, 512, [[0, '#7c5027'], [1, '#65401f']]);
    const r2 = createRandom(31415);
    for (let x = 0; x < 512; x += 46) {
      ctx.fillStyle = 'rgba(40, 22, 8, 0.6)';
      ctx.fillRect(x, 0, 3, 512);
      ctx.fillStyle = 'rgba(255, 214, 150, 0.1)';
      ctx.fillRect(x + 3, 0, 3, 512);
      for (let g = 0; g < 5; g += 1) {
        ctx.strokeStyle = `rgba(52, 30, 10, ${r2.range(0.12, 0.26)})`;
        ctx.lineWidth = 1.4;
        const gx = x + r2.range(8, 40);
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.bezierCurveTo(gx + r2.range(-3, 3), 170, gx + r2.range(-3, 3), 340, gx, 512);
        ctx.stroke();
      }
    }
  });

  return sprites;
}
