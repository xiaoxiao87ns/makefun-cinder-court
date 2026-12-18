// Headless logic tests for CINDER COURT: counts, exact burn/heat/counter
// arithmetic, every card playable, every relic live, all 12 opponents'
// intent cycles, a full simulated campaign win, a loss path, determinism.
// Run: node test-drive.mjs
// The game ships as classic scripts (file://-safe); load the logic files
// in index.html order and read the shared CC namespace.

import { readFileSync } from 'node:fs';
import { runInThisContext } from 'node:vm';

for (const name of ['config', 'rng', 'cards', 'relics', 'opponents', 'ai', 'state', 'duel']) {
  runInThisContext(readFileSync(new URL(`./game/src/${name}.js`, import.meta.url), 'utf8'), { filename: `${name}.js` });
}
const {
  CARDS, CARD_BY_ID, RELICS, relicModifiers, OPPONENTS,
  newRun, cardInstance, startDuel, playCard, burnCard, endTurn,
  forecast, chooseReward, heatCap, counters,
  COMBOS, comboFor, favouredSuit, braceAgainst, wheelRoles, COUNTER_WHEEL,
  BRACE_THRESHOLD, BRACE_VALUE, TITLE_LINE,
} = globalThis.CC;

let passed = 0, failed = 0;
function check(name, cond, extra = '') {
  if (cond) { passed++; }
  else { failed++; console.log(`FAIL: ${name} ${extra}`); }
}
function freshDuel(seed = 42, duelIndex = 0) {
  const G = newRun('campaign', seed);
  G.duelIndex = duelIndex;
  startDuel(G);
  G.events = [];
  return G;
}
function setIntent(G, suit, kind = 'attack', value = 10) {
  G.duel.oppHand[G.duel.intentIndex] = { kind, suit, value, name: 'Test Intent' };
}

// --- counts and uniqueness ---
check('72 cards', CARDS.length === 72);
check('24 relics', RELICS.length === 24);
check('12 opponents', OPPONENTS.length === 12);
check('unique card ids', new Set(CARDS.map((c) => c.id)).size === 72);
check('unique card names', new Set(CARDS.map((c) => c.name)).size === 72);
check('unique relic ids', new Set(RELICS.map((r) => r.id)).size === 24);
for (const suit of ['ember', 'tide', 'thorn', 'glass']) {
  check(`18 ${suit} cards`, CARDS.filter((c) => c.suit === suit).length === 18);
}
check('3 bosses', OPPONENTS.filter((o) => o.boss).length === 3);
check('counter triangle', counters('ember', 'thorn') && counters('thorn', 'tide') &&
  counters('tide', 'ember') && counters('glass', 'ember') && !counters('ember', 'tide'));

// --- exact forecast arithmetic ---
{
  const G = freshDuel();
  G.duel.hand = [cardInstance('thorn-strike-4')]; // printed 9
  G.duel.heat = 3; G.duel.oppBlock = 6; G.duel.energy = 3;
  setIntent(G, 'tide');
  const f = forecast(G, G.duel.hand[0]);
  check('counter forecast text', f.text === '9 x3 HEAT + 13 COUNTER = 40 - 6 BLOCK = 34 DMG', f.text);
  check('counter forecast dmg', f.dmg === 34 && f.counter);
  const before = G.duel.oppHp;
  playCard(G, G.duel.hand[0].uid);
  check('strike dealt forecast dmg', before - G.duel.oppHp === 34);
  check('heat spent to x1', G.duel.heat === 1);
  check('opp block consumed', G.duel.oppBlock === 0);
}
{
  const G = freshDuel();
  G.duel.hand = [cardInstance('ember-strike-3')]; // printed 9 with ember flavour
  G.duel.heat = 2; G.duel.oppBlock = 0;
  setIntent(G, 'tide'); // tide beats ember: no counter
  const f = forecast(G, G.duel.hand[0]);
  check('no-counter forecast', f.text === '9 x2 HEAT = 18 - 0 BLOCK = 18 DMG', f.text);
  G.duel.hand = [cardInstance('glass-strike-3')]; // printed 7, wild
  const g = forecast(G, G.duel.hand[0]);
  check('glass always counters', g.counter && g.dmg === 14 + 7, g.text);
}

