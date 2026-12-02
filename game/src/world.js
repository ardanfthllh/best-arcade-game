// Comet Rush world: one fixed-step simulation. The player is a salvage rocket
// that blasts falling meteors into star gems; gems are the score, a chain of
// quick pickups raises the multiplier, and each cleared wave spawns the next one
// faster. Three hits end the run. Nothing here touches the DOM or the canvas:
// the renderer only reads `state`, so the same world drives the live game and
// the staged ?shot= screenshots.
import { FIELD, GEM, METEOR, PLAYER, POWERUP, STEP, WAVE, FX } from './config.js';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_GEM = 4;
export const EVENT_POWERUP = 8;
export const EVENT_WAVE_CLEAR = 16;

const KIND_BIG = 'big';
const KIND_MED = 'med';
const KIND_SMALL = 'small';
const CHILDREN = { [KIND_BIG]: KIND_MED, [KIND_MED]: KIND_SMALL, [KIND_SMALL]: null };

export function createWorld(random) {
  const state = freshState();
  let spawnTimer = 0.8;

  function freshState() {
    return {
      time: 0,
      score: 0,
      best: 0,
      lives: 3,
      wave: 1,
      combo: 0,
      comboTimer: 0,
      multiplier: 1,
      destroyedThisWave: 0,
      destroyedTotal: 0,
      waveQuota: WAVE.baseQuota,
      banner: '',
      bannerTimer: 0,
      shake: 0,
      over: false,
      player: {
        x: FIELD.width / 2,
        y: FIELD.height - 90,
        vx: 0,
        vy: 0,
        tilt: 0,
        fireTimer: 0,
        invuln: 0,
        shield: false,
        rapidTimer: 0,
        magnetTimer: 0,
        flame: 0,
      },
      bullets: [],
      meteors: [],
      gems: [],
      powerups: [],
      particles: [],
      texts: [],
      stars: makeStars(),
    };
  }

  // Three parallax star layers, seeded so the title screen looks the same
  // every time it is staged for a screenshot.
  function makeStars() {
    const stars = [];
    for (let i = 0; i < 110; i += 1) {
      stars.push({
        x: random.range(0, FIELD.width),
        y: random.range(0, FIELD.height),
        layer: random.pick([0.25, 0.5, 1]),
        size: random.range(0.8, 2.4),
        twinkle: random.range(0, Math.PI * 2),
      });
    }
    return stars;
  }

  function waveQuotaFor(wave) {
    return WAVE.baseQuota + (wave - 1) * WAVE.perWaveQuota;
  }

  function spawnInterval() {
    const wave = state.wave;
    return Math.max(WAVE.minInterval, WAVE.baseInterval - (wave - 1) * WAVE.intervalShrink);
  }

  function spawnMeteor() {
    const roll = random.next();
    const kind = roll < 0.3 + state.wave * 0.02 ? KIND_BIG : roll < 0.72 ? KIND_MED : KIND_SMALL;
    const spec = METEOR[kind];
    const speedScale = 1 + (state.wave - 1) * 0.09;
    state.meteors.push({
      kind,
      x: random.range(30, FIELD.width - 30),
      y: -spec.radius - 8,
      vx: random.range(-46, 46) * (1 + state.wave * 0.05),
      vy: spec.speed * speedScale * random.range(0.85, 1.2),
      radius: spec.radius,
      hp: spec.hp,
      spin: random.range(-1.4, 1.4),
      angle: random.range(0, Math.PI * 2),
      points: random.range(0, 6.28),
      wobble: random.range(0.4, 1.1),
    });
  }

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const a = random.range(0, Math.PI * 2);
      const v = random.range(speed * 0.3, speed);
      state.particles.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: random.range(0.35, 0.9),
        maxLife: 0.9,
        size: random.range(1.5, 4.5),
        color,
      });
    }
  }

  function addText(x, y, text, color) {
    state.texts.push({ x, y, text, color, life: 1.1, maxLife: 1.1 });
  }

  function dropGems(meteor) {
    const spec = METEOR[meteor.kind];
    for (let i = 0; i < spec.gems; i += 1) {
      state.gems.push({
        x: meteor.x + random.range(-14, 14),
        y: meteor.y + random.range(-10, 10),
        vx: random.range(-40, 40),
        vy: random.range(20, 70),
        radius: GEM.radius,
        spin: random.range(0, Math.PI * 2),
        value: 10,
      });
    }
  }

  function dropPowerup(meteor) {
    if (random.next() > POWERUP.dropChance) return;
    const kind = random.pick(['shield', 'rapid', 'magnet']);
    state.powerups.push({
      kind,
      x: meteor.x,
      y: meteor.y,
      vx: 0,
      vy: POWERUP.fallSpeed,
      radius: 13,
      spin: 0,
    });
  }

  function splitMeteor(meteor) {
    const child = CHILDREN[meteor.kind];
    if (!child) return;
    const spec = METEOR[child];
    for (const dir of [-1, 1]) {
      state.meteors.push({
        kind: child,
        x: meteor.x + dir * spec.radius * 0.6,
        y: meteor.y,
        vx: dir * random.range(40, 110),
        vy: meteor.vy * 0.9,
        radius: spec.radius,
        hp: spec.hp,
        spin: random.range(-2, 2),
        angle: random.range(0, Math.PI * 2),
        points: random.range(0, 6.28),
        wobble: random.range(0.4, 1.1),
      });
    }
  }

  function destroyMeteor(index, byBullet) {
    const meteor = state.meteors[index];
    const spec = METEOR[meteor.kind];
    state.meteors.splice(index, 1);
    state.destroyedThisWave += 1;
    state.destroyedTotal += 1;
    burst(meteor.x, meteor.y, '#ffb454', FX.particlesPerDeath, 220);
    burst(meteor.x, meteor.y, '#ff7a59', 8, 150);
    if (byBullet) {
      state.score += spec.score;
      addText(meteor.x, meteor.y, `+${spec.score}`, '#ffd166');
    }
    splitMeteor(meteor);
    dropGems(meteor);
    dropPowerup(meteor);
  }

  function hurtPlayer(meteorIndex) {
    const meteor = state.meteors[meteorIndex];
    burst(meteor.x, meteor.y, '#ff5d5d', FX.particlesPerDeath, 260);
    state.meteors.splice(meteorIndex, 1);
    const player = state.player;
    if (player.shield) {
      player.shield = false;
      player.invuln = Math.max(player.invuln, 1.2);
      state.shake = Math.max(state.shake, FX.shakeOnHit);
      addText(player.x, player.y - 34, 'SHIELD DOWN', '#7ee7ff');
      return EVENT_HIT;
    }
    state.lives -= 1;
    state.combo = 0;
    state.multiplier = 1;
    state.comboTimer = 0;
    player.invuln = PLAYER.invulnSeconds;
    state.shake = Math.max(state.shake, FX.shakeOnDeath);
    burst(player.x, player.y, '#ff5d5d', FX.particlesPerHit, 300);
    if (state.lives <= 0) {
      state.over = true;
      burst(player.x, player.y, '#ffd166', 40, 340);
      return EVENT_HIT | EVENT_OVER;
    }
    return EVENT_HIT;
  }

  function collectGem(index) {
    const gem = state.gems[index];
    state.gems.splice(index, 1);
    if (state.comboTimer > 0) state.combo += 1;
    else state.combo = 1;
    state.comboTimer = GEM.comboWindow;
    state.multiplier = 1 + Math.floor((state.combo - 1) / 3);
    if (state.multiplier > 5) state.multiplier = 5;
    const gained = gem.value * state.multiplier;
    state.score += gained;
    addText(gem.x, gem.y - 10, `+${gained}`, '#7dffb2');
    burst(gem.x, gem.y, '#7dffb2', 5, 120);
    return EVENT_GEM;
  }

  function collectPowerup(index) {
    const power = state.powerups[index];
    state.powerups.splice(index, 1);
    const player = state.player;
    if (power.kind === 'shield') {
      player.shield = true;
      addText(player.x, player.y - 34, 'SHIELD UP', '#7ee7ff');
    } else if (power.kind === 'rapid') {
      player.rapidTimer = POWERUP.rapidSeconds;
      addText(player.x, player.y - 34, 'RAPID FIRE', '#ffb3ff');
    } else {
      player.magnetTimer = POWERUP.magnetSeconds;
      addText(player.x, player.y - 34, 'GEM MAGNET', '#ffe066');
    }
    burst(player.x, player.y, '#ffffff', 12, 160);
    return EVENT_POWERUP;
  }

  function fireBullet() {
    const player = state.player;
    const cooldown = player.rapidTimer > 0 ? PLAYER.rapidCooldown : PLAYER.fireCooldown;
    if (player.fireTimer > 0) return false;
    player.fireTimer = cooldown;
    state.bullets.push({
      x: player.x,
      y: player.y - 22,
      vx: 0,
      vy: -PLAYER.bulletSpeed,
      radius: 4,
    });
    if (player.rapidTimer > 0) {
      state.bullets.push({ x: player.x - 12, y: player.y - 14, vx: -70, vy: -PLAYER.bulletSpeed, radius: 4 });
      state.bullets.push({ x: player.x + 12, y: player.y - 14, vx: 70, vy: -PLAYER.bulletSpeed, radius: 4 });
    }
    return true;
  }

  function stepPlayer(dt, move, firing, target) {
    const player = state.player;
    if (target) {
      // Mouse steering: ease toward the pointer, quick but not teleporting.
      const dx = target.x - player.x;
      const dy = target.y - player.y;
      player.vx += dx * 14 * dt;
      player.vy += dy * 14 * dt;
    } else {
      player.vx += move.x * PLAYER.accel * dt;
      player.vy += move.y * PLAYER.accel * dt;
    }
    player.vx *= Math.pow(PLAYER.drag, dt * 60);
    player.vy *= Math.pow(PLAYER.drag, dt * 60);
    const speed = Math.hypot(player.vx, player.vy);
    if (speed > PLAYER.maxSpeed) {
      player.vx = (player.vx / speed) * PLAYER.maxSpeed;
      player.vy = (player.vy / speed) * PLAYER.maxSpeed;
    }
    player.x = Math.min(FIELD.width - PLAYER.radius, Math.max(PLAYER.radius, player.x + player.vx * dt));
    player.y = Math.min(FIELD.height - PLAYER.radius, Math.max(PLAYER.radius, player.y + player.vy * dt));
    player.tilt = Math.max(-0.35, Math.min(0.35, player.vx / 1400));
    player.flame = 0.6 + Math.random() * 0.4;
    if (player.fireTimer > 0) player.fireTimer -= dt;
    if (player.invuln > 0) player.invuln -= dt;
    if (player.rapidTimer > 0) player.rapidTimer -= dt;
    if (player.magnetTimer > 0) player.magnetTimer -= dt;
    if (firing) fireBullet();
  }

  function stepMeteors(dt) {
    for (let i = state.meteors.length - 1; i >= 0; i -= 1) {
      const m = state.meteors[i];
      m.angle += m.spin * dt;
      m.x += m.vx * dt + Math.sin(state.time * m.wobble + m.points) * 12 * dt;
      m.y += m.vy * dt;
      if (m.x < m.radius) { m.x = m.radius; m.vx = Math.abs(m.vx); }
      if (m.x > FIELD.width - m.radius) { m.x = FIELD.width - m.radius; m.vx = -Math.abs(m.vx); }
      if (m.y - m.radius > FIELD.height + 40) state.meteors.splice(i, 1);
    }
  }

  function stepBullets(dt) {
    for (let i = state.bullets.length - 1; i >= 0; i -= 1) {
      const b = state.bullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y < -20 || b.x < -20 || b.x > FIELD.width + 20) {
        state.bullets.splice(i, 1);
        continue;
      }
      for (let j = state.meteors.length - 1; j >= 0; j -= 1) {
        const m = state.meteors[j];
        const dx = b.x - m.x;
        const dy = b.y - m.y;
        const rr = b.radius + m.radius;
        if (dx * dx + dy * dy < rr * rr) {
          state.bullets.splice(i, 1);
          m.hp -= 1;
          burst(b.x, b.y, '#ffe9a8', 5, 140);
          if (m.hp <= 0) destroyMeteor(j, true);
          break;
        }
      }
    }
  }

  function stepGems(dt) {
    const player = state.player;
    for (let i = state.gems.length - 1; i >= 0; i -= 1) {
      const g = state.gems[i];
      g.spin += dt * 5;
      const dx = player.x - g.x;
      const dy = player.y - g.y;
      const dist = Math.hypot(dx, dy);
      if (player.magnetTimer > 0 && dist < GEM.magnetRadius && dist > 1) {
        g.vx += (dx / dist) * GEM.magnetSpeed * dt * 4;
        g.vy += (dy / dist) * GEM.magnetSpeed * dt * 4;
      } else {
        g.vy += 26 * dt;
      }
      g.x += g.vx * dt;
      g.y += g.vy * dt;
      g.vy = Math.min(g.vy, GEM.fallSpeed * 2.2);
      if (g.y > FIELD.height + 20) {
        state.gems.splice(i, 1);
        continue;
      }
      // Recompute the distance after the move: the pre-move distance is stale.
      const ndx = player.x - g.x;
      const ndy = player.y - g.y;
      if (ndx * ndx + ndy * ndy < (PLAYER.radius + g.radius + 6) ** 2) collectGem(i);
    }
  }

  function stepPowerups(dt) {
    const player = state.player;
    for (let i = state.powerups.length - 1; i >= 0; i -= 1) {
      const p = state.powerups[i];
      p.spin += dt * 3;
      p.y += p.vy * dt;
      if (p.y > FIELD.height + 20) {
        state.powerups.splice(i, 1);
        continue;
      }
      const dx = player.x - p.x;
      const dy = player.y - p.y;
      if (dx * dx + dy * dy < (PLAYER.radius + p.radius + 4) ** 2) collectPowerup(i);
    }
  }

  function stepParticles(dt) {
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.98;
      p.vy *= 0.98;
      p.life -= dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.texts.length - 1; i >= 0; i -= 1) {
      const t = state.texts[i];
      t.y -= 34 * dt;
      t.life -= dt;
      if (t.life <= 0) state.texts.splice(i, 1);
    }
    state.shake *= Math.pow(FX.shakeDecay, dt * 60);
    if (state.shake < 0.2) state.shake = 0;
  }

  function stepStars(dt) {
    for (const s of state.stars) {
      s.y += s.layer * 22 * dt;
      s.twinkle += dt * 2;
      if (s.y > FIELD.height + 2) {
        s.y = -2;
        s.x = random.range(0, FIELD.width);
      }
    }
  }

  function stepWave(dt) {
    if (state.over) return EVENT_NONE;
    if (state.destroyedThisWave >= state.waveQuota) {
      const bonus = WAVE.clearBonus + state.wave * 50;
      state.score += bonus;
      state.banner = `WAVE ${state.wave} CLEAR  +${bonus}`;
      state.bannerTimer = WAVE.bannerSeconds;
      state.wave += 1;
      state.destroyedThisWave = 0;
      state.waveQuota = waveQuotaFor(state.wave);
      spawnTimer = 1.2;
      return EVENT_WAVE_CLEAR;
    }
    // Keep the pressure on until the quota is destroyed: a meteor that slips
    // past and falls off the bottom must not eat the wave's spawns, or a wave
    // could stall with nothing left to shoot. The only cap is how many rocks
    // share the field at once.
    const maxAlive = 7 + state.wave;
    if (state.meteors.length < maxAlive) {
      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        spawnMeteor();
        spawnTimer = spawnInterval() * random.range(0.7, 1.3);
      }
    }
    return EVENT_NONE;
  }

  // Advance the world one fixed step. `move` is {x, y} in -1..1, `firing` is
  // held fire, `target` is an optional mouse point in field coordinates.
  // `attract` runs the background (stars, drifting meteors) without the player.
  function step(dt, move, firing, target, attract) {
    state.time += dt;
    stepStars(dt);
    stepParticles(dt);
    if (state.bannerTimer > 0) state.bannerTimer -= dt;
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) {
        state.combo = 0;
        state.multiplier = 1;
      }
    }
    if (attract) {
      if (state.meteors.length < 7) {
        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          spawnMeteor();
          spawnTimer = 1.4;
        }
      }
      stepMeteors(dt);
      return EVENT_NONE;
    }
    if (state.over) {
      stepMeteors(dt);
      return EVENT_NONE;
    }

    let events = EVENT_NONE;
    stepPlayer(dt, move, firing, target);
    events |= stepWave(dt);
    stepMeteors(dt);
    events |= stepBullets(dt);
    stepGems(dt);
    stepPowerups(dt);

    // Meteor hits the player: one clear reason for every death, with a flash
    // of invulnerability afterwards so a single meteor cannot end the run.
    if (state.player.invuln <= 0) {
      const player = state.player;
      for (let i = state.meteors.length - 1; i >= 0; i -= 1) {
        const m = state.meteors[i];
        const dx = player.x - m.x;
        const dy = player.y - m.y;
        const rr = PLAYER.radius * 0.8 + m.radius * 0.85;
        if (dx * dx + dy * dy < rr * rr) {
          events |= hurtPlayer(i);
          if (state.over) break;
        }
      }
    }
    return events;
  }

  function reset() {
    const keptBest = state.best;
    const keptStars = state.stars;
    Object.assign(state, freshState());
    state.best = keptBest;
    state.stars = keptStars;
    spawnTimer = 0.8;
  }

  return {
    state,
    step,
    reset,
    fireBullet,
  };
}
