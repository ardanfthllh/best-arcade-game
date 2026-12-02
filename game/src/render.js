// Comet Rush renderer: one canvas, all art drawn in code — no image files.
// A neon-on-deep-space look: violet nebula glow, parallax twinkling stars,
// craggy orange meteors, a mint-green salvage rocket with a live flame, and
// diamond star gems. The HUD is always legible at a glance: big score across
// the top, ship icons for lives in the top-left corner, the wave number top
// right, and the combo multiplier under the score.
import { FIELD, PLAYER, START_LIVES } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const BG_TOP = '#0b1030';
const BG_BOTTOM = '#05060f';
const NEBULA = [
  { x: 0.2, y: 0.25, r: 260, color: 'rgba(88, 60, 220, 0.20)' },
  { x: 0.85, y: 0.6, r: 300, color: 'rgba(255, 90, 120, 0.12)' },
  { x: 0.6, y: 0.9, r: 240, color: 'rgba(40, 180, 200, 0.12)' },
];

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    scale = Math.min(w / FIELD.width, h / FIELD.height) * dpr;
    offsetX = (canvas.width - FIELD.width * scale) / 2;
    offsetY = (canvas.height - FIELD.height * scale) / 2;
  }

  function toField(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;
    return { x: (x - offsetX) / scale, y: (y - offsetY) / scale };
  }

  function drawBackground(state) {
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    g.addColorStop(0, BG_TOP);
    g.addColorStop(1, BG_BOTTOM);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const n of NEBULA) {
      const rg = ctx.createRadialGradient(
        n.x * FIELD.width, n.y * FIELD.height, 0,
        n.x * FIELD.width, n.y * FIELD.height, n.r,
      );
      rg.addColorStop(0, n.color);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }
    for (const s of state.stars) {
      const a = 0.35 + 0.65 * Math.abs(Math.sin(s.twinkle));
      ctx.globalAlpha = a * (0.4 + s.layer * 0.6);
      ctx.fillStyle = s.layer > 0.8 ? '#cfe8ff' : '#ffffff';
      ctx.fillRect(s.x, s.y, s.size, s.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawMeteor(m) {
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.rotate(m.angle);
    ctx.beginPath();
    const spikes = 9;
    for (let i = 0; i <= spikes; i += 1) {
      const a = (i / spikes) * Math.PI * 2;
      const wob = 0.82 + 0.18 * Math.sin(m.points + i * 2.7);
      const r = m.radius * wob;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    const grad = ctx.createRadialGradient(-m.radius * 0.3, -m.radius * 0.3, m.radius * 0.1, 0, 0, m.radius);
    grad.addColorStop(0, '#ffcf8a');
    grad.addColorStop(0.55, '#e07b39');
    grad.addColorStop(1, '#7a2f16');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255, 190, 120, 0.55)';
    ctx.stroke();
    // Craters: darker pits that make each rock read as a rock, not a circle.
    ctx.fillStyle = 'rgba(90, 30, 10, 0.55)';
    ctx.beginPath();
    ctx.arc(-m.radius * 0.3, m.radius * 0.15, m.radius * 0.22, 0, Math.PI * 2);
    ctx.arc(m.radius * 0.35, -m.radius * 0.3, m.radius * 0.16, 0, Math.PI * 2);
    ctx.arc(m.radius * 0.1, m.radius * 0.45, m.radius * 0.13, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawShip(x, y, tilt, flame, shield, invuln, ghost) {
    ctx.save();
    ctx.translate(x, y);
    if (ghost) ctx.globalAlpha = 0.35 + 0.25 * Math.sin(Date.now() / 90);
    ctx.rotate(tilt);
    // Engine flame, flickering with the frame.
    const flameLen = 22 + flame * 14;
    const fg = ctx.createLinearGradient(0, 12, 0, 12 + flameLen);
    fg.addColorStop(0, '#ffe066');
    fg.addColorStop(0.5, '#ff9f43');
    fg.addColorStop(1, 'rgba(255, 80, 40, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-6, 12);
    ctx.lineTo(0, 12 + flameLen);
    ctx.lineTo(6, 12);
    ctx.closePath();
    ctx.fill();
    // Hull: a mint salvage rocket with a warm nose and a glass canopy.
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.quadraticCurveTo(11, -6, 11, 8);
    ctx.lineTo(5, 14);
    ctx.lineTo(-5, 14);
    ctx.lineTo(-11, 8);
    ctx.quadraticCurveTo(-11, -6, 0, -22);
    ctx.closePath();
    const hg = ctx.createLinearGradient(0, -22, 0, 14);
    hg.addColorStop(0, '#b8ffe0');
    hg.addColorStop(0.5, '#2fd6a3');
    hg.addColorStop(1, '#0f7a5c');
    ctx.fillStyle = hg;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(220, 255, 240, 0.8)';
    ctx.stroke();
    ctx.fillStyle = '#dff6ff';
    ctx.beginPath();
    ctx.ellipse(0, -6, 4.5, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    // Side fins.
    ctx.fillStyle = '#ff6b81';
    ctx.beginPath();
    ctx.moveTo(-11, 4);
    ctx.lineTo(-20, 16);
    ctx.lineTo(-11, 13);
    ctx.closePath();
    ctx.moveTo(11, 4);
    ctx.lineTo(20, 16);
    ctx.lineTo(11, 13);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    if (shield) {
      ctx.save();
      ctx.translate(x, y);
      ctx.globalAlpha = 0.75;
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#7ee7ff';
      ctx.beginPath();
      ctx.arc(0, 0, 30, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 0.12;
      ctx.fillStyle = '#7ee7ff';
      ctx.fill();
      ctx.restore();
    }
  }

  function drawGem(g) {
    ctx.save();
    ctx.translate(g.x, g.y);
    ctx.rotate(g.spin);
    ctx.shadowColor = '#7dffb2';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#a8ffcb';
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(7, 0);
    ctx.lineTo(0, 11);
    ctx.lineTo(-7, 0);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(3.5, 0);
    ctx.lineTo(0, 6);
    ctx.lineTo(-3.5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawPowerup(p) {
    const colors = { shield: '#7ee7ff', rapid: '#ffb3ff', magnet: '#ffe066' };
    const labels = { shield: 'S', rapid: 'R', magnet: 'M' };
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(Math.sin(p.spin) * 0.2);
    ctx.shadowColor = colors[p.kind];
    ctx.shadowBlur = 14;
    ctx.fillStyle = 'rgba(10, 12, 30, 0.9)';
    ctx.strokeStyle = colors[p.kind];
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = colors[p.kind];
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labels[p.kind], 0, 1);
    ctx.restore();
  }

  function drawHud(state, screen) {
    // Score, big and centred across the top.
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(125, 255, 178, 0.7)';
    ctx.shadowBlur = 10;
    ctx.fillText(String(state.score).padStart(6, '0'), FIELD.width / 2, 10);
    ctx.shadowBlur = 0;
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillStyle = '#9fb4d8';
    ctx.fillText('S C O R E', FIELD.width / 2, 46);
    // Best score, small, under the score label's right.
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = '#7d8db0';
    ctx.fillText(`BEST ${Math.max(state.best, state.score)}`, FIELD.width / 2, 62);

    // Lives: ship icons in the top-left corner.
    ctx.textAlign = 'left';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillStyle = '#9fb4d8';
    ctx.fillText('SHIPS', 16, 12);
    for (let i = 0; i < START_LIVES; i += 1) {
      ctx.save();
      ctx.translate(26 + i * 30, 40);
      ctx.scale(0.55, 0.55);
      if (i < state.lives) {
        ctx.globalAlpha = 1;
        drawShip(0, 0, 0, 0.5, false, 0, false);
      } else {
        ctx.globalAlpha = 0.22;
        drawShip(0, 0, 0, 0, false, 0, false);
      }
      ctx.restore();
    }

    // Wave number, top right.
    ctx.textAlign = 'right';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillStyle = '#9fb4d8';
    ctx.fillText('WAVE', FIELD.width - 16, 12);
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillStyle = '#ffd166';
    ctx.fillText(String(state.wave), FIELD.width - 16, 24);

    // Combo multiplier under the score when a chain is running.
    if (state.combo >= 3) {
      const frac = state.comboTimer / 2.2;
      ctx.textAlign = 'center';
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.fillStyle = state.multiplier >= 3 ? '#ffb3ff' : '#7dffb2';
      ctx.fillText(`COMBO x${state.multiplier}  (${state.combo})`, FIELD.width / 2, 82);
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(FIELD.width / 2 - 60, 104, 120, 5);
      ctx.fillStyle = '#7dffb2';
      ctx.fillRect(FIELD.width / 2 - 60, 104, 120 * frac, 5);
    }

    // Active power-up timers, bottom left.
    const player = state.player;
    const active = [];
    if (player.shield) active.push(['SHIELD', '#7ee7ff', 1]);
    if (player.rapidTimer > 0) active.push(['RAPID', '#ffb3ff', player.rapidTimer / 9]);
    if (player.magnetTimer > 0) active.push(['MAGNET', '#ffe066', player.magnetTimer / 9]);
    ctx.textAlign = 'left';
    active.forEach((entry, i) => {
      const y = FIELD.height - 18 - i * 20;
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.fillStyle = entry[1];
      ctx.fillText(entry[0], 16, y - 10);
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(86, y - 9, 70, 6);
      ctx.fillStyle = entry[1];
      ctx.fillRect(86, y - 9, 70 * entry[2], 6);
    });

    // Wave banner, centre screen.
    if (state.bannerTimer > 0 && screen === SCREEN_PLAY) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, state.bannerTimer);
      ctx.textAlign = 'center';
      ctx.font = 'bold 30px system-ui, sans-serif';
      ctx.fillStyle = '#ffd166';
      ctx.shadowColor = 'rgba(255, 209, 102, 0.8)';
      ctx.shadowBlur = 16;
      ctx.fillText(state.banner, FIELD.width / 2, FIELD.height / 2 - 60);
      ctx.restore();
    }
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = 'rgba(6, 8, 24, 0.82)';
    ctx.strokeStyle = 'rgba(125, 255, 178, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 18);
    ctx.fill();
    ctx.stroke();
  }

  function drawTitle(state, best) {
    panel(FIELD.width / 2 - 330, 92, 660, 340);
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(125, 255, 178, 0.9)';
    ctx.shadowBlur = 22;
    ctx.fillStyle = '#7dffb2';
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.fillText('COMET RUSH', FIELD.width / 2, 118);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText('BLAST THE METEORS  ·  CATCH THE STAR GEMS', FIELD.width / 2, 196);
    ctx.fillStyle = '#dfe8ff';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('Steer with WASD / arrows or the mouse. Hold SPACE or click to fire.', FIELD.width / 2, 238);
    ctx.fillText('Chain quick gem pickups to raise your combo multiplier up to x5.', FIELD.width / 2, 264);
    ctx.fillText('Grab S for shield, R for rapid fire, M for a gem magnet. 3 ships. Good luck.', FIELD.width / 2, 290);
    ctx.fillStyle = '#9fb4d8';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(best > 0 ? `BEST SCORE  ${best}` : 'NO BEST SCORE YET — SET ONE', FIELD.width / 2, 330);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px system-ui, sans-serif';
    const blink = 0.8 + 0.2 * Math.sin(Date.now() / 280);
    ctx.globalAlpha = blink;
    ctx.fillText('PRESS SPACE OR CLICK TO START', FIELD.width / 2, 378);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#7d8db0';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText('P pauses  ·  an original arcade game, built for make.fun', FIELD.width / 2, 448);
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(4, 5, 14, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(FIELD.width / 2 - 300, 130, 600, 300);
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(255, 93, 93, 0.9)';
    ctx.shadowBlur = 20;
    ctx.fillStyle = '#ff5d5d';
    ctx.font = 'bold 56px system-ui, sans-serif';
    ctx.fillText('GAME OVER', FIELD.width / 2, 158);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#9fb4d8';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('FINAL SCORE', FIELD.width / 2, 232);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 58px system-ui, sans-serif';
    ctx.fillText(String(state.score), FIELD.width / 2, 252);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText(`BEST  ${best}    ·    WAVE ${state.wave}    ·    ${state.destroyedTotal} METEORS BLASTED`, FIELD.width / 2, 330);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px system-ui, sans-serif';
    const blink = 0.8 + 0.2 * Math.sin(Date.now() / 280);
    ctx.globalAlpha = blink;
    ctx.fillText('PRESS SPACE OR CLICK TO FLY AGAIN', FIELD.width / 2, 384);
    ctx.globalAlpha = 1;
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(4, 5, 14, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 48px system-ui, sans-serif';
    ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2 - 20);
    ctx.fillStyle = '#9fb4d8';
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillText('Press P or Space to keep flying', FIELD.width / 2, FIELD.height / 2 + 22);
  }

  function draw(state, screen, best) {
    resize();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#05060f';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
    // Letterbox clip: nothing draws outside the field.
    ctx.beginPath();
    ctx.rect(0, 0, FIELD.width, FIELD.height);
    ctx.clip();
    const shake = state.shake;
    if (shake > 0.2) {
      ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    }
    drawBackground(state);
    for (const m of state.meteors) drawMeteor(m);
    for (const g of state.gems) drawGem(g);
    for (const p of state.powerups) drawPowerup(p);
    for (const b of state.bullets) {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.shadowColor = '#ffe066';
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#fff3b0';
      ctx.beginPath();
      ctx.ellipse(0, 0, 3.5, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (screen !== SCREEN_OVER) {
      const player = state.player;
      drawShip(player.x, player.y, player.tilt, player.flame, player.shield, player.invuln, player.invuln > 0);
    }
    for (const t of state.texts) {
      ctx.globalAlpha = Math.max(0, t.life / t.maxLife);
      ctx.textAlign = 'center';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
    drawHud(state, screen);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_OVER) drawOver(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
  }

  return { draw, resize, toField };
}
