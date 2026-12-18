# CINDER COURT: burn a card to stoke the furnace and kindle its neighbours, or play it cold — and the court reads you · 72 cards · 24 relics · 12 duels · 4 suits · 3 courts

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/xiaoxiao87ns/makefun-cinder-court/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/xiaoxiao87ns/makefun-cinder-court/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

A card-duel game built around one physical choice. The big brass furnace sits
at the centre of the court table, and **every card in your hand can be played
cold for its printed value, or burned in the furnace to raise HEAT and kindle
its neighbours**. HEAT (x1 to x5) multiplies your next played card, then
falls back to x1. Where you burn in your hand matters as much as what.
And the court is watching: **play three cards of one suit in a duel and your
opponent reads you**, bracing against that suit — so the hand you favour
becomes the hand you must vary.

## How to play

- The opponent's hand lies **face-up** across the top of the table. The glowing
  card is their **intent**: exactly what they will do when you end your turn,
  suit and size included.
- **Click a card (or press 1-5)** to play it for energy (3 per turn). Strike,
  block, heal, draw and hex all scale with HEAT; rituals stoke HEAT instead of
  spending it.
- **Press B then click a card — or right-click it — to burn it.** Burn a
  card: +1 HEAT and its neighbours catch +2 KINDLED. KINDLED stacks on a
  card until you play it or the duel ends, and adds to printed value
  *before* HEAT for strike/block/heal/hex (draw/ritual take it flat after
  HEAT) — so burn beside your biggest strike, then let HEAT multiply the
  kindled total. Unspent HEAT falls by 1 at the end of your turn, so stoke
  and strike in the same breath.
- **Counter the intent suit for +50% damage.** The **counter-wheel** on the
  table shows it as a board entity: Ember beats Thorn, Thorn beats Tide,
  Tide beats Ember, and Glass sits wild at the centre countering everything
  but printing low values. The intent suit is ringed white, the suits that
  counter it glow. Suits read by colour *and* shape (flame, droplet, thorn,
  diamond).
- **The court reads you.** The foe tallies the suits you play each duel. At
  three of one suit they **brace: +4 BLOCK against strikes of your
  most-played suit only**, named in the READS YOU plate at the top of the
  table. Every other suit lands exactly as before and the counter bonus is
  never reduced — switch suits and the brace simply never applies. If a
  different suit becomes your favourite, the brace follows it.
- **Named combos.** A play that combines two of KINDLED, HEAT x3+ and
  COUNTER earns a court title in a banner over the forecast: **FURNACE
  VERDICT** (all three), WHITE-HOT COUNTER, KINDLED COUNTER, STOKED
  KINDLING. Combos landed are counted in the win/loss ledger.
- The **forecast arithmetic is printed before you commit**, for example:

  `(9+4 KINDLED) x3 HEAT + 19 COUNTER = 58 - 6 BLOCK - 4 BRACE (reads THORN) = 48 DMG`

  That is: (printed value + KINDLED) x HEAT, plus the +50% counter bonus,
  minus the foe's block and any reads-you brace, equals the damage that
  will actually land.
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
`duel` (play/burn/heat/kindling, reads-you brace, named combos),
`render-table` (furnace, portraits, counter-wheel, duel screen),
`render-cards` (suit/type motif scenes), `render-screens`
(title/map/reward/win/loss), `fx`, `audio`, `input`, `shots` (screenshot
staging), `main`.
`node test-drive.mjs` runs 199 headless logic checks, including kindling
chain arithmetic, reads-you brace arithmetic, combo naming and counting,
counter-wheel roles, and a bot that plays a full 12-duel campaign to a win.
