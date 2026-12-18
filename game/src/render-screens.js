// Screens around the duel: title with mode choice and court map strip,
// campaign map of 12 duels, reward draft, win/loss ledgers, help overlay.
// Classic script (not a module) so the game also runs from file://;
// shared names live on the CC namespace, loaded in order by index.html.
globalThis.CC = globalThis.CC || {};
(() => {
  'use strict';
  const { VIEW_W, VIEW_H, SUITS, PALETTE, COUNTS_LINE, COURTS, CARD_BY_ID, RELIC_BY_ID, OPPONENTS, drawCard, drawSuitIcon, rr, wrapText, drawBackground, drawButton, drawFurnace, drawPortrait, drawTopBar, drawRelicShelf, drawHpBar, drawCounterWheel } = globalThis.CC;
function panel(ctx, x, y, w, h) {
  ctx.save();
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = 'rgba(16,16,24,0.88)'; ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = PALETTE.panelEdge; ctx.stroke();
  ctx.restore();
}

function drawLedger(ctx, G, x, y, w) {
  const L = G.ledger;
  const rows = [
    ['Duels won', `${L.duelsWon} / 12`],
    ['Cards played', L.cardsPlayed],
    ['Cards burned', L.cardsBurned],
    ['Kindle granted', `+${L.kindled || 0}`],
    ['Damage dealt', L.damageDealt],
    ['Biggest hit', L.biggestHit],
    ['Counters landed', L.countersLanded],
    ['Combos landed', L.combos || 0],
    ['Peak HEAT', `x${L.heatPeak}`],
    ['Turns taken', L.turnsTaken],
    ['Deck size', G.player.deck.length],
    ['Relics held', `${G.player.relics.length} / 24`],
  ];
  ctx.save();
  ctx.font = '700 16px Verdana, sans-serif';
  rows.forEach(([label, value], i) => {
    const ry = y + i * 24.5;
    if (i % 2 === 0) { ctx.fillStyle = 'rgba(255,255,255,0.045)'; ctx.fillRect(x - 10, ry - 17, w + 20, 24); }
    ctx.fillStyle = PALETTE.muted; ctx.textAlign = 'left';
    ctx.fillText(label, x, ry);
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'right';
    ctx.font = '900 17px Georgia, serif';
    ctx.fillText(String(value), x + w, ry);
    ctx.font = '700 16px Verdana, sans-serif';
  });
  ctx.restore();
  return rows.length * 24.5;
}

// Compact 12-node court strip shared by title and map screens.
function drawCourtStrip(ctx, G, x, y, w, interactive) {
  const courts = [[0, 1, 2, 3], [4, 5, 6, 7], [8, 9, 10, 11]];
  courts.forEach((nodes, ci) => {
    const cx0 = x + ci * (w / 3);
    ctx.save();
    ctx.fillStyle = COURTS[ci].banner;
    ctx.font = '900 16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(COURTS[ci].name.toUpperCase(), cx0 + w / 6, y);
    // path line
    ctx.strokeStyle = 'rgba(243,233,210,0.25)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx0 + 52, y + 44);
    ctx.lineTo(cx0 + w / 3 - 52, y + 44);
    ctx.stroke();
    nodes.forEach((idx, ni) => {
      const nx = cx0 + 52 + ni * ((w / 3 - 104) / 3);
      const ny = y + 44;
      const opp = OPPONENTS[idx];
      const done = idx < G.duelIndex || G.screen === 'win';
      const current = idx === G.duelIndex && G.screen !== 'win';
      const r = opp.boss ? 27 : 22;
      if (current) {
        ctx.beginPath(); ctx.arc(nx, ny, r + 7 + Math.sin(G.time * 4) * 2.5, 0, Math.PI * 2);
        ctx.strokeStyle = PALETTE.furnaceHot; ctx.lineWidth = 3; ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(nx, ny, r, 0, Math.PI * 2);
      ctx.fillStyle = done ? '#2c463c' : current ? '#8a3c04' : '#22222f';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = done ? '#53d769' : SUITS[opp.suit].color;
      ctx.stroke();
      drawSuitIcon(ctx, opp.suit, nx, ny - 2, opp.boss ? 30 : 24);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 12px Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(done ? 'WON' : opp.boss ? 'BOSS' : `${idx + 1}`, nx, ny + r + 15);
      if (interactive && current) {
        G.regions.push({ x: nx - r, y: ny - r, w: r * 2, h: r * 2, action: 'enterDuel' });
      }
    });
    ctx.restore();
  });
}

function drawTitle(ctx, G) {
  drawBackground(ctx, G, 0, { banners: false });
  drawTopBar(ctx, G, 'CINDER COURT', COUNTS_LINE.toUpperCase(), 'H help · M mute');
  drawFurnace(ctx, G, 54, 196, 316, 376, 3, 5);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.parchment;
  ctx.font = '900 84px Georgia, serif';
  ctx.shadowColor = 'rgba(255,122,26,0.45)'; ctx.shadowBlur = 30;
  ctx.fillText('CINDER COURT', 700, 148);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.furnaceHot;
  ctx.font = 'italic 700 21px Georgia, serif';
  ctx.fillText('Burn a card to stoke the furnace and kindle its neighbours, or play it cold — and the court reads you.', 720, 192);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '700 18px Verdana, sans-serif';
  ctx.fillText(COUNTS_LINE, 700, 226);
  ctx.restore();

  drawButton(ctx, G, 470, 262, 460, 64, 'CAMPAIGN — 12 DUELS', 'startCampaign', { primary: true, fontSize: 25 });
  drawButton(ctx, G, 470, 342, 222, 56, 'DAILY DUELS', 'startDaily', { fontSize: 20 });
  drawButton(ctx, G, 708, 342, 222, 56, 'ENDLESS COURT', 'startEndless', { fontSize: 20 });
  drawButton(ctx, G, 470, 414, 460, 50, 'HOW TO PLAY (H)', 'help', { fontSize: 19 });

  // the counter-wheel entity, same as on the duel table
  panel(ctx, 470, 478, 460, 122);
  drawCounterWheel(ctx, 552, 539, 42, 'tide');
  ctx.save();
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.parchment;
  ctx.font = '900 19px Georgia, serif';
  ctx.fillText('THE COUNTER-WHEEL = +50%', 626, 512);
  ctx.font = '700 16px Verdana, sans-serif';
  ctx.fillStyle = SUITS.ember.color;
  ctx.fillText('Ember', 626, 540);
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('>', 682, 540);
  ctx.fillStyle = SUITS.thorn.color;
  ctx.fillText('Thorn', 700, 540);
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('>', 756, 540);
  ctx.fillStyle = SUITS.tide.color;
  ctx.fillText('Tide', 774, 540);
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('>', 816, 540);
  ctx.fillStyle = SUITS.ember.color;
  ctx.fillText('Ember', 834, 540);
  ctx.fillStyle = '#d8d4e4';
  ctx.font = '15px Verdana, sans-serif';
  ctx.fillText('Glass wild at the centre counters all.', 626, 566);
  ctx.restore();

  // how-to plate, right
  panel(ctx, 966, 262, 278, 312);
  ctx.save();
  ctx.fillStyle = PALETTE.brassLight;
  ctx.font = '900 20px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('THE STOKER\'S RULES', 990, 296);
  ctx.fillStyle = '#d8d4e4';
  ctx.font = '15px Verdana, sans-serif';
  const lines = [
    '1. Foe hand lies face-up;',
    '   glowing card is intent.',
    '2. Click to PLAY. HEAT xN',
    '   multiplies it, then x1.',
    '3. B + click to BURN: +1',
    '   HEAT, neighbours catch',
    '   +2 KINDLED (stacks).',
    '4. Counter intent suit +50%.',
    '   Kindled + hot + counter',
    '   = FURNACE VERDICT combo.',
    '5. The court reads you: 3 of',
    '   one suit and they brace',
    '   +4 vs it. Switch suits!',
    '6. Win duels, draft cards,',
    '   take relics from bosses.',
  ];
  lines.forEach((l, i) => ctx.fillText(l, 990, 326 + i * 17.5));
  ctx.restore();

  panel(ctx, 36, 612, 1208, 158);
  drawCourtStrip(ctx, G, 56, 642, 1168, false);
  ctx.save();
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '700 14px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Three courts, four duelists each, a boss keeps every gate. Keys 1-5 play · B burn · E end turn', 640, 754);
  ctx.restore();
}

function drawMap(ctx, G) {
  drawBackground(ctx, G, Math.min(2, Math.floor(G.duelIndex / 4)), { banners: false });
  drawTopBar(ctx, G, 'CINDER COURT',
    G.mode === 'endless' ? `ENDLESS · DUEL ${G.duelIndex + 1}` : `CAMPAIGN MAP · DUEL ${Math.min(12, G.duelIndex + 1)} / 12`,
    COUNTS_LINE);
  const opp = OPPONENTS[G.duelIndex % 12];
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.parchment;
  ctx.font = '900 46px Georgia, serif';
  ctx.fillText(COURTS[opp.court].name.toUpperCase(), 640, 116);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = 'italic 19px Georgia, serif';
  ctx.fillText(COURTS[opp.court].note, 640, 148);
  ctx.restore();

  panel(ctx, 56, 176, 1168, 196);
  drawCourtStrip(ctx, G, 76, 216, 1128, true);
  ctx.save();
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '700 15px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Click the glowing node — or the portrait — to enter the duel', 640, 348);
  ctx.restore();

  drawPortrait(ctx, G, opp, 120, 396, 300, 300);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.parchment;
  ctx.font = '900 27px Georgia, serif';
  ctx.fillText(opp.name, 270, 732);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = 'italic 16px Georgia, serif';
  ctx.fillText(opp.title, 270, 758);
  ctx.restore();
  G.regions.push({ x: 120, y: 396, w: 300, h: 300, action: 'enterDuel' });

  panel(ctx, 470, 396, 360, 330);
  ctx.save();
  ctx.fillStyle = PALETTE.brassLight;
  ctx.font = '900 21px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('NEXT DUEL', 496, 434);
  ctx.fillStyle = '#d8d4e4';
  ctx.font = '17px Verdana, sans-serif';
  const facts = [
    `Foe HP: ${opp.hp}`,
    `Favoured suit: ${SUITS[opp.suit].name}`,
    `Intent power: about ${opp.power}`,
    opp.bossText || 'No boss rule. A fair fight.',
    '',
    `Your deck: ${G.player.deck.length} cards`,
    `Relics: ${G.player.relics.length} / 24`,
  ];
  facts.forEach((l, i) => wrapText(ctx, l, 496, 472 + i * 30, 310, 22, 2));
  ctx.restore();
  drawHpBar(ctx, 496, 668, 308, G.player.hp, G.player.maxHp);

  panel(ctx, 866, 396, 358, 330);
  drawRelicShelf(ctx, G, 892, 428, 310, true);
  ctx.save();
  ctx.fillStyle = PALETTE.muted;
  ctx.font = 'italic 16px Georgia, serif';
  ctx.textAlign = 'left';
  const relicNote = G.player.relics.length
    ? ['Hover a relic to read the', 'rule it bends. Bosses offer', 'more — 24 in the full set.']
    : ['Bosses offer relics: the Ash', 'Herald, the Drowned Abbess', 'and the Pale Sovereign each', 'guard one of 24 treasures.'];
  relicNote.forEach((l, i) => ctx.fillText(l, 892, 540 + i * 24));
  ctx.restore();
  drawButton(ctx, G, 892, 656, 306, 56, 'ENTER DUEL →', 'enterDuel', { primary: true, fontSize: 24 });
}