// --- burn / heat rules ---
{
  const G = freshDuel();
  G.duel.heat = 5;
  burnCard(G, G.duel.hand[0].uid);
  check('burn caps heat at x5', G.duel.heat === 5);
  G.duel.heat = 2;
  burnCard(G, G.duel.hand[0].uid);
  check('burn raises heat', G.duel.heat === 3);
  check('burned counted', G.ledger.cardsBurned === 2);
}
{
  const G = freshDuel(7, 7); // Drowned Abbess douses: cap x3
  check('douses heat cap x3', heatCap(G) === 3);
  G.duel.heat = 3;
  burnCard(G, G.duel.hand[0].uid);
  check('burn cannot pass doused cap', G.duel.heat === 3);
}
{
  const G = freshDuel(7, 3); // Ash Herald armored
  check('armored starts with block', G.duel.oppBlock === 6);
  G.player.hp = 500; G.player.maxHp = 500;
  endTurn(G);
  check('armored gains block each turn', G.duel.oppBlock >= 6);
}
{
  const G = freshDuel();
  G.duel.hand = [cardInstance('ember-ritual-1')];
  G.duel.heat = 3; G.duel.energy = 1;
  playCard(G, G.duel.hand[0].uid);
  check('ritual stokes, keeps heat', G.duel.heat === 4);
  check('ritual grants energy', G.duel.energy === 2);
}
{
  const G = freshDuel();
  G.duel.heat = 4;
  G.player.hp = 500; G.player.maxHp = 500;
  endTurn(G);
  check('unspent heat decays 1', G.duel.heat === 3);
}

// --- KINDLING CHAIN: burning kindles immediate neighbours +2 ---
{
  const G = freshDuel();
  G.duel.hand = ['tide-heal-1', 'ember-block-1', 'thorn-strike-4', 'glass-strike-3', 'thorn-hex-2']
    .map(cardInstance);
  const mid = G.duel.hand[2];
  burnCard(G, mid.uid); // burn the middle card
  check('middle burn kindles both neighbours +2',
    G.duel.hand[1].kindle === 2 && G.duel.hand[2].kindle === 2);
  check('middle burn leaves far cards cold',
    G.duel.hand[0].kindle === 0 && G.duel.hand[3].kindle === 0);
  check('ledger tracks kindle granted', G.ledger.kindled === 4);
}
{
  const G = freshDuel();
  G.duel.hand = ['ember-block-1', 'thorn-strike-4', 'glass-strike-3'].map(cardInstance);
  burnCard(G, G.duel.hand[0].uid); // edge burn: one neighbour only
  check('edge burn kindles one neighbour',
    G.duel.hand.length === 2 && G.duel.hand[0].kindle === 2 && G.duel.hand[1].kindle === 0);
  check('edge burn ledger kindle +2', G.ledger.kindled === 2);
  burnCard(G, G.duel.hand[1].uid); // now the right edge
  check('kindle stacks from a second burn', G.duel.hand[0].kindle === 4);
  check('stacked ledger kindle +4 total', G.ledger.kindled === 4);
}
{
  // Forecast shows kindle before HEAT, and playing deals the forecast.
  const G = freshDuel();
  G.duel.hand = [cardInstance('thorn-strike-4')]; // printed 9
  G.duel.hand[0].kindle = 4;
  G.duel.heat = 3; G.duel.oppBlock = 6; G.duel.energy = 3;
  setIntent(G, 'tide'); // thorn counters tide
  const f = forecast(G, G.duel.hand[0]);
  check('kindled forecast text',
    f.text === '(9+4 KINDLED) x3 HEAT + 19 COUNTER = 58 - 6 BLOCK = 52 DMG', f.text);
  const before = G.duel.oppHp;
  playCard(G, G.duel.hand[0].uid);
  check('kindled strike deals forecast dmg', before - G.duel.oppHp === 52);
  check('kindle spent when played', G.duel.discard[0].kindle === 0);
}
{
  // Block/heal/hex take kindle before HEAT; draw/ritual flat after.
  const G = freshDuel();
  G.player.hp = 20;
  G.duel.heat = 2; G.duel.energy = 9;
  const cases = [
    ['ember-block-2', 22],  // (9+2) x2 block
    ['tide-heal-1', 20],    // (8+2) x2 heal
    ['thorn-hex-2', 12],    // (4+2) x2 burn/turn
    ['tide-draw-1', 4],     // 1 x2 + 2 kindled draw
    ['ember-ritual-1', 3],  // 1 + 2 kindled energy
  ];
  for (const [id, amount] of cases) {
    const inst = cardInstance(id);
    inst.kindle = 2;
    G.duel.hand = [inst];
    const f = forecast(G, inst);
    check(`kindled ${id} amount`, f.amount === amount, `${f.text} amount=${f.amount}`);
    check(`kindled ${id} forecast names KINDLED`, f.text.includes('KINDLED'), f.text);
  }
}
{
  // Kindle persists across turns inside a duel, clears next duel.
  const G = freshDuel();
  G.player.hp = 500; G.player.maxHp = 500;
  G.duel.hand = ['ember-block-1', 'thorn-strike-4'].map(cardInstance);
  burnCard(G, G.duel.hand[0].uid);
  const kindledUid = G.duel.hand[0].uid;
  endTurn(G);
  const still = G.duel.hand.find((c) => c.uid === kindledUid);
  check('kindle persists across turns', still && still.kindle === 2);
  startDuel(G);
  check('kindle clears on duel start', G.duel.hand.every((c) => !c.kindle));
}
{
  // A relic draw on burn does not catch kindle it did not stand beside.
  const G = freshDuel();
  G.player.relics = ['ashen-ledger'];
  G.duel.hand = ['ember-block-1', 'thorn-strike-4'].map(cardInstance);
  burnCard(G, G.duel.hand[0].uid);
  check('burn-drawn card stays cold',
    G.duel.hand[0].kindle === 2 && G.duel.hand[1].kindle === 0);
}

