# Rootbound — The Verdant Descent

[![make.fun](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/xylo182/roguelike-deckbuilder-12dec/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/xylo182/roguelike-deckbuilder-12dec/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

A roguelike deckbuilder for the make.fun bounty
[Make the best roguelike deckbuilder game](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600).

## The game

The World-Tree is rotting from the root up, and you are its last gardener.
Descend **13 rings** of the hollow trunk on a branching map of ring-rooms —
fights, elites, resting hollows, a beetle trader, mysteries, treasure —
drafting a deck of seed-cards as you go, until the **Rotheart** at the root.

- **Real deck-building loop** — start with 10 cards (Thornlash, Barkskin,
  Seedshot); after every fight draft 1 of 3 from a 26-card pool (common /
  uncommon / rare), upgrade cards at rest sites, prune them at the trader.
- **Card combat with intents** — 3 Energy, draw 5, Block, and every enemy
  shows its next move (Attack, Defend, Grow, Hex, Saprot) before it acts.
- **Statuses that interact** — Bloom (poison), Vulnerable, Weak, Strength,
  Thorns, Regen, Saprot; powers, exhaust, multi-hit and area attacks.
- **Relics and potions** — 8 relics (elites and treasure), 4 potions,
  gold, a shop with cards/relic/potion/card-removal, and 4 story events
  with real choices.
- **Escalation** — three encounter tiers, two elites (Hollow Stag, Canopy
  Widow), and a 165-HP boss with a six-move cycle. Win and lose screens,
  score, seeded runs (same seed, same descent).
- **Drawn and sounded in code** — the gardener, nine pest species, card
  art, the ring-wall hollow, fireflies; synthesised plucked-string music
  and effects. No image or audio files, no network, no libraries.

## How to play

Open `game/index.html` in a desktop browser (or `node serve.ts` and open
http://localhost:8080). Click a glowing ring-room to descend. In combat,
click a card to play it — targeted cards then ask you to click an enemy.
**1–9** plays a card, **E** ends the turn, **D** views the deck,
**H** help, **M** mute, **Esc** cancels.

## Files

- `main.ts` — the entry program (Node 22, standard library only): copies
  `game/` and `screenshots/` to `$MAKEFUN_OUTPUT_DIR` and writes the dossier
- `serve.ts` — a tiny static server for local play-testing
- `game/` — the playable game as static files (no network, no build step)
- `game/src/` — `cards.js` the card/relic/potion/enemy data, `art.js` all
  art in code, `audio.js` synthesised sound, `main.js` state, combat
  engine, map, screens and input
- `screenshots/` — 4 real renders of the game (the first by name is the cover)
- `shots.json` — the `?shot=` beat behind each screenshot
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `LICENSE` — MIT
