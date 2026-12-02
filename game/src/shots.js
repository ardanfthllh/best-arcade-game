// The screenshot scenes behind ?shot=start|play|wave|end. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered by
// a simple autopilot, so the frame is what a real game looks like and the same
// seed always gives the same frame. The play and wave pilots dodge the nearest
// threatening meteor, chase the lowest gem and fire when a meteor is overhead;
// the end pilot only chases gems and never dodges, so it is caught out once
// the waves speed up, as a hurried player is.
import { FIELD, PLAYER, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const WAVE_SECONDS = 90;
const END_LIMIT_SECONDS = 600;
const SAMPLE = STEP;
const HOME_Y = FIELD.height - 110;

/** Seconds until a meteor would hit a ship parked at x (same height as the
 * player), looking `horizon` seconds ahead; Infinity when none would. A near
 * miss counts as a sooner danger than a far one, so the pilot prefers room. */
function dangerAt(state, x, horizon) {
  const player = state.player;
  let worst = Infinity;
  for (const m of state.meteors) {
    if (m.y >= player.y + m.radius) continue;
    const dy = Math.max(0, player.y - m.y);
    const t = dy / Math.max(1, m.vy);
    if (t > horizon) continue;
    const futureX = m.x + m.vx * t;
    const gap = Math.abs(futureX - x) - m.radius - PLAYER.radius * 0.8;
    if (gap < 0) return t;
    worst = Math.min(worst, t + gap / 120);
  }
  return worst;
}

/** The x the pilot wants to be at: the safer side when a meteor is coming in,
 * else the lowest gem, else under the nearest meteor to shoot it. */
function wantedX(state, dodge) {
  const player = state.player;
  if (dodge) {
    const danger = dangerAt(state, player.x, 1.4);
    if (danger < 1.1) {
      const left = dangerAt(state, Math.max(PLAYER.radius, player.x - 140), 1.4);
      const right = dangerAt(state, Math.min(FIELD.width - PLAYER.radius, player.x + 140), 1.4);
      if (left === Infinity && right === Infinity) return player.x;
      return left >= right
        ? Math.max(PLAYER.radius, player.x - 140)
        : Math.min(FIELD.width - PLAYER.radius, player.x + 140);
    }
  }
  // A gem only wins the chase when it is close: a far gem is a distraction,
  // and the points are in the meteors overhead. Otherwise hunt the prey.
  let gem = null;
  for (const g of state.gems) {
    const near = Math.hypot(g.x - player.x, g.y - player.y) < 220;
    if (near && (gem === null || g.y > gem.y)) gem = g;
  }
  if (gem) return gem.x;
  let prey = null;
  for (const m of state.meteors) {
    if (m.y < player.y && (prey === null || m.y > prey.y)) prey = m;
  }
  if (prey) return prey.x;
  return FIELD.width / 2;
}

/** One autopilot step: a move vector and whether to hold fire. */
function autopilot(state, dodge) {
  const player = state.player;
  const targetX = wantedX(state, dodge);
  const dx = targetX - player.x;
  const dy = HOME_Y - player.y;
  const move = {
    x: Math.abs(dx) > 6 ? Math.sign(dx) : 0,
    y: Math.abs(dy) > 10 ? Math.sign(dy) : 0,
  };
  let firing = false;
  for (const m of state.meteors) {
    if (m.y < player.y && Math.abs(m.x - player.x) < 80) {
      firing = true;
      break;
    }
  }
  return { move, firing };
}

/** The end-scene pilot: a tired player who never moves, firing only straight
 * up in a narrow lane, so the storm catches the rocket sooner or later. */
function endPilot(state) {
  let firing = false;
  for (const m of state.meteors) {
    if (m.y < state.player.y && Math.abs(m.x - state.player.x) < 45) {
      firing = true;
      break;
    }
  }
  return { move: { x: 0, y: 0 }, firing };
}

/**
 * Set `world` to the named scene (start, play, wave or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'wave' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      world.step(STEP, { x: 0, y: 0 }, false, null, true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const seconds = name === 'wave' ? WAVE_SECONDS : name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  for (let index = 0; index < seconds / STEP; index += 1) {
    const pilot = name === 'end' ? endPilot(world.state) : autopilot(world.state, true);
    if (world.step(STEP, pilot.move, pilot.firing, null, false) & EVENT_OVER) break;
  }
  if (name === 'end' && !world.state.over) {
    // A tired player who never moves still goes down: keep flying straight,
    // guns silent, until the storm catches the rocket.
    for (let index = 0; index < END_LIMIT_SECONDS / STEP; index += 1) {
      if (world.step(STEP, { x: 0, y: 0 }, false, null, false) & EVENT_OVER) break;
    }
  }
  const over = world.state.over;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
