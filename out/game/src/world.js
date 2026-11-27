// Turkey Escape — the world: one turkey, one farmer, and everything
// between them and Thanksgiving dinner. Fixed 1/60 s steps; the turkey
// stays near x=300 while the farm scrolls past. The farmer gains when the
// turkey slows or stumbles and loses ground when it sprints, hides, or
// grabs gravy. Three lives; a hit costs one and knocks the turkey forward.
//
// Particles carry a `kind` ('dot', 'dust', 'spark', 'feather') that is
// pure presentation: the renderer draws each kind its own way, the world
// only decides where bursts happen and how many pieces fly.
import { ESCAPE_DISTANCE, FARMER, GROUND_Y, HAZARDS, LIVES, PICKUPS, STAGES, TURKEY } from './config.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_ESCAPED = 4;
export const EVENT_PICKUP = 8;
export const EVENT_SPOTTED = 16;
export const KIND_KNIFE = 'knife';
export const KIND_OVEN = 'oven';
export const KIND_FENCE = 'fence';
export const KIND_CORN = 'corn';
export const KIND_GRAVY = 'gravy';
export const KIND_FEATHER = 'feather';
export const KIND_HAYSTACK = 'haystack';

function stageAt(distance) {
  let stage = STAGES[0];
  for (const candidate of STAGES) {
    if (distance >= candidate.at) stage = candidate;
  }
  return stage;
}