// --- every one of the 72 cards is playable and does something ---
for (const card of CARDS) {
  const G = freshDuel(99);
  G.player.hp = 30; // room to heal
  G.duel.hand = [cardInstance(card.id)];
  G.duel.energy = 9; G.duel.heat = 2; G.duel.oppBlock = 0;
  setIntent(G, 'ember');
  const snapshot = JSON.stringify([G.duel.oppHp, G.player.hp, G.duel.playerBlock, G.duel.energy, G.duel.oppBurn, G.duel.hand.length]);
  const result = playCard(G, G.duel.hand[0].uid);
  const after = JSON.stringify([G.duel.oppHp, G.player.hp, G.duel.playerBlock, G.duel.energy, G.duel.oppBurn, G.duel.hand.length]);
  check(`card playable: ${card.name}`, result.ok && snapshot !== after);
}

// --- every relic changes the modifier set, key ones trigger in play ---
{
  const base = JSON.stringify(relicModifiers([]));
  for (const relic of RELICS) {
    check(`relic live: ${relic.name}`, JSON.stringify(relicModifiers([relic.id])) !== base);
  }
  const G = freshDuel();
  G.player.relics = ['ashen-ledger', 'ember-purse'];
  const handBefore = G.duel.hand.length;
  burnCard(G, G.duel.hand[0].uid);
  check('ashen ledger draws on burn', G.duel.hand.length === handBefore);
  check('ember purse blocks on burn', G.duel.playerBlock === 3);

  const R = freshDuel();
  R.player.relics = ['phoenix-quill'];
  R.player.hp = 3;
  setIntent(R, 'ember', 'attack', 20);
  R.duel.playerBlock = 0;
  endTurn(R);
  check('phoenix quill revives at 15', R.player.hp === 15 && R.screen === 'duel');

  const F = freshDuel();
  F.player.relics = ['glass-slipper'];
  F.duel.hand = [cardInstance('ember-strike-6')]; // cost 3
  F.duel.energy = 0;
  check('glass slipper first card free', playCard(F, F.duel.hand[0].uid).ok);

  const C = freshDuel();
  C.player.relics = ['counterweight'];
  C.duel.hand = [cardInstance('thorn-strike-4')];
  C.duel.heat = 2; C.duel.oppBlock = 0;
  setIntent(C, 'tide');
  check('counterweight +75%', forecast(C, C.duel.hand[0]).dmg === 18 + 13);
}

