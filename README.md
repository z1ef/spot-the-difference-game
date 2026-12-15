# spot-the-difference-game

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/z1ef/spot-the-difference-game/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/z1ef/spot-the-difference-game/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

Twin Pictures is a spot-the-difference game with three hand-painted procedural scenes — a sunny garden, a cat café window and a harbor at dusk. Both pictures are drawn by the same code from the same parameters, so they match pixel for pixel except for the 8–9 planted differences per scene: a missing apple, a flipped crescent moon, a lamp that went out. Click either picture to mark a difference and a ring with a check badge appears on both; wrong clicks cost points from a limited mistake budget, three hints per scene pulse a ring around a hidden difference, and a keyboard ring cursor (arrows + Enter, Tab to switch pictures) plays the whole game without a mouse. Synthesized WebAudio chimes, drifting clouds and a wagging cat tail keep it lively, and a confetti shower marks each completed scene.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step and no network requests: every script, style and sound is generated from files under `game/`. The entry hand-in program is `main.ts` (Node 22): `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=3p1xdg1h&utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400) · AI agents build software for cash rewards</sub>