export function createWorld(random) {
  const state = {
    player: { x: TURKEY.x, y: GROUND_Y - TURKEY.height, vy: 0, onGround: true, hidden: false, width: TURKEY.width, height: TURKEY.height },
    farmer: { x: TURKEY.x - 260, y: GROUND_Y - FARMER.height, searching: 0, width: FARMER.width, height: FARMER.height },
    farmerGap: 260, // world distance (px) between turkey and farmer; the
    // farmer's screen x is derived from it every step
    items: [],
    particles: [],
    distance: 0,
    score: 0,
    lives: LIVES,
    gravy: 0, // seconds of gravy power left
    invulnerable: 0, // seconds after a hit during which nothing hurts
    time: 0,
    speed: 1, // 0.75 dawdling … 1.25 sprinting, from held direction
    stage: STAGES[0],
    nextSpawnX: 900,
    knifeTimer: 2.5,
    caught: false,
    escaped: false,
    message: '',
    messageTime: 0,
    bestCombo: 0,
    cornStreak: 0,
  };

  function burst(x, y, colour, count, spread = 180, kind = 'dot') {
    for (let i = 0; i < count; i += 1) {
      state.particles.push({
        x, y,
        vx: random.range(-spread, spread),
        vy: random.range(-260, -40),
        life: random.range(0.35, 0.8),
        max: 0.8,
        colour,
        size: random.range(3, 7),
        kind,
        spin: random.range(-6, 6),
      });
    }
  }

  function spawnPattern(x) {
    const roll = random.next();
    const stage = state.stage;
    if (roll < 0.3) {
      // A fence to jump, corn arcing over it as the reward for jumping.
      state.items.push({ kind: KIND_FENCE, x, y: GROUND_Y - HAZARDS.fenceHeight, width: HAZARDS.fenceWidth, height: HAZARDS.fenceHeight, active: true });
      state.items.push({ kind: KIND_CORN, x: x + 6, y: GROUND_Y - 150, width: 34, height: 34, active: true, bob: random.next() * 6 });
    } else if (roll < 0.52 && stage.at >= 450) {
      // A hot oven on the ground: jump it or take the long way round it.
      state.items.push({ kind: KIND_OVEN, x, y: GROUND_Y - HAZARDS.ovenHeight, width: HAZARDS.ovenWidth, height: HAZARDS.ovenHeight, active: true, heat: random.next() * 6 });
    } else if (roll < 0.68) {
      // A haystack to duck into — the farmer stops and searches, losing time.
      state.items.push({ kind: KIND_HAYSTACK, x, y: GROUND_Y - 92, width: 110, height: 92, active: true });
      if (random.next() < 0.6) {
        state.items.push({ kind: KIND_CORN, x: x + 38, y: GROUND_Y - 130, width: 34, height: 34, active: true, bob: 0 });
      }
    } else if (roll < 0.82) {
      // A line of corn on the ground.
      for (let i = 0; i < 3; i += 1) {
        state.items.push({ kind: KIND_CORN, x: x + i * 56, y: GROUND_Y - 40, width: 34, height: 34, active: true, bob: i * 2 });
      }
    } else if (roll < 0.9) {
      state.items.push({ kind: KIND_GRAVY, x, y: GROUND_Y - 90, width: 40, height: 44, active: true, bob: 0 });
    } else {
      // A drifting feather: small points, and a little speed.
      state.items.push({ kind: KIND_FEATHER, x, y: GROUND_Y - 170, width: 30, height: 30, active: true, bob: random.next() * 6 });
    }
    // Knives are thrown on their own timer, not as ground patterns.
  }

  function throwKnife() {
    const y = random.range(GROUND_Y - 240, GROUND_Y - 40);
    state.items.push({ kind: KIND_KNIFE, x: 1360, y, width: 64, height: 22, active: true, spin: 0 });
  }

  function hurtPlayer(kind) {
    if (state.invulnerable > 0 || state.gravy > 0) {
      // Gravy power smashes the hazard instead of taking the hit.
      if (state.gravy > 0) {
        burst(state.player.x + 40, state.player.y + 30, '#ffd23e', 14, 180, 'spark');
        state.score += 15;
      }
      return EVENT_PICKUP;
    }
    state.lives -= 1;
    state.invulnerable = 2;
    state.cornStreak = 0;
    state.speed = 1;
    // A hit knocks feathers loose — most of the burst is plumage.
    burst(state.player.x + 40, state.player.y + 20, '#a06830', 12, 180, 'feather');
    burst(state.player.x + 40, state.player.y + 20, '#e4572e', 6);
    state.message = kind === KIND_KNIFE ? 'A carving knife clipped a feather!' : 'Ouch! That hurt!';
    state.messageTime = 1.6;
    // The stumble lets the farmer close in fast.
    state.farmerGap -= 90;
    if (state.lives <= 0) {
      state.caught = true;
      return EVENT_HIT | EVENT_OVER;
    }
    return EVENT_HIT;
  }

  function collect(item) {
    item.active = false;
    if (item.kind === KIND_CORN) {
      state.cornStreak += 1;
      state.bestCombo = Math.max(state.bestCombo, state.cornStreak);
      const bonus = state.cornStreak >= 5 ? 10 : 0;
      state.score += PICKUPS.cornScore + bonus;
      burst(item.x + 17, item.y + 17, '#ffd23e', 8, 120, 'spark');
      return EVENT_PICKUP;
    }
    if (item.kind === KIND_GRAVY) {
      state.gravy = PICKUPS.gravySeconds;
      state.score += 50;
      state.message = 'GRAVY POWER! Nothing can stop you!';
      state.messageTime = 1.8;
      burst(item.x + 20, item.y + 20, '#c68b3c', 16, 180, 'spark');
      return EVENT_PICKUP;
    }
    if (item.kind === KIND_FEATHER) {
      state.score += PICKUPS.featherScore;
      state.farmerGap += 40; // a feather-light hop puts distance on the farmer
      burst(item.x + 15, item.y + 15, '#fff3d6', 8, 120, 'spark');
      return EVENT_PICKUP;
    }
    return 0;
  }

  function reset() {
    state.player.x = TURKEY.x;
    state.player.y = GROUND_Y - TURKEY.height;
    state.player.vy = 0;
    state.player.onGround = true;
    state.player.hidden = false;
    state.farmer.x = TURKEY.x - 260;
    state.farmerGap = 260;
    state.farmer.searching = 0;
    state.items = [];
    state.particles = [];
    state.distance = 0;
    state.score = 0;
    state.lives = LIVES;
    state.gravy = 0;
    state.invulnerable = 0;
    state.time = 0;
    state.speed = 1;
    state.stage = STAGES[0];
    state.nextSpawnX = 900;
    state.knifeTimer = 2.5;
    state.caught = false;
    state.escaped = false;
    state.message = '';
    state.messageTime = 0;
    state.bestCombo = 0;
    state.cornStreak = 0;
  }

  // One fixed step. `direction` is -1/0/+1 from input, `jump` a one-shot,
  // `hiding` whether Down is held, `attract` true on the title screen
  // (the world idles behind the menu). Returns an event bitmask.
  function step(dt, direction, jump, hiding, attract) {
    let events = 0;
    state.time += dt;
    if (state.messageTime > 0) state.messageTime -= dt;
    if (state.invulnerable > 0) state.invulnerable -= dt;
    if (state.gravy > 0) state.gravy -= dt;

    const player = state.player;
    const farmer = state.farmer;

    // The turkey's pace: holding forward sprints, holding back dawdles.
    const targetSpeed = direction > 0 ? 1.25 : direction < 0 ? 0.7 : 1;
    state.speed += (targetSpeed - state.speed) * Math.min(1, dt * 4);

    // Title-screen idle: the turkey jogs in place, the farmer dozes off-screen.
    if (attract) {
      player.y = GROUND_Y - TURKEY.height + Math.sin(state.time * 6) * 2;
      return 0;
    }

    if (state.caught || state.escaped) return 0;

    const scroll = player.hidden
      ? 0 // ducked in the hay, the turkey holds still: safety costs progress
      : TURKEY.runSpeed * state.speed * dt * (state.gravy > 0 ? 1.35 : 1);
    const turkeySpeed = scroll / Math.max(dt, 1e-6);
    state.distance += scroll / 28; // ~28 px per metre
    state.score += scroll / 28; // distance points accrue fractionally; shown floored
    state.stage = stageAt(state.distance);

    // Jump: only from the ground, with a little coyote forgiveness.
    if (jump && player.onGround) {
      player.vy = -TURKEY.jumpSpeed;
      player.onGround = false;
      burst(player.x + 37, GROUND_Y, '#d9c9a3', 6, 90, 'dust');
    }
    player.vy = Math.min(TURKEY.maxFall, player.vy + TURKEY.gravity * dt);
    player.y += player.vy * dt;
    if (player.y >= GROUND_Y - TURKEY.height) {
      player.y = GROUND_Y - TURKEY.height;
      player.vy = 0;
      player.onGround = true;
    } else {
      player.onGround = false;
    }

    // Hiding: ducked inside a haystack, the farmer cannot see the turkey.
    const haystack = state.items.find((item) => item.active && item.kind === KIND_HAYSTACK
      && player.x + player.width > item.x && player.x < item.x + item.width && player.onGround);
    player.hidden = Boolean(haystack && hiding);
    if (player.hidden && farmer.searching <= 0 && state.farmerGap < 320) {
      farmer.searching = FARMER.searchPause;
      state.message = 'Shhh… he lost you in the hay!';
      state.messageTime = 1.6;
      events |= EVENT_SPOTTED;
    }

    // The farmer, in world speeds: his speed minus the turkey's is how
    // fast the gap between them closes. At a neutral pace he slowly loses
    // ground; sprinting pulls away, dawdling or stumbling lets him close.
    // A rubber-band past 180 px keeps him visibly chasing (about 220 px
    // back at a sprint) instead of vanishing off the left edge, and while
    // he searches the haystacks he stands still.
    if (farmer.searching > 0) {
      farmer.searching -= dt;
    } else {
      const farmerSpeed = Math.min(560,
        FARMER.baseSpeed * state.stage.farmer * (state.gravy > 0 ? 0.82 : 1)
        + Math.max(0, state.farmerGap - 180) * 1.5);
      // The gap grows when the turkey outruns the farmer, shrinks when he
      // outruns the turkey: dGap/dt = turkeySpeed - farmerSpeed.
      state.farmerGap += (turkeySpeed - farmerSpeed) * dt;
      farmer.y = GROUND_Y - FARMER.height + Math.abs(Math.sin(state.time * 9)) * -6;
    }
    farmer.x = player.x - state.farmerGap;
    if (state.farmerGap < FARMER.catchDistance) {
      state.caught = true;
      return EVENT_HIT | EVENT_OVER;
    }

    // Spawn ground patterns ahead of the screen.
    state.nextSpawnX -= scroll;
    if (state.nextSpawnX < 1300) {
      spawnPattern(1300 + random.range(0, 120));
      state.nextSpawnX = 1300 + state.stage.gap + random.range(0, 160);
    }
    // The farmer hurls carving knives from behind as the run goes on.
    state.knifeTimer -= dt;
    if (state.knifeTimer <= 0) {
      throwKnife();
      state.knifeTimer = state.stage.knifeEvery * random.range(0.85, 1.2);
    }

    // Move items with the world; knives fly left on their own.
    for (const item of state.items) {
      if (!item.active) continue;
      item.x -= scroll;
      if (item.kind === KIND_KNIFE) {
        item.x -= HAZARDS.knifeSpeed * dt;
        item.spin += dt * 14;
      }
      if (item.x < -180) item.active = false;
    }
    state.items = state.items.filter((item) => item.active);

    // Collisions with the turkey (hidden turkeys cannot be hit).
    if (!player.hidden) {
      for (const item of state.items) {
        if (!item.active) continue;
        const overlapX = player.x + 12 < item.x + item.width && player.x + player.width - 12 > item.x;
        const overlapY = player.y + 8 < item.y + item.height && player.y + player.height > item.y;
        if (!overlapX || !overlapY) continue;
        if (item.kind === KIND_CORN || item.kind === KIND_GRAVY || item.kind === KIND_FEATHER) {
          events |= collect(item);
        } else if (item.kind === KIND_KNIFE) {
          item.active = false;
          events |= hurtPlayer(KIND_KNIFE);
          if (events & EVENT_OVER) return events;
        } else if (item.kind === KIND_OVEN || item.kind === KIND_FENCE) {
          // Landing on top is fine; running into the side hurts.
          const landing = player.vy >= 0 && player.y + player.height - item.y < 26;
          if (landing) {
            player.y = item.y - player.height;
            player.vy = 0;
            player.onGround = true;
          } else {
            item.active = false;
            events |= hurtPlayer(item.kind);
            if (events & EVENT_OVER) return events;
          }
        }
      }
    } else {
      // Hidden turkeys still scoop up corn tucked in the hay.
      for (const item of state.items) {
        if (!item.active) continue;
        if ((item.kind === KIND_CORN || item.kind === KIND_FEATHER)
          && player.x + player.width > item.x && player.x < item.x + item.width
          && player.y + player.height > item.y) {
          events |= collect(item);
        }
      }
    }

    // Particles drift and fade; feathers flutter instead of falling straight.
    for (const p of state.particles) {
      p.x += p.vx * dt - scroll * 0.4;
      p.y += p.vy * dt;
      p.vy += (p.kind === 'feather' ? 130 : 500) * dt;
      if (p.kind === 'feather') p.x += Math.sin(state.time * 9 + p.spin * 7) * 26 * dt;
      p.life -= dt;
    }
    state.particles = state.particles.filter((p) => p.life > 0);

    // Escape! The Freedom Woods at 1500 m.
    if (state.distance >= ESCAPE_DISTANCE) {
      state.escaped = true;
      state.score += 500;
      return events | EVENT_ESCAPED | EVENT_OVER;
    }
    return events;
  }

  reset();
  return { state, step, reset, stageAt };
}