// --- all 12 opponents cycle intents ---
for (let i = 0; i < 12; i++) {
  const G = freshDuel(1000 + i, i);
  G.player.hp = 9999; G.player.maxHp = 9999;
  G.duel.oppHp = 9999; G.duel.oppMaxHp = 9999;
  let ok = G.duel.oppHand.length === 5;
  for (let t = 0; t < 4; t++) {
    const intent = G.duel.oppHand[G.duel.intentIndex];
    ok = ok && ['attack', 'block', 'hex', 'heal'].includes(intent.kind) && intent.value > 0;
    endTurn(G);
  }
  check(`opponent ${i + 1} ${OPPONENTS[i].name} intent cycle`, ok && G.duel.turn === 5);
}

// --- mirror boss copies last played suit ---
{
  const G = freshDuel(5, 11);
  G.player.hp = 9999; G.player.maxHp = 9999;
  G.duel.hand = [cardInstance('thorn-strike-1')];
  G.duel.energy = 3;
  playCard(G, G.duel.hand[0].uid);
  endTurn(G);
  check('sovereign mirrors suit', G.duel.oppHand[G.duel.intentIndex].suit === 'thorn');
}

// --- THE COURT READS YOU: brace vs most-played suit at 3+ plays ---
{
  check('brace constants', BRACE_THRESHOLD === 3 && BRACE_VALUE === 4);
  const G = freshDuel();
  G.duel.energy = 9; G.duel.oppBlock = 0;
  G.duel.oppHp = 999; G.duel.oppMaxHp = 999; // survive the whole sequence
  setIntent(G, 'tide');
  // two Thorn plays: watched, not braced yet
  for (let i = 0; i < 2; i++) {
    G.duel.hand = [cardInstance('thorn-strike-1')];
    playCard(G, G.duel.hand[0].uid);
  }
  check('no brace before 3 of a suit', G.duel.braceSuit === null && favouredSuit(G.duel) === 'thorn');
  // third Thorn play crosses the threshold; it is not braced against itself
  G.duel.hand = [cardInstance('thorn-strike-4')];
  G.duel.heat = 1;
  const crossing = forecast(G, G.duel.hand[0]);
  check('crossing card unbraced', crossing.brace === 0 && !crossing.text.includes('BRACE'), crossing.text);
  playCard(G, G.duel.hand[0].uid);
  check('brace activates at 3 thorn', G.duel.braceSuit === 'thorn' && braceAgainst(G.duel, 'thorn') === 4);
  check('brace message names the read', G.message.includes('reads you') && G.message.includes('THORN'), G.message);
  // braced forecast: exact arithmetic, counter bonus untouched
  G.duel.hand = [cardInstance('thorn-strike-4')];
  G.duel.hand[0].kindle = 4;
  G.duel.heat = 3; G.duel.oppBlock = 6;
  const f = forecast(G, G.duel.hand[0]);
  check('braced forecast text',
    f.text === '(9+4 KINDLED) x3 HEAT + 19 COUNTER = 58 - 6 BLOCK - 4 BRACE (reads THORN) = 48 DMG', f.text);
  check('braced forecast dmg', f.dmg === 48 && f.brace === 4 && f.counter);
  const before = G.duel.oppHp;
  playCard(G, G.duel.hand[0].uid);
  check('braced strike deals forecast dmg', before - G.duel.oppHp === 48);
  check('block spent after brace', G.duel.oppBlock === 0);
  // another suit slips past entirely: no brace segment, full damage
  G.duel.hand = [cardInstance('glass-strike-3')]; // printed 7, wild counter
  G.duel.heat = 2; G.duel.oppBlock = 0;
  const g = forecast(G, G.duel.hand[0]);
  check('off-suit strike unbraced', g.brace === 0 && !g.text.includes('BRACE') && g.dmg === 21, g.text);
  // brace absorbs before ordinary block is spent
  G.duel.hand = [cardInstance('thorn-strike-1')]; // printed 5
  G.duel.heat = 1; G.duel.oppBlock = 6;
  setIntent(G, 'ember'); // no counter: total 5, brace 4, block spends 1
  const h = forecast(G, G.duel.hand[0]);
  check('small braced strike forecast', h.dmg === 0 && h.text.includes('- 4 BRACE'), h.text);
  playCard(G, G.duel.hand[0].uid);
  check('brace absorbs before block', G.duel.oppBlock === 5);
  // brace follows a new favourite when another suit overtakes
  G.duel.suitTally = { ember: 4, tide: 0, thorn: 3, glass: 0 };
  G.duel.hand = [cardInstance('ember-strike-1')];
  G.duel.heat = 1; G.duel.oppBlock = 0;
  playCard(G, G.duel.hand[0].uid);
  check('brace follows overtaking suit', G.duel.braceSuit === 'ember');
  // fresh duel forgets the read
  startDuel(G);
  check('read resets each duel', G.duel.braceSuit === null && favouredSuit(G.duel) === null);
}

