// Turkey Escape — the two heroes, drawn live every frame because they
// move too much to pre-render: the turkey runs with a flapping wing, a
// fanned tail and squash-and-stretch on every jump and landing; Farmer
// Gus strides after it in plaid and overalls, pitchfork bobbing, and
// stops to scratch his head and search when the turkey hides. Both are
// painted with gradients and layered shapes — no flat fills.
import { GROUND_Y } from './config.js';
import { ellipse } from './art.js';

function limb(ctx, x1, y1, x2, y2, x3, y3, width, colour) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.stroke();
}

/** Soft contact shadow: wider and fainter the higher the body flies. */
function shadow(ctx, cx, groundY, airHeight, baseRx) {
  const t = Math.min(1, airHeight / 260);
  ctx.fillStyle = `rgba(40, 22, 8, ${0.3 - t * 0.17})`;
  ellipse(ctx, cx, groundY + 7, baseRx * (1 - t * 0.35), 7 * (1 - t * 0.3));
}

/**
 * Draw the turkey. `anim` carries the renderer's squash state:
 * { squash: -1..1 (negative = stretched), runPhase: radians }.
 */
export function drawTurkey(ctx, state, anim, running) {
  const p = state.player;
  const time = state.time;
  const gravy = state.gravy > 0;
  const blink = state.invulnerable > 0 && Math.floor(time * 12) % 2 === 0;
  const airHeight = Math.max(0, GROUND_Y - (p.y + p.height));
  shadow(ctx, p.x + 37, GROUND_Y, airHeight, 40);
  if (p.hidden) {
    // Crouched in the hay: just tail tips and one wary eye above the straw.
    ctx.save();
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = '#8a5a2b';
    for (let i = -2; i <= 2; i += 1) {
      ctx.save();
      ctx.translate(p.x + 16, p.y + 40);
      ctx.rotate(i * 0.3 - 0.6);
      ellipse(ctx, -13, 0, 20, 7);
      ctx.restore();
    }
    ctx.fillStyle = '#7a4a21';
    ellipse(ctx, p.x + 58, p.y + 26, 11, 10);
    ctx.fillStyle = '#fff';
    ellipse(ctx, p.x + 62, p.y + 23, 4.2, 4.2);
    ctx.fillStyle = '#2a1a0e';
    ellipse(ctx, p.x + 63, p.y + 23, 2.1, 2.1);
    ctx.restore();
    return;
  }

  ctx.save();
  if (blink) ctx.globalAlpha = 0.45;
  ctx.translate(p.x + 37, p.y + p.height);
  const squash = anim.squash;
  ctx.scale(1 - squash * 0.16, 1 + squash * 0.16);
  if (gravy) {
    const glow = ctx.createRadialGradient(0, -30, 6, 0, -30, 74);
    glow.addColorStop(0, 'rgba(255, 210, 62, 0.5)');
    glow.addColorStop(1, 'rgba(255, 210, 62, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-78, -108, 156, 116);
  }
  const phase = anim.runPhase;
  const grounded = p.onGround;

  // Tail fan: seven graded feathers, fluttering with the run.
  for (let i = -3; i <= 3; i += 1) {
    const angle = i * 0.24 - 0.62 + Math.sin(phase * 0.5 + i) * 0.03;
    ctx.save();
    ctx.translate(-24, -26);
    ctx.rotate(angle);
    const grad = ctx.createLinearGradient(0, 0, -46, 0);
    grad.addColorStop(0, '#6e4520');
    grad.addColorStop(0.75, '#96622c');
    grad.addColorStop(0.92, '#d9b878');
    grad.addColorStop(1, '#8a5a2b');
    ctx.fillStyle = grad;
    ellipse(ctx, -24, 0, 25, 8.4);
    ctx.restore();
  }

  // Legs: two-segment run cycle; tucked and trailing in the air.
  const legSwing = grounded ? Math.sin(phase) * 13 : 6;
  const legSwing2 = grounded ? Math.sin(phase + Math.PI) * 13 : -4;
  const kneeLift = grounded ? Math.max(0, Math.sin(phase)) * 7 : 2;
  const kneeLift2 = grounded ? Math.max(0, Math.sin(phase + Math.PI)) * 7 : 5;
  limb(ctx, -4, -14, -4 + legSwing * 0.5, -7 + -kneeLift * 0.2, -4 + legSwing, -1, 5.4, '#d97c26');
  limb(ctx, 10, -14, 10 + legSwing2 * 0.5, -7, 10 + legSwing2, -1, 5.4, '#e8862e');
  // Feet.
  ctx.fillStyle = '#d97c26';
  ellipse(ctx, -4 + legSwing + 3, 0, 5.4, 2.4);
  ellipse(ctx, 10 + legSwing2 + 3, 0, 5.4, 2.4);

  // Body: a big shaded oval with a pale breast and scalloped feather rows.
  const bodyGrad = ctx.createRadialGradient(2, -44, 8, 0, -30, 46);
  bodyGrad.addColorStop(0, '#b57e3a');
  bodyGrad.addColorStop(0.6, '#8a5a26');
  bodyGrad.addColorStop(1, '#65401c');
  ctx.fillStyle = bodyGrad;
  ellipse(ctx, 0, -30, 35, 27);
  ctx.fillStyle = 'rgba(226, 190, 130, 0.5)';
  ellipse(ctx, 16, -26, 17, 15);
  ctx.strokeStyle = 'rgba(70, 44, 18, 0.28)';
  ctx.lineWidth = 1.6;
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      ctx.beginPath();
      ctx.arc(-16 + col * 11 + (row % 2) * 5, -42 + row * 9, 6.4, 0.25, Math.PI - 0.25);
      ctx.stroke();
    }
  }

  // Wing: layered, flapping hard while running, spread on a jump.
  const flap = grounded ? Math.sin(phase) * 0.38 : -0.5 + Math.sin(time * 22) * 0.14;
  ctx.save();
  ctx.translate(-2, -36);
  ctx.rotate(flap);
  const wingGrad = ctx.createLinearGradient(0, -12, 0, 14);
  wingGrad.addColorStop(0, '#7a4c20');
  wingGrad.addColorStop(1, '#54340f');
  ctx.fillStyle = wingGrad;
  ellipse(ctx, -2, 0, 21, 12);
  ctx.fillStyle = 'rgba(214, 178, 110, 0.4)';
  ellipse(ctx, -4, -3, 13, 6.4);
  ctx.restore();

  // Neck and head, stretched forward with the effort of running.
  const neckBob = grounded ? Math.sin(phase * 2) * 1.6 : 0;
  ctx.strokeStyle = '#8a5a26';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(22, -42);
  ctx.quadraticCurveTo(32, -56 + neckBob, 38, -60 + neckBob);
  ctx.stroke();
  const hx = 42;
  const hy = -62 + neckBob;
  const headGrad = ctx.createRadialGradient(hx - 3, hy - 4, 3, hx, hy, 15);
  headGrad.addColorStop(0, '#a06c30');
  headGrad.addColorStop(1, '#744a20');
  ctx.fillStyle = headGrad;
  ellipse(ctx, hx, hy, 13.4, 12.4);
  // Snood and wattle, swaying red.
  const sway = Math.sin(phase * 1.4) * 2.2;
  ctx.fillStyle = '#d9382b';
  ellipse(ctx, hx + 9, hy + 3, 3.4, 6.4);
  ctx.save();
  ctx.translate(hx + 5, hy + 6);
  ctx.rotate(sway * 0.06);
  ellipse(ctx, 0, 6, 4.2, 7.6);
  ctx.restore();
  // Beak.
  ctx.fillStyle = '#f2a541';
  ctx.beginPath();
  ctx.moveTo(hx + 10, hy - 3);
  ctx.lineTo(hx + 25, hy + 1.4);
  ctx.lineTo(hx + 10, hy + 5.4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d97c26';
  ctx.beginPath();
  ctx.moveTo(hx + 10, hy + 3.4);
  ctx.lineTo(hx + 21, hy + 4.4);
  ctx.lineTo(hx + 10, hy + 5.6);
  ctx.closePath();
  ctx.fill();
  // The worried eye, fixed on the farmer behind.
  ctx.fillStyle = '#ffffff';
  ellipse(ctx, hx + 4, hy - 4, 5, 5);
  ctx.fillStyle = '#2a1a0e';
  ellipse(ctx, hx + 2.6, hy - 4, 2.5, 2.5);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ellipse(ctx, hx + 3.6, hy - 5.2, 1.1, 1.1);
  ctx.strokeStyle = '#4a2c10';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(hx - 1, hy - 10.4);
  ctx.lineTo(hx + 8, hy - 8.6);
  ctx.stroke();
  ctx.restore();

  if (gravy) {
    ctx.fillStyle = '#7a4a00';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GRAVY POWER!', p.x + 37, p.y - 16);
  }
}

