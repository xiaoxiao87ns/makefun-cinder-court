// The court table: banners, felt, the big brass furnace (the one saturated
// focus), opponent portraits, HUD plates and the full duel screen assembly.
// Classic script (not a module) so the game also runs from file://;
// shared names live on the CC namespace, loaded in order by index.html.
globalThis.CC = globalThis.CC || {};
(() => {
  'use strict';
  const { VIEW_W, VIEW_H, SUITS, PALETTE, COUNTS_LINE, COURTS, counters, COUNTER_WHEEL, wheelRoles, BRACE_VALUE, BRACE_THRESHOLD, favouredSuit, CARD_BY_ID, RELIC_BY_ID, drawCard, drawIntentCard, drawSuitIcon, rr, wrapText, forecast, heatCap, cardCost, intentOf, drawEmbers, fx } = globalThis.CC;
const FURNACE = { x: 36, y: 196, w: 300, h: 356, cx: 186, cy: 380 };
const OPP_BOX = { x: 936, y: 196, w: 308, h: 356, cx: 1090, cy: 350 };
const HAND_Y = 570, CARD_W = 148, CARD_H = 205, HAND_X = 356, HAND_STEP = 158;

function handCardRect(i) {
  return { x: HAND_X + i * HAND_STEP, y: HAND_Y, w: CARD_W, h: CARD_H };
}

function drawBackground(ctx, G, courtIndex = 0, opts = {}) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, '#1c3038');
  grad.addColorStop(0.55, '#22383a');
  grad.addColorStop(1, '#14261e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // teal-and-gold court arches behind the table, brighter than the felt
  ctx.save();
  const archGlow = ctx.createRadialGradient(640, 300, 80, 640, 420, 700);
  archGlow.addColorStop(0, 'rgba(127,220,255,0.16)');
  archGlow.addColorStop(0.6, 'rgba(242,192,99,0.08)');
  archGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = archGlow;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  for (const [r, style, lw] of [
    [560, 'rgba(47,183,232,0.28)', 30],
    [592, 'rgba(242,192,99,0.55)', 4],
    [528, 'rgba(242,192,99,0.35)', 3],
    [496, 'rgba(127,220,255,0.18)', 16],
  ]) {
    ctx.strokeStyle = style;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.arc(640, 470, r, Math.PI, 0);
    ctx.stroke();
  }
  // gold studs along the inner arch
  for (let i = 0; i <= 12; i++) {
    const a = Math.PI + (i / 12) * Math.PI;
    ctx.beginPath();
    ctx.arc(640 + Math.cos(a) * 528, 470 + Math.sin(a) * 528, 5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(242,192,99,0.8)';
    ctx.fill();
  }
  // columns
  for (const cx of [70, 1210]) {
    ctx.fillStyle = '#2a3d42';
    ctx.fillRect(cx - 26, 120, 52, 560);
    ctx.fillStyle = '#38525a';
    ctx.fillRect(cx - 34, 104, 68, 22);
    ctx.fillRect(cx - 34, 664, 68, 22);
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(cx - 18, 126, 8, 532);
    ctx.fillStyle = 'rgba(242,192,99,0.5)';
    ctx.fillRect(cx - 34, 126, 68, 3);
    ctx.fillRect(cx - 34, 661, 68, 3);
  }
  // suit banners hanging from the arch
  const suits = opts.banners === false ? [] : ['ember', 'tide', 'thorn', 'glass'];
  suits.forEach((suit, i) => {
    const bx = 250 + i * 260, by = 52;
    ctx.fillStyle = SUITS[suit].deep;
    ctx.beginPath();
    ctx.moveTo(bx - 34, by); ctx.lineTo(bx + 34, by); ctx.lineTo(bx + 34, by + 92);
    ctx.lineTo(bx, by + 72); ctx.lineTo(bx - 34, by + 92); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = SUITS[suit].color; ctx.lineWidth = 2; ctx.stroke();
    drawSuitIcon(ctx, suit, bx, by + 38, 40);
  });
  // felt table
  ctx.beginPath();
  ctx.ellipse(640, 800, 760, 330, 0, Math.PI, 0);
  const felt = ctx.createRadialGradient(640, 620, 120, 640, 800, 760);
  felt.addColorStop(0, '#356854');
  felt.addColorStop(1, '#1a3328');
  ctx.fillStyle = felt; ctx.fill();
  ctx.strokeStyle = 'rgba(201,138,46,0.5)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(640, 800, 640, 262, 0, Math.PI, 0);
  ctx.strokeStyle = 'rgba(255,255,255,0.07)'; ctx.lineWidth = 2; ctx.stroke();
  // court name watermark
  ctx.fillStyle = 'rgba(243,233,210,0.05)';
  ctx.font = '900 64px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(COURTS[courtIndex].name.toUpperCase(), 640, 430);
  ctx.restore();
  drawEmbers(ctx, G.time, VIEW_W, VIEW_H);
}

function drawButton(ctx, G, x, y, w, h, label, action, opts = {}) {
  const hover = G.mouse && G.mouse.x >= x && G.mouse.x <= x + w && G.mouse.y >= y && G.mouse.y <= y + h;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  if (opts.primary) { grad.addColorStop(0, '#ff9a2e'); grad.addColorStop(1, '#d95d04'); }
  else if (opts.active) { grad.addColorStop(0, '#ffc21a'); grad.addColorStop(1, '#e08a00'); }
  else { grad.addColorStop(0, hover ? '#33334a' : '#282838'); grad.addColorStop(1, '#1b1b28'); }
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = grad; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = opts.primary || opts.active ? PALETTE.brassLight : PALETTE.panelEdge;
  rr(ctx, x, y, w, h, 12); ctx.stroke();
  ctx.fillStyle = opts.primary || opts.active ? '#1a0e02' : PALETTE.parchment;
  ctx.font = `900 ${opts.fontSize || 20}px Georgia, serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const lines = label.split('\n');
  lines.forEach((l, i) => ctx.fillText(l, x + w / 2, y + h / 2 + (i - (lines.length - 1) / 2) * (opts.fontSize || 20) * 1.15));
  ctx.restore();
  G.regions.push({ x, y, w, h, action, data: opts.data });
  return hover;
}

function drawHpBar(ctx, x, y, w, hp, maxHp, color = '#53d769') {
  ctx.save();
  rr(ctx, x, y, w, 22, 11);
  ctx.fillStyle = 'rgba(8,8,12,0.8)'; ctx.fill();
  const frac = Math.max(0, Math.min(1, hp / maxHp));
  if (frac > 0) {
    rr(ctx, x + 2, y + 2, (w - 4) * frac, 18, 9);
    ctx.fillStyle = frac < 0.28 ? PALETTE.danger : color; ctx.fill();
  }
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2;
  rr(ctx, x, y, w, 22, 11); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 16px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 4;
  ctx.fillText(`${Math.max(0, hp)} / ${maxHp} HP`, x + w / 2, y + 12);
  ctx.restore();
}

// The furnace: brass body, chimney, arched mouth with layered flames that
// grow with HEAT, and a gauge reading x1..x5 in huge numerals.
function drawFurnace(ctx, G, x, y, w, h, heat, cap = 5) {
  const cx = x + w / 2;
  const t = G.time;
  ctx.save();
  // glow halo, stronger with heat
  const glowR = w * 0.98;
  const glow = ctx.createRadialGradient(cx, y + h * 0.55, 20, cx, y + h * 0.55, glowR);
  glow.addColorStop(0, `rgba(255,122,26,${0.20 + heat * 0.07})`);
  glow.addColorStop(1, 'rgba(255,122,26,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - glowR, y + h * 0.55 - glowR, glowR * 2, glowR * 2);
  // chimney
  ctx.fillStyle = '#4a3421';
  ctx.fillRect(cx - w * 0.11, y - 4, w * 0.22, h * 0.20);
  ctx.fillStyle = '#8a5f2e';
  ctx.fillRect(cx - w * 0.11, y - 4, w * 0.07, h * 0.20);
  ctx.fillStyle = '#6b4a2a';
  ctx.fillRect(cx - w * 0.16, y - 12, w * 0.32, 14);
  ctx.fillStyle = '#3d2708';
  ctx.fillRect(cx - w * 0.11, y + h * 0.10, w * 0.22, 6);
  // smoke puffs
  for (let i = 0; i < 4; i++) {
    const ph = (t * 0.35 + i * 0.27) % 1;
    ctx.globalAlpha = 0.16 * (1 - ph);
    ctx.fillStyle = '#b8b4c8';
    ctx.beginPath();
    ctx.arc(cx + Math.sin(t + i * 2) * 12, y - 18 - ph * 62, 10 + ph * 22, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // body: riveted brass drum
  const bodyY = y + h * 0.14, bodyH = h * 0.72;
  const brass = ctx.createLinearGradient(x, bodyY, x + w, bodyY);
  brass.addColorStop(0, '#7a4d16');
  brass.addColorStop(0.28, '#c98a2e');
  brass.addColorStop(0.52, '#f2c063');
  brass.addColorStop(0.78, '#a86f1e');
  brass.addColorStop(1, '#5f3c10');
  ctx.beginPath();
  ctx.moveTo(x + w * 0.08, bodyY + bodyH);
  ctx.quadraticCurveTo(x, bodyY + bodyH * 0.4, x + w * 0.16, bodyY + 8);
  ctx.quadraticCurveTo(cx, bodyY - h * 0.07, x + w * 0.84, bodyY + 8);
  ctx.quadraticCurveTo(x + w, bodyY + bodyH * 0.4, x + w * 0.92, bodyY + bodyH);
  ctx.closePath();
  ctx.fillStyle = brass; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#3d2708'; ctx.stroke();
  // bands + rivets
  for (const fy of [0.16, 0.86]) {
    ctx.fillStyle = 'rgba(61,39,8,0.55)';
    ctx.fillRect(x + w * 0.06, bodyY + bodyH * fy, w * 0.88, 7);
  }
  ctx.fillStyle = '#ffe2a8';
  for (let i = 0; i < 9; i++) {
    const rx = x + w * (0.12 + i * 0.095);
    for (const fy of [0.16, 0.86]) {
      ctx.beginPath(); ctx.arc(rx, bodyY + bodyH * fy + 3.5, 3, 0, Math.PI * 2); ctx.fill();
    }
  }
  // arched mouth with fire — wide and tall, the saturated focus
  const mw = w * 0.68, mh = bodyH * 0.60, mx = cx - mw / 2, my = bodyY + bodyH * 0.24;
  ctx.beginPath();
  ctx.moveTo(mx, my + mh);
  ctx.lineTo(mx, my + mh * 0.35);
  ctx.quadraticCurveTo(cx, my - mh * 0.42, mx + mw, my + mh * 0.35);
  ctx.lineTo(mx + mw, my + mh);
  ctx.closePath();
  const fireGrad = ctx.createRadialGradient(cx, my + mh, 8, cx, my + mh, mw);
  fireGrad.addColorStop(0, '#fff3c4');
  fireGrad.addColorStop(0.35, '#ffc21a');
  fireGrad.addColorStop(0.7, '#ff7a1a');
  fireGrad.addColorStop(1, '#7a1e02');
  ctx.fillStyle = fireGrad; ctx.fill();
  ctx.save();
  ctx.clip();
  // layered flame tongues, height scales with heat
  const layers = [
    { color: 'rgba(214,64,4,0.85)', scale: 1.0, n: 7 },
    { color: 'rgba(255,122,26,0.9)', scale: 0.78, n: 6 },
    { color: 'rgba(255,194,26,0.95)', scale: 0.55, n: 5 },
    { color: 'rgba(255,243,196,0.95)', scale: 0.34, n: 4 },
  ];
  for (const layer of layers) {
    ctx.fillStyle = layer.color;
    for (let i = 0; i < layer.n; i++) {
      const fx0 = mx + (i + 0.5) * (mw / layer.n);
      const flick = 0.82 + 0.18 * Math.sin(t * 7 + i * 2.4 + layer.scale * 9);
      const fh = mh * (0.50 + heat * 0.14) * layer.scale * flick;
      const fw = (mw / layer.n) * 0.72;
      ctx.beginPath();
      ctx.moveTo(fx0 - fw / 2, my + mh);
      ctx.quadraticCurveTo(fx0 - fw * 0.3, my + mh - fh * 0.55, fx0 + Math.sin(t * 5 + i) * 5, my + mh - fh);
      ctx.quadraticCurveTo(fx0 + fw * 0.3, my + mh - fh * 0.55, fx0 + fw / 2, my + mh);
      ctx.closePath(); ctx.fill();
    }
  }
  // coals
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 ? '#2a1408' : '#571f04';
    ctx.beginPath();
    ctx.ellipse(mx + 14 + i * (mw - 28) / 7, my + mh - 7, 13, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.lineWidth = 5; ctx.strokeStyle = '#3d2708';
  ctx.beginPath();
  ctx.moveTo(mx, my + mh);
  ctx.lineTo(mx, my + mh * 0.35);
  ctx.quadraticCurveTo(cx, my - mh * 0.42, mx + mw, my + mh * 0.35);
  ctx.lineTo(mx + mw, my + mh);
  ctx.stroke();
  // legs
  ctx.fillStyle = '#4a3421';
  ctx.fillRect(x + w * 0.14, bodyY + bodyH, 16, h * 0.09);
  ctx.fillRect(x + w * 0.86 - 16, bodyY + bodyH, 16, h * 0.09);
  // heat gauge plate
  const gy = y + h * 0.885;
  rr(ctx, cx - w * 0.34, gy, w * 0.68, h * 0.115, 10);
  ctx.fillStyle = 'rgba(12,8,4,0.88)'; ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = PALETTE.brass; ctx.stroke();
  ctx.fillStyle = PALETTE.furnaceHot;
  ctx.font = `900 ${h * 0.085}px Georgia, serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(`HEAT x${heat}`, cx - w * 0.10, gy + h * 0.06);
  // heat pips
  for (let i = 0; i < cap; i++) {
    const px = cx + w * 0.13 + i * w * 0.045;
    ctx.beginPath(); ctx.arc(px, gy + h * 0.06, w * 0.017, 0, Math.PI * 2);
    ctx.fillStyle = i < heat ? PALETTE.furnace : 'rgba(255,255,255,0.18)';
    ctx.fill();
  }
  ctx.restore();
}

// Opponent portrait: robed silhouette with a distinct headpiece per duelist,
// glowing suit-coloured eyes, big enough to read at thumbnail size.
function drawPortrait(ctx, G, opp, x, y, w, h) {
  const cx = x + w / 2;
  const suit = SUITS[opp.suit];
  ctx.save();
  // arched window backdrop
  ctx.beginPath();
  ctx.moveTo(x + 8, y + h);
  ctx.lineTo(x + 8, y + h * 0.32);
  ctx.quadraticCurveTo(cx, y - h * 0.10, x + w - 8, y + h * 0.32);
  ctx.lineTo(x + w - 8, y + h);
  ctx.closePath();
  const bg = ctx.createRadialGradient(cx, y + h * 0.42, 20, cx, y + h * 0.42, w * 0.75);
  bg.addColorStop(0, suit.color);
  bg.addColorStop(0.45, suit.deep);
  bg.addColorStop(1, '#16262e');
  ctx.fillStyle = bg; ctx.fill();
  ctx.save(); ctx.clip();
  ctx.globalAlpha = 0.16;
  drawSuitIcon(ctx, opp.suit, cx, y + h * 0.40, w * 0.85, suit.color);
  ctx.globalAlpha = 1;
  // stained-glass rays fanning behind the head, court-coloured
  ctx.save();
  ctx.translate(cx, y + h * 0.40);
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6);
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.045)' : suit.color;
    ctx.globalAlpha = i % 2 ? 1 : 0.07;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w * 0.62, -w * 0.085);
    ctx.lineTo(w * 0.62, w * 0.085);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
  // hanging bead strings framing the arch
  for (const dir of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const bx = cx + dir * w * 0.40 + Math.sin(i * 1.3 + dir) * 3;
      const by = y + h * 0.10 + i * h * 0.052;
      ctx.beginPath(); ctx.arc(bx, by, i % 3 === 2 ? 4.5 : 3, 0, Math.PI * 2);
      ctx.fillStyle = i % 3 === 2 ? suit.color : opp.trim;
      ctx.globalAlpha = 0.75; ctx.fill(); ctx.globalAlpha = 1;
    }
  }
  const bob = Math.sin(G.time * 1.6) * 4;
  const headY = y + h * 0.38 + bob;
  const headR = w * 0.19;
  // robe
  const robe = ctx.createLinearGradient(x, headY, x, y + h);
  robe.addColorStop(0, opp.robe);
  robe.addColorStop(0.55, opp.robe);
  robe.addColorStop(1, '#14141e');
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.16, headY + headR * 0.7);
  ctx.quadraticCurveTo(cx - w * 0.46, y + h * 0.78, cx - w * 0.48, y + h);
  ctx.lineTo(cx + w * 0.48, y + h);
  ctx.quadraticCurveTo(cx + w * 0.46, y + h * 0.78, cx + w * 0.16, headY + headR * 0.7);
  ctx.quadraticCurveTo(cx, headY + headR * 1.25, cx - w * 0.16, headY + headR * 0.7);
  ctx.closePath();
  ctx.fillStyle = robe; ctx.fill();
  ctx.fillStyle = opp.trim; ctx.globalAlpha = 0.13; ctx.fill(); ctx.globalAlpha = 1;
  ctx.lineWidth = 3; ctx.strokeStyle = opp.trim; ctx.globalAlpha = 0.55; ctx.stroke(); ctx.globalAlpha = 1;
  // inner robe panel catching furnace light
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.13, headY + headR * 0.9);
  ctx.lineTo(cx + w * 0.13, headY + headR * 0.9);
  ctx.lineTo(cx + w * 0.20, y + h);
  ctx.lineTo(cx - w * 0.20, y + h);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255,220,180,0.10)'; ctx.fill();
  ctx.strokeStyle = opp.trim; ctx.lineWidth = 2.5; ctx.globalAlpha = 0.8;
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.13, headY + headR * 0.9); ctx.lineTo(cx - w * 0.20, y + h);
  ctx.moveTo(cx + w * 0.13, headY + headR * 0.9); ctx.lineTo(cx + w * 0.20, y + h);
  ctx.stroke(); ctx.globalAlpha = 1;
  // robe trim + sash
  ctx.strokeStyle = opp.trim; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.16, headY + headR * 0.7);
  ctx.quadraticCurveTo(cx, headY + headR * 1.3, cx + w * 0.16, headY + headR * 0.7);
  ctx.stroke();
  ctx.fillStyle = opp.trim;
  ctx.globalAlpha = 0.7;
  ctx.fillRect(cx - w * 0.24, y + h * 0.84, w * 0.48, 6);
  ctx.globalAlpha = 1;
  // shaded robe folds falling from the waist to the hem
  for (const f of [-0.34, -0.20, 0.20, 0.34]) {
    ctx.strokeStyle = 'rgba(0,0,0,0.38)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + w * f * 0.55, y + h * 0.72);
    ctx.quadraticCurveTo(cx + w * f * 0.85, y + h * 0.88, cx + w * f, y + h);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,235,200,0.10)'; ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx + w * f * 0.55 + 6, y + h * 0.72);
    ctx.quadraticCurveTo(cx + w * f * 0.85 + 6, y + h * 0.88, cx + w * f + 6, y + h);
    ctx.stroke();
  }
  // trim piping down the robe opening, with studs
  for (const dir of [-1, 1]) {
    ctx.strokeStyle = opp.trim; ctx.lineWidth = 2.5; ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.moveTo(cx + dir * w * 0.055, headY + headR * 1.05);
    ctx.quadraticCurveTo(cx + dir * w * 0.10, y + h * 0.80, cx + dir * w * 0.13, y + h);
    ctx.stroke(); ctx.globalAlpha = 1;
    for (let i = 0; i < 4; i++) {
      const sy = y + h * (0.74 + i * 0.075);
      ctx.beginPath(); ctx.arc(cx + dir * w * (0.085 + i * 0.012), sy, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = PALETTE.brassLight; ctx.fill();
    }
  }
  // shoulder pauldrons with a suit gem each
  for (const dir of [-1, 1]) {
    const sx = cx + dir * w * 0.255, sy = y + h * 0.62;
    ctx.save();
    ctx.translate(sx, sy); ctx.rotate(dir * 0.42);
    ctx.beginPath(); ctx.ellipse(0, 0, w * 0.088, h * 0.056, 0, 0, Math.PI * 2);
    ctx.fillStyle = opp.robe; ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = opp.trim; ctx.globalAlpha = 0.65; ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.beginPath(); ctx.ellipse(0, 0, w * 0.060, h * 0.036, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.20)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
    drawSuitIcon(ctx, opp.suit, sx, sy, 18, suit.color);
  }
  // medallion on a bead chain over the chest
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const bx = cx + (t - 0.5) * w * 0.30;
    const by = headY + headR * 1.02 + Math.sin(t * Math.PI) * h * 0.085;
    ctx.beginPath(); ctx.arc(bx, by, 3.4, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.brassLight; ctx.fill();
  }
  ctx.beginPath(); ctx.arc(cx, y + h * 0.71, 25, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(10,10,18,0.85)'; ctx.fill();
  ctx.lineWidth = 3.5; ctx.strokeStyle = PALETTE.brassLight; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, y + h * 0.71, 19, 0, Math.PI * 2);
  ctx.lineWidth = 1.5; ctx.strokeStyle = opp.trim; ctx.stroke();
  drawSuitIcon(ctx, opp.suit, cx, y + h * 0.71, 30);
  // belt buckle, hanging tassels and a court pouch
  ctx.fillStyle = PALETTE.brassLight;
  rr(ctx, cx - 17, y + h * 0.84 - 9, 34, 24, 5); ctx.fill();
  ctx.fillStyle = '#3a2c10';
  rr(ctx, cx - 10, y + h * 0.84 - 3, 20, 12, 3); ctx.fill();
  for (const dir of [-1, 1]) {
    ctx.strokeStyle = opp.trim; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx + dir * 24, y + h * 0.84 + 12);
    ctx.lineTo(cx + dir * 29, y + h * 0.84 + 30);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + dir * 29, y + h * 0.84 + 35, 5, 0, Math.PI * 2);
    ctx.fillStyle = suit.color; ctx.fill();
  }
  // hem trim: a band of suit-coloured stitching along the robe bottom
  ctx.strokeStyle = opp.trim; ctx.lineWidth = 3; ctx.globalAlpha = 0.55;
  ctx.setLineDash([9, 7]);
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.40, y + h * 0.965);
  ctx.quadraticCurveTo(cx, y + h * 0.925, cx + w * 0.40, y + h * 0.965);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
  // head
  ctx.beginPath(); ctx.arc(cx, headY, headR, 0, Math.PI * 2);
  const skin = ctx.createRadialGradient(cx - headR * 0.3, headY - headR * 0.3, 6, cx, headY, headR * 1.3);
  skin.addColorStop(0, '#e8c9a8');
  skin.addColorStop(1, '#9a7350');
  ctx.fillStyle = skin; ctx.fill();
  // headpieces
  ctx.fillStyle = opp.robe;
  ctx.strokeStyle = opp.trim;
  if (opp.silhouette === 'horns') {
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + dir * headR * 0.75, headY - headR * 0.55);
      ctx.quadraticCurveTo(cx + dir * headR * 1.9, headY - headR * 1.5, cx + dir * headR * 1.55, headY - headR * 2.15);
      ctx.quadraticCurveTo(cx + dir * headR * 1.05, headY - headR * 1.25, cx + dir * headR * 0.35, headY - headR * 0.95);
      ctx.closePath();
      ctx.fillStyle = '#e8dcc0'; ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2; ctx.stroke();
      // brass rings and a hanging gem on each horn
      for (const t of [0.35, 0.62]) {
        const rx = cx + dir * headR * (0.85 + t * 0.75);
        const ry = headY - headR * (0.95 + t * 0.95);
        ctx.beginPath(); ctx.ellipse(rx, ry, headR * 0.20, headR * 0.10, dir * 0.7, 0, Math.PI * 2);
        ctx.strokeStyle = PALETTE.brassLight; ctx.lineWidth = 4; ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(cx + dir * headR * 1.62, headY - headR * 1.72, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = suit.color; ctx.fill();
    }
  } else if (opp.silhouette === 'antlers') {
    ctx.strokeStyle = '#d8c9a3'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + dir * headR * 0.6, headY - headR * 0.8);
      ctx.quadraticCurveTo(cx + dir * headR * 1.5, headY - headR * 1.7, cx + dir * headR * 1.35, headY - headR * 2.5);
      ctx.moveTo(cx + dir * headR * 1.15, headY - headR * 1.55);
      ctx.lineTo(cx + dir * headR * 1.95, headY - headR * 2.0);
      ctx.moveTo(cx + dir * headR * 1.42, headY - headR * 2.05);
      ctx.lineTo(cx + dir * headR * 2.1, headY - headR * 2.35);
      ctx.stroke();
      // leaves and berries caught in the antlers
      for (const [lx, ly] of [[1.15, 1.62], [1.55, 2.1], [1.95, 2.02], [1.35, 2.42]]) {
        ctx.beginPath();
        ctx.ellipse(cx + dir * headR * lx, headY - headR * ly, 9, 4.5, dir * 0.8, 0, Math.PI * 2);
        ctx.fillStyle = '#53d769'; ctx.globalAlpha = 0.85; ctx.fill(); ctx.globalAlpha = 1;
      }
      for (const [lx, ly] of [[1.3, 1.9], [1.8, 2.25]]) {
        ctx.beginPath(); ctx.arc(cx + dir * headR * lx, headY - headR * ly, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = '#ff4d6d'; ctx.fill();
      }
    }
  } else if (opp.silhouette === 'crown') {
    ctx.beginPath();
    const cw = headR * 1.7, cy0 = headY - headR * 0.72;
    ctx.moveTo(cx - cw / 2, cy0);
    for (let i = 0; i < 5; i++) {
      ctx.lineTo(cx - cw / 2 + (i + 0.5) * (cw / 5), cy0 - headR * (i === 2 ? 1.05 : 0.75));
      ctx.lineTo(cx - cw / 2 + (i + 1) * (cw / 5), cy0);
    }
    ctx.closePath();
    ctx.fillStyle = PALETTE.brassLight; ctx.fill();
    ctx.strokeStyle = '#7a4d16'; ctx.lineWidth = 2.5; ctx.stroke();
    // jewels on every spike tip and along the band
    for (let i = 0; i < 5; i++) {
      const jx = cx - cw / 2 + (i + 0.5) * (cw / 5);
      const jy = cy0 - headR * (i === 2 ? 1.05 : 0.75);
      ctx.beginPath(); ctx.arc(jx, jy - 4, i === 2 ? 7 : 5.5, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 ? suit.color : '#ff4d6d'; ctx.fill();
      ctx.lineWidth = 1.8; ctx.strokeStyle = '#7a4d16'; ctx.stroke();
      ctx.beginPath(); ctx.arc(cx - cw / 2 + (i + 0.5) * (cw / 5), cy0 - headR * 0.16, 4, 0, Math.PI * 2);
      ctx.fillStyle = suit.color; ctx.fill();
    }
    drawSuitIcon(ctx, opp.suit, cx, cy0 - headR * 0.40, 24);
  } else if (opp.silhouette === 'hood' || opp.silhouette === 'veil') {
    ctx.beginPath();
    ctx.arc(cx, headY - headR * 0.12, headR * 1.28, Math.PI * 0.95, Math.PI * 2.05);
    ctx.quadraticCurveTo(cx + headR * 1.15, headY + headR * 1.5, cx + headR * 0.72, headY + headR * 1.15);
    ctx.quadraticCurveTo(cx, headY + headR * 0.55, cx - headR * 0.72, headY + headR * 1.15);
    ctx.quadraticCurveTo(cx - headR * 1.15, headY + headR * 1.5, cx - headR * 1.28, headY - headR * 0.12);
    ctx.closePath();
    ctx.fillStyle = opp.robe; ctx.fill();
    ctx.strokeStyle = opp.trim; ctx.lineWidth = 3.5; ctx.stroke();
    // layered hood folds: two inner arcs of shading and trim
    for (const [fr, alpha] of [[1.12, 0.35], [0.98, 0.55]]) {
      ctx.beginPath();
      ctx.arc(cx, headY - headR * 0.10, headR * fr, Math.PI * 1.02, Math.PI * 1.98);
      ctx.strokeStyle = opp.trim; ctx.globalAlpha = alpha; ctx.lineWidth = 3; ctx.stroke();
      ctx.globalAlpha = 1;
    }
    // pearl-and-gem trim sewn around the hood opening
    for (let i = 0; i <= 12; i++) {
      const a = Math.PI * (1.04 + i * 0.077);
      const bx = cx + Math.cos(a) * headR * 1.20;
      const by = headY - headR * 0.10 + Math.sin(a) * headR * 1.20;
      ctx.beginPath(); ctx.arc(bx, by, i % 3 === 1 ? 4.6 : 3.2, 0, Math.PI * 2);
      ctx.fillStyle = i % 3 === 1 ? suit.color : '#f3e9d2'; ctx.fill();
    }
    // face visible inside the hood opening
    ctx.beginPath();
    ctx.ellipse(cx, headY + headR * 0.10, headR * 0.76, headR * 0.88, 0, 0, Math.PI * 2);
    const hoodSkin = ctx.createRadialGradient(cx - headR * 0.25, headY - headR * 0.25, 6, cx, headY, headR * 1.25);
    hoodSkin.addColorStop(0, '#e8c9a8');
    hoodSkin.addColorStop(1, '#9a7350');
    ctx.fillStyle = hoodSkin; ctx.fill();
    // hair strands escaping at the cheeks
    ctx.strokeStyle = 'rgba(52,34,20,0.6)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (const dir of [-1, 1]) {
      for (const off of [0.62, 0.74]) {
        ctx.beginPath();
        ctx.moveTo(cx + dir * headR * off, headY - headR * 0.55);
        ctx.quadraticCurveTo(cx + dir * headR * (off + 0.10), headY + headR * 0.25,
          cx + dir * headR * off, headY + headR * 0.95);
        ctx.stroke();
      }
    }
    if (opp.silhouette === 'veil') {
      // translucent veil over the lower face, scalloped wave hem,
      // droplet gems where the waves crest
      ctx.beginPath();
      ctx.moveTo(cx - headR * 0.76, headY + headR * 0.16);
      for (let i = 0; i < 4; i++) {
        const wx = cx - headR * 0.76 + (i + 0.5) * headR * 0.38;
        ctx.quadraticCurveTo(wx, headY + headR * 0.34, cx - headR * 0.76 + (i + 1) * headR * 0.38, headY + headR * 0.16);
      }
      ctx.quadraticCurveTo(cx + headR * 0.80, headY + headR * 0.85, cx, headY + headR * 1.02);
      ctx.quadraticCurveTo(cx - headR * 0.80, headY + headR * 0.85, cx - headR * 0.76, headY + headR * 0.16);
      ctx.closePath();
      const veilGrad = ctx.createLinearGradient(cx, headY, cx, headY + headR);
      veilGrad.addColorStop(0, 'rgba(180,225,255,0.34)');
      veilGrad.addColorStop(1, 'rgba(120,190,240,0.16)');
      ctx.fillStyle = veilGrad; ctx.fill();
      ctx.strokeStyle = 'rgba(190,235,255,0.85)'; ctx.lineWidth = 2.5; ctx.stroke();
      for (let i = 0; i < 4; i++) {
        const wx = cx - headR * 0.76 + (i + 0.5) * headR * 0.38;
        ctx.beginPath(); ctx.arc(wx, headY + headR * 0.30, 3, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(220,245,255,0.95)'; ctx.fill();
      }
      // second, longer veil layer falling to the shoulders
      ctx.beginPath();
      ctx.moveTo(cx - headR * 1.05, headY + headR * 0.55);
      ctx.quadraticCurveTo(cx, headY + headR * 1.75, cx + headR * 1.05, headY + headR * 0.55);
      ctx.quadraticCurveTo(cx, headY + headR * 1.30, cx - headR * 1.05, headY + headR * 0.55);
      ctx.closePath();
      ctx.fillStyle = 'rgba(150,210,250,0.13)'; ctx.fill();
      ctx.strokeStyle = 'rgba(170,225,255,0.45)'; ctx.lineWidth = 2; ctx.stroke();
    }
  } else if (opp.silhouette === 'hat') {
    ctx.fillStyle = opp.robe;
    ctx.beginPath(); ctx.ellipse(cx, headY - headR * 0.72, headR * 1.65, headR * 0.34, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(cx - headR * 0.85, headY - headR * 1.75, headR * 1.7, headR * 1.05);
    ctx.fillStyle = opp.trim;
    ctx.fillRect(cx - headR * 0.85, headY - headR * 0.95, headR * 1.7, headR * 0.24);
    // a tall suit-coloured feather and a band buckle
    ctx.beginPath();
    ctx.moveTo(cx + headR * 0.72, headY - headR * 0.95);
    ctx.bezierCurveTo(cx + headR * 1.75, headY - headR * 1.9, cx + headR * 1.95, headY - headR * 2.7,
      cx + headR * 1.55, headY - headR * 3.0);
    ctx.bezierCurveTo(cx + headR * 1.15, headY - headR * 2.2, cx + headR * 0.85, headY - headR * 1.55,
      cx + headR * 0.72, headY - headR * 0.95);
    ctx.closePath();
    ctx.fillStyle = suit.color; ctx.globalAlpha = 0.9; ctx.fill(); ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx + headR * 0.78, headY - headR * 1.0);
    ctx.quadraticCurveTo(cx + headR * 1.35, headY - headR * 2.0, cx + headR * 1.52, headY - headR * 2.92);
    ctx.stroke();
    ctx.fillStyle = PALETTE.brassLight;
    rr(ctx, cx - headR * 0.22, headY - headR * 0.98, headR * 0.44, headR * 0.30, 4); ctx.fill();
    drawSuitIcon(ctx, opp.suit, cx, headY - headR * 0.83, 15, '#3a2c10');
  } else if (opp.silhouette === 'mask') {
    ctx.beginPath(); ctx.arc(cx, headY, headR * 1.02, 0, Math.PI * 2);
    ctx.fillStyle = '#e8e4ff'; ctx.fill();
    ctx.strokeStyle = opp.trim; ctx.lineWidth = 3; ctx.stroke();
    ctx.strokeStyle = 'rgba(75,67,128,0.7)'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - headR * 0.7, headY - headR * 0.8);
    ctx.lineTo(cx - headR * 0.15, headY - headR * 0.1);
    ctx.lineTo(cx - headR * 0.45, headY + headR * 0.55);
    ctx.stroke();
    // filigree swirls, a brow gem and gold cheek studs on the mask
    ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 2.5;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(cx + dir * headR * 0.52, headY + headR * 0.42, headR * 0.20, Math.PI * 0.2, Math.PI * 1.7);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + dir * headR * 0.62, headY - headR * 0.48, headR * 0.14, Math.PI * 1.1, Math.PI * 2.6);
      ctx.stroke();
      ctx.beginPath(); ctx.arc(cx + dir * headR * 0.78, headY + headR * 0.18, 4, 0, Math.PI * 2);
      ctx.fillStyle = PALETTE.brassLight; ctx.fill();
    }
    drawSuitIcon(ctx, opp.suit, cx, headY - headR * 0.62, 24, opp.trim);
  }
  // face shading, brows, nose and earrings (mask keeps its own surface)
  if (opp.silhouette !== 'mask') {
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(cx + dir * headR * 0.52, headY + headR * 0.34, headR * 0.20, headR * 0.13, dir * 0.4, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(190,110,70,0.20)'; ctx.fill();
      ctx.strokeStyle = 'rgba(52,34,20,0.7)'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx + dir * headR * 0.14, headY - headR * 0.26);
      ctx.quadraticCurveTo(cx + dir * headR * 0.38, headY - headR * 0.36, cx + dir * headR * 0.58, headY - headR * 0.24);
      ctx.stroke();
      // earring: brass stud with a suit-coloured drop
      ctx.beginPath(); ctx.arc(cx + dir * headR * 0.94, headY + headR * 0.38, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = PALETTE.brassLight; ctx.fill();
      drawSuitIcon(ctx, opp.suit, cx + dir * headR * 0.94, headY + headR * 0.60, 15, suit.color);
    }
    ctx.strokeStyle = 'rgba(110,70,40,0.65)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + headR * 0.05, headY + headR * 0.08);
    ctx.quadraticCurveTo(cx - headR * 0.04, headY + headR * 0.30, cx + headR * 0.07, headY + headR * 0.36);
    ctx.stroke();
  }
  // circlet with a centre gem for the bare-headed silhouettes
  if (['horns', 'antlers'].includes(opp.silhouette)) {
    ctx.strokeStyle = PALETTE.brassLight; ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, headY - headR * 0.18, headR * 0.92, Math.PI * 1.18, Math.PI * 1.82);
    ctx.stroke();
    drawSuitIcon(ctx, opp.suit, cx, headY - headR * 0.86, 20, suit.color);
  }
  // glowing eyes
  const blink = (G.time % 3.7) > 3.58 ? 0.15 : 1;
  ctx.fillStyle = suit.color;
  ctx.shadowColor = suit.color; ctx.shadowBlur = 12;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(cx + dir * headR * 0.36, headY + headR * 0.02, headR * 0.13, headR * 0.13 * blink, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0;
  // stern mouth
  ctx.strokeStyle = 'rgba(60,35,20,0.8)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - headR * 0.28, headY + headR * 0.52);
  ctx.quadraticCurveTo(cx, headY + headR * 0.42, cx + headR * 0.28, headY + headR * 0.52);
  ctx.stroke();
  ctx.restore(); // unclip
  ctx.lineWidth = 3; ctx.strokeStyle = PALETTE.brass;
  ctx.beginPath();
  ctx.moveTo(x + 8, y + h);
  ctx.lineTo(x + 8, y + h * 0.32);
  ctx.quadraticCurveTo(cx, y - h * 0.10, x + w - 8, y + h * 0.32);
  ctx.lineTo(x + w - 8, y + h);
  ctx.stroke();
  ctx.restore();
}

