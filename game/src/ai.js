// Opponent intent: the foe's hand lies face-up and one card glows as the
// intent — what they will do at end of turn, suit and size included, so the
// player can plan a counter or a burn around exact numbers.


// Deal a fresh face-up hand of 5 intent cards; index `intentIndex` is live.
// Classic script (not a module) so the game also runs from file://;
// shared names live on the CC namespace, loaded in order by index.html.
globalThis.CC = globalThis.CC || {};
(() => {
  'use strict';
  const { INTENT_KINDS, INTENT_NAMES, SUIT_IDS } = globalThis.CC;
function dealIntentHand(rng, opponent, turn, lastPlayedSuit = null) {
  const hand = [];
  for (let i = 0; i < 5; i++) {
    const kind = INTENT_KINDS[(turn + i + rng.int(0, 2)) % INTENT_KINDS.length];
    // Affinity suit shows often; off-suits appear so counters rotate.
    const suit = rng.next() < 0.55 ? opponent.suit : rng.pick(SUIT_IDS);
    const base = opponent.power + Math.floor(turn / 3);
    const value =
      kind === 'attack' ? base + rng.int(-1, 3) :
      kind === 'block' ? Math.round(base * 0.8) + rng.int(0, 3) :
      kind === 'hex' ? Math.max(2, Math.round(base * 0.35)) :
      Math.round(base * 0.7) + rng.int(0, 3);
    hand.push({ kind, suit, value, name: rng.pick(INTENT_NAMES[kind]) });
  }
  let intentIndex = rng.int(0, 4);
  // Bosses telegraph attacks more often; the Sovereign mirrors your suit.
  if (opponent.boss) {
    const atk = hand.findIndex((c) => c.kind === 'attack');
    if (atk >= 0 && rng.next() < 0.7) intentIndex = atk;
  }
  if (opponent.boss === 'mirrors' && lastPlayedSuit) {
    hand[intentIndex] = { ...hand[intentIndex], suit: lastPlayedSuit };
  }
  return { hand, intentIndex };
}

function intentOf(duel) {
  return duel.oppHand[duel.intentIndex];
}
  Object.assign(globalThis.CC, { dealIntentHand, intentOf });
})();
