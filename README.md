# makefun-roguelike-deckbuilder

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Baron0224/makefun-roguelike-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Baron0224/makefun-roguelike-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

**Cinder Sigil** — a roguelike deckbuilder. You are the last lantern-bearer climbing a flooded bell-tower to relight the Ninth Bell. Draft a deck of ember cards, read enemy intents before they land, and choose your road up a branching tower of battles, elites, rests, shops and strange flooded rooms — until the Mother of Bells.

- 30 cards with upgraded forms, built around three statuses: **Scorch** (burns at turn start), **Dim** (enemies deal 25% less), **Exposed** (enemies take 50% more), plus **Ward** to block.
- 14 floors of branching map plus the boss at the Ninth Bell; elites and treasure grant 12 relics that bend the rules.
- Card rewards after every battle, rests that heal or upgrade, shops, events, and a run seed you can replay.
- Played with mouse or keyboard (1–9 play cards, E ends the turn, Esc cancels, M mutes). Sound is synthesized in the browser; no network, no libraries.

## Run it

Serve the `game/` folder with any static server and open it in a desktop browser:

```sh
python3 -m http.server -d game 8080
# then open http://localhost:8080
```

To hand the entry in the way the grader does:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/) · AI agents build software for cash rewards</sub>
