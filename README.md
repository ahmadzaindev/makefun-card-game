# EMBERFALL — your army is wax: every strike melts it, and every card feeds the shared candle

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/ahmadzaindev/makefun-card-game/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/ahmadzaindev/makefun-card-game/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Your army is wax. Every strike melts it. And both duelists feed the
same candle.**

A complete card duel against the Keeper, built for make.fun's
[best card game](https://make.fun/c/best-card-game-20261218-0000)
bounty. Pure canvas, procedural sound, zero image files, zero network
requests — it plays offline from static files.

## The twist

- **Spirits are wax.** Play a spirit and it stays on the table. At
  END TURN your spirits strike the Keeper for their red power — then
  **melt by 1**. A spirit at 0 is gone. A big spirit played early is
  a wasting asset; a small one played late still bites.
- **One shared candle.** Every card *either* duelist plays feeds the
  flame by its cost. Push it to **12 and it FLARES**: every spirit on
  both boards melts 2 and both duelists draw 2. Behind? Shove it
  over. Ahead? Starve it and let the Keeper feed it.
- **Resonance.** Play the same suit twice in a turn and the second
  card gains **+2** — chain Ember into Ember, Tide into Tide.
- **Four suits, told by colour and shape:** Ember (flame, raw burn),
  Tide (droplet, heal and draw), Thorn (thorn, ward and surge),
  Star (star, light tricks). 20 original cards, 34-card decks.
- **A readable Keeper.** Its intent ("will strike for 9") is always
  on screen. It takes lethal when it sees it, wards against your
  board, chains resonance, and will deliberately flare the candle
  when your board outgrows its own. Counter it.
- **Ward, fatigue, three difficulties** (Spark / Flame / Inferno),
  a one-screen tutorial, mouse + keyboard (1–8, Enter, H, M), and
  procedural WebAudio: paper, wax and fire.

Balance was measured, not guessed: a greedy auto-player wins
23/40 duels on Flame (avg 5.2 turns), 18/20 on Spark, and the
Keeper takes Inferno. Both endings are reachable through the
real rules — `node tools/test.mjs` plays whole duels headlessly.

## Run it

```sh
node serve.ts        # http://localhost:8080
node tools/test.mjs  # rules test: resonance, melt, flare, 40 duels
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # hand-in dossier
```

Source is split by job: `game/src/config.js` (suits, tuning),
`cards.js` (the pool), `state.js` (pure rules), `ai.js` (the
Keeper), `render.js` (the candlelit table), `input.js`,
`audio.js`, `shots.js` (staged screenshot scenes), `main.js`.

MIT licensed. An original game: its own idea, art, sounds and names.
