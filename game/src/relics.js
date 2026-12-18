// The 24 relics: passive court treasures won from bosses and rare rewards.
// Each carries one hook key; duel.js folds owned relics into a modifier set
// (relicModifiers) so every relic changes real arithmetic somewhere.
// Classic script (not a module) so the game also runs from file://;
// shared names live on the CC namespace, loaded in order by index.html.
globalThis.CC = globalThis.CC || {};
(() => {
  'use strict';
const RELICS = [
  { id: 'brass-bellows',   name: 'Brass Bellows',   icon: 'bellows',  hook: 'startHeat',    amount: 1, text: 'Start each duel at HEAT x2.', short: 'Start at HEAT x2' },
  { id: 'coal-heart',      name: 'Coal Heart',      icon: 'heart',    hook: 'maxHp',        amount: 10, text: '+10 max HP, heal 10 now.', short: '+10 max HP' },
  { id: 'ashen-ledger',    name: 'Ashen Ledger',    icon: 'book',     hook: 'burnDraw',     amount: 1, text: 'Burning a card also draws 1.', short: 'Burning draws 1' },
  { id: 'counterweight',   name: 'Counterweight',   icon: 'scale',    hook: 'counterBonus', amount: 0.25, text: 'Counter bonus is +75% instead of +50%.', short: 'Counter +75%' },
  { id: 'ember-edge',      name: 'Ember Edge',      icon: 'flame',    hook: 'suitStrike',   suit: 'ember', amount: 2, text: 'Ember strikes deal +2 before HEAT.', short: 'Ember strikes +2' },
  { id: 'tide-pearl',      name: 'Tide Pearl',      icon: 'droplet',  hook: 'suitStrike',   suit: 'tide', amount: 2, text: 'Tide strikes deal +2 before HEAT.', short: 'Tide strikes +2' },
  { id: 'thorn-crown',     name: 'Thorn Crown',     icon: 'thorn',    hook: 'suitStrike',   suit: 'thorn', amount: 2, text: 'Thorn strikes deal +2 before HEAT.', short: 'Thorn strikes +2' },
  { id: 'prism-heart',     name: 'Prism Heart',     icon: 'diamond',  hook: 'suitStrike',   suit: 'glass', amount: 2, text: 'Glass strikes deal +2 before HEAT.', short: 'Glass strikes +2' },
  { id: 'iron-grate',      name: 'Iron Grate',      icon: 'grate',    hook: 'blockBonus',   amount: 2, text: 'Block cards gain +2 block.', short: 'Block cards +2' },
  { id: 'spring-vial',     name: 'Spring Vial',     icon: 'vial',     hook: 'healBonus',    amount: 3, text: 'Heal cards restore +3 HP.', short: 'Heal cards +3 HP' },
  { id: 'second-bell',     name: 'Second Bell',     icon: 'bell',     hook: 'firstEnergy',  amount: 1, text: '+1 energy on turn 1 of each duel.', short: '+1 energy, turn 1' },
  { id: 'wide-sleeves',    name: 'Wide Sleeves',    icon: 'sleeve',   hook: 'drawPlus',     amount: 1, text: 'Draw 6 cards each turn instead of 5.', short: 'Draw 6 each turn' },
  { id: 'cinder-skin',     name: 'Cinder Skin',     icon: 'shield',   hook: 'reflect',      amount: 3, text: 'Attackers take 3 damage back.', short: 'Attackers take 3' },
  { id: 'slow-coals',      name: 'Slow Coals',      icon: 'coal',     hook: 'heatDecay',    amount: 1, text: 'HEAT does not fall at end of turn.', short: 'HEAT never decays' },
  { id: 'furnace-key',     name: 'Furnace Key',     icon: 'key',      hook: 'heatCap',      amount: 1, text: 'HEAT cap rises to x6.', short: 'HEAT cap x6' },
  { id: 'hex-lantern',     name: 'Hex Lantern',     icon: 'lantern',  hook: 'hexBonus',     amount: 1, text: 'Hexes burn +1 per turn.', short: 'Hexes burn +1' },
  { id: 'ritual-mask',     name: 'Ritual Mask',     icon: 'mask',     hook: 'ritualEnergy', amount: 1, text: 'Rituals grant +1 extra energy.', short: 'Rituals +1 energy' },
  { id: 'glass-slipper',   name: 'Glass Slipper',   icon: 'slipper',  hook: 'firstCardFree', amount: 1, text: 'First card each duel costs 0.', short: 'First card free' },
  { id: 'duelist-glove',   name: 'Duelist Glove',   icon: 'glove',    hook: 'strikeBonus',  amount: 1, text: 'All strikes deal +1 before HEAT.', short: 'All strikes +1' },
  { id: 'court-physician', name: 'Court Physician', icon: 'cross',    hook: 'duelHeal',     amount: 6, text: 'Heal 6 HP after each won duel.', short: 'Heal 6 per win' },
  { id: 'ember-purse',     name: 'Ember Purse',     icon: 'purse',    hook: 'burnBlock',    amount: 3, text: 'Burning a card gains 3 block.', short: 'Burning gains block' },
  { id: 'mirror-shard',    name: 'Mirror Shard',    icon: 'mirror',   hook: 'intentWeaken', amount: 2, text: 'Opponent attacks deal 2 less.', short: 'Foe attacks -2' },
  { id: 'phoenix-quill',   name: 'Phoenix Quill',   icon: 'quill',    hook: 'revive',       amount: 15, text: 'Once per run, survive death at 15 HP.', short: 'Survive death once' },
  { id: 'sovereign-seal',  name: 'Sovereign Seal',  icon: 'seal',     hook: 'heatStrike',   amount: 1, text: 'Strikes at HEAT x3+ deal +4 after HEAT.', short: 'HEAT x3+ strikes +4' },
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
