// Turkey Escape — the scenery: four parallax layers of painted farm,
// barn, kitchen and woods, and all the ambient life that makes them feel
// inhabited rather than pasted on. Clouds drift, birds cross, the
// farmhouse chimney smokes, the windmill turns, chickens peck by the
// fence, dust motes hang in the barn light, steam curls off the ovens,
// leaves fall in the woods — none of it touches the game rules; it is
// driven only by the world's clock and scroll, and it is cheap: sprites
// are pre-rendered (art.js) and every particle pool is capped.
import { GROUND_Y, STAGES, VIEW } from './config.js';
import { clamp01, ellipse, hash1, lerp, mixColor, roundRectPath } from './art.js';
import { createRandom } from './random.js';

const W = VIEW.width;

/** How far the world has scrolled, in pixels (distance accrues scroll/28). */
function scrollPx(state) {
  return state.distance * 28;
}

function stageIndex(state) {
  let index = 0;
  for (let i = 0; i < STAGES.length; i += 1) {
    if (state.distance >= STAGES[i].at) index = i;
  }
  return index;
}

/** The current stage's theme, blended toward the next stage over the
 * last 90 m before the boundary so palettes melt instead of snapping. */
export function themeAt(state) {
  const index = stageIndex(state);
  const current = STAGES[index].theme;
  const next = STAGES[index + 1];
  if (!next) return { ...current };
  const t = clamp01((state.distance - (next.at - 90)) / 90);
  if (t <= 0) return { ...current };
  const mixed = { backdrop: current.backdrop, floor: current.floor };
  for (const key of ['skyTop', 'skyMid', 'skyBot', 'sun', 'far', 'mid', 'groundTop', 'ground', 'groundDark', 'ink']) {
    mixed[key] = mixColor(current[key], next.theme[key], t);
  }
  return mixed;
}

/** Visible pieces of a repeating layer: segment `i` covers screen x from
 * i*spacing - offset; hash1(i + seed) decides what grows there. */
function segments(offset, spacing, seed) {
  const first = Math.floor(offset / spacing);
  const out = [];
  for (let i = first; i * spacing - offset < W + spacing; i += 1) {
    out.push({ i, x: i * spacing - offset, h: hash1(i * 131 + seed) });
  }
  return out;
}

