// Run state: one campaign (or Daily / Endless) across the 12 duels, the
// player's deck and relics, and the ledger that win/loss screens audit.
// Classic script (not a module) so the game also runs from file://;
// shared names live on the CC namespace, loaded in order by index.html.
globalThis.CC = globalThis.CC || {};
(() => {
  'use strict';
  const { makeRng, dailySeed, STARTING_DECK, PLAYER_MAX_HP } = globalThis.CC;
let uidCounter = 1;
function cardInstance(cardId) {
  return { uid: uidCounter++, cardId, dealT: 0 };
}

function newRun(mode = 'campaign', seed = null) {
  const actualSeed = seed ?? (mode === 'daily' ? dailySeed() : (Date.now() % 2147483647));
  return {
    screen: 'title',           // title | map | duel | reward | win | loss
    mode,                      // campaign | daily | endless
    seed: actualSeed,
    rng: makeRng(actualSeed),
    duelIndex: 0,              // next duel to fight, 0..11 (endless keeps counting)
    endlessLevel: 0,
    player: {
      hp: PLAYER_MAX_HP, maxHp: PLAYER_MAX_HP,
      deck: STARTING_DECK.map(cardInstance),
      relics: [],
      revived: false,
    },
    duel: null,
    reward: null,              // {kind:'card'|'relic', choices:[ids]}
    ledger: {
      duelsWon: 0, cardsPlayed: 0, cardsBurned: 0, damageDealt: 0,
      biggestHit: 0, turnsTaken: 0, countersLanded: 0, heatPeak: 1,
    },
    lastKiller: null,          // intent card that ended the run, for loss screen
    message: '',
    burnMode: false,
    hoverUid: null,
    selectedUid: null,
    helpOpen: false,
    paused: false,
    muted: false,
    frozen: false,             // shot scenes pin animation time
    time: 0,
    regions: [],               // clickable rects rebuilt by render each frame
  };
}

function opponentFor(G) {
  // Endless cycles the court with rising power; campaign walks the 12 in order.
  return G.duelIndex % 12;
}
  Object.assign(globalThis.CC, { cardInstance, newRun, opponentFor });
})();
