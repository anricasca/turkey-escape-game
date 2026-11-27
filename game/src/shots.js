// The screenshot scenes behind ?shot=start|play|end|escaped. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a simple autopilot
// (look ahead each way the turkey could move, jump an oven or a knife landing ahead, keep
// clear of the farmer, chase the nearest corn when that is safe), so the frame is what a
// short game really looks like and the same seed always gives the same frame.
import { FIELD, PLAYER, PX_PER_METRE, STEP } from './config.js';
import { EVENT_ESCAPED, EVENT_OVER, KIND_KNIFE, KIND_OVEN } from './world.js';
import { SCREEN_ESCAPED, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 10;
const END_LIMIT_SECONDS = 600;
const ESCAPE_LIMIT_SECONDS = 600;
/**
 * How far ahead, in seconds, the autopilot checks each way it could move: the play scene's
 * pilot looks well ahead and keeps its lives; the end scene's looks only a moment ahead, so
 * it is caught out once the knives speed up, as a hurried player is.
 */
const HORIZON_PLAY = 0.8;
const HORIZON_ESCAPED = 1.2;
const HORIZON_END = 0.25;
const SAMPLE = 1 / 30;
const DIRECTIONS = [1, 0, -1];

/** Seconds until moving in `direction` (-1, 0, 1) runs the turkey into a knife or an oven. */
function timeToHit(state, direction, horizon) {
  const player = state.player;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const x = Math.max(0, player.x + direction * PLAYER.runSpeed * t);
    const y = player.y;
    for (let index = 0; index < state.items.length; index += 1) {
      const item = state.items[index];
      if (!item.active) continue;
      if (item.kind === KIND_KNIFE) {
        const iy = item.y + item.speed * t;
        if (iy + item.height > y && iy < y + player.height
          && item.x < x + player.width + 8 && item.x + item.width > x - 8) return t;
      }
      if (item.kind === KIND_OVEN) {
        if (player.onGround && item.x < x + player.width && item.x + item.width > x) return t;
      }
    }
  }
  return Infinity;
}

function dangerAhead(state, horizon) {
  return timeToHit(state, 1, horizon) < horizon;
}

/** Steer toward the nearest corn, jump what is ahead, never walk into the farmer. */
function autopilot(state, horizon) {
  const player = state.player;
  const gap = player.x - state.farmer.x;
  const jump = player.onGround && dangerAhead(state, 0.45);
  // The farmer is too close: the only safe move is to run away from him.
  if (gap < 160) return { direction: 1, jump, hide: false };
  let corn = null;
  for (let index = 0; index < state.items.length; index += 1) {
    const item = state.items[index];
    if (item.active && item.kind !== KIND_KNIFE && item.kind !== KIND_OVEN
      && (corn === null || item.x - player.x < corn.x - player.x)) corn = item;
  }
  const target = corn === null ? player.x + 300 : corn.x;
  const centre = player.x + player.width / 2;
  let wanted = target > centre + 8 ? 1 : target < centre - 8 ? -1 : 1;
  let best = wanted;
  let bestTime = timeToHit(state, wanted, horizon);
  for (let index = 0; index < DIRECTIONS.length && bestTime !== Infinity; index += 1) {
    const time = timeToHit(state, DIRECTIONS[index], horizon);
    if (time > bestTime) {
      bestTime = time;
      best = DIRECTIONS[index];
    }
  }
  const hide = gap < 120 && player.onGround;
  return { direction: best, jump, hide };
}

/**
 * Set `world` to the named scene (start, play, end or escaped; any other name is start)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end' && name !== 'escaped') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      world.step(STEP, 1, false, false, true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'escaped') {
    // Stage the final stretch: the turkey is already 800 m out, in the kitchen, with the
    // farmer on its tail, and the autopilot plays the last 200 m for real. The frame is a
    // genuine render of that game state, as the play scene is of an earlier one.
    world.state.player.x = 800 * PX_PER_METRE;
    world.state.farmer.x = world.state.player.x - 420;
    for (let index = 0; index < ESCAPE_LIMIT_SECONDS / STEP; index += 1) {
      const pilot = autopilot(world.state, HORIZON_ESCAPED);
      const events = world.step(STEP, pilot.direction, pilot.jump, pilot.hide, false);
      if (events & EVENT_ESCAPED) break;
      if (events & EVENT_OVER) break;
    }
    const escaped = world.state.distance >= 1000;
    return { screen: escaped ? SCREEN_ESCAPED : SCREEN_PLAY, best: world.state.score };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const horizon = name === 'end' ? HORIZON_END : HORIZON_PLAY;
  for (let index = 0; index < limit / STEP; index += 1) {
    const pilot = autopilot(world.state, horizon);
    if (world.step(STEP, pilot.direction, pilot.jump, pilot.hide, false) & EVENT_OVER) break;
  }
  const over = world.state.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