export function createScenery(sprites) {
  const rng = createRandom(987654321);
  const clouds = [];
  for (let i = 0; i < 6; i += 1) {
    clouds.push({
      x: rng.range(-100, W), y: rng.range(28, 190),
      sprite: i % 2 ? sprites.cloudA : sprites.cloudB,
      scale: rng.range(0.7, 1.5), speed: rng.range(4, 11),
    });
  }
  const birds = [];
  let birdTimer = 1.1; // the first bird crosses early, so the title lives
  const smoke = [];
  let smokeTimer = 0;
  const steam = [];
  let steamTimer = 0;
  const motes = [];
  for (let i = 0; i < 34; i += 1) {
    motes.push({ x: rng.range(0, W), y: rng.range(60, 520), s: rng.range(0.6, 1.6), ph: rng.range(0, 9) });
  }
  const leaves = [];
  let leafTimer = 0;
  const pollen = [];
  for (let i = 0; i < 26; i += 1) {
    pollen.push({ x: rng.range(0, W), y: rng.range(120, 560), ph: rng.range(0, 9), s: rng.range(0.7, 1.4) });
  }
  const dust = [];
  let dustTimer = 0;
  const butterflies = [
    { anchor: 760, ph: 0.4, hue: '#e87a9a' },
    { anchor: 1900, ph: 2.9, hue: '#f2a541' },
  ];
  const chickens = [
    { home: 520, off: 0, dir: 1, peck: 0.3, hop: 0 },
    { home: 700, off: 30, dir: -1, peck: 1.7, hop: 0 },
    { home: 1010, off: -20, dir: 1, peck: 2.6, hop: 0 },
  ];
  // The deer stands at a fixed distance down the woods (in metres,
  // like the world's own distance), seen through the far trees: it
  // drifts into view around 1,395 m and bounds off as the turkey
  // closes the last stretch before the escape.
  const deer = { at: 1470, mode: 'wait', bob: 0 };

  // ------------------------------------------------------------------
  function update(state, dt) {
    const theme = themeAt(state);
    const S = scrollPx(state);
    const time = state.time;

    for (const cloud of clouds) {
      cloud.x -= cloud.speed * dt;
      if (cloud.x < -240) { cloud.x = W + rng.range(0, 160); cloud.y = rng.range(28, 190); }
    }
    birdTimer -= dt;
    if (birdTimer <= 0 && theme.backdrop !== 'barn' && theme.backdrop !== 'kitchen') {
      const dir = rng.next() < 0.5 ? 1 : -1;
      birds.push({ x: dir > 0 ? -60 : W + 60, y: rng.range(60, 210), vx: dir * rng.range(55, 85), flap: rng.range(0, 6), scale: rng.range(0.7, 1.15) });
      birdTimer = rng.range(6, 13);
    }
    for (const bird of birds) { bird.x += bird.vx * dt; bird.flap += dt * 10; }
    for (let i = birds.length - 1; i >= 0; i -= 1) {
      if (birds[i].x < -90 || birds[i].x > W + 90) birds.splice(i, 1);
    }

    // Chimney smoke, whenever the farmhouse is on screen.
    smokeTimer -= dt;
    const chimney = chimneyPos(state, S);
    if (chimney && smokeTimer <= 0 && smoke.length < 42) {
      smoke.push({ x: chimney.x, y: chimney.y, life: 0, max: rng.range(2.4, 3.6), drift: rng.range(-9, -4) });
      smokeTimer = 0.24;
    }
    for (const puff of smoke) {
      puff.life += dt;
      puff.y -= 26 * dt;
      puff.x += (puff.drift + Math.sin(time * 1.4 + puff.max * 8) * 7) * dt;
    }
    for (let i = smoke.length - 1; i >= 0; i -= 1) if (smoke[i].life >= smoke[i].max) smoke.splice(i, 1);

    // Steam off every oven on screen, and off the kitchen counter pot.
    steamTimer -= dt;
    if (steamTimer <= 0 && steam.length < 60) {
      const sources = [];
      for (const item of state.items) {
        if (item.active && item.kind === 'oven') sources.push({ x: item.x + item.width / 2, y: item.y + 6 });
      }
      if (theme.backdrop === 'kitchen') {
        for (const piece of midPieces(state, S)) {
          if (piece.pot) sources.push({ x: piece.x + 96, y: 396 });
        }
      }
      for (const src of sources) {
        steam.push({ x: src.x + rng.range(-7, 7), y: src.y, life: 0, max: rng.range(0.9, 1.5), sway: rng.range(0, 9) });
      }
      if (sources.length) steamTimer = 0.16;
    }
    for (const wisp of steam) {
      wisp.life += dt;
      wisp.y -= 44 * dt;
      wisp.x += Math.sin(time * 3 + wisp.sway) * 12 * dt;
    }
    for (let i = steam.length - 1; i >= 0; i -= 1) if (steam[i].life >= steam[i].max) steam.splice(i, 1);

    // Falling leaves in the woods.
    if (theme.backdrop === 'woods') {
      leafTimer -= dt;
      if (leafTimer <= 0 && leaves.length < 30) {
        leaves.push({ x: rng.range(0, W), y: -16, vy: rng.range(26, 44), ph: rng.range(0, 9), rot: rng.range(0, 3) });
        leafTimer = 0.3;
      }
    }
    for (const leaf of leaves) {
      leaf.y += leaf.vy * dt;
      leaf.x += Math.sin(time * 2.2 + leaf.ph) * 22 * dt;
      leaf.rot += dt * 1.6;
    }
    for (let i = leaves.length - 1; i >= 0; i -= 1) if (leaves[i].y > GROUND_Y + 16) leaves.splice(i, 1);

    // Dust kicked up at the turkey's feet while it runs on the ground.
    const player = state.player;
    dustTimer -= dt;
    if (!state.caught && !state.escaped && player.onGround && !player.hidden && state.speed > 0.85 && dustTimer <= 0 && dust.length < 40) {
      dust.push({ x: player.x + rng.range(2, 26), y: GROUND_Y - rng.range(0, 5), life: 0, max: rng.range(0.4, 0.75), vx: rng.range(-64, -30) });
      dustTimer = 0.055;
    }
    for (const puff of dust) { puff.life += dt; puff.x += puff.vx * dt; puff.y -= 9 * dt; }
    for (let i = dust.length - 1; i >= 0; i -= 1) if (dust[i].life >= dust[i].max) dust.splice(i, 1);

    // Chickens wander and peck near the start fence; a turkey bursting
    // past sends them hopping out of the way.
    for (const chicken of chickens) {
      chicken.peck += dt;
      chicken.off += chicken.dir * 9 * dt;
      if (chicken.off > 46) chicken.dir = -1;
      if (chicken.off < -46) chicken.dir = 1;
      const sx = chicken.home + chicken.off - S;
      if (chicken.hop > 0) chicken.hop -= dt * 3.2;
      if (sx > player.x - 30 && sx < player.x + 130 && player.onGround && state.speed > 0.9 && chicken.hop <= 0) {
        chicken.hop = 1;
        chicken.dir = sx < player.x ? -1 : 1;
        chicken.off += chicken.dir * 26;
      }
    }

    // The woods deer: stands in the far trees until the turkey gets
    // close, then bounds away through the trees and is gone.
    if (state.distance < 5 && deer.mode === 'gone') { deer.at = 1470; deer.mode = 'wait'; }
    if (deer.mode === 'wait' && theme.backdrop === 'woods') {
      if (deerScreenX(state) < player.x + 470) deer.mode = 'flee';
    }
    if (deer.mode === 'flee') {
      deer.at += 34 * dt;
      deer.bob += dt * 9;
      if (deerScreenX(state) > W + 220) deer.mode = 'gone';
    }
  }

  /** The deer's screen x: it stands in the far layer, so the gap closes
   * at a little over half the ground's pace. */
  function deerScreenX(state) {
    return state.player.x + (deer.at - state.distance) * 28 * 0.55;
  }

  /** Where the farmhouse chimney is on screen this frame, or null. */
  function chimneyPos(state, S) {
    if (themeAt(state).backdrop !== 'sky') return null;
    for (const piece of midPieces(state, S)) {
      if (piece.type === 'house') {
        return { x: piece.x + sprites.farmhouse.chimney.x * piece.scale, y: GROUND_Y - 252 * piece.scale + sprites.farmhouse.chimney.y * piece.scale };
      }
    }
    return null;
  }

  /** The mid layer's set pieces for the current backdrop, laid out by
   * segment so update() and the draw agree on where things stand. */
  function midPieces(state, S) {
    const theme = themeAt(state);
    const offset = S * 0.38;
    const pieces = [];
    if (theme.backdrop === 'sky') {
      for (const seg of segments(offset, 640, 71)) {
        // The run always opens on the farmhouse (its chimney smokes over
        // the title screen) and passes a windmill soon after.
        const kind = seg.i === 0 ? 'house' : seg.i === 2 ? 'mill'
          : seg.h < 0.2 ? 'house' : seg.h < 0.38 ? 'barn' : seg.h < 0.52 ? 'mill' : seg.h < 0.78 ? 'tree' : 'bales';
        pieces.push({ type: kind, x: seg.x + 30, scale: 0.92 + (seg.h % 0.13), h: seg.h, pot: false });
      }
    } else if (theme.backdrop === 'barn') {
      for (const seg of segments(offset, 330, 97)) {
        pieces.push({ type: seg.h < 0.4 ? 'post' : seg.h < 0.62 ? 'hang' : seg.h < 0.82 ? 'bales' : 'post', x: seg.x, scale: 1, h: seg.h, pot: false });
      }
    } else if (theme.backdrop === 'kitchen') {
      for (const seg of segments(offset, 300, 53)) {
        pieces.push({ type: 'counter', x: seg.x, scale: 1, h: seg.h, pot: seg.h > 0.45 && seg.h < 0.6 });
      }
    } else {
      for (const seg of segments(offset, 310, 31)) {
        pieces.push({ type: seg.h < 0.55 ? 'tree' : seg.h < 0.8 ? 'pine' : 'bush', x: seg.x + 16, scale: 1 + (seg.h % 0.3), h: seg.h, pot: false });
      }
    }
    return pieces;
  }

  // ------------------------------------------------------------------
  function drawBackdrop(ctx, state) {
    const theme = themeAt(state);
    const S = scrollPx(state);
    const time = state.time;
    if (theme.backdrop === 'barn') {
      ctx.save();
      ctx.translate(-(S * 0.04) % 512, 0);
      ctx.fillStyle = ctx.createPattern(sprites.wallPlanks.canvas, 'repeat');
      ctx.fillRect(0, 0, W + 512, GROUND_Y);
      ctx.restore();
      const shade = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
      shade.addColorStop(0, 'rgba(20, 10, 2, 0.5)');
      shade.addColorStop(0.5, 'rgba(20, 10, 2, 0.08)');
      shade.addColorStop(1, 'rgba(20, 10, 2, 0.3)');
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, W, GROUND_Y);
      return;
    }
    if (theme.backdrop === 'kitchen') {
      ctx.save();
      ctx.translate(-(S * 0.04) % 512, 0);
      ctx.fillStyle = ctx.createPattern(sprites.wallTiles.canvas, 'repeat');
      ctx.fillRect(0, 0, W + 512, GROUND_Y);
      ctx.restore();
      const wash = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
      wash.addColorStop(0, 'rgba(255, 250, 235, 0.22)');
      wash.addColorStop(1, 'rgba(120, 96, 60, 0.14)');
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, W, GROUND_Y);
      return;
    }
    // Open sky (farmyard) and the woods' green light share a gradient.
    const grad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    grad.addColorStop(0, theme.skyTop);
    grad.addColorStop(0.55, theme.skyMid);
    grad.addColorStop(1, theme.skyBot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, GROUND_Y + 4);
    // Sun with a breathing halo, and slow rays turning over the fields.
    const sunX = 1046;
    const sunY = 104;
    const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 120);
    halo.addColorStop(0, 'rgba(255, 244, 190, 0.55)');
    halo.addColorStop(1, 'rgba(255, 244, 190, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(sunX - 130, sunY - 130, 260, 260);
    ctx.save();
    ctx.translate(sunX, sunY);
    ctx.rotate(Math.sin(time * 0.05) * 0.14);
    ctx.fillStyle = theme.backdrop === 'woods' ? 'rgba(255, 250, 200, 0.1)' : 'rgba(255, 246, 200, 0.07)';
    for (let i = 0; i < 6; i += 1) {
      ctx.save();
      ctx.rotate((i / 6) * Math.PI * 2 + time * 0.008);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(560, -26);
      ctx.lineTo(560, 26);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    ctx.fillStyle = theme.sun;
    ellipse(ctx, sunX, sunY, 44, 44);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ellipse(ctx, sunX - 10, sunY - 12, 20, 16);
    if (theme.backdrop === 'woods') {
      // A scalloped canopy band closes the top of the forest.
      ctx.fillStyle = theme.far;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(W, 0);
      for (let x = W; x >= 0; x -= 64) {
        ctx.arc(x - 32, 6, 44 + Math.sin(x * 0.7) * 8, 0, Math.PI);
      }
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawSkyLife(ctx, state) {
    // Clouds and birds belong to the open air; the interiors have their
    // own light (shafts and motes, drawn with the mid layer).
    const backdrop = themeAt(state).backdrop;
    if (backdrop !== 'sky' && backdrop !== 'woods') return;
    for (const cloud of clouds) {
      ctx.globalAlpha = 0.92;
      ctx.drawImage(cloud.sprite.canvas, cloud.x, cloud.y, cloud.sprite.w * cloud.scale, cloud.sprite.h * cloud.scale);
    }
    ctx.globalAlpha = 1;
    // Birds: a chevron body and two wing arcs, flapping.
    ctx.strokeStyle = 'rgba(74, 44, 20, 0.8)';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    for (const bird of birds) {
      const flap = Math.sin(bird.flap) * 7 * bird.scale;
      ctx.beginPath();
      ctx.moveTo(bird.x - 13 * bird.scale, bird.y - flap);
      ctx.quadraticCurveTo(bird.x - 4 * bird.scale, bird.y + 3 * bird.scale, bird.x, bird.y);
      ctx.quadraticCurveTo(bird.x + 4 * bird.scale, bird.y + 3 * bird.scale, bird.x + 13 * bird.scale, bird.y - flap);
      ctx.stroke();
    }
  }

  function drawFar(ctx, state) {
    const theme = themeAt(state);
    const S = scrollPx(state);
    if (theme.backdrop === 'sky') {
      // Two rolling hill lines, the farther one slower and paler.
      for (const [par, amp, base, colour, alpha] of [[0.1, 30, 96, theme.far, 0.55], [0.2, 20, 56, theme.far, 0.8]]) {
        ctx.fillStyle = colour;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.moveTo(0, GROUND_Y);
        for (let x = 0; x <= W; x += 32) {
          ctx.lineTo(x, GROUND_Y - base - Math.sin((x + S * par) * 0.005) * amp - Math.sin((x + S * par) * 0.013) * amp * 0.4);
        }
        ctx.lineTo(W, GROUND_Y);
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      for (const seg of segments(S * 0.2, 430, 17)) {
        if (seg.h < 0.55) {
          const spr = seg.h < 0.3 ? sprites.treeRound : sprites.treeAutumn;
          ctx.globalAlpha = 0.75;
          ctx.drawImage(spr.canvas, seg.x + 60, GROUND_Y - 176, spr.w * 0.62, spr.h * 0.62);
          ctx.globalAlpha = 1;
        }
      }
      return;
    }
    if (theme.backdrop === 'woods') {
      for (const seg of segments(S * 0.16, 240, 23)) {
        const spr = seg.h < 0.5 ? sprites.treePine : sprites.treeRound;
        ctx.globalAlpha = 0.6;
        ctx.drawImage(spr.canvas, seg.x, GROUND_Y - 300, spr.w * 1.15, spr.h * 1.15);
        ctx.globalAlpha = 1;
      }
      const mist = ctx.createLinearGradient(0, 240, 0, GROUND_Y);
      mist.addColorStop(0, 'rgba(240, 250, 220, 0)');
      mist.addColorStop(1, 'rgba(240, 250, 220, 0.16)');
      ctx.fillStyle = mist;
      ctx.fillRect(0, 240, W, GROUND_Y - 240);
      return;
    }
    if (theme.backdrop === 'barn') {
      // Far posts and a high cross beam; two small windows glow.
      ctx.fillStyle = 'rgba(30, 17, 6, 0.5)';
      for (const seg of segments(S * 0.12, 230, 41)) ctx.fillRect(seg.x, 0, 20, GROUND_Y);
      ctx.fillRect(0, 108, W, 16);
      for (const seg of segments(S * 0.12, 690, 43)) {
        const wx = seg.x + 84;
        const glow = ctx.createRadialGradient(wx + 30, 66, 4, wx + 30, 66, 90);
        glow.addColorStop(0, 'rgba(255, 214, 140, 0.5)');
        glow.addColorStop(1, 'rgba(255, 214, 140, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(wx - 60, 0, 180, 190);
        ctx.fillStyle = '#ffd98a';
        ctx.fillRect(wx, 30, 60, 74);
        ctx.fillStyle = 'rgba(90, 55, 20, 0.85)';
        ctx.fillRect(wx + 26, 30, 7, 74);
        ctx.fillRect(wx, 62, 60, 7);
      }
      return;
    }
    // Kitchen far wall: a daylight window and a shelf of jars.
    for (const seg of segments(S * 0.12, 760, 59)) {
      const wx = seg.x + 120;
      ctx.fillStyle = '#bcd6e8';
      ctx.fillRect(wx, 66, 118, 128);
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.fillRect(wx + 8, 74, 46, 50);
      ctx.strokeStyle = '#8a6a44';
      ctx.lineWidth = 6;
      ctx.strokeRect(wx, 66, 118, 128);
      ctx.beginPath(); ctx.moveTo(wx + 59, 66); ctx.lineTo(wx + 59, 194); ctx.stroke();
      ctx.fillStyle = '#c94f32';
      ctx.fillRect(wx - 8, 56, 134, 12);
    }
    ctx.fillStyle = '#a5835c';
    ctx.fillRect(0, 252, W, 10);
    for (const seg of segments(S * 0.12, 150, 61)) {
      const jx = seg.x + 30;
      ctx.fillStyle = seg.h < 0.5 ? 'rgba(140, 110, 70, 0.75)' : 'rgba(170, 90, 60, 0.7)';
      roundRectPath(ctx, jx, 214 - (seg.h % 0.2) * 90, 30, 38 + (seg.h % 0.2) * 90, 6);
      ctx.fill();
      ctx.fillStyle = 'rgba(90, 70, 45, 0.8)';
      ctx.fillRect(jx + 6, 208 - (seg.h % 0.2) * 90, 18, 7);
    }
  }

  function drawMid(ctx, state) {
    const theme = themeAt(state);
    const S = scrollPx(state);
    const time = state.time;
    const pieces = midPieces(state, S);
    if (theme.backdrop === 'sky') {
      for (const piece of pieces) {
        const base = GROUND_Y + 2;
        if (piece.type === 'house') {
          const spr = sprites.farmhouse;
          ctx.drawImage(spr.canvas, piece.x, base - spr.h * piece.scale - 58, spr.w * piece.scale, spr.h * piece.scale);
        } else if (piece.type === 'barn') {
          const spr = sprites.barn;
          ctx.drawImage(spr.canvas, piece.x - 30, base - spr.h * piece.scale - 52, spr.w * piece.scale, spr.h * piece.scale);
        } else if (piece.type === 'mill') {
          const tower = sprites.windmillTower;
          const tx = piece.x + 60;
          ctx.drawImage(tower.canvas, tx, base - tower.h - 40, tower.w, tower.h);
          ctx.save();
          ctx.translate(tx + sprites.windmillHub.x, base - tower.h - 40 + sprites.windmillHub.y);
          ctx.rotate(time * 0.45 + piece.h * 6);
          const blades = sprites.windmillBlades;
          ctx.drawImage(blades.canvas, -blades.w / 2, -blades.h / 2, blades.w, blades.h);
          ctx.restore();
        } else if (piece.type === 'tree') {
          const spr = piece.h < 0.65 ? sprites.treeRound : sprites.treeAutumn;
          ctx.drawImage(spr.canvas, piece.x + 90, base - spr.h * piece.scale - 26, spr.w * piece.scale, spr.h * piece.scale);
        } else {
          ctx.drawImage(sprites.hayBale.canvas, piece.x + 150, base - 92, 96, 68);
          ctx.drawImage(sprites.hayBale.canvas, piece.x + 196, base - 128, 84, 60);
        }
      }
      // A fence line runs the whole farmyard at mid depth.
      for (const seg of segments(S * 0.38, 150, 3)) {
        ctx.globalAlpha = 0.92;
        ctx.drawImage(sprites.fenceSeg.canvas, seg.x, GROUND_Y - 56, 150, 58);
      }
      ctx.globalAlpha = 1;
      return;
    }
    if (theme.backdrop === 'barn') {
      // Cross beams overhead, then posts, hanging gear and hay piles.
      ctx.fillStyle = 'rgba(34, 19, 7, 0.85)';
      ctx.fillRect(0, 84, W, 18);
      ctx.fillRect(0, 196, W, 12);
      for (const piece of pieces) {
        if (piece.type === 'post') {
          const grad = ctx.createLinearGradient(piece.x, 0, piece.x + 30, 0);
          grad.addColorStop(0, '#7c5027');
          grad.addColorStop(1, '#54341a');
          ctx.fillStyle = grad;
          ctx.fillRect(piece.x, 0, 30, GROUND_Y);
          ctx.fillStyle = 'rgba(30, 17, 6, 0.6)';
          ctx.fillRect(piece.x, 300, 30, 9);
          ctx.fillRect(piece.x, 452, 30, 9);
        } else if (piece.type === 'hang') {
          const sway = Math.sin(time * 0.9 + piece.h * 21) * 0.07;
          const hx = piece.x + 150;
          ctx.save();
          ctx.translate(hx, 102);
          ctx.rotate(sway);
          ctx.strokeStyle = 'rgba(40, 24, 10, 0.8)';
          ctx.lineWidth = 2.4;
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 26); ctx.stroke();
          if (piece.h < 0.51) {
            ctx.drawImage(sprites.lantern.canvas, -15, 24, 30, 48);
            const glow = ctx.createRadialGradient(0, 50, 3, 0, 50, 62);
            glow.addColorStop(0, 'rgba(255, 205, 110, 0.4)');
            glow.addColorStop(1, 'rgba(255, 205, 110, 0)');
            ctx.fillStyle = glow;
            ctx.fillRect(-62, -12, 124, 124);
          } else {
            ctx.drawImage(sprites.pan.canvas, -20, 24, 40, 58);
          }
          ctx.restore();
        } else {
          ctx.drawImage(sprites.hayBale.canvas, piece.x + 60, GROUND_Y - 66, 96, 68);
          ctx.drawImage(sprites.hayBale.canvas, piece.x + 108, GROUND_Y - 66, 96, 68);
          ctx.drawImage(sprites.hayBale.canvas, piece.x + 84, GROUND_Y - 122, 88, 62);
        }
      }
      return;
    }
    if (theme.backdrop === 'kitchen') {
      // Hanging pans on a rail, swaying almost imperceptibly.
      ctx.fillStyle = '#8a6a44';
      ctx.fillRect(0, 300, W, 7);
      for (const seg of segments(S * 0.38, 300, 67)) {
        if (seg.h > 0.3) {
          const sway = Math.sin(time * 0.8 + seg.h * 17) * 0.045;
          ctx.save();
          ctx.translate(seg.x + 210, 307);
          ctx.rotate(sway);
          ctx.strokeStyle = 'rgba(90, 70, 45, 0.8)';
          ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 16); ctx.stroke();
          ctx.drawImage(sprites.pan.canvas, -19, 14, 38, 55);
          ctx.restore();
        }
      }
      // The counter run: cabinets with a pale worktop, doors and knobs.
      for (const piece of pieces) {
        const x = piece.x;
        const cab = ctx.createLinearGradient(0, 428, 0, GROUND_Y);
        cab.addColorStop(0, '#b39b72');
        cab.addColorStop(1, '#8f764f');
        ctx.fillStyle = cab;
        ctx.fillRect(x, 428, 302, GROUND_Y - 428);
        ctx.fillStyle = '#e6dbc2';
        ctx.fillRect(x, 420, 302, 12);
        ctx.fillStyle = 'rgba(70, 52, 30, 0.55)';
        ctx.fillRect(x + 98, 440, 3, 148);
        ctx.fillRect(x + 200, 440, 3, 148);
        ctx.fillStyle = '#6e5638';
        for (const kx of [44, 146, 248]) ellipse(ctx, x + kx, 512, 4.4, 4.4);
        if (piece.pot) {
          // A stock pot on the counter — one of the steam sources.
          const pot = ctx.createLinearGradient(0, 356, 0, 420);
          pot.addColorStop(0, '#9aa2ac');
          pot.addColorStop(1, '#62686f');
          ctx.fillStyle = pot;
          roundRectPath(ctx, x + 66, 360, 62, 60, 7);
          ctx.fill();
          ctx.fillStyle = '#454a50';
          ctx.fillRect(x + 60, 352, 74, 11);
          ctx.fillStyle = '#2f3338';
          ellipse(ctx, x + 97, 352, 6, 4);
        } else if (piece.h > 0.72) {
          // A chopping board with a pumpkin waiting its turn.
          ctx.fillStyle = '#c9a86a';
          ctx.fillRect(x + 180, 408, 84, 12);
          ctx.fillStyle = '#e07a2e';
          ellipse(ctx, x + 222, 396, 24, 15);
          ctx.strokeStyle = '#7a9a4a';
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(x + 222, 382); ctx.quadraticCurveTo(x + 228, 374, x + 234, 376); ctx.stroke();
        }
      }
      return;
    }
    // Woods mid layer: big trees with a breath of sway, bushes between.
    for (const piece of pieces) {
      const sway = Math.sin(time * 0.7 + piece.h * 25) * 0.008;
      const spr = piece.type === 'pine' ? sprites.treePine : piece.type === 'bush' ? sprites.bush : (piece.h < 0.4 ? sprites.treeRound : sprites.treeAutumn);
      ctx.save();
      ctx.translate(piece.x + spr.w * piece.scale / 2, GROUND_Y - 20);
      ctx.rotate(sway);
      ctx.drawImage(spr.canvas, -spr.w * piece.scale / 2, -spr.h * piece.scale, spr.w * piece.scale, spr.h * piece.scale);
      ctx.restore();
      if (piece.type !== 'bush' && piece.h > 0.62) {
        // A squirrel sits out the chase on a low branch, tail flicking.
        ctx.save();
        ctx.translate(piece.x + 118 * piece.scale, GROUND_Y - 148 * piece.scale);
        ctx.rotate(Math.sin(time * 2.6 + piece.h * 9) * 0.06);
        ctx.drawImage(sprites.squirrel.canvas, 0, 0, 46, 36);
        ctx.restore();
      }
    }
  }

  /** Light shafts for the interiors, with the barn's dust motes in them. */
  function drawShafts(ctx, state) {
    const theme = themeAt(state);
    const S = scrollPx(state);
    const time = state.time;
    if (theme.backdrop === 'barn') {
      for (const seg of segments(S * 0.12, 690, 43)) {
        const wx = seg.x + 84;
        const grad = ctx.createLinearGradient(wx, 100, wx - 130, GROUND_Y);
        grad.addColorStop(0, 'rgba(255, 216, 150, 0.16)');
        grad.addColorStop(1, 'rgba(255, 216, 150, 0.02)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(wx + 4, 104);
        ctx.lineTo(wx + 56, 104);
        ctx.lineTo(wx - 60, GROUND_Y);
        ctx.lineTo(wx - 190, GROUND_Y);
        ctx.closePath();
        ctx.fill();
      }
      // Dust motes drift inside the light, slow as the air itself.
      for (const mote of motes) {
        const mx = mote.x + Math.sin(time * 0.24 + mote.ph) * 16;
        const my = mote.y + Math.cos(time * 0.17 + mote.ph * 1.7) * 11;
        ctx.fillStyle = `rgba(255, 226, 170, ${0.1 + 0.1 * Math.sin(time * 0.6 + mote.ph)})`;
        ellipse(ctx, mx, my, mote.s * 1.7, mote.s * 1.7);
      }
      return;
    }
    if (theme.backdrop === 'kitchen') {
      for (const seg of segments(S * 0.12, 760, 59)) {
        const wx = seg.x + 120;
        const grad = ctx.createLinearGradient(wx, 190, wx - 60, GROUND_Y);
        grad.addColorStop(0, 'rgba(255, 246, 210, 0.13)');
        grad.addColorStop(1, 'rgba(255, 246, 210, 0.01)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(wx + 6, 194);
        ctx.lineTo(wx + 112, 194);
        ctx.lineTo(wx + 40, GROUND_Y);
        ctx.lineTo(wx - 110, GROUND_Y);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  function drawGroundBase(ctx, state) {
    const theme = themeAt(state);
    const S = scrollPx(state);
    const strip = theme.floor === 'planks' ? sprites.floorPlanks
      : theme.floor === 'tiles' ? sprites.floorTiles
        : theme.floor === 'forest' ? sprites.floorForest : sprites.floorDirt;
    ctx.save();
    ctx.translate(-(S % 512), GROUND_Y);
    ctx.fillStyle = ctx.createPattern(strip.canvas, 'repeat');
    ctx.fillRect(0, 0, W + 512, VIEW.height - GROUND_Y);
    ctx.restore();
    // A lit edge where the floor meets the world, then a soft shadow line.
    ctx.fillStyle = theme.groundTop;
    ctx.globalAlpha = theme.floor === 'dirt' || theme.floor === 'forest' ? 0.85 : 0.4;
    ctx.fillRect(0, GROUND_Y, W, 5);
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(40, 22, 8, 0.18)';
    ctx.fillRect(0, GROUND_Y + 5, W, 4);
  }

  /** Tufts, flowers and stones along the ground line. Tufts sway with
   * the wind and bend away as the turkey brushes past. */
  function drawGroundLife(ctx, state) {
    const theme = themeAt(state);
    const S = scrollPx(state);
    const time = state.time;
    const player = state.player;
    const interior = theme.backdrop === 'barn' || theme.backdrop === 'kitchen';
    for (const seg of segments(S, 92, 7)) {
      if (seg.h < 0.3) continue;
      if (interior && seg.h <= 0.86) continue; // no grass indoors — stones only
      const sx = seg.x + 14;
      const spr = seg.h > 0.86 ? sprites.stones : seg.h > 0.62 && !interior ? sprites.tuftB : seg.h > 0.45 ? sprites.tuftA : sprites.tuftC;
      const baseY = GROUND_Y + 8 + (seg.h % 0.12) * 60;
      let bend = Math.sin(time * 1.9 + seg.i * 1.3) * 0.05;
      const near = Math.abs(sx - (player.x + 34));
      if (near < 92 && player.onGround && !state.caught) bend += (1 - near / 92) * 0.5;
      ctx.save();
      ctx.translate(sx, baseY);
      ctx.rotate(bend);
      ctx.drawImage(spr.canvas, -spr.w / 2, -spr.h + 4, spr.w, spr.h);
      ctx.restore();
    }
    // Chickens by the start fence (farmyard only, ground plane).
    if (theme.backdrop === 'sky') {
      for (const chicken of chickens) {
        const sx = chicken.home + chicken.off - S;
        if (sx < -80 || sx > W + 80) continue;
        const pecking = Math.sin(chicken.peck * 2.4) > 0.25;
        const spr = pecking && chicken.hop <= 0 ? sprites.chickenDown : sprites.chickenUp;
        const hopY = chicken.hop > 0 ? Math.sin(Math.min(1, chicken.hop) * Math.PI) * -22 : 0;
        ctx.save();
        ctx.translate(sx, GROUND_Y + 4 + hopY);
        if (chicken.dir < 0) ctx.scale(-1, 1);
        ctx.drawImage(spr.canvas, -28, -46, 56, 46);
        ctx.restore();
      }
    }
    // Butterflies working the flower line.
    if (theme.backdrop === 'sky' || theme.backdrop === 'woods') {
      for (const fly of butterflies) {
        const cx = fly.anchor - S + Math.sin(time * 0.5 + fly.ph) * 60;
        if (cx < -40 || cx > W + 40) continue;
        const cy = GROUND_Y - 60 + Math.sin(time * 1.7 + fly.ph) * 26;
        const flap = Math.abs(Math.sin(time * 13 + fly.ph));
        ctx.fillStyle = fly.hue;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(Math.sin(time * 0.9 + fly.ph) * 0.3);
        ellipse(ctx, -4 - flap * 2, 0, 3 + flap * 3.4, 5.4);
        ellipse(ctx, 4 + flap * 2, 0, 3 + flap * 3.4, 5.4);
        ctx.restore();
      }
    }
  }

  /** The deer, standing in the far woods until the chase spooks it. */
  function drawDeer(ctx, state) {
    if (deer.mode === 'gone' || themeAt(state).backdrop !== 'woods') return;
    const sx = deerScreenX(state);
    if (sx < -220 || sx > W + 220) return;
    const bounce = deer.mode === 'flee' ? Math.abs(Math.sin(deer.bob)) * -16 : 0;
    ctx.globalAlpha = 0.9;
    ctx.drawImage(sprites.deer.canvas, sx, GROUND_Y - 128 + bounce, 150, 110);
    ctx.globalAlpha = 1;
  }

  /** Foreground air: chimney smoke, oven steam, run dust, falling
   * leaves, drifting pollen — the layer that makes the air itself move. */
  function drawAir(ctx, state) {
    const theme = themeAt(state);
    const time = state.time;
    for (const puff of smoke) {
      const t = puff.life / puff.max;
      const size = lerp(17, 56, t);
      ctx.globalAlpha = 0.58 * (1 - t) * Math.min(1, t * 6);
      ctx.drawImage(sprites.puffSmoke.canvas, puff.x - size / 2, puff.y - size / 2, size, size);
    }
    ctx.globalAlpha = 1;
    for (const puff of dust) {
      const t = puff.life / puff.max;
      const size = lerp(13, 30, t);
      ctx.globalAlpha = 0.65 * (1 - t);
      ctx.drawImage(sprites.puffDust.canvas, puff.x - size / 2, puff.y - size / 2, size, size);
    }
    ctx.globalAlpha = 1;
    for (const wisp of steam) {
      const t = wisp.life / wisp.max;
      const size = lerp(17, 44, t);
      ctx.globalAlpha = 0.68 * (1 - t) * Math.min(1, t * 5);
      ctx.drawImage(sprites.puffSteam.canvas, wisp.x - size / 2, wisp.y - size / 2, size, size);
    }
    ctx.globalAlpha = 1;
    if (theme.backdrop === 'woods' || theme.backdrop === 'sky') {
      // Golden pollen / fireflies drifting on the air.
      for (const speck of pollen) {
        const px = (speck.x + time * 9 * speck.s) % (W + 20) - 10;
        const py = speck.y + Math.sin(time * 0.8 + speck.ph) * 13;
        ctx.fillStyle = `rgba(255, 226, 130, ${0.25 + 0.3 * Math.abs(Math.sin(time * 1.3 + speck.ph))})`;
        ellipse(ctx, px, py, 2.2 * speck.s, 2.2 * speck.s);
      }
    }
    if (theme.backdrop === 'woods') {
      for (const leaf of leaves) {
        ctx.save();
        ctx.translate(leaf.x, leaf.y);
        ctx.rotate(leaf.rot);
        ctx.drawImage(sprites.leaf.canvas, -9, -7, 18, 14);
        ctx.restore();
      }
    }
    // Speed streaks when the turkey really pours it on.
    if ((state.speed > 1.16 || state.gravy > 0) && !state.caught && !state.escaped) {
      ctx.strokeStyle = 'rgba(255, 250, 235, 0.35)';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      for (let i = 0; i < 4; i += 1) {
        const y = state.player.y + 8 + i * 15 + Math.sin(time * 31 + i * 2.4) * 3;
        const len = 34 + (state.gravy > 0 ? 26 : 0);
        ctx.beginPath();
        ctx.moveTo(state.player.x - 16 - i * 9, y);
        ctx.lineTo(state.player.x - 16 - i * 9 - len, y);
        ctx.stroke();
      }
    }
  }

  return { update, drawBackdrop, drawSkyLife, drawFar, drawMid, drawShafts, drawGroundBase, drawGroundLife, drawDeer, drawAir, themeAt };
}
