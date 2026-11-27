// The screenshot scenes behind ?shot=start|play|kitchen|end|woods.
// Each one plays the real rules forward from a fresh world, steered by
// a simple autopilot (jump the fence or oven ahead, duck into a
// haystack when the farmer closes in, dodge the low knives), so the
// frame is what a real game looks like and the same seed always gives
// the same frame. The later scenes start the world deep in their stage
// (distance and score set to match) and then play real steps from
// there — the oven steam, the firelight and the chase are all live.
import { STEP } from './config.js';
import { EVENT_OVER, KIND_FENCE, KIND_OVEN } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 14;
const STAGE_SECONDS = 18;
const END_LIMIT_SECONDS = 120;

/** Jump when a fence or oven is about to reach the turkey's feet, or
 * when a low carving knife is flying at body height (a high knife
 * sails over the turkey's head, so the pilot stays put for those). */
function autopilot(state) {
  const player = state.player;
  for (const item of state.items) {
    if (!item.active) continue;
    if ((item.kind === KIND_FENCE || item.kind === KIND_OVEN)) {
      const gap = item.x - player.x;
      if (gap > -10 && gap < 190 && player.onGround) return { jump: true, hide: false };
    }
    if (item.kind === 'knife' && item.x > player.x && item.x < player.x + 260
      && item.y + item.height > player.y + 8 && player.onGround) {
      return { jump: true, hide: false };
    }
  }
  // Duck into a haystack when the farmer is breathing down the turkey's neck.
  const haystack = state.items.find((item) => item.active && item.kind === 'haystack'
    && player.x + player.width > item.x && player.x < item.x + item.width && player.onGround);
  const farmerClose = state.player.x - state.farmer.x < 190;
  if (haystack && farmerClose) return { jump: false, hide: true };
  return { jump: false, hide: false };
}

/** Teleport the run into a stage: distance and score set as if the
 * turkey had really run there, then the real rules take over. */
function warpTo(world, distance, score) {
  world.state.distance = distance;
  world.state.score = score;
  world.state.stage = world.stageAt(distance);
}

/**
 * Set `world` to the named scene and return the screen to draw over it
 * and the best score to show. Scenes: start (title), play (farmyard
 * action), kitchen (mid-kitchen action with an oven in frame), end
 * (caught in the kitchen), woods (the last stretch, trees closing in).
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    for (let index = 0; index < PLAY_SECONDS / STEP; index += 1) {
      if (world.step(STEP, 1, autopilot(world.state).jump, autopilot(world.state).hide, false) & EVENT_OVER) break;
    }
    return { screen: SCREEN_PLAY, best: Math.floor(world.state.score) };
  }
  if (name === 'kitchen') {
    warpTo(world, 1005, 1175);
    // Play until an oven stands in the middle of the frame (its steam
    // and firelight are the kitchen's signature), then a breath more.
    let ovenAt = -1;
    for (let index = 0; index < STAGE_SECONDS / STEP; index += 1) {
      const move = autopilot(world.state);
      if (world.step(STEP, 1, move.jump, move.hide, false) & EVENT_OVER) break;
      const oven = world.state.items.find((item) => item.active && item.kind === KIND_OVEN
        && item.x > 430 && item.x < 1080);
      if (oven && ovenAt < 0) ovenAt = index;
      if (ovenAt >= 0 && index - ovenAt > 0.7 / STEP) break;
    }
    const over = world.state.lives === 0 || world.state.caught;
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: Math.floor(world.state.score) };
  }
  if (name === 'woods') {
    // A short run into the trees: the deer is standing in the far
    // treeline at this distance, not yet spooked.
    warpTo(world, 1362, 1600);
    for (let index = 0; index < 4 / STEP; index += 1) {
      const move = autopilot(world.state);
      if (world.step(STEP, 1, move.jump, move.hide, false) & EVENT_OVER) break;
    }
    const over = world.state.lives === 0 || world.state.caught;
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: Math.floor(world.state.score) };
  }
  if (name === 'end') {
    // A deliberately clumsy pilot — it sprints but never jumps — starts
    // in the kitchen, so the fences, ovens and knives catch up with it
    // the way they catch a hurried player, among the ovens.
    warpTo(world, 1010, 1185);
    for (let index = 0; index < END_LIMIT_SECONDS / STEP; index += 1) {
      if (world.step(STEP, 1, false, false, false) & EVENT_OVER) break;
    }
    const over = world.state.lives === 0 || world.state.caught;
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: Math.floor(world.state.score) };
  }
  for (let index = 0; index < START_SECONDS / STEP; index += 1) {
    world.step(STEP, 0, false, false, true);
  }
  return { screen: SCREEN_TITLE, best: 1240 };
}
