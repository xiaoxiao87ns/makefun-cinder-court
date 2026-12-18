// The 24 relics: passive court treasures won from bosses and rare rewards.
// Each carries one hook key; duel.js folds owned relics into a modifier set
// (relicModifiers) so every relic changes real arithmetic somewhere.
// Classic script (not a module) so the game also runs from file://;
// shared names live on the CC namespace, loaded in order by index.html.
globalThis.CC = globalThis.CC || {};
(() => {
  'use strict';
const RELICS = [
  { id: 'brass-bellows',   name: 'Brass Bellows',   icon: 'bellows',  hook: 'startHeat',    amount: 1, text: 'Start each duel at HEAT x2.' },
  { id: 'coal-heart',      name: 'Coal Heart',      icon: 'heart',    hook: 'maxHp',        amount: 10, text: '+10 max HP, heal 10 now.' },
  { id: 'ashen-ledger',    name: 'Ashen Ledger',    icon: 'book',     hook: 'burnDraw',     amount: 1, text: 'Burning a card also draws 1.' },
  { id: 'counterweight',   name: 'Counterweight',   icon: 'scale',    hook: 'counterBonus', amount: 0.25, text: 'Counter bonus is +75% instead of +50%.' },
  { id: 'ember-edge',      name: 'Ember Edge',      icon: 'flame',    hook: 'suitStrike',   suit: 'ember', amount: 2, text: 'Ember strikes deal +2 before HEAT.' },
  { id: 'tide-pearl',      name: 'Tide Pearl',      icon: 'droplet',  hook: 'suitStrike',   suit: 'tide', amount: 2, text: 'Tide strikes deal +2 before HEAT.' },
  { id: 'thorn-crown',     name: 'Thorn Crown',     icon: 'thorn',    hook: 'suitStrike',   suit: 'thorn', amount: 2, text: 'Thorn strikes deal +2 before HEAT.' },
  { id: 'prism-heart',     name: 'Prism Heart',     icon: 'diamond',  hook: 'suitStrike',   suit: 'glass', amount: 2, text: 'Glass strikes deal +2 before HEAT.' },
  { id: 'iron-grate',      name: 'Iron Grate',      icon: 'grate',    hook: 'blockBonus',   amount: 2, text: 'Block cards gain +2 block.' },
  { id: 'spring-vial',     name: 'Spring Vial',     icon: 'vial',     hook: 'healBonus',    amount: 3, text: 'Heal cards restore +3 HP.' },
  { id: 'second-bell',     name: 'Second Bell',     icon: 'bell',     hook: 'firstEnergy',  amount: 1, text: '+1 energy on turn 1 of each duel.' },
  { id: 'wide-sleeves',    name: 'Wide Sleeves',    icon: 'sleeve',   hook: 'drawPlus',     amount: 1, text: 'Draw 6 cards each turn instead of 5.' },
  { id: 'cinder-skin',     name: 'Cinder Skin',     icon: 'shield',   hook: 'reflect',      amount: 3, text: 'Attackers take 3 damage back.' },
  { id: 'slow-coals',      name: 'Slow Coals',      icon: 'coal',     hook: 'heatDecay',    amount: 1, text: 'HEAT does not fall at end of turn.' },
  { id: 'furnace-key',     name: 'Furnace Key',     icon: 'key',      hook: 'heatCap',      amount: 1, text: 'HEAT cap rises to x6.' },
  { id: 'hex-lantern',     name: 'Hex Lantern',     icon: 'lantern',  hook: 'hexBonus',     amount: 1, text: 'Hexes burn +1 per turn.' },
  { id: 'ritual-mask',     name: 'Ritual Mask',     icon: 'mask',     hook: 'ritualEnergy', amount: 1, text: 'Rituals grant +1 extra energy.' },
  { id: 'glass-slipper',   name: 'Glass Slipper',   icon: 'slipper',  hook: 'firstCardFree', amount: 1, text: 'First card each duel costs 0.' },
  { id: 'duelist-glove',   name: 'Duelist Glove',   icon: 'glove',    hook: 'strikeBonus',  amount: 1, text: 'All strikes deal +1 before HEAT.' },
  { id: 'court-physician', name: 'Court Physician', icon: 'cross',    hook: 'duelHeal',     amount: 6, text: 'Heal 6 HP after each won duel.' },
  { id: 'ember-purse',     name: 'Ember Purse',     icon: 'purse',    hook: 'burnBlock',    amount: 3, text: 'Burning a card gains 3 block.' },
  { id: 'mirror-shard',    name: 'Mirror Shard',    icon: 'mirror',   hook: 'intentWeaken', amount: 2, text: 'Opponent attacks deal 2 less.' },
  { id: 'phoenix-quill',   name: 'Phoenix Quill',   icon: 'quill',    hook: 'revive',       amount: 15, text: 'Once per run, survive death at 15 HP.' },
  { id: 'sovereign-seal',  name: 'Sovereign Seal',  icon: 'seal',     hook: 'heatStrike',   amount: 1, text: 'Strikes at HEAT x3+ deal +4 after HEAT.' },
];

const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));

// Fold owned relic ids into the modifier set duel arithmetic reads.
function relicModifiers(ownedIds) {
  const m = {
    startHeat: 1, maxHp: 0, burnDraw: 0, counterBonus: 0.5,
    suitStrike: { ember: 0, tide: 0, thorn: 0, glass: 0 },
    blockBonus: 0, healBonus: 0, firstEnergy: 0, drawPlus: 0,
    reflect: 0, heatDecay: true, heatCap: 5, hexBonus: 0,
    ritualEnergy: 0, firstCardFree: false, strikeBonus: 0,
    duelHeal: 0, burnBlock: 0, intentWeaken: 0, revive: 0, heatStrike: 0,
  };
  for (const id of ownedIds) {
    const r = RELIC_BY_ID[id];
    if (!r) continue;
    switch (r.hook) {
      case 'startHeat': m.startHeat += r.amount; break;
      case 'maxHp': m.maxHp += r.amount; break;
      case 'burnDraw': m.burnDraw += r.amount; break;
      case 'counterBonus': m.counterBonus += r.amount; break;
      case 'suitStrike': m.suitStrike[r.suit] += r.amount; break;
      case 'blockBonus': m.blockBonus += r.amount; break;
      case 'healBonus': m.healBonus += r.amount; break;
      case 'firstEnergy': m.firstEnergy += r.amount; break;
      case 'drawPlus': m.drawPlus += r.amount; break;
      case 'reflect': m.reflect += r.amount; break;
      case 'heatDecay': m.heatDecay = false; break;
      case 'heatCap': m.heatCap += r.amount; break;
      case 'hexBonus': m.hexBonus += r.amount; break;
      case 'ritualEnergy': m.ritualEnergy += r.amount; break;
      case 'firstCardFree': m.firstCardFree = true; break;
      case 'strikeBonus': m.strikeBonus += r.amount; break;
      case 'duelHeal': m.duelHeal += r.amount; break;
      case 'burnBlock': m.burnBlock += r.amount; break;
      case 'intentWeaken': m.intentWeaken += r.amount; break;
      case 'revive': m.revive = r.amount; break;
      case 'heatStrike': m.heatStrike = 4; break;
    }
  }
  return m;
}
  Object.assign(globalThis.CC, { RELICS, RELIC_BY_ID, relicModifiers });
})();
