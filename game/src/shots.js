// Screenshot staging: ?shot=cover|title|win|loss builds a real, reachable
// game state (same duel/reward/ledger objects play produces) and freezes
// animation time so the captured frame is composed, not accidental.
// Classic script (not a module) so the game also runs from file://;
// shared names live on the CC namespace, loaded in order by index.html.
globalThis.CC = globalThis.CC || {};
(() => {
  'use strict';
  const { startDuel, cardInstance, CARD_BY_ID, fx, burst, floater } = globalThis.CC;
function setHand(G, cardIds) {
  G.duel.hand = cardIds.map((id) => cardInstance(id));
}

function stageShot(G, name) {
  G.frozen = true;
  G.time = 12.35;
  fx.particles = []; fx.floaters = []; fx.flights = []; fx.shake = 0; fx.flash = 0;

  if (name === 'title') {
    G.screen = 'title';
    return;
  }

  if (name === 'cover') {
    // Mid-duel climax in the Court of Brine: HEAT x3, a Thorn counter
    // selected against a Tide intent, a burn flight frozen mid-air.
    // Two earlier burns beside the selected card kindled it +4 (and its
    // current neighbours +2 each). Three Thorn plays earlier this duel
    // mean the Widow has read us and braces vs Thorn, so the forecast
    // shows everything at once: FURNACE VERDICT combo banner over
    // (9+4 KINDLED) x3 HEAT + 19 COUNTER = 58 - 6 BLOCK
    // - 4 BRACE (reads THORN) = 48 DMG, READS YOU plate top-right,
    // counter-wheel lit in the intent panel.
    G.duelIndex = 6;
    G.player.hp = 38;
    G.player.relics = ['brass-bellows', 'ember-edge', 'ashen-ledger', 'iron-grate'];
    G.player.deck.push(cardInstance('thorn-strike-4'), cardInstance('glass-strike-3'));
    G.ledger = { duelsWon: 6, cardsPlayed: 41, cardsBurned: 17, damageDealt: 386, biggestHit: 34, countersLanded: 9, heatPeak: 4, turnsTaken: 24, kindled: 41, combos: 5, lastCombo: 'FURNACE VERDICT' };
    startDuel(G);
    const d = G.duel;
    d.oppHp = 63; d.oppBlock = 6; d.heat = 3; d.energy = 2; d.turn = 4;
    d.suitTally = { ember: 1, tide: 1, thorn: 3, glass: 0 };
    d.braceSuit = 'thorn';
    d.combosThisDuel = 2;
    d.lastPlayedSuit = 'thorn';
    d.playerBlock = 5; d.burned = 3;
    d.oppHand = [
      { kind: 'block', suit: 'tide', value: 9, name: 'Breakwater' },
      { kind: 'attack', suit: 'thorn', value: 11, name: 'Court Strike' },
      { kind: 'attack', suit: 'tide', value: 14, name: 'Drowning Arc' },
      { kind: 'heal', suit: 'glass', value: 8, name: 'Mend' },
      { kind: 'hex', suit: 'ember', value: 4, name: 'Ashen Hex' },
    ];
    d.intentIndex = 2;
    setHand(G, ['tide-heal-1', 'thorn-strike-4', 'ember-block-2', 'glass-strike-3', 'thorn-hex-2']);
    d.hand[0].kindle = 2;
    d.hand[1].kindle = 4;
    d.hand[2].kindle = 2;
    G.selectedUid = d.hand[1].uid;
    G.hoverUid = d.hand[1].uid;
    G.message = 'Kindled +4 and countering — strike, or burn for x4?';
    fx.flights.push({
      card: CARD_BY_ID['ember-ritual-1'], x: 640, y: 630, tx: 186, ty: 400,
      t: 0.78, dur: 0.5, kind: 'burn',
    });
    burst(186, 400, '#ff7a1a', 22, 200);
    fx.particles.forEach((p) => { p.life = p.max * 0.35; p.x += p.vx * 0.18; p.y += p.vy * 0.18; });
    floater(1090, 278, '-18', '#ffc21a', 44);
    fx.floaters[0].life = 0.3;
    return;
  }

  if (name === 'win') {
    G.duelIndex = 11;
    G.player.hp = 34;
    G.player.relics = ['brass-bellows', 'ember-edge', 'ashen-ledger', 'iron-grate', 'coal-heart', 'prism-heart', 'sovereign-seal'];
    for (const id of ['ember-strike-5', 'thorn-hex-3', 'glass-strike-4', 'tide-draw-2', 'ember-ritual-2', 'thorn-strike-5', 'tide-heal-2', 'glass-block-3', 'ember-block-3']) {
      G.player.deck.push(cardInstance(id));
    }
    G.ledger = { duelsWon: 12, cardsPlayed: 96, cardsBurned: 38, damageDealt: 1042, biggestHit: 57, countersLanded: 21, heatPeak: 5, turnsTaken: 58, kindled: 118, combos: 11, lastCombo: 'FURNACE VERDICT' };
    G.reward = { kind: 'card', choices: ['ember-strike-6', 'glass-strike-6', 'thorn-hex-3'], final: true };
    G.screen = 'win';
    burst(640, 330, '#ffc21a', 30, 320);
    fx.particles.forEach((p) => { p.life = p.max * 0.3; p.x += p.vx * 0.16; p.y += p.vy * 0.16; });
    return;
  }

  if (name === 'loss') {
    G.duelIndex = 7;
    G.player.hp = 0;
    G.player.relics = ['brass-bellows', 'ashen-ledger', 'cinder-skin'];
    for (const id of ['ember-strike-4', 'thorn-strike-3', 'tide-heal-1', 'glass-block-2', 'ember-hex-2']) {
      G.player.deck.push(cardInstance(id));
    }
    G.ledger = { duelsWon: 7, cardsPlayed: 58, cardsBurned: 22, damageDealt: 512, biggestHit: 41, countersLanded: 12, heatPeak: 5, turnsTaken: 36, kindled: 67, combos: 4, lastCombo: 'KINDLED COUNTER' };
    startDuel(G);
    G.duel.oppHp = 31;
    G.duel.over = true;
    G.lastKiller = { kind: 'attack', suit: 'tide', value: 16, name: 'Drowning Arc', oppName: 'The Drowned Abbess' };
    G.screen = 'loss';
  }
}
  Object.assign(globalThis.CC, { stageShot });
})();
