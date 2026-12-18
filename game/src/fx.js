// Juice: ember particles, floating damage numbers, card flights into the
// furnace, screen shake and the win flourish. All deterministic from time
// so shot scenes can freeze a perfect frame.
// Classic script (not a module) so the game also runs from file://;
// shared names live on the CC namespace, loaded in order by index.html.
globalThis.CC = globalThis.CC || {};
(() => {
  'use strict';
const fx = {
  particles: [], floaters: [], flights: [], shake: 0, flash: 0, flashColor: '#ff7a1a',
};

function burst(x, y, color, n = 26, speed = 260) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + (i % 5) * 0.37;
    fx.particles.push({
      x, y, vx: Math.cos(a) * speed * (0.35 + (i % 7) / 9),
      vy: Math.sin(a) * speed * 0.7 - 90, life: 0, max: 0.55 + (i % 5) * 0.12,
      size: 2 + (i % 4), color,
    });
  }
}

function floater(x, y, text, color = '#ffc21a', size = 40) {
  fx.floaters.push({ x, y, text, color, size, life: 0, max: 1.15 });
}

function flyCard(card, x, y, tx, ty, kind = 'burn') {
  fx.flights.push({ card, x, y, tx, ty, t: 0, dur: 0.5, kind });
}

function shake(amount) { fx.shake = Math.max(fx.shake, amount); }
function flash(color) { fx.flash = 0.28; fx.flashColor = color; }

function updateFx(dt) {
  for (const p of fx.particles) {
    p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 320 * dt;
  }
  fx.particles = fx.particles.filter((p) => p.life < p.max);
  for (const f of fx.floaters) { f.life += dt; f.y -= 56 * dt; }
  fx.floaters = fx.floaters.filter((f) => f.life < f.max);
  for (const f of fx.flights) f.t += dt / f.dur;
  fx.flights = fx.flights.filter((f) => f.t < 1);
  fx.shake = Math.max(0, fx.shake - dt * 26);
  fx.flash = Math.max(0, fx.flash - dt);
}

// Ambient embers drifting up the court, seeded by index so a frozen shot
// frame still shows a full, composed field.
function drawEmbers(ctx, time, w, h, density = 46) {
  ctx.save();
  for (let i = 0; i < density; i++) {
    const seed = i * 137.5;
    const x = ((seed * 7.13) % w) + Math.sin(time * 0.7 + i) * 14;
    const y = h - (((seed + time * (18 + (i % 5) * 7)) % (h + 40)));
    const r = 1 + (i % 3);
    ctx.globalAlpha = 0.16 + 0.3 * (0.5 + 0.5 * Math.sin(time * 2 + i * 1.7));
    ctx.fillStyle = i % 4 === 0 ? '#ffc21a' : '#ff7a1a';
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawFx(ctx) {
  ctx.save();
  for (const p of fx.particles) {
    ctx.globalAlpha = 1 - p.life / p.max;
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of fx.floaters) {
    const a = 1 - f.life / f.max;
    ctx.globalAlpha = a;
    ctx.font = `900 ${f.size}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(10,8,6,0.85)';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.restore();
  if (fx.flash > 0) {
    ctx.save();
    ctx.globalAlpha = fx.flash * 0.55;
    ctx.fillStyle = fx.flashColor;
    ctx.fillRect(0, 0, 1280, 800);
    ctx.restore();
  }
}

function confettiEmbers(x, y) {
  const colors = ['#ff7a1a', '#ffc21a', '#53d769', '#2fb7e8', '#e8e4ff'];
  colors.forEach((c, i) => burst(x + (i - 2) * 130, y, c, 30, 340));
}
  Object.assign(globalThis.CC, { fx, burst, floater, flyCard, shake, flash, updateFx, drawEmbers, drawFx, confettiEmbers });
})();
