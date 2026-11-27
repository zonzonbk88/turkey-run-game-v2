# Turkey Escape

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/zonzonbk88/turkey-run-game-v2/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/zonzonbk88/turkey-run-game-v2/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

**Don't become Thanksgiving dinner!**

You are a turkey on the run. Farmer Gus is right behind you with his
pitchfork, the kitchen ovens are hot, and the carving knives are flying.
Sprint from the farmyard, through the barn and past the kitchen, and reach
the Freedom Woods 1,500 m away — or end up on the table.

## How to play

- **← → / A D** — run (hold → to sprint, ← to dawdle and let Gus fall behind)
- **↑ / W / SPACE / click** — jump fences and ovens
- **↓ / S** — duck into a haystack and hide while Gus searches
- **P** — pause · **M** — mute

Grab corn for points (chain 5+ for a bonus), feathers for a little speed,
and gravy boats for 5 seconds of unstoppable Gravy Power — smash straight
through hazards. You have 3 lives; a hit costs one and lets Gus close in.
Hide in hay when he gets too close: he stops, scratches his head, and
searches while you slip away.

## Stages

Farmyard → The Barn → The Kitchen → Freedom Woods. Each stage is its own
painted world — golden fields and a turning windmill, a lamplit barn with
dust in the light shafts, a tiled kitchen with steaming ovens, and a green
forest where the leaves fall — and each one spawns hazards closer together,
throws knives faster, and sends Gus running harder, until the woods close
in behind you and you are free. The scenery is alive throughout: chickens
peck by the fence, chimney smoke curls over the farmhouse, birds cross the
sky, and something with antlers watches from the treeline.

## Tech

- Plain 2D canvas, no libraries, no build step, no network requests.
  Open `game/index.html` from any static server and play.
- All art is drawn in code: detailed props are pre-rendered once to
  offscreen canvases, the backgrounds scroll in four parallax layers,
  and the turkey and the farmer are animated live with squash-and-stretch.
- All sound and music are synthesized with WebAudio (a banjo-ish farm
  tune plus gobbles, pickups and shouts).
- `?seed=N` replays a fixed run; `?shot=start|play|kitchen|end|woods&seed=N`
  stages a screenshot scene with an autopilot.
- Best score is kept in `localStorage`.

## Files

- `game/index.html` — the page
- `game/src/config.js` — tuning constants, stage table and stage palettes
- `game/src/random.js` — seeded RNG
- `game/src/input.js` — keyboard / mouse / touch
- `game/src/audio.js` — synthesized music and sound effects
- `game/src/world.js` — physics, farmer chase AI, hazards, pickups, scoring
- `game/src/art.js` — canvas helpers and the pre-rendered sprite factory
- `game/src/scenery.js` — parallax layers, stage set dressing, ambient life
- `game/src/characters.js` — the turkey and Farmer Gus, drawn and animated
- `game/src/render.js` — items, particles, HUD and screens; the frame assembly
- `game/src/shots.js` — screenshot staging with autopilot
- `game/src/main.js` — boot, fixed-step loop, screen flow
- `main.ts` — the make.fun hand-in program (copies game/ + screenshots/,
  writes dossier.json with `vendor/makefun-game.ts`)
