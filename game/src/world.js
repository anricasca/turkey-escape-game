// The game's rules and state, with no drawing and no browser in it: the turkey, the farmer
// who chases it, falling carving knives, ovens to jump, corn to catch and haystacks to hide
// in, the farmyard-to-kitchen stages, score, distance, lives and escape. step() advances one
// fixed step and returns what happened as bit flags, so the caller can react without the
// world knowing about screens or sound. Nothing here allocates after createWorld returns.
import {
  CORN, ESCAPE_DISTANCE, FARMER, FIELD, HAYSTACK, KNIFE, LIVES, OVEN, PLAYER,
  PX_PER_METRE, STAGES,
} from './config.js';

export const KIND_KNIFE = 0;
export const KIND_CORN = 1;
export const KIND_OVEN = 2;
export const KIND_HAYSTACK = 3;

export const EVENT_HIT = 1;
export const EVENT_CORN = 2;
export const EVENT_OVER = 4;
export const EVENT_ESCAPED = 8;
export const EVENT_DODGE = 16;
export const EVENT_HIDE = 32;

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function stageIndexFor(distance) {
  for (let index = 0; index < STAGES.length; index += 1) {
    if (distance < STAGES[index].until) return index;
  }
  return STAGES.length - 1;
}

export function createWorld(random) {
  const player = {
    x: 200, y: FIELD.groundY - PLAYER.height, vy: 0,
    width: PLAYER.width, height: PLAYER.height,
    invulnerable: 0, onGround: true, hidden: false, hideTimer: 0, facing: 1,
  };
  const farmer = { x: -60, width: FARMER.width, height: FARMER.height };
  const items = [];
  for (let index = 0; index < 96; index += 1) {
    items.push({
      active: false, kind: KIND_KNIFE, x: 0, y: 0, width: 0, height: 0,
      speed: 0, passed: false, golden: false,
    });
  }
  const state = {
    player, farmer, items, score: 0, lives: LIVES, distance: 0,
    stage: 0, elapsed: 0, cornStreak: 0,
    knifeTimer: 0, ovenTimer: 0, cornTimer: 0, hayTimer: 0, farmerStun: 0,
  };
  let lastDistance = 0;

  function reset() {
    player.x = 200;
    player.y = FIELD.groundY - PLAYER.height;
    player.vy = 0;
    player.invulnerable = 0;
    player.onGround = true;
    player.hidden = false;
    player.hideTimer = 0;
    farmer.x = -60;
    for (const item of items) item.active = false;
    state.score = 0;
    state.lives = LIVES;
    state.distance = 0;
    state.stage = 0;
    state.elapsed = 0;
    state.cornStreak = 0;
    state.knifeTimer = KNIFE.interval;
    state.ovenTimer = OVEN.interval;
    state.cornTimer = CORN.interval;
    state.hayTimer = HAYSTACK.interval;
    lastDistance = 0;
  }

  function freeItem() {
    for (let index = 0; index < items.length; index += 1) {
      if (!items[index].active) return items[index];
    }
    return null;
  }

  function spawnAhead(minAhead) {
    return state.player.x + FIELD.width * 0.55 + random() * (FIELD.width * 0.45) + (minAhead || 0);
  }

  function spawnKnife() {
    const item = freeItem();
    if (item === null) return;
    item.active = true;
    item.kind = KIND_KNIFE;
    item.width = KNIFE.width;
    item.height = KNIFE.height;
    item.x = player.x + 450 + random() * (FIELD.width - 570);
    item.y = -item.height;
    item.speed = KNIFE.speed + KNIFE.speedPerStage * state.stage + random() * 90;
    item.passed = false;
  }

  function spawnOven() {
    const item = freeItem();
    if (item === null) return;
    item.active = true;
    item.kind = KIND_OVEN;
    item.width = OVEN.width;
    item.height = OVEN.height;
    item.x = spawnAhead(0);
    item.y = FIELD.groundY - item.height;
    item.speed = 0;
    item.passed = false;
  }

  function spawnCorn() {
    const item = freeItem();
    if (item === null) return;
    item.active = true;
    item.kind = KIND_CORN;
    item.width = CORN.size;
    item.height = CORN.size;
    item.x = spawnAhead(0);
    // Half the corn sits at jump height, so the turkey has to leap for it.
    item.y = random() < 0.5 ? FIELD.groundY - 34 : FIELD.groundY - 170;
    item.speed = 0;
    item.golden = false;
    state.cornStreak += 1;
    if (state.cornStreak % 6 === 0) item.golden = true;
  }

  function spawnHaystack() {
    const item = freeItem();
    if (item === null) return;
    item.active = true;
    item.kind = KIND_HAYSTACK;
    item.width = HAYSTACK.width;
    item.height = HAYSTACK.height;
    item.x = spawnAhead(0);
    item.y = FIELD.groundY - item.height;
    item.speed = 0;
    item.passed = false;
  }

  function hit(events) {
    state.lives -= 1;
    player.invulnerable = PLAYER.invulnerable;
    farmer.x = player.x - FARMER.pushBack;
    if (state.lives <= 0) return events | EVENT_OVER;
    return events | EVENT_HIT;
  }

  /**
   * One fixed step. `direction` is -1, 0 or 1; `jump` and `hide` are one-shot presses.
   * With `harmless` set (the title screen's backdrop) things move but nothing touches
   * the player and nothing scores.
   */
  function step(dt, direction, jump, hide, harmless) {
    let events = 0;
    state.elapsed += dt;

    // The turkey runs, jumps and falls.
    if (direction !== 0) player.facing = direction;
    player.x += direction * PLAYER.runSpeed * dt;
    if (player.x < 0) player.x = 0;
    if (jump && player.onGround && !player.hidden) {
      player.vy = -PLAYER.jumpSpeed;
      player.onGround = false;
    }
    player.vy += PLAYER.gravity * dt;
    player.y += player.vy * dt;
    if (player.y >= FIELD.groundY - PLAYER.height) {
      player.y = FIELD.groundY - PLAYER.height;
      player.vy = 0;
      player.onGround = true;
    }
    if (player.invulnerable > 0) player.invulnerable = Math.max(0, player.invulnerable - dt);
    if (player.hidden) {
      player.hideTimer -= dt;
      if (player.hideTimer <= 0) player.hidden = false;
    }

    // Hiding: only inside a haystack, and only while the farmer is close enough to fool.
    if (hide && !player.hidden && player.onGround) {
      for (let index = 0; index < items.length; index += 1) {
        const item = items[index];
        if (item.active && item.kind === KIND_HAYSTACK && overlaps(player, item)) {
          player.hidden = true;
          player.hideTimer = HAYSTACK.hideSeconds;
          farmer.x -= HAYSTACK.farmerPushBack;
          events |= EVENT_HIDE;
          break;
        }
      }
    }

    // Distance and score: every metre run is a point, on top of pickups and dodges.
    state.distance = Math.floor(player.x / PX_PER_METRE);
    if (!harmless && state.distance > lastDistance) {
      state.score += state.distance - lastDistance;
      lastDistance = state.distance;
    } else if (harmless) {
      lastDistance = state.distance;
    }
    state.stage = stageIndexFor(state.distance);
    if (!harmless && state.distance >= ESCAPE_DISTANCE) return events | EVENT_ESCAPED;

    // The farmer chases: faster every stage, faster still when the turkey pulls away,
    // slow and confused while the turkey hides in the hay. He never overtakes the turkey:
    // if the turkey runs back into him, that is the catch, and the catch stuns him briefly
    // so the turkey gets a fair chance to pull away again.
    const gap = player.x - farmer.x;
    let farmerSpeed = FARMER.baseSpeed + FARMER.speedPerStage * state.stage;
    if (gap > 420) farmerSpeed += FARMER.catchUp;
    if (player.hidden) farmerSpeed *= 0.25;
    if (state.farmerStun > 0) {
      state.farmerStun -= dt;
      farmerSpeed = 0;
    }
    farmer.x += farmerSpeed * dt;
    if (farmer.x > player.x - 24) farmer.x = player.x - 24;
    if (!harmless && !player.hidden && player.invulnerable === 0 && gap <= FARMER.catchDistance) {
      state.farmerStun = 1.5;
      events = hit(events);
      if (events & EVENT_OVER) return events;
    }

    // Spawning ahead of the camera.
    state.knifeTimer -= dt;
    if (state.knifeTimer <= 0) {
      spawnKnife();
      state.knifeTimer += Math.max(
        KNIFE.minInterval,
        KNIFE.interval * KNIFE.intervalScale ** state.stage,
      );
    }
    state.ovenTimer -= dt;
    if (state.ovenTimer <= 0) {
      spawnOven();
      state.ovenTimer += Math.max(
        OVEN.minInterval,
        OVEN.interval * OVEN.intervalScale ** state.stage,
      );
    }
    state.cornTimer -= dt;
    if (state.cornTimer <= 0) {
      spawnCorn();
      state.cornTimer += CORN.interval + random() * 0.7;
    }
    state.hayTimer -= dt;
    if (state.hayTimer <= 0) {
      spawnHaystack();
      state.hayTimer += HAYSTACK.interval + random() * 4;
    }

    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];
      if (!item.active) continue;
      // Drop what is far behind the camera; the world only exists around the turkey.
      if (item.x + item.width < player.x - 700) { item.active = false; continue; }
      if (item.kind === KIND_KNIFE) {
        item.y += item.speed * dt;
        if (item.y > FIELD.groundY) {
          item.active = false;
          if (!harmless) { state.score += KNIFE.dodgePoints; events |= EVENT_DODGE; }
          continue;
        }
      }
      if (item.kind === KIND_OVEN && !item.passed && item.x + item.width < player.x) {
        item.passed = true;
        if (!harmless) { state.score += OVEN.jumpPoints; events |= EVENT_DODGE; }
      }
      if (harmless || player.hidden) continue;
      if (!overlaps(item, player)) continue;
      if (item.kind === KIND_CORN) {
        item.active = false;
        state.score += item.golden ? CORN.goldenPoints : CORN.points;
        events |= EVENT_CORN;
      } else if (item.kind === KIND_KNIFE || item.kind === KIND_OVEN) {
        if (player.invulnerable === 0) {
          item.active = false;
          events = hit(events);
          if (events & EVENT_OVER) return events;
        }
      }
    }
    return events;
  }

  reset();
  return { state, reset, step };
}
