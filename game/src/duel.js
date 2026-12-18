// Duel rules: play a card cold, or burn it in the furnace to raise HEAT.
// HEAT multiplies the next played card (strike/block/heal/draw/hex), then
// falls back to x1; rituals and burns stoke HEAT instead of spending it.
// KINDLING CHAIN: burning a card also kindles its immediate neighbours in
// hand — each catches +2 KINDLED value (stacks) until played or the duel
// ends. KINDLED adds to printed value BEFORE HEAT for strike/block/heal/
// hex; for draw/ritual it adds flat to the amount after HEAT. Where you
// burn in the hand is therefore a real spatial decision.
// Countering the intent suit adds +50%. All arithmetic is forecast first.
// THE COURT READS YOU: the foe tallies the suits you play this duel; at
// 3+ of one suit they brace +4 block against strikes of your most-played
// suit only (shown in the forecast, absorbed before ordinary block).
// NAMED COMBOS: kindled / hot / countering plays earn a court title,
// counted in the ledger. Neither rule ever makes a choice harder to read:
// the brace is printed before you commit and switching suits slips past.
// Classic script (not a module) so the game also runs from file://;
// shared names live on the CC namespace, loaded in order by index.html.
globalThis.CC = globalThis.CC || {};
(() => {
  'use strict';
  const { CARD_BY_ID, CARDS, RELICS, relicModifiers, OPPONENTS, counters, SUITS, SUIT_IDS, BRACE_THRESHOLD, BRACE_VALUE, ENERGY_PER_TURN, HAND_SIZE, HAND_MAX, dealIntentHand, intentOf, cardInstance } = globalThis.CC;
const mods = (G) => relicModifiers(G.player.relics);
const emit = (G, ev) => { (G.events ||= []).push(ev); };

// Named combo tiers, best first. A combo needs two of the three stokes:
// KINDLED (burned neighbour), HEAT x3+, COUNTER (suit beats intent).
const COMBOS = [
  { name: 'FURNACE VERDICT', test: (c) => c.kindled && c.hot && c.counter,
    detail: (c) => `KINDLED COUNTER x${c.heat} HEAT` },
  { name: 'WHITE-HOT COUNTER', test: (c) => c.hot && c.counter,
    detail: (c) => `COUNTER x${c.heat} HEAT` },
  { name: 'KINDLED COUNTER', test: (c) => c.kindled && c.counter,
    detail: () => 'KINDLED + COUNTER' },
  { name: 'STOKED KINDLING', test: (c) => c.kindled && c.hot,
    detail: (c) => `KINDLED x${c.heat} HEAT` },
];

function comboFor({ kindle, heat, counter }) {
  const c = { kindled: kindle > 0, hot: heat >= 3, counter: !!counter, heat };
  const tier = COMBOS.find((t) => t.test(c));
  return tier ? { name: tier.name, detail: tier.detail(c) } : null;
}

// Your most-played suit this duel; ties go to the suit you played last.
function favouredSuit(d) {
  let best = null;
  for (const suit of SUIT_IDS) {
    if (!best || d.suitTally[suit] > d.suitTally[best] ||
        (d.suitTally[suit] === d.suitTally[best] && suit === d.lastPlayedSuit)) best = suit;
  }
  return d.suitTally[best] > 0 ? best : null;
}

// Brace block a strike of `suit` would meet right now (0 unless the foe
// has read you and this is the suit they brace against).
function braceAgainst(d, suit) {
  return d.braceSuit && suit === d.braceSuit ? BRACE_VALUE : 0;
}

function heatCap(G) {
  let cap = mods(G).heatCap;
  if (G.duel?.opp.boss === 'douses') cap = Math.min(cap, 3);
  return cap;
}

function startDuel(G) {
  const base = OPPONENTS[G.duelIndex % 12];
  const level = G.mode === 'endless' ? Math.floor(G.duelIndex / 12) : 0;
  const opp = { ...base, hp: base.hp + level * 20, power: base.power + level * 2 };
  const m = mods(G);
  // Fresh duel, cold cards: kindle never carries between duels.
  for (const c of G.player.deck) c.kindle = 0;
  const drawPile = G.rng.shuffle(G.player.deck.map((c) => ({ ...c })));
  G.duel = {
    opp, oppHp: opp.hp, oppMaxHp: opp.hp, oppBlock: opp.boss === 'armored' ? 6 : 0,
    playerBlock: 0, energy: ENERGY_PER_TURN + m.firstEnergy,
    heat: Math.min(m.startHeat, opp.boss === 'douses' ? 3 : m.heatCap),
    hand: [], drawPile, discard: [], burned: 0,
    oppHand: [], intentIndex: 0, turn: 1,
    oppBurn: 0, oppBurnTurns: 0, weaken: 0,
    playerBurn: 0, playerBurnTurns: 0,
    lastPlayedSuit: null, cardsPlayedThisDuel: 0, over: false,
    suitTally: { ember: 0, tide: 0, thorn: 0, glass: 0 },
    braceSuit: null, combosThisDuel: 0, lastCombo: null,
  };
  const dealt = dealIntentHand(G.rng, opp, 1);
  G.duel.oppHand = dealt.hand; G.duel.intentIndex = dealt.intentIndex;
  drawCards(G, HAND_SIZE + m.drawPlus);
  G.screen = 'duel';
  G.burnMode = false; G.selectedUid = null;
  G.message = opp.bossText || `${opp.name} waits. Burn to stoke and kindle neighbours, or play cold.`;
  emit(G, { type: 'duelStart' });
  return G.duel;
}

function drawCards(G, n) {
  const d = G.duel;
  let drawn = 0;
  while (drawn < n && d.hand.length < HAND_MAX) {
    if (d.drawPile.length === 0) {
      if (d.discard.length === 0) break;
      d.drawPile = G.rng.shuffle(d.discard);
      d.discard = [];
    }
    const c = d.drawPile.pop();
    c.dealT = G.time;
    d.hand.push(c);
    drawn++;
  }
  return drawn;
}

function cardCost(G, card) {
  if (mods(G).firstCardFree && G.duel.cardsPlayedThisDuel === 0) return 0;
  return card.cost;
}

// Exact forecast arithmetic for a hand card, shown big before committing.
function forecast(G, inst) {
  const d = G.duel, m = mods(G);
  const card = CARD_BY_ID[inst.cardId];
  const intent = intentOf(d);
  const cost = cardCost(G, card);
  const kindle = inst.kindle || 0;
  const f = { card, cost, kindle, playable: cost <= d.energy, heat: d.heat, counter: false, dmg: 0, amount: 0, brace: 0, combo: null };
  // KINDLED is written into the arithmetic, never hidden: (9+4 KINDLED).
  const heatedText = (printed) => kindle
    ? `(${printed}+${kindle} KINDLED) x${d.heat} HEAT`
    : `${printed} x${d.heat} HEAT`;
  if (card.type === 'strike') {
    const printed = card.value + m.strikeBonus + m.suitStrike[card.suit];
    const heated = (printed + kindle) * d.heat;
    f.counter = counters(card.suit, intent.suit);
    const bonus = f.counter ? Math.floor(heated * m.counterBonus) : 0;
    const seal = d.heat >= 3 ? m.heatStrike : 0;
    const total = heated + bonus + seal;
    // Reads-you brace: printed in the arithmetic, counter bonus untouched.
    f.brace = braceAgainst(d, card.suit);
    f.dmg = Math.max(0, total - d.oppBlock - f.brace);
    f.amount = total;
    f.text = `${heatedText(printed)}${bonus ? ` + ${bonus} COUNTER` : ''}${seal ? ` + ${seal} SEAL` : ''} = ${total} - ${d.oppBlock} BLOCK${f.brace ? ` - ${f.brace} BRACE (reads ${SUITS[card.suit].name.toUpperCase()})` : ''} = ${f.dmg} DMG`;
  } else if (card.type === 'block') {
    const printed = card.value + m.blockBonus;
    f.amount = (printed + kindle) * d.heat;
    f.text = `${heatedText(printed)} = ${f.amount} BLOCK`;
  } else if (card.type === 'heal') {
    const printed = card.value + m.healBonus;
    f.amount = Math.min((printed + kindle) * d.heat, G.player.maxHp - G.player.hp);
    f.text = `${heatedText(printed)} = HEAL ${f.amount} HP`;
  } else if (card.type === 'draw') {
    // Draw/ritual take KINDLED flat after HEAT, so a kindled draw stays
    // readable instead of exploding through the multiplier.
    f.amount = card.value * d.heat + kindle;
    f.text = kindle
      ? `${card.value} x${d.heat} HEAT + ${kindle} KINDLED = DRAW ${f.amount} + 2 BLOCK`
      : `${card.value} x${d.heat} HEAT = DRAW ${f.amount} + 2 BLOCK`;
  } else if (card.type === 'hex') {
    const printed = card.value + m.hexBonus;
    f.amount = (printed + kindle) * d.heat;
    f.counter = counters(card.suit, intent.suit);
    f.text = `${heatedText(printed)} = BURN ${f.amount}/TURN x3, WEAKEN ${Math.ceil(card.value / 2)}`;
  } else { // ritual stokes instead of spending heat
    f.amount = card.value + m.ritualEnergy + kindle;
    f.text = kindle
      ? `GAIN ${card.value + m.ritualEnergy}+${kindle} KINDLED = ${f.amount} ENERGY, +1 HEAT (HEAT x${d.heat} KEPT)`
      : `GAIN ${f.amount} ENERGY, +1 HEAT (HEAT x${d.heat} KEPT)`;
  }
  f.combo = comboFor({ kindle, heat: d.heat, counter: f.counter });
  if (!f.playable) f.text += `  ·  NEEDS ${cost} ENERGY`;
  return f;
}

function damageOpponent(G, raw, source, brace = 0) {
  const d = G.duel;
  // Brace absorbs first, so ordinary block is only spent on what remains.
  const afterBrace = Math.max(0, raw - brace);
  const blocked = Math.min(d.oppBlock, afterBrace);
  d.oppBlock -= blocked;
  const dealt = afterBrace - blocked;
  d.oppHp -= dealt;
  G.ledger.damageDealt += dealt;
  if (source === 'strike') G.ledger.biggestHit = Math.max(G.ledger.biggestHit, dealt);
  emit(G, { type: 'oppHit', amount: dealt, blocked: blocked + Math.min(brace, raw) });
  return dealt;
}

function playCard(G, uid) {
  const d = G.duel;
  if (!d || d.over) return { ok: false, reason: 'no duel' };
  const idx = d.hand.findIndex((c) => c.uid === uid);
  if (idx < 0) return { ok: false, reason: 'not in hand' };
  const inst = d.hand[idx];
  const f = forecast(G, inst);
  if (!f.playable) { G.message = `Not enough energy for ${f.card.name}.`; return { ok: false, reason: 'energy' }; }
  d.hand.splice(idx, 1);
  inst.kindle = 0; // kindle is spent with the card; a redraw comes back cold
  d.discard.push(inst);
  d.energy -= f.cost;
  d.cardsPlayedThisDuel++;
  d.lastPlayedSuit = f.card.suit;
  G.ledger.cardsPlayed++;
  if (f.counter) G.ledger.countersLanded++;
  if (f.combo) {
    d.combosThisDuel++;
    d.lastCombo = f.combo;
    G.ledger.combos = (G.ledger.combos || 0) + 1;
    G.ledger.lastCombo = f.combo.name;
    emit(G, { type: 'combo', combo: f.combo });
  }
  emit(G, { type: 'play', card: f.card, forecast: f });
  switch (f.card.type) {
    case 'strike': damageOpponent(G, f.amount, 'strike', f.brace); break;
    case 'block': d.playerBlock += f.amount; emit(G, { type: 'block', amount: f.amount }); break;
    case 'heal': G.player.hp += f.amount; emit(G, { type: 'heal', amount: f.amount }); break;
    case 'draw': d.playerBlock += 2; drawCards(G, f.amount); break;
    case 'hex':
      d.oppBurn = Math.max(d.oppBurn, f.amount);
      d.oppBurnTurns = 3;
      d.weaken += Math.ceil(f.card.value / 2);
      emit(G, { type: 'hex', amount: f.amount });
      break;
    case 'ritual':
      d.energy += f.amount;
      d.heat = Math.min(heatCap(G), d.heat + 1);
      break;
  }
  if (f.card.type !== 'ritual') d.heat = 1; // heat is spent by the played card
  G.ledger.heatPeak = Math.max(G.ledger.heatPeak, d.heat);
  // The court reads you: tally this suit, then brace vs the favourite.
  // The card that crosses the threshold is never braced against itself.
  d.suitTally[f.card.suit]++;
  const fav = favouredSuit(d);
  const newBrace = fav && d.suitTally[fav] >= BRACE_THRESHOLD ? fav : null;
  if (newBrace && newBrace !== d.braceSuit) {
    G.message = `${d.opp.name} reads you: braces vs ${SUITS[newBrace].name.toUpperCase()} ` +
      `(+${BRACE_VALUE} BLOCK vs ${SUITS[newBrace].name} strikes). Play another suit to slip past.`;
    emit(G, { type: 'brace', suit: newBrace });
  } else if (f.combo) {
    G.message = `${f.combo.name} — ${f.combo.detail}. The court applauds.`;
  }
  d.braceSuit = newBrace;
  G.selectedUid = null;
  checkDuelEnd(G);
  return { ok: true, forecast: f };
}

function burnCard(G, uid) {
  const d = G.duel;
  if (!d || d.over) return { ok: false, reason: 'no duel' };
  const idx = d.hand.findIndex((c) => c.uid === uid);
  if (idx < 0) return { ok: false, reason: 'not in hand' };
  // KINDLING CHAIN: neighbours are whoever sits beside the burned card
  // right now. Capture them before the splice (and before any relic draw,
  // so a freshly drawn card never catches kindle it did not stand beside).
  const neighbours = [d.hand[idx - 1], d.hand[idx + 1]].filter(Boolean);
  const [inst] = d.hand.splice(idx, 1);
  const card = CARD_BY_ID[inst.cardId];
  inst.kindle = 0;
  d.discard.push(inst);
  d.burned++;
  for (const n of neighbours) n.kindle = (n.kindle || 0) + 2;
  G.ledger.kindled = (G.ledger.kindled || 0) + neighbours.length * 2;
  const m = mods(G);
  const before = d.heat;
  d.heat = Math.min(heatCap(G), d.heat + 1);
  if (m.burnBlock) d.playerBlock += m.burnBlock;
  if (m.burnDraw) drawCards(G, m.burnDraw);
  G.ledger.cardsBurned++;
  G.ledger.heatPeak = Math.max(G.ledger.heatPeak, d.heat);
  const kindleNote = neighbours.length
    ? ` Its ${neighbours.length === 2 ? 'neighbours catch' : 'neighbour catches'} +2 KINDLED.`
    : '';
  G.message = (d.heat > before
    ? `Burned ${card.name}. HEAT rises to x${d.heat}.`
    : `Burned ${card.name}. HEAT already at cap x${d.heat}.`) + kindleNote;
  emit(G, { type: 'burn', card, heat: d.heat });
  if (neighbours.length) emit(G, { type: 'kindle', uids: neighbours.map((n) => n.uid) });
  G.selectedUid = null;
  return { ok: true, card, heat: d.heat, kindledUids: neighbours.map((n) => n.uid) };
}

function endTurn(G) {
  const d = G.duel;
  if (!d || d.over) return { ok: false };
  const m = mods(G);
  G.ledger.turnsTaken++;
  // Hex burn ticks through block at the start of the foe's turn.
  if (d.oppBurnTurns > 0 && d.oppBurn > 0) {
    d.oppHp -= d.oppBurn;
    G.ledger.damageDealt += d.oppBurn;
    emit(G, { type: 'oppBurn', amount: d.oppBurn });
    d.oppBurnTurns--;
    if (d.oppBurnTurns === 0) d.oppBurn = 0;
    if (checkDuelEnd(G)) return { ok: true };
  }
  const intent = intentOf(d);
  emit(G, { type: 'intent', intent });
  if (intent.kind === 'attack') {
    const raw = Math.max(0, intent.value - d.weaken - m.intentWeaken);
    const blocked = Math.min(d.playerBlock, raw);
    d.playerBlock -= blocked;
    const dealt = raw - blocked;
    G.player.hp -= dealt;
    emit(G, { type: 'playerHit', amount: dealt, blocked, intent });
    if (m.reflect && dealt >= 0) damageOpponent(G, m.reflect, 'reflect');
    if (G.player.hp <= 0) G.lastKiller = { ...intent, oppName: d.opp.name };
  } else if (intent.kind === 'block') {
    d.oppBlock += intent.value;
  } else if (intent.kind === 'hex') {
    d.playerBurn = Math.max(d.playerBurn, intent.value);
    d.playerBurnTurns = 3;
    if (G.player.hp <= 0) G.lastKiller = { ...intent, oppName: d.opp.name };
  } else if (intent.kind === 'heal') {
    d.oppHp = Math.min(d.oppMaxHp, d.oppHp + intent.value);
  }
  if (checkDuelEnd(G)) return { ok: true };
  // New player turn.
  d.turn++;
  d.energy = ENERGY_PER_TURN;
  d.playerBlock = 0;
  d.weaken = Math.max(0, d.weaken - 1);
  if (m.heatDecay && d.heat > 1) d.heat--;
  if (d.opp.boss === 'armored') d.oppBlock += 6;
  if (d.playerBurnTurns > 0 && d.playerBurn > 0) {
    G.player.hp -= d.playerBurn;
    emit(G, { type: 'playerBurn', amount: d.playerBurn });
    d.playerBurnTurns--;
    if (d.playerBurnTurns === 0) d.playerBurn = 0;
    if (G.player.hp <= 0) G.lastKiller = { name: 'Creeping Hex', kind: 'hex', suit: d.opp.suit, value: d.playerBurn, oppName: d.opp.name };
    if (checkDuelEnd(G)) return { ok: true };
  }
  drawCards(G, Math.max(0, HAND_SIZE + m.drawPlus - d.hand.length));
  const dealt = dealIntentHand(G.rng, d.opp, d.turn, d.lastPlayedSuit);
  d.oppHand = dealt.hand; d.intentIndex = dealt.intentIndex;
  G.burnMode = false; G.selectedUid = null;
  emit(G, { type: 'newTurn', turn: d.turn });
  return { ok: true };
}

// Returns true when the duel ended (win, loss, or phoenix revive spent).
function checkDuelEnd(G) {
  const d = G.duel;
  if (!d || d.over) return !!d?.over;
  if (G.player.hp <= 0) {
    const m = mods(G);
    if (m.revive && !G.player.revived) {
      G.player.revived = true;
      G.player.hp = m.revive;
      G.message = 'The Phoenix Quill flares — you rise at 15 HP.';
      emit(G, { type: 'revive' });
      return false;
    }
    d.over = true;
    G.screen = 'loss';
    emit(G, { type: 'loss' });
    return true;
  }
  if (d.oppHp <= 0) {
    d.over = true;
    G.ledger.duelsWon++;
    const m = mods(G);
    if (m.duelHeal) G.player.hp = Math.min(G.player.maxHp, G.player.hp + m.duelHeal);
    emit(G, { type: 'duelWin', opp: d.opp });
    const finalDuel = G.mode !== 'endless' && G.duelIndex >= 11;
    if (finalDuel) {
      G.screen = 'win';
      // Win screen shows a reward row too: three cards the court offers.
      G.reward = { kind: 'card', choices: G.rng.sample(CARDS, 3).map((c) => c.id), final: true };
    } else {
      const boss = !!d.opp.boss;
      const unowned = RELICS.filter((r) => !G.player.relics.includes(r.id));
      if (boss && unowned.length >= 3) {
        G.reward = { kind: 'relic', choices: G.rng.sample(unowned, 3).map((r) => r.id) };
      } else if (!boss && G.rng.next() < 0.18 && unowned.length >= 3) {
        G.reward = { kind: 'relic', choices: G.rng.sample(unowned, 3).map((r) => r.id) };
      } else {
        G.reward = { kind: 'card', choices: G.rng.sample(CARDS, 3).map((c) => c.id) };
      }
      G.screen = 'reward';
    }
    return true;
  }
  return false;
}

function chooseReward(G, choice) {
  if (!G.reward) return { ok: false };
  if (choice === 'heal') {
    G.player.hp = Math.min(G.player.maxHp, G.player.hp + 14);
  } else if (G.reward.kind === 'card') {
    G.player.deck.push(cardInstance(choice));
  } else {
    G.player.relics.push(choice);
    if (choice === 'coal-heart') {
      G.player.maxHp += 10;
      G.player.hp = Math.min(G.player.maxHp, G.player.hp + 10);
    }
  }
  G.reward = null;
  G.duelIndex++;
  G.screen = 'map';
  emit(G, { type: 'reward', choice });
  return { ok: true };
}
  Object.assign(globalThis.CC, { mods, heatCap, startDuel, drawCards, cardCost, forecast, playCard, burnCard, endTurn, checkDuelEnd, chooseReward, COMBOS, comboFor, favouredSuit, braceAgainst });
})();
