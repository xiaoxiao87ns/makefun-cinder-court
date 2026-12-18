// The 72-card pool: 4 suits x 18 cards (6 strike, 3 block, 2 heal, 2 draw,
// 3 hex, 2 ritual per suit). Every card is a distinct named design; printed
// values are tuned per suit flavour (Ember strikes hot, Glass runs low but
// counters everything, Thorn hexes bite, Tide heals and draws deep).
// Classic script (not a module) so the game also runs from file://;
// shared names live on the CC namespace, loaded in order by index.html.
globalThis.CC = globalThis.CC || {};
(() => {
  'use strict';
const NAMES = {
  ember: {
    strike: ['Cinder Jab', 'Kiln Fist', 'Brand of Coals', 'Furnace Lunge', 'White-Hot Verdict', 'Pyre Sentence'],
    block: ['Ashen Guard', 'Slag Wall', 'Mantle of Embers'],
    heal: ['Warmth Returned', 'Hearth Breath'],
    draw: ['Stoke and See', 'Sparks of Insight'],
    hex: ['Smoulder', 'Creeping Coal', 'Heartfire Curse'],
    ritual: ['Feed the Furnace', 'Bellows Prayer'],
  },
  tide: {
    strike: ['Cold Slap', 'Undertow Cut', 'Brine Lance', 'Drowning Arc', 'Tidal Guillotine', 'The Ninth Wave'],
    block: ['Mist Veil', 'Breakwater', 'Glacier Aegis'],
    heal: ['Rain on Ash', 'Deep Spring'],
    draw: ['Read the Current', 'Sunken Ledger'],
    hex: ['Salt in the Wound', 'Riptide Grip', 'Drowned Bell'],
    ritual: ['Moonlit Tithing', 'Open the Sluice'],
  },
  thorn: {
    strike: ['Briar Scratch', 'Thorn Volley', 'Root Snare Strike', 'Antler Charge', 'Grove Execution', 'The Old Tree Falls'],
    block: ['Bark Skin', 'Hedge Maze', 'Ironwood Canopy'],
    heal: ['Sap and Honey', 'Regrowth'],
    draw: ['Forage the Grove', 'Owl Post'],
    hex: ['Nettle Kiss', 'Parasite Vine', 'Slow Poison Bloom'],
    ritual: ['Seed Offering', 'Dance of Roots'],
  },
  glass: {
    strike: ['Shard Flick', 'Mirror Edge', 'Prism Cut', 'Windowpane Wrath', 'Shatterpoint', 'Cathedral Collapse'],
    block: ['Thin Pane', 'Frosted Screen', 'Diamond Lattice'],
    heal: ['Clear Water', 'Mended Mirror'],
    draw: ['Look Through', 'Refracted Plans'],
    hex: ['Hairline Crack', 'Splinter Curse', 'Seven Years'],
    ritual: ['Polish the Lens', 'Strike the Bell'],
  },
};

// Base printed values and energy costs per type, weakest to strongest.
const TIERS = {
  strike: { values: [5, 6, 8, 9, 12, 15], costs: [0, 1, 1, 1, 2, 3] },
  block:  { values: [6, 9, 14],          costs: [1, 1, 2] },
  heal:   { values: [6, 11],            costs: [1, 2] },
  draw:   { values: [1, 2],             costs: [0, 1] },
  hex:    { values: [2, 3, 5],          costs: [1, 1, 2] },
  ritual: { values: [1, 2],             costs: [0, 1] },
};
const RARITY = ['common', 'common', 'uncommon', 'uncommon', 'rare', 'mythic'];

// Suit flavour nudges one type up and Glass pays for being wild.
function flavour(suit, type, value) {
  if (suit === 'glass' && (type === 'strike' || type === 'block')) return value - 1;
  if (suit === 'ember' && type === 'strike') return value + 1;
  if (suit === 'tide' && type === 'heal') return value + 2;
  if (suit === 'thorn' && type === 'hex') return value + 1;
  return value;
}

function rulesText(type, value) {
  switch (type) {
    case 'strike': return `Deal ${value} damage.`;
    case 'block': return `Gain ${value} block.`;
    case 'heal': return `Heal ${value} HP.`;
    case 'draw': return `Draw ${value} card${value > 1 ? 's' : ''}, gain 2 block.`;
    case 'hex': return `Burn foe ${value}/turn for 3 turns, weaken ${Math.ceil(value / 2)}.`;
    case 'ritual': return `Gain ${value} energy and +1 HEAT.`;
    default: return '';
  }
}

const CARD_TYPES = Object.keys(TIERS);

const CARDS = [];
for (const suit of Object.keys(NAMES)) {
  for (const type of CARD_TYPES) {
    NAMES[suit][type].forEach((name, i) => {
      const value = flavour(suit, type, TIERS[type].values[i]);
      CARDS.push({
        id: `${suit}-${type}-${i + 1}`,
        name, suit, type, value,
        cost: TIERS[type].costs[i],
        rarity: RARITY[Math.min(i, RARITY.length - 1)],
        text: rulesText(type, value),
      });
    });
  }
}

const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

// The 12-card opening deck: a little of every suit so the counter triangle
// and the burn choice both matter from the first duel.
const STARTING_DECK = [
  'ember-strike-2', 'ember-strike-3', 'ember-block-1',
  'tide-strike-2', 'tide-heal-1', 'tide-draw-1',
  'thorn-strike-2', 'thorn-block-1', 'thorn-hex-1',
  'glass-strike-2', 'glass-block-1', 'ember-ritual-1',
];
  Object.assign(globalThis.CC, { CARD_TYPES, CARDS, CARD_BY_ID, STARTING_DECK });
})();