// --- NAMED COMBOS: tiers, forecast banner data, counting ---
{
  check('four combo tiers defined', COMBOS.length === 4 &&
    new Set(COMBOS.map((c) => c.name)).size === 4);
  check('top combo is FURNACE VERDICT',
    comboFor({ kindle: 4, heat: 3, counter: true }).name === 'FURNACE VERDICT');
  check('hot counter combo',
    comboFor({ kindle: 0, heat: 4, counter: true }).name === 'WHITE-HOT COUNTER');
  check('kindled counter combo',
    comboFor({ kindle: 2, heat: 1, counter: true }).name === 'KINDLED COUNTER');
  check('kindled hot combo',
    comboFor({ kindle: 2, heat: 3, counter: false }).name === 'STOKED KINDLING');
  check('single stoke is no combo',
    comboFor({ kindle: 2, heat: 1, counter: false }) === null &&
    comboFor({ kindle: 0, heat: 5, counter: false }) === null &&
    comboFor({ kindle: 0, heat: 1, counter: true }) === null);
  const G = freshDuel();
  G.duel.hand = [cardInstance('thorn-strike-4')];
  G.duel.hand[0].kindle = 4;
  G.duel.heat = 3; G.duel.oppBlock = 0; G.duel.energy = 3;
  setIntent(G, 'tide');
  const f = forecast(G, G.duel.hand[0]);
  check('forecast carries combo banner', f.combo?.name === 'FURNACE VERDICT' &&
    f.combo.detail === 'KINDLED COUNTER x3 HEAT', JSON.stringify(f.combo));
  playCard(G, G.duel.hand[0].uid);
  check('combo counted in duel and ledger',
    G.duel.combosThisDuel === 1 && G.ledger.combos === 1 &&
    G.ledger.lastCombo === 'FURNACE VERDICT');
  // a plain cold play earns nothing
  G.duel.hand = [cardInstance('ember-strike-1')];
  G.duel.heat = 1;
  playCard(G, G.duel.hand[0].uid);
  check('plain play adds no combo', G.ledger.combos === 1);
}

// --- counter-wheel data: nodes, roles per intent suit ---
{
  check('wheel has 3 rim suits', COUNTER_WHEEL.length === 3 &&
    COUNTER_WHEEL.map((n) => n.suit).join() === 'ember,thorn,tide');
  const tide = wheelRoles('tide');
  check('wheel vs tide intent', tide.tide === 'intent' && tide.thorn === 'counter' &&
    tide.glass === 'counter' && tide.ember === 'idle', JSON.stringify(tide));
  const ember = wheelRoles('ember');
  check('wheel vs ember intent', ember.ember === 'intent' && ember.tide === 'counter' &&
    ember.glass === 'counter' && ember.thorn === 'idle');
  const glass = wheelRoles('glass');
  check('wheel vs glass intent', glass.glass === 'both' && glass.ember === 'idle' &&
    glass.thorn === 'idle' && glass.tide === 'idle');
  check('title line carries counts and the read',
    TITLE_LINE.includes('the court reads you') && TITLE_LINE.includes('72 cards') &&
    TITLE_LINE.includes('24 relics') && TITLE_LINE.includes('12 duels'));
}