function drawRelicChoice(ctx, G, relicId, x, y, w, h) {
  const relic = RELIC_BY_ID[relicId];
  ctx.save();
  rr(ctx, x, y, w, h, 16);
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, '#2c2440');
  grad.addColorStop(1, '#17131f');
  ctx.fillStyle = grad; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = PALETTE.brass; ctx.stroke();
  ctx.beginPath(); ctx.arc(x + w / 2, y + 74, 46, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,194,26,0.14)'; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = PALETTE.brassLight; ctx.stroke();
  ctx.fillStyle = PALETTE.brassLight;
  ctx.font = '900 52px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(relic.name[0], x + w / 2, y + 78);
  ctx.fillStyle = PALETTE.parchment;
  ctx.font = '900 23px Georgia, serif';
  wrapText(ctx, relic.name, x + w / 2, y + 150, w - 28, 27, 2);
  ctx.fillStyle = '#d8d4e4';
  ctx.font = '16px Verdana, sans-serif';
  wrapText(ctx, relic.text, x + w / 2, y + 206, w - 34, 22, 4);
  ctx.restore();
  G.regions.push({ x, y, w, h, action: 'reward', data: relicId });
}

function drawReward(ctx, G) {
  const d = G.duel;
  drawBackground(ctx, G, d.opp.court, { banners: false });
  drawTopBar(ctx, G, 'CINDER COURT', `DUEL ${G.duelIndex + 1} WON`, COUNTS_LINE);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.parchment;
  ctx.font = '900 54px Georgia, serif';
  ctx.fillText(`${d.opp.name.toUpperCase()} YIELDS`, 640, 122);
  ctx.fillStyle = PALETTE.furnaceHot;
  ctx.font = 'italic 700 24px Georgia, serif';
  ctx.fillText(G.reward.kind === 'relic'
    ? 'The court offers a relic. Choose one — or rest and heal.'
    : 'Draft one card into your deck — or rest and heal.', 640, 160);
  ctx.restore();
  const w = G.reward.kind === 'relic' ? 280 : 210;
  const h = G.reward.kind === 'relic' ? 330 : 292;
  G.reward.choices.forEach((id, i) => {
    const x = 640 - (w * 3 + 80) / 2 + i * (w + 40);
    if (G.reward.kind === 'relic') drawRelicChoice(ctx, G, id, x, 196, w, h);
    else {
      drawCard(ctx, CARD_BY_ID[id], x, 196, w, h, { glow: true, affordable: true });
      G.regions.push({ x, y: 196, w, h, action: 'reward', data: id });
    }
  });
  drawButton(ctx, G, 440, 552, 400, 58, `REST INSTEAD — HEAL 14 HP (${G.player.hp}/${G.player.maxHp})`,
    'reward', { data: 'heal', fontSize: 19 });
  panel(ctx, 340, 636, 600, 118);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '700 16px Verdana, sans-serif';
  ctx.fillText(`Ledger so far — duels won ${G.ledger.duelsWon} · burned ${G.ledger.cardsBurned} · biggest hit ${G.ledger.biggestHit} · peak HEAT x${G.ledger.heatPeak}`, 640, 680);
  ctx.fillText(`Deck ${G.player.deck.length} cards · Relics ${G.player.relics.length}/24 · Next: ${OPPONENTS[(G.duelIndex + 1) % 12].name}`, 640, 714);
  ctx.restore();
}

