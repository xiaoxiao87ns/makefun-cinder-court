# CINDER COURT — burn a card to stoke the furnace, or play it cold: 72 cards, 24 relics, 12 duels, 4 suits, 3 courts

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/xiaoxiao87ns/makefun-cinder-court/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/xiaoxiao87ns/makefun-cinder-court/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

A card-duel game built around one physical choice. The big brass furnace sits
at the centre of the court table, and **every card in your hand can be played
cold for its printed value, or burned in the furnace to raise HEAT**. HEAT
(x1 to x5) multiplies your next played card, then falls back to x1.

## How to play

- The opponent's hand lies **face-up** across the top of the table. The glowing
  card is their **intent**: exactly what they will do when you end your turn,
  suit and size included.
- **Click a card (or press 1-5)** to play it for energy (3 per turn). Strike,
  block, heal, draw and hex all scale with HEAT; rituals stoke HEAT instead of
  spending it.
- **Press B then click a card — or right-click it — to burn it**: +1 HEAT.
  Unspent HEAT falls by 1 at the end of your turn, so stoke and strike in the
  same breath.
- **Counter the intent suit for +50% damage.** Ember beats Thorn, Thorn beats
  Tide, Tide beats Ember, and Glass is wild: it counters everything but prints
  low values. Suits read by colour *and* shape (flame, droplet, thorn, diamond).
- The **forecast arithmetic is printed before you commit**, for example:

  `9 x3 HEAT + 13 COUNTER = 40 - 6 BLOCK = 34 DMG`

  That is: printed value x HEAT, plus the +50% counter bonus, minus the foe's
  block, equals the damage that will actually land.
- Win a duel to draft 1 of 3 cards (or rest and heal 14). Bosses offer a
  **relic** instead. Lose all HP and the run ends with a full ledger.

## Content

- **72 cards** — 4 suits x 18 (6 strike, 3 block, 2 heal, 2 draw, 3 hex,
  2 ritual per suit), each a distinct named design with its own flavour:
  Ember strikes hot, Tide heals deep, Thorn hexes bite, Glass counters all.
- **24 relics** — passive court treasures (Brass Bellows, Ashen Ledger,
  Counterweight, Phoenix Quill, Sovereign Seal...) that bend the arithmetic.
- **12 duels** across **3 courts** (Court of Ash, Court of Brine, Court of
  Glass), four duelists each, a boss keeping every gate: the Ash Herald is
  armored, the Drowned Abbess douses your HEAT cap to x3, and the Pale
  Sovereign mirrors the suit of your last played card.
- **3 modes** — Campaign (the 12 duels), Daily (seeded by date), Endless
  (the court cycles with rising power).

## Controls

Mouse click to play, B + click or right-click to burn, E end turn, 1-5 play
from hand, H help, M mute, P pause. Sounds are synthesised with WebAudio;
art is drawn on canvas. No network, no build step: open `game/index.html`.

## Structure

`game/src/` holds one job per file: `config` (suits, counts, counter
triangle), `rng` (seeded determinism), `cards` (the 72), `relics` (the 24),
`opponents` (the 12), `ai` (face-up intent hands), `state` (run + ledger),
`duel` (play/burn/heat arithmetic), `render-table` (furnace, portraits,
duel screen), `render-cards`, `render-screens` (title/map/reward/win/loss),
`fx`, `audio`, `input`, `shots` (screenshot staging), `main`.
`node test-drive.mjs` runs 148 headless logic checks, including a bot that
plays a full 12-duel campaign to a win.