function drawTopBar(ctx, G, left, center, right) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,10,16,0.82)';
  ctx.fillRect(0, 0, VIEW_W, 48);
  ctx.fillStyle = PALETTE.brass;
  ctx.fillRect(0, 48, VIEW_W, 2);
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.parchment;
  ctx.font = '900 21px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(left, 22, 25);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.brassLight;
  ctx.fillText(center, 640, 25);
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '700 16px Verdana, sans-serif';
  ctx.fillText(right, VIEW_W - 22, 25);
  ctx.restore();
}

function drawRelicShelf(ctx, G, x, y, maxW, showNames = false) {
  const ids = G.player.relics;
  ctx.save();
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '700 13px Verdana, sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(ids.length ? `RELICS (${ids.length}/24)` : 'RELICS — win a boss duel', x, y);
  ids.forEach((id, i) => {
    const relic = RELIC_BY_ID[id];
    const perRow = showNames ? 2 : 8;
    const ix = x + (i % perRow) * (showNames ? maxW / 2 : 38);
    const iy = y + 26 + Math.floor(i / perRow) * (showNames ? 34 : 38);
    ctx.beginPath(); ctx.arc(ix + 14, iy, 14, 0, Math.PI * 2);
    ctx.fillStyle = '#26263a'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = PALETTE.brass; ctx.stroke();
    ctx.fillStyle = PALETTE.brassLight;
    ctx.font = '900 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(relic.name[0], ix + 14, iy + 1);
    if (showNames) {
      ctx.fillStyle = PALETTE.parchment;
      ctx.font = '700 14px Verdana, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(relic.name, ix + 34, iy + 1);
    }
    G.regions.push({ x: ix, y: iy - 14, w: showNames ? maxW / 2 : 30, h: 28, action: 'relic', data: id });
  });
  ctx.restore();
}

