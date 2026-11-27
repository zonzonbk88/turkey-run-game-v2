// Turkey Escape — the renderer: it asks the scenery for a living world,
// lays the game's items and particles over it, draws the two heroes,
// and finishes with the HUD and the screens. All art is procedural —
// pre-rendered sprites (art.js), layered scenery (scenery.js) and live
// character work (characters.js); there are no image assets.
import { ESCAPE_DISTANCE, GROUND_Y, STAGES, VIEW } from './config.js';
import { createSprites, ellipse, roundRectPath } from './art.js';
import { createScenery } from './scenery.js';
import { drawFarmer, drawTurkey } from './characters.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const INK = '#3a2415';
const CREAM = '#fff6e3';
const GOLD = '#ffd23e';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const sprites = createSprites();
  const scenery = createScenery(sprites);
  const scale = { x: 1, y: 1 };
  let flash = 0; // red flash frames after a hit
  let lastNow = performance.now();
  let vignette = null;
  // Turkey animation state the world does not keep: squash and stride.
  const anim = { squash: 0, runPhase: 0, wasGrounded: true, landT: 0 };
  let hudIn = 0; // 0..1 slide-in for the HUD when a run starts
  let lastScreen = SCREEN_TITLE;

  function fit() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.max(320, Math.round(rect.width * dpr));
    canvas.height = Math.max(240, Math.round(rect.height * dpr));
    scale.x = canvas.width / VIEW.width;
    scale.y = canvas.height / VIEW.height;
    vignette = null;
  }
  fit();
  window.addEventListener('resize', fit);

  function drawItem(state, item) {
    const time = state.time;
    const bobY = Math.sin(time * 2.6 + (item.bob || 0)) * 3;
    if (item.kind === 'corn') {
      ctx.save();
      ctx.translate(item.x + 17, item.y + 17 + bobY * 0.5);
      ctx.rotate(Math.sin(time * 2 + item.bob) * 0.14);
      ctx.drawImage(sprites.corn.canvas, -18, -19, 36, 38);
      ctx.restore();
      drawGlint(item.x + 17, item.y + 10 + bobY * 0.5, time + item.bob);
    } else if (item.kind === 'gravy') {
      ctx.save();
      ctx.translate(item.x + 20, item.y + 22 + bobY * 0.5);
      const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 34);
      glow.addColorStop(0, 'rgba(255, 210, 62, 0.4)');
      glow.addColorStop(1, 'rgba(255, 210, 62, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(-36, -36, 72, 72);
      ctx.drawImage(sprites.gravy.canvas, -22, -23, 44, 46);
      ctx.restore();
    } else if (item.kind === 'feather') {
      ctx.save();
      ctx.translate(item.x + 15, item.y + 15 + bobY);
      ctx.rotate(Math.sin(time * 3 + item.bob) * 0.45);
      ctx.drawImage(sprites.feather.canvas, -16, -17, 32, 34);
      ctx.restore();
    } else if (item.kind === 'fence') {
      // Weathered posts and rails, a red flag on top, and a soft shadow.
      ctx.fillStyle = 'rgba(40, 22, 8, 0.22)';
      ellipse(ctx, item.x + item.width / 2, GROUND_Y + 7, item.width * 0.62, 6);
      const wood = ctx.createLinearGradient(0, item.y, 0, item.y + item.height);
      wood.addColorStop(0, '#a5763e');
      wood.addColorStop(1, '#7c5527');
      ctx.fillStyle = wood;
      ctx.fillRect(item.x, item.y + 10, item.width, 10);
      ctx.fillRect(item.x, item.y + 40, item.width, 10);
      ctx.fillStyle = '#6b4218';
      ctx.fillRect(item.x + 3, item.y, 9, item.height);
      ctx.fillRect(item.x + item.width - 12, item.y, 9, item.height);
      ctx.fillStyle = 'rgba(255, 235, 200, 0.25)';
      ctx.fillRect(item.x + 3, item.y, 3, item.height);
      ctx.fillRect(item.x + item.width - 12, item.y, 3, item.height);
      const wave = Math.sin(time * 6 + item.x) * 2;
      ctx.fillStyle = '#c94f32';
      ctx.beginPath();
      ctx.moveTo(item.x + item.width / 2 - 2, item.y - 15);
      ctx.lineTo(item.x + item.width / 2 + 15, item.y - 9 + wave);
      ctx.lineTo(item.x + item.width / 2 - 2, item.y - 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#6b4218';
      ctx.fillRect(item.x + item.width / 2 - 3, item.y - 16, 3, 18);
    } else if (item.kind === 'oven') {
      const heat = 0.6 + Math.sin(time * 8 + item.heat) * 0.4;
      // A pool of firelight on the floor in front of the door.
      const pool = ctx.createRadialGradient(item.x + 60, GROUND_Y + 4, 6, item.x + 60, GROUND_Y + 4, 110);
      pool.addColorStop(0, `rgba(255, 122, 46, ${0.3 * heat})`);
      pool.addColorStop(1, 'rgba(255, 122, 46, 0)');
      ctx.fillStyle = pool;
      ctx.fillRect(item.x - 50, GROUND_Y - 26, 220, 60);
      ctx.drawImage(sprites.oven.canvas, item.x, item.y, item.width, item.height);
      // The fire itself, alive behind the door window.
      ctx.save();
      ctx.beginPath();
      roundRectPath(ctx, item.x + 26, item.y + 34, 68, 44, 8);
      ctx.clip();
      const fire = ctx.createRadialGradient(item.x + 60, item.y + 74, 4, item.x + 60, item.y + 66, 52);
      fire.addColorStop(0, 'rgba(255, 214, 90, 0.95)');
      fire.addColorStop(0.55, 'rgba(255, 122, 46, 0.85)');
      fire.addColorStop(1, 'rgba(160, 40, 10, 0.25)');
      ctx.fillStyle = fire;
      ctx.fillRect(item.x + 20, item.y + 28, 80, 56);
      ctx.fillStyle = 'rgba(255, 236, 170, 0.9)';
      for (let i = 0; i < 3; i += 1) {
        const fx = item.x + 42 + i * 17;
        const fh = 15 + Math.sin(time * 13 + item.heat + i * 2.2) * 6;
        ctx.beginPath();
        ctx.moveTo(fx - 6, item.y + 78);
        ctx.quadraticCurveTo(fx, item.y + 78 - fh, fx + 6, item.y + 78);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      ctx.fillStyle = '#e8e8e8';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('HOT! 450°', item.x + item.width / 2, item.y + 28 + 63);
    } else if (item.kind === 'knife') {
      ctx.save();
      ctx.translate(item.x + 32, item.y + 11);
      // A motion streak behind the blade.
      const streak = ctx.createLinearGradient(26, 0, 86, 0);
      streak.addColorStop(0, 'rgba(255, 255, 255, 0.4)');
      streak.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = streak;
      ctx.fillRect(24, -2.4, 62, 4.8);
      ctx.rotate(item.spin);
      const blade = ctx.createLinearGradient(0, -6, 0, 6);
      blade.addColorStop(0, '#eef2f6');
      blade.addColorStop(0.5, '#c3ccd4');
      blade.addColorStop(1, '#8f979f');
      ctx.fillStyle = blade;
      ctx.beginPath();
      ctx.moveTo(-16, -5.4);
      ctx.lineTo(14, -5.4);
      ctx.lineTo(31, 0);
      ctx.lineTo(14, 5.4);
      ctx.lineTo(-16, 5.4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.fillRect(-12, -3.4, 26, 2);
      const grip = ctx.createLinearGradient(0, -6, 0, 6);
      grip.addColorStop(0, '#7a4c20');
      grip.addColorStop(1, '#4e3010');
      ctx.fillStyle = grip;
      roundRectPath(ctx, -33, -6, 17, 12, 4);
      ctx.fill();
      ctx.restore();
    } else if (item.kind === 'haystack') {
      ctx.drawImage(sprites.haystack.canvas, item.x - 4, item.y - 4, 118, 98);
      // The label sits on the mound itself: the space above it is
      // where the corn that often spawns over a haystack floats, and
      // label + corn together read as one garbled blob.
      ctx.fillStyle = INK;
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('HIDE! ↓', item.x + item.width / 2, item.y + 40);
    }
  }

  /** A little four-point sparkle that breathes over the pickups. */
  function drawGlint(x, y, phase) {
    const s = 5 + Math.sin(phase * 4) * 1.8;
    ctx.fillStyle = 'rgba(255, 246, 200, 0.85)';
    ctx.beginPath();
    ctx.moveTo(x, y - s);
    ctx.quadraticCurveTo(x, y, x + s, y);
    ctx.quadraticCurveTo(x, y, x, y + s);
    ctx.quadraticCurveTo(x, y, x - s, y);
    ctx.quadraticCurveTo(x, y, x, y - s);
    ctx.fill();
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      const t = Math.max(0, p.life / p.max);
      if (p.kind === 'feather') {
        ctx.save();
        ctx.globalAlpha = t;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.spin * (1 - t) * 3);
        ctx.drawImage(sprites.feather.canvas, -8, -8.6, 16, 17);
        ctx.restore();
      } else if (p.kind === 'spark') {
        ctx.globalAlpha = t;
        ctx.fillStyle = p.colour;
        const s = p.size * (0.5 + t * 0.5);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - s);
        ctx.lineTo(p.x + s * 0.36, p.y - s * 0.36);
        ctx.lineTo(p.x + s, p.y);
        ctx.lineTo(p.x + s * 0.36, p.y + s * 0.36);
        ctx.lineTo(p.x, p.y + s);
        ctx.lineTo(p.x - s * 0.36, p.y + s * 0.36);
        ctx.lineTo(p.x - s, p.y);
        ctx.lineTo(p.x - s * 0.36, p.y - s * 0.36);
        ctx.closePath();
        ctx.fill();
      } else if (p.kind === 'dust') {
        ctx.globalAlpha = t * 0.7;
        const size = p.size * 3.4;
        ctx.drawImage(sprites.puffDust.canvas, p.x - size / 2, p.y - size / 2, size, size);
      } else {
        ctx.globalAlpha = t;
        ctx.fillStyle = p.colour;
        ellipse(ctx, p.x, p.y, p.size, p.size);
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawHud(state, best) {
    const progress = Math.min(1, state.distance / ESCAPE_DISTANCE);
    ctx.save();
    ctx.globalAlpha = Math.min(1, hudIn * 1.4);
    ctx.translate(0, (1 - hudIn) * -18);
    // Top bar: a warm translucent panel with a lit top edge.
    const panel = ctx.createLinearGradient(0, 14, 0, 78);
    panel.addColorStop(0, 'rgba(74, 44, 20, 0.88)');
    panel.addColorStop(1, 'rgba(48, 28, 13, 0.88)');
    ctx.fillStyle = panel;
    roundRectPath(ctx, 16, 14, 1248, 64, 14);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 226, 170, 0.35)';
    ctx.fillRect(30, 15.4, 1220, 2);
    ctx.fillStyle = CREAM;
    ctx.textAlign = 'left';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(`SCORE ${Math.floor(state.score)}`, 34, 44);
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(`BEST ${Math.max(best, Math.floor(state.score))}`, 34, 68);
    // Distance progress with a pip for every stage boundary.
    ctx.fillStyle = 'rgba(255, 246, 227, 0.25)';
    roundRectPath(ctx, 330, 30, 420, 16, 8);
    ctx.fill();
    if (progress > 0.004) {
      ctx.fillStyle = GOLD;
      roundRectPath(ctx, 330, 30, Math.max(16, 420 * progress), 16, 8);
      ctx.fill();
    }
    for (let i = 1; i < STAGES.length; i += 1) {
      const px = 330 + 420 * (STAGES[i].at / ESCAPE_DISTANCE);
      const passed = state.distance >= STAGES[i].at;
      ctx.fillStyle = passed ? '#7a4a00' : 'rgba(255, 246, 227, 0.65)';
      ctx.save();
      ctx.translate(px, 38);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-4.4, -4.4, 8.8, 8.8);
      ctx.restore();
    }
    ctx.fillStyle = CREAM;
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.floor(state.distance)} m / 1500 m — ${state.stage.name}`, 540, 66);
    // Turkey marker riding the progress bar.
    ctx.fillStyle = '#7a4a21';
    ellipse(ctx, 330 + 420 * progress, 38, 9.6, 7.6);
    ctx.fillStyle = '#d9382b';
    ellipse(ctx, 336 + 420 * progress, 41, 2.6, 3.6);
    // Lives as drumsticks.
    ctx.textAlign = 'right';
    for (let i = 0; i < 3; i += 1) {
      const x = 1180 - i * 44;
      const y = 46;
      ctx.fillStyle = i < state.lives ? '#e8b48a' : 'rgba(255,246,227,0.25)';
      ellipse(ctx, x, y, 13, 10);
      ctx.fillStyle = i < state.lives ? '#fff6e3' : 'rgba(255,246,227,0.25)';
      ellipse(ctx, x + 13, y - 6, 5, 5);
      ellipse(ctx, x + 13, y + 5, 5, 5);
    }
    ctx.fillStyle = CREAM;
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('LIVES', 1240, 68);
    // Gravy timer as a draining golden pill.
    if (state.gravy > 0) {
      ctx.fillStyle = 'rgba(255, 246, 227, 0.25)';
      roundRectPath(ctx, 786, 32, 104, 13, 6.5);
      ctx.fill();
      ctx.fillStyle = GOLD;
      roundRectPath(ctx, 786, 32, Math.max(13, 104 * (state.gravy / 5)), 13, 6.5);
      ctx.fill();
      ctx.fillStyle = CREAM;
      ctx.textAlign = 'left';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText('GRAVY', 786, 62);
    }
    ctx.restore();
    // Farmer proximity warning.
    const gap = state.player.x - state.farmer.x;
    if (gap < 200 && !state.player.hidden) {
      ctx.fillStyle = gap < 130 ? '#ff5a3c' : '#ffb03a';
      ctx.textAlign = 'center';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText(gap < 130 ? 'HE IS RIGHT BEHIND YOU!' : 'THE FARMER IS CLOSING IN!', 640, 112);
    }
    // Toast message.
    if (state.messageTime > 0 && state.message) {
      ctx.font = 'bold 17px sans-serif';
      const w = ctx.measureText(state.message).width + 36;
      ctx.fillStyle = 'rgba(58, 36, 21, 0.85)';
      roundRectPath(ctx, 640 - w / 2, 128, w, 36, 12);
      ctx.fill();
      ctx.fillStyle = CREAM;
      ctx.textAlign = 'center';
      ctx.fillText(state.message, 640, 152);
    }
    // Bottom hint bar.
    ctx.fillStyle = 'rgba(58, 36, 21, 0.7)';
    roundRectPath(ctx, 16, 676, 560, 28, 10);
    ctx.fill();
    ctx.fillStyle = CREAM;
    ctx.font = '15px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('← → run   ↑ / SPACE jump   ↓ hide in hay   P pause   M mute', 30, 695);
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(46, 26, 10, 0.33)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    // Title with a dark underlay so it sits like carved wood signage.
    ctx.font = 'bold 86px sans-serif';
    ctx.fillStyle = 'rgba(58, 32, 12, 0.85)';
    ctx.fillText('TURKEY ESCAPE', 643, 195);
    ctx.fillStyle = '#fff6e3';
    ctx.fillText('TURKEY ESCAPE', 640, 190);
    ctx.fillStyle = GOLD;
    ctx.fillRect(430, 208, 420, 5);
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('Don\'t become Thanksgiving dinner!', 640, 252);
    ctx.fillStyle = '#fff6e3';
    ctx.font = '21px sans-serif';
    ctx.fillText('Outrun Farmer Gus from the farmyard, through the barn,', 640, 306);
    ctx.fillText('past the kitchen ovens — and reach the Freedom Woods.', 640, 336);
    // The instructions card.
    ctx.save();
    ctx.shadowColor = 'rgba(30, 16, 4, 0.5)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 5;
    ctx.fillStyle = 'rgba(255, 246, 227, 0.94)';
    roundRectPath(ctx, 340, 362, 600, 118, 16);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = INK;
    ctx.font = 'bold 19px sans-serif';
    ctx.fillText('← →  run     ↑ / SPACE  jump     ↓  hide in hay', 640, 394);
    ctx.fillText('Grab corn for points — gravy makes you unstoppable', 640, 422);
    ctx.fillText('Dodge the ovens and the flying carving knives!', 640, 450);
    const pulse = 0.82 + Math.sin(state.time * 3.4) * 0.18;
    ctx.fillStyle = `rgba(255, 210, 62, ${pulse})`;
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('Press SPACE or CLICK to start', 640, 542);
    if (best > 0) {
      ctx.fillStyle = CREAM;
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText(`Best score: ${best}`, 640, 580);
    }
    ctx.fillStyle = 'rgba(255,246,227,0.78)';
    ctx.font = '15px sans-serif';
    ctx.fillText('A completely original game — art, music and sounds made for this bounty.', 640, 622);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(46, 26, 10, 0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = CREAM;
    ctx.textAlign = 'center';
    ctx.font = 'bold 56px sans-serif';
    ctx.fillText('PAUSED', 640, 340);
    ctx.font = '22px sans-serif';
    ctx.fillText('Press P or SPACE to keep running', 640, 390);
  }

  function drawOver(state, best) {
    const escaped = state.escaped;
    ctx.fillStyle = escaped ? 'rgba(38, 74, 32, 0.5)' : 'rgba(84, 18, 8, 0.5)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    // A card behind the results so the numbers read over any stage.
    ctx.save();
    ctx.shadowColor = 'rgba(20, 10, 2, 0.45)';
    ctx.shadowBlur = 20;
    ctx.shadowOffsetY = 5;
    ctx.fillStyle = 'rgba(46, 27, 12, 0.72)';
    roundRectPath(ctx, 240, 128, 800, 388, 20);
    ctx.fill();
    ctx.restore();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff6e3';
    ctx.font = 'bold 72px sans-serif';
    ctx.fillText(escaped ? 'YOU ESCAPED!' : 'CAUGHT!', 640, 216);
    ctx.font = 'bold 27px sans-serif';
    ctx.fillStyle = GOLD;
    ctx.fillText(
      escaped
        ? 'The turkey made it to the Freedom Woods. No dinner today!'
        : 'Farmer Gus got you… but every turkey gets another run.',
      640, 264,
    );
    ctx.fillStyle = CREAM;
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(`Score ${Math.floor(state.score)}   •   Distance ${Math.floor(state.distance)} m   •   Best ${Math.max(best, Math.floor(state.score))}`, 640, 330);
    ctx.font = '21px sans-serif';
    ctx.fillText(`Corn streak best: ${state.bestCombo}   •   Reached: ${state.stage.name}`, 640, 366);
    const pulse = 0.82 + Math.sin(state.time * 3.4) * 0.18;
    ctx.fillStyle = `rgba(255, 210, 62, ${pulse})`;
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('Press SPACE or CLICK to run again', 640, 446);
    ctx.fillStyle = 'rgba(255,246,227,0.85)';
    ctx.font = '16px sans-serif';
    ctx.fillText(escaped ? 'Thanksgiving is saved. Gobble gobble!' : 'Tip: hide in a haystack when he gets close, and save gravy for the kitchen.', 640, 486);
  }

  function drawVignette() {
    if (!vignette) {
      vignette = document.createElement('canvas');
      vignette.width = VIEW.width;
      vignette.height = VIEW.height;
      const vctx = vignette.getContext('2d');
      const grad = vctx.createRadialGradient(640, 350, 380, 640, 380, 860);
      grad.addColorStop(0, 'rgba(30, 16, 4, 0)');
      grad.addColorStop(1, 'rgba(30, 16, 4, 0.26)');
      vctx.fillStyle = grad;
      vctx.fillRect(0, 0, VIEW.width, VIEW.height);
    }
    ctx.drawImage(vignette, 0, 0, VIEW.width, VIEW.height);
  }

  function draw(state, screen, best) {
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.0005, (now - lastNow) / 1000));
    lastNow = now;
    ctx.setTransform(scale.x, 0, 0, scale.y, 0, 0);

    // Squash and stretch: stretch while rising, squash on the landing,
    // both easing back to rest; the stride phase follows the pace.
    const p = state.player;
    if (!anim.wasGrounded && p.onGround) anim.landT = 0.13;
    anim.wasGrounded = p.onGround;
    if (anim.landT > 0) anim.landT -= dt;
    if (!p.onGround) anim.squash += ((p.vy < 0 ? -0.55 : 0.3) - anim.squash) * Math.min(1, dt * 14);
    else if (anim.landT > 0) anim.squash += (0.75 - anim.squash) * Math.min(1, dt * 30);
    else anim.squash += (0 - anim.squash) * Math.min(1, dt * 12);
    if (p.onGround && screen === SCREEN_PLAY) anim.runPhase += dt * 15 * (0.6 + state.speed * 0.55);
    else if (p.onGround) anim.runPhase += dt * 9;

    hudIn = screen === SCREEN_PLAY || screen === SCREEN_PAUSED
      ? Math.min(1, hudIn + dt * 2.6)
      : 0;
    if (screen !== lastScreen && screen === SCREEN_PLAY) hudIn = Math.max(hudIn, 0.25);
    lastScreen = screen;

    scenery.update(state, dt);
    scenery.drawBackdrop(ctx, state);
    scenery.drawSkyLife(ctx, state);
    scenery.drawFar(ctx, state);
    scenery.drawDeer(ctx, state);
    scenery.drawMid(ctx, state);
    scenery.drawShafts(ctx, state);
    scenery.drawGroundBase(ctx, state);
    scenery.drawGroundLife(ctx, state);
    for (const item of state.items) {
      if (item.active) drawItem(state, item);
    }
    drawParticles(state);
    drawFarmer(ctx, state);
    drawTurkey(ctx, state, anim, screen === SCREEN_PLAY);
    scenery.drawAir(ctx, state);
    drawVignette();
    if (flash > 0) {
      ctx.fillStyle = `rgba(220, 40, 20, ${flash * 0.1})`;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      flash -= 1;
    }
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(state, best);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    if (screen === SCREEN_PAUSED) drawPaused();
    if (screen === SCREEN_OVER) drawOver(state, best);
  }

  /**
   * Advance only the ambient life (smoke, steam, leaves, birds, the
   * chickens' wandering) by a few seconds of fixed steps. Screenshot
   * staging uses it so a staged frame shows the world already lived-in
   * — chimneys mid-curl, steam mid-rise — instead of its first instant.
   */
  function warmUp(state, seconds) {
    const step = 1 / 30;
    for (let t = 0; t < seconds; t += step) scenery.update(state, step);
  }

  return {
    draw,
    warmUp,
    hitFlash() {
      flash = 5;
    },
  };
}
