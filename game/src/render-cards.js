// Card rendering: suit colour + shape, huge printed value, cost gem, type
// icon and readable rules text. One function draws player cards large and
// the opponent's face-up hand small, so both read as the same game.
// Classic script (not a module) so the game also runs from file://;
// shared names live on the CC namespace, loaded in order by index.html.
globalThis.CC = globalThis.CC || {};
(() => {
  'use strict';
  const { SUITS, PALETTE } = globalThis.CC;
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, x, y, maxW, lineH, maxLines = 3) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = word; }
    else line = test;
  }
  if (line) lines.push(line);
  lines.slice(0, maxLines).forEach((l, i) => ctx.fillText(l, x, y + i * lineH));
  return Math.min(lines.length, maxLines);
}

// Suit shapes: flame (triangle teardrop), droplet, thorn, diamond.
function drawSuitIcon(ctx, suit, x, y, size, color = null) {
  const s = SUITS[suit];
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color || s.color;
  ctx.strokeStyle = color || s.color;
  const u = size / 2;
  ctx.beginPath();
  if (suit === 'ember') {
    ctx.moveTo(0, -u);
    ctx.bezierCurveTo(u * 0.9, -u * 0.1, u * 0.75, u * 0.75, 0, u);
    ctx.bezierCurveTo(-u * 0.75, u * 0.75, -u * 0.9, -u * 0.1, 0, -u);
  } else if (suit === 'tide') {
    ctx.moveTo(0, -u);
    ctx.bezierCurveTo(u * 0.85, u * 0.15, u * 0.8, u * 0.7, 0, u);
    ctx.bezierCurveTo(-u * 0.8, u * 0.7, -u * 0.85, u * 0.15, 0, -u);
  } else if (suit === 'thorn') {
    ctx.moveTo(0, -u);
    ctx.lineTo(u * 0.45, u * 0.25);
    ctx.lineTo(u * 0.95, u * 0.1);
    ctx.lineTo(u * 0.3, u * 0.65);
    ctx.lineTo(u * 0.35, u);
    ctx.lineTo(-u * 0.35, u);
    ctx.lineTo(-u * 0.3, u * 0.65);
    ctx.lineTo(-u * 0.95, u * 0.1);
    ctx.lineTo(-u * 0.45, u * 0.25);
    ctx.closePath();
  } else { // glass diamond
    ctx.moveTo(0, -u); ctx.lineTo(u * 0.72, 0); ctx.lineTo(0, u); ctx.lineTo(-u * 0.72, 0);
    ctx.closePath();
  }
  ctx.fill();
  ctx.restore();
}

