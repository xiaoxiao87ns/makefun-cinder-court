// CINDER COURT configuration: canvas size, the four suits, counter triangle, counts.
// Every count printed in the title, README and HUD footer comes from COUNTS here,
// and the data modules are sized to match it exactly (72 / 24 / 12 / 4 / 3).
// Classic script (not a module) so the game also runs from file://;
// shared names live on the CC namespace, loaded in order by index.html.
globalThis.CC = globalThis.CC || {};
(() => {
  'use strict';
const VIEW_W = 1280;
const VIEW_H = 800;

const COUNTS = { cards: 72, relics: 24, duels: 12, suits: 4, courts: 3 };
const COUNTS_LINE = '72 cards · 24 relics · 12 duels · 4 suits · 3 courts';
const TITLE_LINE =
  'CINDER COURT: burn a card to stoke the furnace and kindle its neighbours, or play it cold — ' +
  'and the court reads you · 72 cards · 24 relics · 12 duels · 4 suits · 3 courts';

const HEAT_MAX = 5;          // furnace multiplier caps at x5
const ENERGY_PER_TURN = 3;
const HAND_SIZE = 5;
const HAND_MAX = 8;
const PLAYER_MAX_HP = 64;
const COUNTER_BONUS = 0.5;   // +50% when your suit counters the intent suit

// Suits read by colour AND shape: flame triangle, droplet, thorn, diamond.
const SUITS = {
  ember: { id: 'ember', name: 'Ember', shape: 'flame',   color: '#ff7a1a', deep: '#8a2f04', pale: '#ffd9b0' },
  tide:  { id: 'tide',  name: 'Tide',  shape: 'droplet', color: '#2fb7e8', deep: '#0b4a66', pale: '#c4ecfb' },
  thorn: { id: 'thorn', name: 'Thorn', shape: 'thorn',   color: '#53d769', deep: '#14532a', pale: '#cdf5d4' },
  glass: { id: 'glass', name: 'Glass', shape: 'diamond', color: '#e8e4ff', deep: '#4b4380', pale: '#ffffff' },
};
const SUIT_IDS = Object.keys(SUITS);

// Counter triangle: Ember burns Thorn, Thorn drinks Tide, Tide douses Ember.
// Glass is wild: it counters every intent suit, but its printed values run low.
const BEATS = { ember: 'thorn', thorn: 'tide', tide: 'ember', glass: null };

function counters(attackSuit, intentSuit) {
  if (!attackSuit || !intentSuit) return false;
  if (attackSuit === 'glass') return true;
  return BEATS[attackSuit] === intentSuit;
}

// THE COURT READS YOU: once you have played BRACE_THRESHOLD cards of one
// suit in a duel, the foe braces against your most-played suit for
// +BRACE_VALUE block against strikes of that suit only. Every other suit
// lands exactly as before, and the counter bonus is never reduced.
const BRACE_THRESHOLD = 3;
const BRACE_VALUE = 4;

// The counter-wheel as a board entity: Ember (top) beats Thorn
// (bottom-right) beats Tide (bottom-left) beats Ember, clockwise;
// Glass sits wild at the centre and counters every intent suit.
const COUNTER_WHEEL = [
  { suit: 'ember', angle: -Math.PI / 2 },
  { suit: 'thorn', angle: Math.PI / 6 },
  { suit: 'tide', angle: (5 * Math.PI) / 6 },
];

// Which wheel nodes are the intent, which counter it, which are idle.
function wheelRoles(intentSuit) {
  const roles = {};
  for (const suit of SUIT_IDS) {
    roles[suit] = suit === intentSuit && !counters(suit, intentSuit) ? 'intent'
      : counters(suit, intentSuit) ? (suit === intentSuit ? 'both' : 'counter')
      : 'idle';
  }
  return roles;
}

const COURTS = [
  { name: 'Court of Ash',   banner: '#ff7a1a', note: 'Four duels. The Ash Herald keeps the gate.' },
  { name: 'Court of Brine', banner: '#2fb7e8', note: 'Four duels. The Drowned Abbess douses heat.' },
  { name: 'Court of Glass', banner: '#e8e4ff', note: 'Four duels. The Pale Sovereign mirrors you.' },
];

const PALETTE = {
  ink: '#101014', charcoal: '#17171f', panel: '#1e1e28', panelEdge: '#3a3a4a',
  felt: '#1c2b26', feltEdge: '#2c463c', brass: '#c98a2e', brassLight: '#f2c063',
  parchment: '#f3e9d2', muted: '#a8a4b8', danger: '#ff4d4d', good: '#53d769',
  furnace: '#ff7a1a', furnaceHot: '#ffc21a',
};
  Object.assign(globalThis.CC, { VIEW_W, VIEW_H, COUNTS, COUNTS_LINE, TITLE_LINE, HEAT_MAX, ENERGY_PER_TURN, HAND_SIZE, HAND_MAX, PLAYER_MAX_HP, COUNTER_BONUS, SUITS, SUIT_IDS, BEATS, counters, BRACE_THRESHOLD, BRACE_VALUE, COUNTER_WHEEL, wheelRoles, COURTS, PALETTE });
})();
