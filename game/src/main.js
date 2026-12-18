// CINDER COURT entry point: canvas, game loop, action dispatch, and the
// translation of duel events into flights, bursts, floaters and sound.
// Classic script (not a module) so the game also runs from file://;
// shared names live on the CC namespace, loaded in order by index.html.
globalThis.CC = globalThis.CC || {};
(() => {
  'use strict';
  const { VIEW_W, VIEW_H, PALETTE, newRun, startDuel, playCard, burnCard, endTurn, chooseReward, CARD_BY_ID, RELIC_BY_ID, drawDuel, handCardRect, FURNACE, OPP_BOX, CARD_W, CARD_H, drawTitle, drawMap, drawReward, drawWin, drawLoss, drawHelp, drawPaused, rr, attachInput, regionAt, stageShot, fx, updateFx, drawFx, burst, floater, flyCard, shake, flash, confettiEmbers, sfx, setMuted } = globalThis.CC;
const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const seedParam = params.get('seed');
let G = newRun('campaign', seedParam ? Number(seedParam) : null);
const shot = params.get('shot');
if (shot) stageShot(G, shot);

function resetRun(mode) {
  const muted = G.muted;
  G = newRun(mode, seedParam ? Number(seedParam) : null);
  G.muted = muted;
  setMuted(muted);
  fx.particles = []; fx.floaters = []; fx.flights = [];
  if (mode) G.screen = 'map';
}

function handPosition(uid) {
  const i = G.duel.hand.findIndex((c) => c.uid === uid);
  if (i < 0) return { x: 640, y: 660 };
  const r = handCardRect(i);
  return { x: r.x + CARD_W / 2, y: r.y + CARD_H / 2 };
}

function doPlay(uid) {
  const inst = G.duel.hand.find((c) => c.uid === uid);
  if (!inst) return;
  const pos = handPosition(uid);
  const result = playCard(G, uid);
  if (!result.ok) { sfx.error(); return; }
  flyCard(result.forecast.card, pos.x, pos.y,
    result.forecast.card.type === 'strike' || result.forecast.card.type === 'hex' ? OPP_BOX.cx : 640,
    result.forecast.card.type === 'strike' || result.forecast.card.type === 'hex' ? 360 : 470, 'play');
  sfx.play();
}

function doBurn(uid) {
  const inst = G.duel.hand.find((c) => c.uid === uid);
  if (!inst) return;
  const pos = handPosition(uid);
  const card = CARD_BY_ID[inst.cardId];
  const result = burnCard(G, uid);
  if (!result.ok) { sfx.error(); return; }
  flyCard(card, pos.x, pos.y, FURNACE.cx, FURNACE.cy, 'burn');
  setTimeout(() => { burst(FURNACE.cx, FURNACE.cy, '#ff7a1a', 30, 280); shake(5); }, 430);
  sfx.burn();
  G.burnMode = false;
}

function drainEvents() {
  if (!G.events?.length) return;
  for (const ev of G.events.splice(0)) {
    switch (ev.type) {
      case 'oppHit':
        if (ev.amount > 0) {
          floater(OPP_BOX.cx, 320, `-${ev.amount}`, ev.amount >= 25 ? '#ffc21a' : '#ffffff', ev.amount >= 25 ? 56 : 42);
          burst(OPP_BOX.cx, 360, '#ff7a1a', ev.amount >= 25 ? 36 : 20, 300);
          shake(ev.amount >= 25 ? 9 : 4);
          sfx.hit(ev.amount >= 25);
        } else if (ev.blocked > 0) {
          floater(OPP_BOX.cx, 320, 'BLOCKED', '#7fdcff', 32);
          sfx.block();
        }
        break;
      case 'playerHit':
        if (ev.amount > 0) {
          floater(186, 540, `-${ev.amount}`, '#ff4d4d', 44);
          flash('#ff2a2a');
          shake(6);
          sfx.hurt();
        } else {
          floater(186, 540, 'BLOCKED', '#7fdcff', 30);
          sfx.block();
        }
        break;
      case 'kindle':
        for (const uid of ev.uids) {
          const pos = handPosition(uid);
          floater(pos.x, pos.y - 118, '+2 KINDLED', '#ff9a2e', 26);
        }
        break;
      case 'heal': if (ev.amount > 0) { floater(186, 540, `+${ev.amount} HP`, '#53d769', 38); sfx.heal(); } break;
      case 'block': floater(186, 540, `+${ev.amount} BLOCK`, '#7fdcff', 32); sfx.block(); break;
      case 'hex': floater(OPP_BOX.cx, 280, `BURN ${ev.amount}/TURN`, '#53d769', 32); break;
      case 'oppBurn': floater(OPP_BOX.cx, 300, `-${ev.amount} BURN`, '#ff9a2e', 36); break;
      case 'playerBurn': floater(186, 540, `-${ev.amount} BURN`, '#ff9a2e', 36); sfx.hurt(); break;
      case 'combo':
        floater(638, 420, ev.combo.name, '#ffc21a', 40);
        burst(638, 440, '#ffc21a', 26, 300);
        sfx.select();
        break;
      case 'brace': floater(OPP_BOX.cx, 240, 'READS YOU!', '#ff9a2e', 34); break;
      case 'duelWin': confettiEmbers(640, 320); sfx.win(); break;
      case 'loss': sfx.lose(); break;
      case 'revive': flash('#ffc21a'); floater(186, 500, 'PHOENIX!', '#ffc21a', 44); break;
      case 'newTurn': sfx.deal(); break;
      case 'duelStart': sfx.deal(); break;
    }
  }
}

function onAction(action, data) {
  if (G.helpOpen && action !== 'help') return;
  switch (action) {
    case 'startCampaign': resetRun('campaign'); sfx.select(); break;
    case 'startDaily': resetRun('daily'); sfx.select(); break;
    case 'startEndless': resetRun('endless'); sfx.select(); break;
    case 'enterDuel': if (G.screen === 'map') { startDuel(G); } break;
    case 'handCard':
      if (G.screen !== 'duel' || G.paused) break;
      if (G.burnMode) doBurn(data); else doPlay(data);
      break;
    case 'burnToggle': G.burnMode = !G.burnMode; sfx.select(); break;
    case 'endTurn': if (G.screen === 'duel' && !G.paused) endTurn(G); break;
    case 'reward': chooseReward(G, data); sfx.select(); break;
    case 'toTitle': resetRun(null); G.screen = 'title'; break;
    case 'restart': resetRun(G.mode); break;
    case 'help': G.helpOpen = !G.helpOpen; sfx.select(); break;
    case 'relic': {
      const relic = RELIC_BY_ID[data];
      if (relic) { G.toast = `${relic.name} — ${relic.text}`; G.toastUntil = G.time + 3.2; }
      break;
    }
  }
  drainEvents();
}

function onKey(key) {
  if (key === 'h') { G.helpOpen = !G.helpOpen; return; }
  if (key === 'm') { G.muted = !G.muted; setMuted(G.muted); return; }
  if (key === 'p' || key === 'escape') { if (G.screen === 'duel') G.paused = !G.paused; return; }
  if (G.helpOpen || G.paused) return;
  if (G.screen === 'title' && key === 'enter') { resetRun('campaign'); return; }
  if (G.screen === 'map' && (key === 'enter' || key === ' ')) { startDuel(G); drainEvents(); return; }
  if (G.screen !== 'duel') return;
  if (key === 'b') { G.burnMode = !G.burnMode; return; }
  if (key === 'e') { endTurn(G); drainEvents(); return; }
  const n = Number(key);
  if (n >= 1 && n <= G.duel.hand.length) {
    const uid = G.duel.hand[n - 1].uid;
    if (G.burnMode) doBurn(uid); else doPlay(uid);
    drainEvents();
  }
}

attachInput(canvas, () => G, {
  onAction,
  onKey,
  onBurnCard: (uid) => { if (G.screen === 'duel' && !G.paused) { doBurn(uid); drainEvents(); } },
});
window.__cinder = { get G() { return G; } };

function render() {
  ctx.save();
  if (fx.shake > 0 && !G.frozen) {
    ctx.translate((Math.random() - 0.5) * fx.shake, (Math.random() - 0.5) * fx.shake);
  }
  G.regions = [];
  switch (G.screen) {
    case 'title': drawTitle(ctx, G); break;
    case 'map': drawMap(ctx, G); break;
    case 'duel': drawDuel(ctx, G); break;
    case 'reward': drawReward(ctx, G); break;
    case 'win': drawWin(ctx, G); break;
    case 'loss': drawLoss(ctx, G); break;
  }
  drawFx(ctx);
  if (G.toast && G.time < G.toastUntil) {
    ctx.save();
    ctx.font = '700 18px Verdana, sans-serif';
    const w = ctx.measureText(G.toast).width + 44;
    rr(ctx, 640 - w / 2, 716, w, 44, 12);
    ctx.fillStyle = 'rgba(12,12,20,0.94)'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = PALETTE.brass; ctx.stroke();
    ctx.fillStyle = PALETTE.parchment;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(G.toast, 640, 739);
    ctx.restore();
  }
  if (G.helpOpen) drawHelp(ctx, G);
  if (G.paused) drawPaused(ctx, G);
  ctx.restore();
}

let last = performance.now();
let statusTick = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!G.frozen && !G.paused) {
    G.time += dt;
    updateFx(dt);
  }
  // hover from last frame's regions
  if (G.mouse && G.screen === 'duel') {
    const region = regionAt(G, G.mouse);
    G.hoverUid = region?.action === 'handCard' ? region.data : null;
    canvas.style.cursor = region ? 'pointer' : 'default';
  } else if (G.mouse) {
    canvas.style.cursor = regionAt(G, G.mouse) ? 'pointer' : 'default';
  }
  render();
  if (statusEl && now - statusTick > 600) {
    statusTick = now;
    statusEl.textContent = G.screen === 'duel'
      ? `Duel ${G.duelIndex + 1}, your HP ${G.player.hp}, foe HP ${Math.max(0, G.duel.oppHp)}, HEAT x${G.duel.heat}, energy ${G.duel.energy}.`
      : `Cinder Court, ${G.screen} screen.`;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
})();