function drawWin(ctx, G) {
  drawBackground(ctx, G, 2, { banners: false });
  drawTopBar(ctx, G, 'CINDER COURT', 'THE COURT IS YOURS', COUNTS_LINE.toUpperCase());
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.furnaceHot;
  ctx.font = '900 72px Georgia, serif';
  ctx.shadowColor = 'rgba(255,122,26,0.55)'; ctx.shadowBlur = 34;
  ctx.fillText('SOVEREIGN OF CINDERS', 640, 128);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.parchment;
  ctx.font = 'italic 700 25px Georgia, serif';
  ctx.fillText('All 12 duels won across the 3 courts. The furnace bows to its stoker.', 640, 168);
  ctx.restore();

  drawFurnace(ctx, G, 478, 188, 324, 362, 5, 5);
  panel(ctx, 56, 196, 380, 356);
  ctx.save();
  ctx.fillStyle = PALETTE.brassLight;
  ctx.font = '900 22px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('FINAL LEDGER', 84, 234);
  ctx.restore();
  drawLedger(ctx, G, 84, 272, 324);


  panel(ctx, 844, 196, 380, 356);
  drawRelicShelf(ctx, G, 872, 232, 330, true);
  ctx.save();
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '700 15px Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`HP remaining ${G.player.hp} / ${G.player.maxHp}`, 872, 414);
  ctx.fillStyle = PALETTE.parchment;
  ctx.font = 'italic 16px Georgia, serif';
  const epitaph = [
    'The Ash Herald bows. The Abbess',
    'wrings out her veil. The Sovereign',
    'takes off your face and applauds.',
    '',
    'Hover any relic in game to read',
    'the rule it bends.',
  ];
  epitaph.forEach((l, i) => ctx.fillText(l, 872, 444 + i * 20));
  ctx.restore();

  // the court's final offering, three cards face-up
  if (G.reward?.choices) {
    G.reward.choices.forEach((id, i) => {
      drawCard(ctx, CARD_BY_ID[id], 306 + i * 250, 588, 138, 192, { glow: true, affordable: true });
    });
    ctx.save();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '700 15px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('THE COURT\'S FINAL OFFERING', 640, 572);
    ctx.restore();
  }
  drawButton(ctx, G, 966, 640, 258, 58, 'PLAY AGAIN', 'toTitle', { primary: true, fontSize: 23 });
  drawButton(ctx, G, 56, 640, 200, 58, 'TITLE', 'toTitle', { fontSize: 20 });
}

