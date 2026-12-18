// Duel rules: play a card cold, or burn it in the furnace to raise HEAT.
// HEAT multiplies the next played card (strike/block/heal/draw/hex), then
// falls back to x1; rituals and burns stoke HEAT instead of spending it.
// Countering the intent suit adds +50%. All arithmetic is forecast first.
// Classic script (not a module) so the game also runs from file://;
// shared names live on the CC namespace, loaded in order by index.html.
globalThis.CC = globalThis.CC || {};
(() => {
  'use strict';
  const { CARD_BY_ID, CARDS, RELICS, relicModifiers, OPPONENTS, counters, ENERGY_PER_TURN, HAND_SIZE, HAND_MAX, dealIntentHand, intentOf, cardInstance } = globalThis.CC;
const mods = (G) => relicModifiers(G.player.relics);
const emit = (G, ev) => { (G.events ||= []).push(ev); };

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
  };
  const dealt = dealIntentHand(G.rng, opp, 1);
  G.duel.oppHand = dealt.hand; G.duel.intentIndex = dealt.intentIndex;
  drawCards(G, HAND_SIZE + m.drawPlus);
  G.screen = 'duel';
  G.burnMode = false; G.selectedUid = null;
  G.message = opp.bossText || `${opp.name} waits. Burn to stoke, or play cold.`;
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
  const f = { card, cost, playable: cost <= d.energy, heat: d.heat, counter: false, dmg: 0, amount: 0 };
  if (card.type === 'strike') {
    const base = card.value + m.strikeBonus + m.suitStrike[card.suit];
    const heated = base * d.heat;
    f.counter = counters(card.suit, intent.suit);
    const bonus = f.counter ? Math.floor(heated * m.counterBonus) : 0;
    const seal = d.heat >= 3 ? m.heatStrike : 0;
    const total = heated + bonus + seal;
    f.dmg = Math.max(0, total - d.oppBlock);
    f.amount = total;
    f.text = `${base} x${d.heat} HEAT${bonus ? ` + ${bonus} COUNTER` : ''}${seal ? ` + ${seal} SEAL` : ''} = ${total} - ${d.oppBlock} BLOCK = ${f.dmg} DMG`;
  } else if (card.type === 'block') {
    const base = card.value + m.blockBonus;
    f.amount = base * d.heat;
    f.text = `${base} x${d.heat} HEAT = ${f.amount} BLOCK`;
  } else if (card.type === 'heal') {
    const base = card.value + m.healBonus;
    f.amount = Math.min(base * d.heat, G.player.maxHp - G.player.hp);
    f.text = `${base} x${d.heat} HEAT = HEAL ${f.amount} HP`;
  } else if (card.type === 'draw') {
    f.amount = card.value * d.heat;
    f.text = `${card.value} x${d.heat} HEAT = DRAW ${f.amount} + 2 BLOCK`;
  } else if (card.type === 'hex') {
    const base = card.value + m.hexBonus;
    f.amount = base * d.heat;
    f.counter = counters(card.suit, intent.suit);
    f.text = `${base} x${d.heat} HEAT = BURN ${f.amount}/TURN x3, WEAKEN ${Math.ceil(card.value / 2)}`;
  } else { // ritual stokes instead of spending heat
    f.amount = card.value + m.ritualEnergy;
    f.text = `GAIN ${f.amount} ENERGY, +1 HEAT (HEAT x${d.heat} KEPT)`;
  }
  if (!f.playable) f.text += `  ·  NEEDS ${cost} ENERGY`;
  return f;
}

function damageOpponent(G, raw, source) {
  const d = G.duel;
  const blocked = Math.min(d.oppBlock, raw);
  d.oppBlock -= blocked;
  const dealt = raw - blocked;
  d.oppHp -= dealt;
  G.ledger.damageDealt += dealt;
  if (source === 'strike') G.ledger.biggestHit = Math.max(G.ledger.biggestHit, dealt);
  emit(G, { type: 'oppHit', amount: dealt, blocked });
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
  d.discard.push(inst);
  d.energy -= f.cost;
  d.cardsPlayedThisDuel++;
  d.lastPlayedSuit = f.card.suit;
  G.ledger.cardsPlayed++;
  if (f.counter) G.ledger.countersLanded++;
  emit(G, { type: 'play', card: f.card, forecast: f });
  switch (f.card.type) {
    case 'strike': damageOpponent(G, f.amount, 'strike'); break;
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
  G.selectedUid = null;
  checkDuelEnd(G);
  return { ok: true, forecast: f };
}

function burnCard(G, uid) {
  const d = G.duel;
  if (!d || d.over) return { ok: false, reason: 'no duel' };
  const idx = d.hand.findIndex((c) => c.uid === uid);
  if (idx < 0) return { ok: false, reason: 'not in hand' };
  const [inst] = d.hand.splice(idx, 1);
  const card = CARD_BY_ID[inst.cardId];
  d.discard.push(inst);
  d.burned++;
  const m = mods(G);
  const before = d.heat;
  d.heat = Math.min(heatCap(G), d.heat + 1);
  if (m.burnBlock) d.playerBlock += m.burnBlock;
  if (m.burnDraw) drawCards(G, m.burnDraw);
  G.ledger.cardsBurned++;
  G.ledger.heatPeak = Math.max(G.ledger.heatPeak, d.heat);
  G.message = d.heat > before
    ? `Burned ${card.name}. HEAT rises to x${d.heat}.`
    : `Burned ${card.name}. HEAT already at cap x${d.heat}.`;
  emit(G, { type: 'burn', card, heat: d.heat });
  G.selectedUid = null;
  return { ok: true, card, heat: d.heat };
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
  Object.assign(globalThis.CC, { mods, heatCap, startDuel, drawCards, cardCost, forecast, playCard, burnCard, endTurn, checkDuelEnd, chooseReward });
})();