function drawTypeIcon(ctx, type, x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color; ctx.fillStyle = color;
  ctx.lineWidth = Math.max(2, size * 0.09);
  ctx.lineCap = 'round';
  const u = size / 2;
  if (type === 'strike') {
    ctx.beginPath();
    ctx.moveTo(-u * 0.7, u * 0.7); ctx.lineTo(u * 0.75, -u * 0.75);
    ctx.moveTo(-u * 0.15, u * 0.75); ctx.lineTo(u * 0.55, u * 0.05);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(-u * 0.72, u * 0.72, u * 0.16, 0, Math.PI * 2); ctx.fill();
  } else if (type === 'block') {
    ctx.beginPath();
    ctx.moveTo(0, -u); ctx.lineTo(u * 0.8, -u * 0.6); ctx.lineTo(u * 0.8, u * 0.2);
    ctx.quadraticCurveTo(u * 0.8, u * 0.8, 0, u);
    ctx.quadraticCurveTo(-u * 0.8, u * 0.8, -u * 0.8, u * 0.2);
    ctx.lineTo(-u * 0.8, -u * 0.6); ctx.closePath(); ctx.stroke();
  } else if (type === 'heal') {
    ctx.fillRect(-u * 0.22, -u * 0.85, u * 0.44, u * 1.7);
    ctx.fillRect(-u * 0.85, -u * 0.22, u * 1.7, u * 0.44);
  } else if (type === 'draw') {
    ctx.strokeRect(-u * 0.85, -u * 0.6, u * 1.05, u * 1.45);
    ctx.strokeRect(-u * 0.25, -u * 0.85, u * 1.05, u * 1.45);
  } else if (type === 'hex') {
    ctx.beginPath(); ctx.arc(0, -u * 0.15, u * 0.68, 0, Math.PI * 2); ctx.stroke();
    ctx.fillRect(-u * 0.4, u * 0.42, u * 0.8, u * 0.4);
    ctx.fillStyle = '#14141c';
    ctx.beginPath(); ctx.arc(-u * 0.28, -u * 0.2, u * 0.15, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(u * 0.28, -u * 0.2, u * 0.15, 0, Math.PI * 2); ctx.fill();
  } else { // ritual candle
    ctx.fillRect(-u * 0.3, -u * 0.05, u * 0.6, u * 0.95);
    ctx.beginPath();
    ctx.moveTo(0, -u);
    ctx.bezierCurveTo(u * 0.4, -u * 0.45, u * 0.3, -u * 0.1, 0, -u * 0.02);
    ctx.bezierCurveTo(-u * 0.3, -u * 0.1, -u * 0.4, -u * 0.45, 0, -u);
    ctx.fill();
  }
  ctx.restore();
}

const RARITY_EDGE = { common: '#8a8698', uncommon: '#2fb7e8', rare: '#c98a2e', mythic: '#ff7a1a' };

// A small drawn scene behind the value medallion: suit scenery (kiln
// flames, waves, thorn branches, window panes) plus a type motif
// (blades, battlement, fountain, fanned cards, moon, candles), so a
// card reads as a picture, not just an icon and a number.
function drawCardScene(ctx, card, x, y, w, k) {
  const s = SUITS[card.suit];
  const sx = x + 8 * k, sy = y + 40 * k, sw = w - 16 * k, sh = 74 * k;
  ctx.save();
  rr(ctx, sx, sy, sw, sh, 9 * k); ctx.clip();
  const sky = ctx.createLinearGradient(sx, sy, sx, sy + sh);
  sky.addColorStop(0, s.color);
  sky.addColorStop(0.55, s.deep);
  sky.addColorStop(1, '#14141e');
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = sky; ctx.fillRect(sx, sy, sw, sh);
  ctx.globalAlpha = 1;
  // pale moon/sun disc behind the medallion
  ctx.beginPath(); ctx.arc(x + w / 2, sy + sh * 0.52, 30 * k, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,243,214,0.35)'; ctx.fill();
  ctx.lineCap = 'round';
  if (card.suit === 'ember') {
    for (let i = 0; i < 7; i++) {
      const fx0 = sx + (i + 0.5) * (sw / 7);
      const fh = sh * (0.34 + (i % 3) * 0.13);
      ctx.beginPath();
      ctx.moveTo(fx0 - 9 * k, sy + sh);
      ctx.quadraticCurveTo(fx0 - 7 * k, sy + sh - fh * 0.6, fx0, sy + sh - fh);
      ctx.quadraticCurveTo(fx0 + 7 * k, sy + sh - fh * 0.6, fx0 + 9 * k, sy + sh);
      ctx.closePath();
      ctx.fillStyle = i % 2 ? 'rgba(255,122,26,0.75)' : 'rgba(255,194,26,0.8)';
      ctx.fill();
    }
  } else if (card.suit === 'tide') {
    for (let row = 0; row < 3; row++) {
      ctx.strokeStyle = row % 2 ? 'rgba(196,236,251,0.75)' : 'rgba(47,183,232,0.85)';
      ctx.lineWidth = 4.5 * k;
      ctx.beginPath();
      for (let i = 0; i <= 4; i++) {
        const wx = sx + i * (sw / 4);
        const wy = sy + sh * (0.55 + row * 0.17);
        if (i === 0) ctx.moveTo(wx, wy);
        else ctx.quadraticCurveTo(wx - sw / 8, wy - 11 * k, wx, wy);
      }
      ctx.stroke();
    }
  } else if (card.suit === 'thorn') {
    ctx.strokeStyle = 'rgba(20,60,32,0.9)'; ctx.lineWidth = 5 * k;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + w / 2 + dir * sw * 0.48, sy + sh);
      ctx.quadraticCurveTo(x + w / 2 + dir * sw * 0.30, sy + sh * 0.45,
        x + w / 2 + dir * sw * 0.42, sy + 6 * k);
      ctx.stroke();
      for (let i = 0; i < 4; i++) {
        const lx = x + w / 2 + dir * sw * (0.44 - i * 0.035);
        const ly = sy + sh * (0.82 - i * 0.2);
        ctx.beginPath();
        ctx.ellipse(lx, ly, 10 * k, 4.5 * k, dir * 0.7, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(83,215,105,0.85)'; ctx.fill();
      }
    }
  } else { // glass window panes
    ctx.strokeStyle = 'rgba(232,228,255,0.55)'; ctx.lineWidth = 2.5 * k;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(sx + i * sw / 4, sy); ctx.lineTo(sx + i * sw / 4, sy + sh); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(sx, sy + sh / 2); ctx.lineTo(sx + sw, sy + sh / 2); ctx.stroke();
    for (const [px, py] of [[0.16, 0.24], [0.84, 0.2], [0.7, 0.78], [0.24, 0.8]]) {
      drawSuitIcon(ctx, 'glass', sx + sw * px, sy + sh * py, 15 * k, 'rgba(255,255,255,0.9)');
    }
  }
  // type motif, flanking the medallion
  const mx = x + w / 2, my = sy + sh * 0.52;
  ctx.strokeStyle = 'rgba(255,250,235,0.92)';
  ctx.fillStyle = 'rgba(255,250,235,0.92)';
  if (card.type === 'strike') {
    ctx.lineWidth = 4.5 * k;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(mx + dir * 52 * k, my + 24 * k);
      ctx.lineTo(mx + dir * 30 * k, my - 26 * k);
      ctx.stroke();
      ctx.beginPath(); ctx.arc(mx + dir * 54 * k, my + 27 * k, 4.5 * k, 0, Math.PI * 2); ctx.fill();
    }
  } else if (card.type === 'block') {
    ctx.fillStyle = 'rgba(16,16,26,0.75)';
    for (let i = 0; i < 6; i++) ctx.fillRect(sx + 4 * k + i * (sw - 8 * k) / 6, sy + sh - 20 * k, (sw - 8 * k) / 12, 12 * k);
    ctx.fillRect(sx + 4 * k, sy + sh - 10 * k, sw - 8 * k, 10 * k);
  } else if (card.type === 'heal') {
    ctx.lineWidth = 3.5 * k;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(mx + dir * 34 * k, my + 26 * k);
      ctx.quadraticCurveTo(mx + dir * 52 * k, my - 8 * k, mx + dir * 40 * k, my - 26 * k);
      ctx.stroke();
      ctx.beginPath(); ctx.arc(mx + dir * 40 * k, my - 30 * k, 4 * k, 0, Math.PI * 2); ctx.fill();
    }
  } else if (card.type === 'draw') {
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.translate(mx + dir * 46 * k, my + 4 * k);
      ctx.rotate(dir * 0.32);
      rr(ctx, -11 * k, -19 * k, 22 * k, 38 * k, 3 * k);
      ctx.fillStyle = 'rgba(243,233,210,0.92)'; ctx.fill();
      ctx.strokeStyle = s.deep; ctx.lineWidth = 2 * k; ctx.stroke();
      drawSuitIcon(ctx, card.suit, 0, 0, 15 * k, s.deep);
      ctx.restore();
    }
  } else if (card.type === 'hex') {
    for (const dir of [-1, 1]) {
      ctx.beginPath(); ctx.arc(mx + dir * 46 * k, my - 14 * k, 11 * k, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,243,214,0.92)'; ctx.fill();
      ctx.beginPath(); ctx.arc(mx + dir * 41 * k, my - 18 * k, 9.5 * k, 0, Math.PI * 2);
      ctx.fillStyle = s.deep; ctx.fill();
      ctx.beginPath(); ctx.arc(mx + dir * 50 * k, my + 16 * k, 3 * k, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,250,235,0.9)'; ctx.fill();
    }
  } else { // ritual candles
    for (const dir of [-1, 1]) {
      const cx0 = mx + dir * 46 * k;
      ctx.fillStyle = 'rgba(243,233,210,0.95)';
      ctx.fillRect(cx0 - 5 * k, my - 2 * k, 10 * k, 28 * k);
      ctx.beginPath();
      ctx.moveTo(cx0, my - 24 * k);
      ctx.bezierCurveTo(cx0 + 6 * k, my - 14 * k, cx0 + 4 * k, my - 6 * k, cx0, my - 4 * k);
      ctx.bezierCurveTo(cx0 - 4 * k, my - 6 * k, cx0 - 6 * k, my - 14 * k, cx0, my - 24 * k);
      ctx.fillStyle = '#ffc21a'; ctx.fill();
    }
  }
  ctx.restore();
  ctx.save();
  rr(ctx, sx, sy, sw, sh, 9 * k);
  ctx.lineWidth = 1.8 * k; ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.stroke();
  ctx.restore();
}