// Duel-screen relic plates: named 2-column plates with the short effect,
// filling the top-left panel instead of letter coins in an empty box.
// Plate height adapts so 1..8 relics (and a boss rule line) all fit.
function drawDuelRelics(ctx, G, bossText) {
  const ids = G.player.relics;
  const px = 36, py = 56, pw = 354, ph = 126;
  ctx.save();
  rr(ctx, px, py, pw, ph, 12);
  ctx.fillStyle = 'rgba(16,16,24,0.94)'; ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = PALETTE.brassLight;
  ctx.font = '900 15px Georgia, serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(ids.length ? `RELICS HELD (${ids.length}/24)` : 'RELICS — NONE YET', px + 16, py + 18);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '700 11.5px Verdana, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('click to read', px + pw - 14, py + 18);
  const bossH = bossText ? 24 : 0;
  const top = py + 32;
  const avail = py + ph - 8 - bossH - top;
  if (!ids.length) {
    ctx.fillStyle = '#d8d4e4';
    ctx.font = '14px Verdana, sans-serif';
    ctx.textAlign = 'left';
    wrapText(ctx, 'Win a boss duel to claim one of 24 relics. Until then: burn a card, +1 HEAT, neighbours catch +2 KINDLED.',
      px + 16, top + 16, pw - 32, 20, 3);
  } else {
    const rows = Math.ceil(ids.length / 2);
    const gap = rows >= 4 ? 4 : 7;
    const plateH = Math.min(42, (avail - gap * (rows - 1)) / rows);
    const plateW = (pw - 32 - gap) / 2;
    ids.forEach((id, i) => {
      const relic = RELIC_BY_ID[id];
      const x = px + 16 + (i % 2) * (plateW + gap);
      const y = top + Math.floor(i / 2) * (plateH + gap);
      rr(ctx, x, y, plateW, plateH, 9);
      const grad = ctx.createLinearGradient(x, y, x, y + plateH);
      grad.addColorStop(0, '#2a2438');
      grad.addColorStop(1, '#1a1626');
      ctx.fillStyle = grad; ctx.fill();
      ctx.lineWidth = 1.8; ctx.strokeStyle = 'rgba(201,138,46,0.75)'; ctx.stroke();
      // coin with the relic initial
      const coinR = Math.max(2, Math.min(13, plateH / 2 - 4));
      ctx.beginPath(); ctx.arc(x + 8 + coinR, y + plateH / 2, coinR, 0, Math.PI * 2);
      ctx.fillStyle = '#3a2c10'; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = PALETTE.brassLight; ctx.stroke();
      ctx.fillStyle = PALETTE.brassLight;
      ctx.font = `900 ${coinR + 2}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.fillText(relic.name[0], x + 8 + coinR, y + plateH / 2 + 1);
      const tx = x + 16 + coinR * 2;
      const textW = x + plateW - 7 - tx;
      const fit = (text, weight, size) => {
        let s = size;
        ctx.font = `${weight} ${s}px Verdana, sans-serif`;
        while (ctx.measureText(text).width > textW && s > 9.5) {
          s -= 0.5;
          ctx.font = `${weight} ${s}px Verdana, sans-serif`;
        }
      };
      ctx.textAlign = 'left';
      ctx.fillStyle = PALETTE.parchment;
      if (plateH >= 36) {
        fit(relic.name, '700', 13);
        ctx.fillText(relic.name, tx, y + 14);
        ctx.fillStyle = PALETTE.muted;
        fit(relic.short || relic.text, '400', 11);
        ctx.fillText(relic.short || relic.text, tx, y + 30);
      } else {
        fit(relic.name, '700', Math.min(12.5, plateH - 2));
        ctx.fillText(relic.name, tx, y + plateH / 2 + 1);
      }
      G.regions.push({ x, y, w: plateW, h: plateH, action: 'relic', data: id });
    });
  }
  if (bossText) {
    ctx.fillStyle = PALETTE.furnaceHot;
    let bs = 13.5;
    ctx.font = `700 ${bs}px Verdana, sans-serif`;
    while (ctx.measureText(bossText).width > pw - 32 && bs > 10) {
      bs -= 0.5;
      ctx.font = `700 ${bs}px Verdana, sans-serif`;
    }
    ctx.textAlign = 'left';
    ctx.fillText(bossText, px + 16, py + ph - 14);
  }
  ctx.restore();
}

// The counter-wheel as a physical board entity: Ember > Thorn > Tide >
// Ember clockwise with arrowheads, Glass wild at the centre. The intent
// suit gets a white ring, the suit(s) that counter it glow.
function drawCounterWheel(ctx, cx, cy, r, intentSuit, opts = {}) {
  const roles = wheelRoles(intentSuit);
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r + 13, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(10,14,20,0.88)'; ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = PALETTE.brass; ctx.stroke();
  const nodeR = r * 0.34;
  const pos = {};
  for (const { suit, angle } of COUNTER_WHEEL) {
    pos[suit] = { x: cx + Math.cos(angle) * r * 0.72, y: cy + Math.sin(angle) * r * 0.72, angle };
  }
  // beats arrows along the rim, clockwise
  const order = COUNTER_WHEEL.map((n) => n.suit);
  order.forEach((suit, i) => {
    const next = order[(i + 1) % 3];
    const a0 = pos[suit].angle + 0.42;
    const a1 = pos[next].angle - 0.42 + (pos[next].angle < pos[suit].angle ? Math.PI * 2 : 0);
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.72, a0, a1);
    ctx.strokeStyle = SUITS[suit].color;
    ctx.globalAlpha = roles[suit] === 'counter' || roles[suit] === 'both' ? 1 : 0.55;
    ctx.lineWidth = 4; ctx.stroke();
    ctx.globalAlpha = 1;
    const hx = cx + Math.cos(a1) * r * 0.72, hy = cy + Math.sin(a1) * r * 0.72;
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(a1 + Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(0, 8); ctx.lineTo(-6, -5); ctx.lineTo(6, -5); ctx.closePath();
    ctx.fillStyle = SUITS[suit].color; ctx.fill();
    ctx.restore();
  });
  for (const { suit } of COUNTER_WHEEL) {
    const p = pos[suit];
    const role = roles[suit];
    if (role === 'counter' || role === 'both') {
      ctx.shadowColor = SUITS[suit].color; ctx.shadowBlur = 18;
    }
    ctx.beginPath(); ctx.arc(p.x, p.y, nodeR, 0, Math.PI * 2);
    ctx.fillStyle = SUITS[suit].deep; ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = role === 'idle' ? 2.5 : 4.5;
    ctx.strokeStyle = role === 'intent' || role === 'both' ? '#ffffff' : SUITS[suit].color;
    ctx.globalAlpha = role === 'idle' ? 0.65 : 1;
    ctx.stroke();
    ctx.globalAlpha = 1;
    drawSuitIcon(ctx, suit, p.x, p.y, nodeR * 1.25);
    if (opts.labels) {
      ctx.fillStyle = SUITS[suit].pale;
      ctx.font = `900 ${Math.max(11, r * 0.24)}px Verdana, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const lx = cx + Math.cos(p.angle) * (r + 26);
      const ly = cy + Math.sin(p.angle) * (r + 26);
      ctx.fillText(SUITS[suit].name.toUpperCase(), lx, ly);
    }
  }
  // Glass wild at the centre
  const glassRole = roles.glass;
  if (glassRole === 'counter' || glassRole === 'both') {
    ctx.shadowColor = '#e8e4ff'; ctx.shadowBlur = 16;
  }
  ctx.beginPath(); ctx.arc(cx, cy, nodeR * 0.92, 0, Math.PI * 2);
  ctx.fillStyle = '#2c2850'; ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = glassRole === 'idle' ? 2.5 : 4.5;
  ctx.strokeStyle = glassRole === 'both' ? '#ffffff' : SUITS.glass.color;
  ctx.stroke();
  drawSuitIcon(ctx, 'glass', cx, cy, nodeR * 1.15);
  ctx.restore();
}

// THE COURT READS YOU plate, top-right of the duel table: names the foe,
// your favoured suit and the brace, or warns that they are watching.
function drawReadsYou(ctx, G) {
  const d = G.duel;
  const px = 966, py = 56, pw = 278, ph = 130;
  const fav = favouredSuit(d);
  const braced = d.braceSuit;
  ctx.save();
  rr(ctx, px, py, pw, ph, 12);
  const grad = ctx.createLinearGradient(px, py, px, py + ph);
  grad.addColorStop(0, braced ? '#3a2410' : '#1d2c33');
  grad.addColorStop(1, 'rgba(14,16,24,0.96)');
  ctx.fillStyle = grad; ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = braced ? PALETTE.furnace : PALETTE.panelEdge;
  ctx.stroke();
  ctx.textBaseline = 'middle';
  ctx.fillStyle = braced ? PALETTE.furnaceHot : PALETTE.brassLight;
  ctx.font = '900 17.5px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('THE COURT READS YOU', px + 16, py + 20);
  // eye mark
  ctx.strokeStyle = braced ? PALETTE.furnaceHot : PALETTE.muted;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(px + pw - 26, py + 20, 14, 8, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath(); ctx.arc(px + pw - 26, py + 20, 3.8, 0, Math.PI * 2);
  ctx.fillStyle = braced ? PALETTE.furnace : PALETTE.muted; ctx.fill();
  if (braced) {
    ctx.fillStyle = PALETTE.parchment;
    ctx.font = 'italic 700 15px Georgia, serif';
    ctx.fillText(d.opp.name, px + 16, py + 44);
    drawSuitIcon(ctx, braced, px + 30, py + 72, 34);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 21px Georgia, serif';
    ctx.fillText(`Braces vs ${SUITS[braced].name.toUpperCase()}`, px + 56, py + 72);
    ctx.fillStyle = '#ffd9b0';
    ctx.font = '700 14.5px Verdana, sans-serif';
    ctx.fillText(`+${BRACE_VALUE} BLOCK vs ${SUITS[braced].name} strikes only`, px + 16, py + 98);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '13px Verdana, sans-serif';
    ctx.fillText(`${SUITS[braced].name} played x${d.suitTally[braced]} — switch suits, no brace.`, px + 16, py + 118);
  } else {
    ctx.fillStyle = '#d8d4e4';
    ctx.font = '14.5px Verdana, sans-serif';
    const lines = fav
      ? [`${d.opp.name} is watching:`, `you favour ${SUITS[fav].name} (x${d.suitTally[fav]} played).`,
         `At x${BRACE_THRESHOLD} they brace +${BRACE_VALUE} vs it.`]
      : [`${d.opp.name} is watching`, 'which suit you favour.',
         `Play ${BRACE_THRESHOLD} of one suit and they brace.`];
    lines.forEach((l, i) => ctx.fillText(l, px + 16, py + 54 + i * 24));
    if (fav) drawSuitIcon(ctx, fav, px + pw - 30, py + 62, 30);
  }
  ctx.restore();
}

// Full duel screen. Registers click regions for hand cards, burn toggle,
// end turn and relics; input.js resolves them.
function drawDuel(ctx, G) {
  const d = G.duel;
  const court = d.opp.court;
  drawBackground(ctx, G, court, { banners: false });
  const duelNo = G.mode === 'endless' ? `DUEL ${G.duelIndex + 1} · ENDLESS` : `DUEL ${G.duelIndex + 1} / 12`;
  drawTopBar(ctx, G, 'CINDER COURT', `${duelNo} · ${COURTS[court].name.toUpperCase()} · TURN ${d.turn}`,
    G.muted ? 'M unmute · H help' : 'B burn · E end turn · H help');

  // opponent face-up hand, intent glowing
  const intent = intentOf(d);
  d.oppHand.forEach((card, i) => {
    const x = 402 + i * 112, y = 76;
    drawIntentCard(ctx, card, x, y, 104, 144, i === d.intentIndex);
  });
  ctx.save();
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '700 14px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${d.opp.name.toUpperCase()} — HAND FACE-UP`, 682, 234);
  ctx.restore();

  // named relic plates + boss rule, top-left; reads-you plate, top-right
  drawDuelRelics(ctx, G, d.opp.bossText);
  drawReadsYou(ctx, G);

  // furnace + opponent (portrait tall, name/HP tucked under it)
  drawFurnace(ctx, G, FURNACE.x, FURNACE.y, FURNACE.w, FURNACE.h, d.heat, heatCap(G));
  drawPortrait(ctx, G, d.opp, OPP_BOX.x, OPP_BOX.y, OPP_BOX.w, 288);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.parchment;
  ctx.font = '900 24px Georgia, serif';
  ctx.fillText(d.opp.name, OPP_BOX.cx, OPP_BOX.y + 312);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillText(d.opp.title, OPP_BOX.cx, OPP_BOX.y + 334);
  ctx.restore();
  drawHpBar(ctx, OPP_BOX.x + 14, OPP_BOX.y + 342, OPP_BOX.w - 28, d.oppHp, d.oppMaxHp, '#ff7a1a');
  if (d.oppBlock > 0 || d.oppBurnTurns > 0 || d.weaken > 0) {
    ctx.save();
    ctx.font = '900 17px Verdana, sans-serif';
    ctx.textAlign = 'center';
    const bits = [];
    if (d.oppBlock > 0) bits.push(`BLOCK ${d.oppBlock}`);
    if (d.oppBurnTurns > 0) bits.push(`BURNING ${d.oppBurn}/TURN`);
    if (d.weaken > 0) bits.push(`WEAKENED -${d.weaken}`);
    const label = bits.join('   ·   ');
    const tw = ctx.measureText(label).width + 28;
    rr(ctx, OPP_BOX.cx - tw / 2, OPP_BOX.y + 8, tw, 30, 15);
    ctx.fillStyle = 'rgba(8,10,16,0.88)'; ctx.fill();
    ctx.strokeStyle = '#7fdcff'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#7fdcff';
    ctx.fillText(label, OPP_BOX.cx, OPP_BOX.y + 29);
    ctx.restore();
  }

  // centre intent readout with the counter-wheel entity at its right:
  // intent suit ringed white, countering suits lit, Glass at the centre
  ctx.save();
  rr(ctx, 360, 236, 556, 112, 14);
  ctx.fillStyle = 'rgba(16,20,28,0.86)'; ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = SUITS[intent.suit].color; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '700 15px Verdana, sans-serif';
  ctx.fillText('INCOMING INTENT', 578, 262);
  drawSuitIcon(ctx, intent.suit, 412, 300, 46);
  ctx.fillStyle = '#ffffff';
  const intentText = intent.kind === 'attack' ? `${intent.name}: ${intent.value} DMG`
    : intent.kind === 'block' ? `${intent.name}: +${intent.value} BLOCK`
    : intent.kind === 'hex' ? `${intent.name}: BURN ${intent.value}/TURN`
    : `${intent.name}: HEAL ${intent.value}`;
  let isize = 33;
  ctx.font = `900 ${isize}px Georgia, serif`;
  while (ctx.measureText(intentText).width > 330 && isize > 20) {
    isize -= 1;
    ctx.font = `900 ${isize}px Georgia, serif`;
  }
  ctx.fillText(intentText, 592, 304);
  const counterSuit = { ember: 'tide', tide: 'thorn', thorn: 'ember', glass: 'glass' }[intent.suit];
  ctx.fillStyle = SUITS[counterSuit].color;
  ctx.font = '700 16.5px Verdana, sans-serif';
  ctx.fillText(intent.suit === 'glass'
    ? 'Glass intent — only Glass counters it (+50%)'
    : `Counter with ${SUITS[counterSuit].name} or Glass for +50%`, 578, 334);
  ctx.restore();
  drawCounterWheel(ctx, 850, 292, 43, intent.suit);


  // the OR choice, spelled out in three plates between intent and forecast
  const plates = [
    ['BURN', '+1 HEAT', PALETTE.furnace, 'neighbours +2 KINDLED'],
    ['PLAY', `x${d.heat} HEAT`, PALETTE.brassLight, 'then HEAT falls to x1'],
    ['COUNTER', '+50% DMG', '#53d769', 'vs the intent suit'],
  ];
  plates.forEach(([a, b, color, note], i) => {
    const px = 360 + i * 188;
    ctx.save();
    rr(ctx, px, 356, 176, 68, 12);
    ctx.fillStyle = 'rgba(16,20,28,0.82)'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = color; ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = color;
    ctx.font = '900 24px Georgia, serif';
    ctx.fillText(a, px + 88, 382);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 20px Georgia, serif';
    ctx.fillText(b, px + 88, 406);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '700 11.5px Verdana, sans-serif';
    ctx.fillText(note, px + 88, 420);
    ctx.restore();
  });

  // forecast arithmetic bar: the selected/hovered card, or the standing order
  const focusUid = G.selectedUid ?? G.hoverUid;
  const focusInst = d.hand.find((c) => c.uid === focusUid);
  ctx.save();
  rr(ctx, 336, 432, 604, 90, 14);
  ctx.fillStyle = G.burnMode ? 'rgba(80,26,2,0.94)' : 'rgba(12,14,22,0.94)';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = G.burnMode ? PALETTE.furnace : PALETTE.brass;
  ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (G.burnMode) {
    ctx.fillStyle = PALETTE.furnaceHot;
    const burnText = focusInst
      ? `BURN ${CARD_BY_ID[focusInst.cardId].name.toUpperCase()} → HEAT x${Math.min(heatCap(G), d.heat + 1)}, neighbours +2 KINDLED`
      : `BURN MODE — click a card: HEAT x${d.heat} → x${Math.min(heatCap(G), d.heat + 1)}, neighbours +2 KINDLED`;
    let bsize = 24;
    ctx.font = `900 ${bsize}px Georgia, serif`;
    while (ctx.measureText(burnText).width > 576 && bsize > 15) {
      bsize -= 1;
      ctx.font = `900 ${bsize}px Georgia, serif`;
    }
    ctx.fillText(burnText, 638, 477);
  } else if (focusInst) {
    const f = forecast(G, focusInst);
    if (f.combo) {
      // named-combo banner across the top of the forecast plate
      const banner = `${f.combo.name} — ${f.combo.detail}`;
      ctx.font = '900 19px Georgia, serif';
      const bw = ctx.measureText(banner).width + 44;
      const bgrad = ctx.createLinearGradient(638 - bw / 2, 0, 638 + bw / 2, 0);
      bgrad.addColorStop(0, '#d95d04');
      bgrad.addColorStop(0.5, '#ffc21a');
      bgrad.addColorStop(1, '#d95d04');
      rr(ctx, 638 - bw / 2, 440, bw, 27, 13.5);
      ctx.fillStyle = bgrad; ctx.fill();
      ctx.fillStyle = '#2a1402';
      ctx.fillText(banner, 638, 454);
    }
    ctx.fillStyle = f.counter ? PALETTE.furnaceHot : '#ffffff';
    let fsize = 30;
    ctx.font = `900 ${fsize}px Georgia, serif`;
    while (ctx.measureText(f.text).width > 576 && fsize > 17) {
      fsize -= 1;
      ctx.font = `900 ${fsize}px Georgia, serif`;
    }
    // guarantee the arithmetic never spills past the plate
    const tw = ctx.measureText(f.text).width;
    if (tw > 576) {
      ctx.save();
      ctx.translate(638, 0);
      ctx.scale(576 / tw, 1);
      ctx.fillText(f.text, 0, f.combo ? 486 : 468);
      ctx.restore();
    } else {
      ctx.fillText(f.text, 638, f.combo ? 486 : 468);
    }
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '700 14px Verdana, sans-serif';
    ctx.fillText(`${f.card.name} · click to play for ${f.cost} energy · B then click to burn instead`,
      638, f.combo ? 510 : 500);
  } else {
    ctx.fillStyle = PALETTE.parchment;
    ctx.font = '900 24px Georgia, serif';
    ctx.fillText('Play a card cold — or BURN it to raise HEAT', 638, 468);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '700 14px Verdana, sans-serif';
    ctx.fillText(G.message || 'Burn: +1 HEAT and its neighbours catch +2 KINDLED', 638, 500);
  }
  ctx.restore();

  // player plate: HP, energy, block, piles, burn toggle
  ctx.save();
  rr(ctx, 36, HAND_Y, 300, CARD_H, 14);
  ctx.fillStyle = 'rgba(16,16,24,0.88)'; ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = PALETTE.panelEdge; ctx.stroke();
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.parchment;
  ctx.font = '900 20px Georgia, serif';
  ctx.fillText('YOU — THE STOKER', 56, HAND_Y + 28);
  ctx.restore();
  drawHpBar(ctx, 56, HAND_Y + 46, 260, G.player.hp, G.player.maxHp);
  ctx.save();
  ctx.textBaseline = 'middle';
  // energy pips
  for (let i = 0; i < Math.max(3, d.energy); i++) {
    ctx.beginPath(); ctx.arc(74 + i * 34, HAND_Y + 96, 13, 0, Math.PI * 2);
    ctx.fillStyle = i < d.energy ? PALETTE.brassLight : 'rgba(255,255,255,0.14)';
    ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = PALETTE.brass; ctx.stroke();
  }
  ctx.fillStyle = PALETTE.parchment;
  ctx.font = '900 19px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(`ENERGY ${d.energy}`, 74 + Math.max(3, d.energy) * 34 + 4, HAND_Y + 97);
  ctx.font = '700 16px Verdana, sans-serif';
  ctx.fillStyle = '#7fdcff';
  ctx.fillText(`BLOCK ${d.playerBlock}${d.playerBurnTurns > 0 ? `   BURNING ${d.playerBurn}/TURN` : ''}`, 56, HAND_Y + 128);
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`Deck ${d.drawPile.length} · Discard ${d.discard.length} · Burned ${d.burned}`, 56, HAND_Y + 154);
  ctx.restore();
  drawButton(ctx, G, 56, HAND_Y + 168, 260, 30,
    G.burnMode ? 'BURN MODE ON (B)' : 'BURN A CARD (B)', 'burnToggle',
    { active: G.burnMode, fontSize: 16 });

  // player hand, large, hover lift + deal stagger
  d.hand.forEach((inst, i) => {
    const card = CARD_BY_ID[inst.cardId];
    const rect = handCardRect(i);
    const dealAge = G.frozen ? 1 : Math.min(1, Math.max(0, (G.time - inst.dealT) * 3.2 - i * 0.12));
    const slide = (1 - dealAge) * 130;
    const lifted = inst.uid === G.selectedUid ? 22 : inst.uid === G.hoverUid ? 14 : 0;
    drawCard(ctx, card, rect.x, rect.y + slide, CARD_W, CARD_H, {
      lift: lifted,
      glow: inst.uid === G.selectedUid || (G.burnMode && inst.uid === G.hoverUid),
      affordable: cardCost(G, card) <= d.energy,
      kindle: inst.kindle || 0,
      label: counters(card.suit, intent.suit) && card.type === 'strike' ? 'COUNTER +50%' : null,
    });
    ctx.save();
    ctx.fillStyle = 'rgba(243,233,210,0.75)';
    ctx.font = '900 15px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(i + 1), rect.x + CARD_W / 2, HAND_Y + CARD_H + 14);
    ctx.restore();
    G.regions.push({ ...rect, y: rect.y - lifted, action: 'handCard', data: inst.uid });
  });

  drawButton(ctx, G, 1156, HAND_Y + 22, 104, 128, 'END\nTURN\n(E)', 'endTurn',
    { primary: true, fontSize: 21 });

  // card flights (burn into furnace / play toward foe)
  for (const flight of fx.flights) {
    const e = flight.t * flight.t * (3 - 2 * flight.t);
    const fxX = flight.x + (flight.tx - flight.x) * e;
    const fyY = flight.y + (flight.ty - flight.y) * e - Math.sin(e * Math.PI) * 90;
    const scale = 1 - e * 0.72;
    ctx.save();
    ctx.translate(fxX, fyY);
    ctx.rotate((e - 0.5) * 0.7);
    ctx.globalAlpha = 1 - e * 0.25;
    drawCard(ctx, flight.card, -CARD_W * scale / 2, -CARD_H * scale / 2, CARD_W * scale, CARD_H * scale, { glow: true });
    ctx.restore();
  }

  ctx.save();
  ctx.fillStyle = 'rgba(168,164,184,0.85)';
  ctx.font = '700 13px Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(COUNTS_LINE, 22, VIEW_H - 12);
  ctx.restore();
}
  Object.assign(globalThis.CC, { FURNACE, OPP_BOX, HAND_Y, handCardRect, drawBackground, drawButton, drawHpBar, drawFurnace, drawPortrait, drawTopBar, drawRelicShelf, drawCounterWheel, drawDuel });
})();
