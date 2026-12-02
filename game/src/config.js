// Comet Rush tuning: every number that shapes how the game feels lives here,
// so a balance pass is one file, not a hunt through the world and renderer.
// Field is the fixed logical play area; the renderer letterboxes it to the window.
export const FIELD = { width: 960, height: 600 };
export const STEP = 1 / 60;
export const BEST_KEY = 'comet-rush-best';
export const START_LIVES = 3;

// The salvage rocket.
export const PLAYER = {
  radius: 16,
  accel: 2600,
  maxSpeed: 460,
  drag: 0.86,
  fireCooldown: 0.16,
  rapidCooldown: 0.07,
  invulnSeconds: 2.0,
  bulletSpeed: 640,
};

// Meteors come in three sizes; a big one splits into mediums, a medium into smalls.
export const METEOR = {
  big: { radius: 34, hp: 3, score: 40, gems: 3, speed: 55 },
  med: { radius: 23, hp: 2, score: 25, gems: 2, speed: 85 },
  small: { radius: 14, hp: 1, score: 15, gems: 1, speed: 125 },
};

// Star gems: the score. A pickup inside the combo window raises the multiplier.
// Each gem is worth 10 points before the multiplier; the magnet pulls gems
// inside magnetRadius toward the rocket at magnetSpeed.
export const GEM = {
  radius: 9,
  fallSpeed: 70,
  magnetRadius: 170,
  magnetSpeed: 420,
  comboWindow: 2.2,
  maxCombo: 12,
};

// A wave is cleared once its quota of meteors is destroyed; the next wave spawns
// faster, drifts wider and throws more of them at once.
export const WAVE = {
  baseQuota: 10,
  perWaveQuota: 5,
  baseInterval: 1.05,
  minInterval: 0.34,
  intervalShrink: 0.055,
  clearBonus: 150,
  bannerSeconds: 2.4,
};

// Power-ups fall slowly and are caught on touch; each lasts its own seconds.
export const POWERUP = {
  fallSpeed: 55,
  dropChance: 0.09,
  shieldSeconds: 0,
  rapidSeconds: 9,
  magnetSeconds: 9,
};

// Juice: shake, particles and floating score popups.
export const FX = {
  shakeOnHit: 14,
  shakeOnDeath: 22,
  shakeDecay: 0.88,
  particlesPerHit: 10,
  particlesPerDeath: 26,
};