// opts: {lift, dim, glow, label, affordable, kindle}
function drawCard(ctx, card, x, y, w, h, opts = {}) {
  const s = SUITS[card.suit];
  const k = w / 148; // scale unit
  ctx.save();
  if (opts.lift) y -= opts.lift;
  // shadow + body
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = opts.glow ? 26 : 12;
  ctx.shadowOffsetY = 6;
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, '#262633');
  grad.addColorStop(0.45, '#1b1b26');
  grad.addColorStop(1, s.deep);
  rr(ctx, x, y, w, h, 12 * k);
  ctx.fillStyle = grad; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.lineWidth = opts.glow ? 4 : 2.5;
  ctx.strokeStyle = opts.glow ? PALETTE.furnaceHot
    : opts.kindle ? PALETTE.furnace
    : (RARITY_EDGE[card.rarity] || '#8a8698');
  rr(ctx, x, y, w, h, 12 * k); ctx.stroke();
  // suit header band
  ctx.save();
  rr(ctx, x, y, w, h, 12 * k); ctx.clip();
  ctx.fillStyle = s.color;
  ctx.fillRect(x, y, w, 34 * k);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(x, y + 30 * k, w, 4 * k);
  ctx.restore();
  drawCardScene(ctx, card, x, y, w, k);
  // cost gem
  ctx.beginPath(); ctx.arc(x + 20 * k, y + 20 * k, 15 * k, 0, Math.PI * 2);
  ctx.fillStyle = opts.affordable === false ? '#5a2430' : '#101014'; ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = PALETTE.brassLight; ctx.stroke();
  ctx.fillStyle = opts.affordable === false ? '#ff8a8a' : PALETTE.brassLight;
  ctx.font = `900 ${21 * k}px Georgia, serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(card.cost), x + 20 * k, y + 21 * k);
  // suit name in header
  ctx.fillStyle = 'rgba(10,8,6,0.85)';
  ctx.font = `900 ${15 * k}px Georgia, serif`;
  ctx.textAlign = 'left';
  ctx.fillText(s.name.toUpperCase(), x + 42 * k, y + 18 * k);
  drawSuitIcon(ctx, card.suit, x + w - 18 * k, y + 17 * k, 22 * k, 'rgba(10,8,6,0.8)');
  // big value + type icon medallion
  const cx = x + w / 2, cy = y + 78 * k;
  ctx.beginPath(); ctx.arc(cx, cy, 34 * k, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(10,10,16,0.72)'; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = s.color; ctx.stroke();
  if (opts.kindle) {
    // Effective value in the medallion: printed + kindled, e.g. 9+4.
    drawTypeIcon(ctx, card.type, cx - 21 * k, cy, 26 * k, s.pale);
    ctx.fillStyle = PALETTE.furnaceHot;
    ctx.font = `900 ${25 * k}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText(`${card.value}+${opts.kindle}`, cx + 13 * k, cy + 2 * k);
  } else {
    drawTypeIcon(ctx, card.type, cx - 16 * k, cy, 32 * k, s.pale);
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${(card.value >= 10 ? 33 : 40) * k}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText(String(card.value), cx + 16 * k, cy + 2 * k);
  }
  // name
  ctx.fillStyle = PALETTE.parchment;
  ctx.font = `700 ${16.5 * k}px Georgia, serif`;
  const nameLines = wrapText(ctx, card.name, cx, y + 122 * k, w - 14 * k, 17 * k, 2);
  // type line
  ctx.fillStyle = s.color;
  ctx.font = `700 ${11.5 * k}px Verdana, sans-serif`;
  ctx.fillText(`${card.type.toUpperCase()} · ${card.rarity.toUpperCase()}`, cx, y + (122 + nameLines * 17 + 3) * k);
  // rules text (one line when kindled: the badge takes the footer)
  ctx.fillStyle = '#d8d4e4';
  ctx.font = `${12.5 * k}px Verdana, sans-serif`;
  wrapText(ctx, card.text, cx, y + (122 + nameLines * 17 + 20) * k, w - 16 * k, 14.5 * k, opts.kindle ? 1 : 2);
  if (opts.dim) {
    ctx.fillStyle = 'rgba(8,8,12,0.45)';
    rr(ctx, x, y, w, h, 12 * k); ctx.fill();
  }
  if (opts.label) {
    ctx.fillStyle = PALETTE.furnaceHot;
    ctx.font = `900 ${15 * k}px Verdana, sans-serif`;
    ctx.fillText(opts.label, cx, y - 12 * k);
  }
  if (opts.kindle) {
    // KINDLED footer badge: flame + stacked bonus, readable at thumbnail size.
    const bw = 122 * k, bh = 27 * k, bx = cx - bw / 2, by = y + h - bh - 5 * k;
    ctx.shadowColor = 'rgba(255,122,26,0.65)';
    ctx.shadowBlur = 14 * k;
    rr(ctx, bx, by, bw, bh, bh / 2);
    ctx.fillStyle = 'rgba(46,18,2,0.96)'; ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 2.5 * k; ctx.strokeStyle = PALETTE.furnace; ctx.stroke();
    drawSuitIcon(ctx, 'ember', bx + 19 * k, by + bh / 2, 19 * k, PALETTE.furnaceHot);
    ctx.fillStyle = PALETTE.furnaceHot;
    ctx.font = `900 ${15.5 * k}px Verdana, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(`+${opts.kindle} KINDLED`, cx + 11 * k, by + bh / 2 + 1 * k);
  }
  ctx.restore();
  return { x, y, w, h };
}

// Opponent intent card: same language, kind instead of type.
function drawIntentCard(ctx, intent, x, y, w, h, isIntent) {
  const asCard = {
    suit: intent.suit, value: intent.value, cost: 0, name: intent.name,
    type: intent.kind === 'attack' ? 'strike' : intent.kind,
    rarity: isIntent ? 'mythic' : 'common',
    text: intent.kind === 'attack' ? `Deals ${intent.value} damage.`
      : intent.kind === 'block' ? `Gains ${intent.value} block.`
      : intent.kind === 'hex' ? `Hex burns ${intent.value}/turn.`
      : `Heals ${intent.value} HP.`,
  };
  return drawCard(ctx, asCard, x, y, w, h, {
    glow: isIntent, dim: !isIntent, lift: isIntent ? 10 : 0,
    label: isIntent ? '▼ INTENT' : null, affordable: true,
  });
}
  Object.assign(globalThis.CC, { rr, wrapText, drawSuitIcon, drawCard, drawIntentCard });
})();