function drawLoss(ctx, G) {
  const d = G.duel;
  drawBackground(ctx, G, d.opp.court, { banners: false });
  drawTopBar(ctx, G, 'CINDER COURT', 'THE FURNACE GOES COLD', COUNTS_LINE.toUpperCase());
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.danger;
  ctx.font = '900 70px Georgia, serif';
  ctx.fillText('ASHES TO ASHES', 640, 126);
  ctx.fillStyle = PALETTE.parchment;
  ctx.font = 'italic 700 24px Georgia, serif';
  ctx.fillText(`Fallen in duel ${G.duelIndex + 1} of 12, in the ${COURTS[d.opp.court].name}.`, 640, 166);
  ctx.restore();

  panel(ctx, 56, 196, 380, 356);
  ctx.save();
  ctx.fillStyle = PALETTE.brassLight;
  ctx.font = '900 22px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('RUN LEDGER', 84, 234);
  ctx.restore();
  drawLedger(ctx, G, 84, 272, 324);

  drawPortrait(ctx, G, d.opp, 500, 196, 300, 300);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.parchment;
  ctx.font = '900 26px Georgia, serif';
  ctx.fillText(d.opp.name, 650, 532);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = 'italic 16px Georgia, serif';
  ctx.fillText('still holds the court', 650, 558);
  ctx.restore();

  panel(ctx, 844, 196, 380, 356);
  ctx.save();
  ctx.fillStyle = PALETTE.danger;
  ctx.font = '900 21px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('WHAT KILLED YOU', 1034, 234);
  ctx.restore();
  if (G.lastKiller) {
    const k = G.lastKiller;
    drawCard(ctx, {
      suit: k.suit, value: k.value, cost: 0, name: k.name, rarity: 'mythic',
      type: k.kind === 'attack' ? 'strike' : k.kind,
      text: k.kind === 'attack' ? `Dealt ${k.value} damage.` : `Hex burned ${k.value}/turn.`,
    }, 956, 254, 156, 216, { glow: true, affordable: true });
    ctx.save();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '700 15px Verdana, sans-serif';
    ctx.textAlign = 'center';
    wrapText(ctx, `${k.name} from ${k.oppName} ended the run at ${Math.max(0, G.player.hp)} HP.`, 1034, 502, 330, 21, 2);
    ctx.restore();
  }
  panel(ctx, 56, 692, 1168, 92);
  drawCourtStrip(ctx, G, 76, 712, 1128, false);
  drawButton(ctx, G, 470, 616, 340, 62, 'STOKE AGAIN — NEW RUN', 'restart', { primary: true, fontSize: 22 });
  drawButton(ctx, G, 56, 616, 200, 62, 'TITLE', 'toTitle', { fontSize: 20 });
  panel(ctx, 844, 588, 380, 90);
  drawRelicShelf(ctx, G, 868, 618, 330, false);
}