// --- greedy bot plays a full campaign to a win ---
function botTurn(G) {
  const d = G.duel;
  let guard = 0;
  while (G.screen === 'duel' && guard++ < 30) {
    const plays = d.hand.map((inst) => ({ inst, f: forecast(G, inst) })).filter((p) => p.f.playable);
    const strikes = plays.filter((p) => p.f.card.type === 'strike').sort((a, b) => b.f.dmg - a.f.dmg);
    if (strikes.length && strikes[0].f.dmg >= d.oppHp) { playCard(G, strikes[0].inst.uid); break; }
    // burn a weak card to stoke when a real strike is waiting
    const burnable = d.hand.filter((inst) => {
      const c = CARD_BY_ID[inst.cardId];
      return c.type !== 'strike' || c.value <= 6;
    }).sort((a, b) => CARD_BY_ID[a.cardId].value - CARD_BY_ID[b.cardId].value)[0];
    if (d.heat < 4 && strikes.length && burnable && d.hand.length >= 3 &&
        strikes[0].f.cost <= d.energy) {
      burnCard(G, burnable.uid);
      continue;
    }
    if (strikes.length) { playCard(G, strikes[0].inst.uid); continue; }
    const intent = d.oppHand[d.intentIndex];
    const block = plays.find((p) => p.f.card.type === 'block');
    if (block && intent.kind === 'attack' && intent.value > d.playerBlock) { playCard(G, block.inst.uid); continue; }
    const heal = plays.find((p) => p.f.card.type === 'heal');
    if (heal && G.player.hp < G.player.maxHp - 8) { playCard(G, heal.inst.uid); continue; }
    const other = plays.find((p) => ['hex', 'draw', 'ritual'].includes(p.f.card.type));
    if (other) { playCard(G, other.inst.uid); continue; }
    if (block) { playCard(G, block.inst.uid); continue; }
    break;
  }
  if (G.screen === 'duel') endTurn(G);
}
{
  let wonSeed = null;
  for (const seed of [20261218, 42, 7, 1234, 98765]) {
    const G = newRun('campaign', seed);
    G.screen = 'map';
    let steps = 0;
    while (G.screen !== 'win' && G.screen !== 'loss' && steps++ < 4000) {
      if (G.screen === 'map') startDuel(G);
      else if (G.screen === 'duel') botTurn(G);
      else if (G.screen === 'reward') {
        if (G.player.hp < 26) chooseReward(G, 'heal');
        else if (G.reward.kind === 'relic') chooseReward(G, G.reward.choices[0]);
        else {
          const best = G.reward.choices.slice().sort((a, b) =>
            (CARD_BY_ID[b].type === 'strike' ? CARD_BY_ID[b].value : 0) -
            (CARD_BY_ID[a].type === 'strike' ? CARD_BY_ID[a].value : 0))[0];
          chooseReward(G, best);
        }
      } else break;
      G.events = [];
    }
    console.log(`campaign seed ${seed}: ${G.screen} after ${steps} steps, duels won ${G.ledger.duelsWon}, hp ${G.player.hp}, deck ${G.player.deck.length}, relics ${G.player.relics.length}`);
    if (G.screen === 'win') { wonSeed = seed; break; }
  }
  check('bot wins a full 12-duel campaign', wonSeed !== null);
}

// --- loss path records the killer ---
{
  const G = freshDuel(3, 7);
  G.player.hp = 4;
  setIntent(G, 'tide', 'attack', 16);
  G.duel.playerBlock = 0;
  endTurn(G);
  check('loss screen reached', G.screen === 'loss');
  check('killer recorded', G.lastKiller?.oppName === 'The Drowned Abbess');
}

// --- determinism: same seed, same opening ---
{
  const a = freshDuel(20261218, 0);
  const b = freshDuel(20261218, 0);
  check('seeded determinism',
    JSON.stringify(a.duel.hand.map((c) => c.cardId)) === JSON.stringify(b.duel.hand.map((c) => c.cardId)) &&
    JSON.stringify(a.duel.oppHand) === JSON.stringify(b.duel.oppHand));
}

// --- endless scaling ---
{
  const G = newRun('endless', 11);
  G.duelIndex = 12;
  startDuel(G);
  check('endless duel 13 scales foe', G.duel.oppMaxHp === OPPONENTS[0].hp + 20);
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
