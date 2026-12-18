// The 12 duelists of the three courts (4 per court, the fourth a boss).
// Each has a portrait silhouette, a suit affinity, an intent pattern the
// player reads face-up, and bosses bend one rule of the furnace.
// Classic script (not a module) so the game also runs from file://;
// shared names live on the CC namespace, loaded in order by index.html.
globalThis.CC = globalThis.CC || {};
(() => {
  'use strict';
const OPPONENTS = [
  // Court of Ash
  { name: 'Pell the Porter', title: 'Carries coals, throws them too', court: 0, hp: 40, suit: 'ember', silhouette: 'hood', robe: '#5a2c14', trim: '#ff7a1a', power: 6 },
  { name: 'Sister Vespers', title: 'Prays in smoke', court: 0, hp: 48, suit: 'thorn', silhouette: 'veil', robe: '#274d2c', trim: '#53d769', power: 7 },
  { name: 'Captain Brinewash', title: 'Retired, not forgiven', court: 0, hp: 56, suit: 'tide', silhouette: 'hat', robe: '#173f57', trim: '#2fb7e8', power: 8 },
  { name: 'The Ash Herald', title: 'BOSS · announces your ending', court: 0, hp: 78, suit: 'ember', silhouette: 'horns', robe: '#6e1f04', trim: '#ffc21a', power: 10, boss: 'armored', bossText: 'Armored: gains 6 block every turn.' },
  // Court of Brine
  { name: 'Moth-Eaten Archivist', title: 'Files every duel under D', court: 1, hp: 64, suit: 'glass', silhouette: 'hood', robe: '#3d3866', trim: '#e8e4ff', power: 9 },
  { name: 'The Gardener', title: 'Prunes champions', court: 1, hp: 72, suit: 'thorn', silhouette: 'antlers', robe: '#1e4630', trim: '#53d769', power: 10 },
  { name: 'Widow of the Ninth Wave', title: 'Still waiting at the pier', court: 1, hp: 80, suit: 'tide', silhouette: 'veil', robe: '#0f3550', trim: '#2fb7e8', power: 11 },
  { name: 'The Drowned Abbess', title: 'BOSS · drowns every flame', court: 1, hp: 104, suit: 'tide', silhouette: 'crown', robe: '#0b2c47', trim: '#7fdcff', power: 12, boss: 'douses', bossText: 'Douses: your HEAT cap is x3 here.' },
  // Court of Glass
  { name: 'Sir Cracked-Pane', title: 'A knight of one window', court: 2, hp: 88, suit: 'glass', silhouette: 'mask', robe: '#45406e', trim: '#ffffff', power: 12 },
  { name: 'The Kiln Twins', title: 'Two tempers, one furnace', court: 2, hp: 96, suit: 'ember', silhouette: 'horns', robe: '#7a2d08', trim: '#ff7a1a', power: 13 },
  { name: 'Old Root', title: 'Older than the court itself', court: 2, hp: 108, suit: 'thorn', silhouette: 'antlers', robe: '#14351f', trim: '#53d769', power: 14 },
  { name: 'The Pale Sovereign', title: 'BOSS · wears your own face', court: 2, hp: 140, suit: 'glass', silhouette: 'crown', robe: '#2c2850', trim: '#ffd9b0', power: 15, boss: 'mirrors', bossText: 'Mirrors: intent suit copies your last played card.' },
];

const INTENT_KINDS = ['attack', 'attack', 'block', 'attack', 'hex', 'heal'];
const INTENT_NAMES = {
  attack: ['Heavy Blow', 'Court Strike', 'Ruling Edge', 'Sentence'],
  block: ['Raise Guard', 'Court Shield', 'Stone Stance'],
  hex: ['Cold Curse', 'Ashen Hex', 'Withering Word'],
  heal: ['Mend', 'Second Wind', 'Court Mercy'],
};
  Object.assign(globalThis.CC, { OPPONENTS, INTENT_KINDS, INTENT_NAMES });
})();