function drawHelp(ctx, G) {
  ctx.save();
  ctx.fillStyle = 'rgba(6,6,10,0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, 290, 54, 700, 692);
  ctx.fillStyle = PALETTE.furnaceHot;
  ctx.font = '900 40px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOW CINDER COURT BURNS', 640, 124);
  ctx.fillStyle = '#e6e2f2';
  ctx.font = '17px Verdana, sans-serif';
  ctx.textAlign = 'left';
  const lines = [
    'Every card is a choice: PLAY it cold for its printed value,',
    'or BURN it in the furnace. Burn a card: +1 HEAT and its',
    'neighbours catch +2 KINDLED (stacks until played).',
    'KINDLED adds before HEAT for strike/block/heal/hex;',
    'draw/ritual take it flat after HEAT.',
    '',
    'HEAT multiplies your next played card, then falls to x1.',
    'Unspent HEAT falls by 1 at end of turn; rituals stoke it.',
    '',
    'The foe\'s hand lies face-up; the glowing INTENT card is',
    'what they will do at end of turn. The counter-wheel on',
    'the table shows the lit counters: Ember beats Thorn,',
    'Thorn beats Tide, Tide beats Ember, Glass counters all,',
    'for +50% damage.',
    '',
    'THE COURT READS YOU: play 3 cards of one suit in a duel',
    'and the foe braces +4 BLOCK against strikes of your',
    'most-played suit only. Switch suits and it never applies.',
    '',
    'Kindled, hot (HEAT x3+) and countering plays earn named',
    'combos — FURNACE VERDICT is all three at once.',
    '',
    'Forecast arithmetic is printed before you commit, e.g.',
    '(9+4 KINDLED) x3 HEAT + 19 COUNTER = 58 - 6 BLOCK',
    '- 4 BRACE (reads THORN) = 48 DMG.',
    '',
    'Win 12 duels across 3 courts. Draft a card after each',
    'win, take a relic from each boss (24 to collect), or heal.',
    '',
    'Keys: 1-5 play · B burn · E end turn · H help · M mute ·',
    'P pause · right-click a card to burn it.',
  ];
  lines.forEach((l, i) => ctx.fillText(l, 348, 156 + i * 18.5));
  ctx.restore();
  drawButton(ctx, G, 520, 688, 240, 44, 'CLOSE (H)', 'help', { primary: true, fontSize: 19 });
}

function drawPaused(ctx, G) {
  ctx.save();
  ctx.fillStyle = 'rgba(6,6,10,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = PALETTE.parchment;
  ctx.font = '900 64px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED', 640, 380);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '700 19px Verdana, sans-serif';
  ctx.fillText('The furnace waits. Press P to resume.', 640, 428);
  ctx.restore();
}
  Object.assign(globalThis.CC, { drawLedger, drawCourtStrip, drawTitle, drawMap, drawReward, drawWin, drawLoss, drawHelp, drawPaused });
})();