/** Farmer Gus: 84×128, feet on the ground line, malice in his eyes. */
export function drawFarmer(ctx, state) {
  const f = state.farmer;
  const time = state.time;
  const searching = f.searching > 0;
  const bob = searching ? 0 : Math.abs(Math.sin(time * 10)) * 5;
  const x = f.x;
  const top = f.y - bob;
  shadow(ctx, x + 42, GROUND_Y, 0, 44);
  ctx.save();
  ctx.translate(x, top);

  // Legs in overalls, mid-stride, with heavy boots.
  const stride = searching ? 0 : Math.sin(time * 10) * 13;
  limb(ctx, 30, 86, 30 + stride * 0.5, 106, 30 + stride, 124, 10, '#33507a');
  limb(ctx, 54, 86, 54 - stride * 0.5, 106, 54 - stride, 124, 10, '#3d5a80');
  ctx.fillStyle = '#4a3220';
  ellipse(ctx, 33 + stride, 126, 10, 4.6);
  ellipse(ctx, 57 - stride, 126, 10, 4.6);

  // Rear arm pumping, pitchfork in hand.
  const pump = searching ? 0 : Math.sin(time * 10) * 8;
  limb(ctx, 20, 30, 8, 52, 14 + pump * 0.3, 74, 8.6, '#b8412f');
  ctx.save();
  ctx.translate(12, 66 + pump * 0.3);
  ctx.rotate(0.1 + Math.sin(time * 10) * 0.03);
  ctx.strokeStyle = '#8a6b45';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(0, 44); ctx.lineTo(-4, -52); ctx.stroke();
  ctx.strokeStyle = '#c9ced6';
  ctx.lineWidth = 3.2;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(-4 + i * 7, -50);
    ctx.lineTo(-4 + i * 7, -70);
    ctx.stroke();
  }
  ctx.restore();

  // Torso: plaid shirt under overalls, straps and brass buttons.
  ctx.fillStyle = '#c94f32';
  roundRectLocal(ctx, 13, 16, 58, 40, 9);
  ctx.strokeStyle = 'rgba(120, 30, 18, 0.4)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath(); ctx.moveTo(15, 26 + i * 10); ctx.lineTo(69, 26 + i * 10); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(26 + i * 14, 17); ctx.lineTo(26 + i * 14, 55); ctx.stroke();
  }
  const denim = ctx.createLinearGradient(0, 40, 0, 100);
  denim.addColorStop(0, '#46648c');
  denim.addColorStop(1, '#2f4a6e');
  ctx.fillStyle = denim;
  roundRectLocal(ctx, 17, 42, 50, 56, 8);
  ctx.fillRect(21, 16, 9, 30);
  ctx.fillRect(54, 16, 9, 30);
  ctx.fillStyle = '#e8c832';
  ellipse(ctx, 25.5, 46, 3.2, 3.2);
  ellipse(ctx, 58.5, 46, 3.2, 3.2);
  ctx.strokeStyle = 'rgba(20, 34, 54, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(42, 60); ctx.lineTo(42, 96); ctx.stroke();

  // Front arm: reaching for the turkey — or shading his eyes to search.
  if (searching) {
    limb(ctx, 64, 30, 76, 16, 62, 2, 8.6, '#c94f32');
    ctx.fillStyle = '#e8b48a';
    ellipse(ctx, 60, 1, 7.4, 5.4);
  } else {
    const reach = Math.sin(time * 10 + 1) * 5;
    limb(ctx, 64, 30, 78, 44, 86 + reach, 58, 8.6, '#c94f32');
    ctx.fillStyle = '#e8b48a';
    ellipse(ctx, 88 + reach, 60, 7.6, 6);
  }

  // Head: sun-browned skin, a great white beard, and fury.
  const headGrad = ctx.createRadialGradient(38, 4, 4, 42, 10, 19);
  headGrad.addColorStop(0, '#f2c49c');
  headGrad.addColorStop(1, '#dd9f6e');
  ctx.fillStyle = headGrad;
  ellipse(ctx, 42, 10, 17.4, 16.4);
  ctx.fillStyle = '#e8e2d4';
  ellipse(ctx, 42, 21, 13.4, 8.6);
  ellipse(ctx, 33, 17, 6.4, 6);
  ellipse(ctx, 51, 17, 6.4, 6);
  ctx.fillStyle = '#e0a878';
  ellipse(ctx, 44, 12, 4, 5.4);
  // Eyes locked on the turkey; brows down.
  ctx.fillStyle = '#2a1a0e';
  if (searching) {
    const look = Math.sin(time * 2.2) * 2.4;
    ellipse(ctx, 36 + look, 8, 2.5, 2.5);
    ellipse(ctx, 49 + look, 8, 2.5, 2.5);
  } else {
    ellipse(ctx, 37, 8, 2.5, 2.5);
    ellipse(ctx, 50, 8, 2.5, 2.5);
  }
  ctx.fillRect(31, 1.6, 9, 3.2);
  ctx.fillRect(45, 1.6, 9, 3.2);
  // Straw hat with a sweat band, tilted by the chase.
  ctx.save();
  ctx.translate(42, -5);
  ctx.rotate(searching ? 0.04 : Math.sin(time * 10) * 0.03 - 0.03);
  ctx.fillStyle = '#e8c832';
  ellipse(ctx, 0, 0, 27, 7.4);
  ctx.fillStyle = '#d9ae2e';
  roundRectLocal(ctx, -14, -17, 28, 17, 6);
  ctx.fillStyle = '#b8412f';
  ctx.fillRect(-14, -6, 28, 5);
  ctx.restore();
  ctx.restore();

  if (searching) {
    ctx.fillStyle = '#3a2415';
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('?', x + 42, top - 34);
  }
}

function roundRectLocal(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  ctx.fill();
}
