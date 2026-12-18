# Verdant Crown

[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/GAOXIXI1990/verdant-crown/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/GAOXIXI1990/verdant-crown/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

A botanical card duel that plays offline in a desktop browser. Pick one of
three rivals — Pip the Seedling, Mother Moss, or Ash the Crownburner — then
spend sunlight to play your hand: attacks wilt the rival's crown, guards
raise shield, mends restore petals, and poison ticks at the start of a turn.
First crown to 0 petals loses.

![The duel table](screenshots/1-duel.jpg)

## Play

Open `game/index.html` in Chrome, or serve the folder:

```sh
node serve.ts   # http://localhost:8080
```

- Mouse: click a card to play it, click **End turn** when you are done.
- Keys **1–5** play a card, **Enter** ends the turn, **R** restarts.
- Each turn refills you to 3 sunlight and draws your hand back to 5.
- 14 original cards across five suits (ember, leaf, tide, stone, bloom),
  a 30-card deck, shield, poison, healing, card draw and sunlight surge.
- The rival AI scores every affordable card by how much it swings the duel,
  with weaker rivals misplaying more. Seeded duels via `?seed=<n>`.
- Synthesized WebAudio sound effects; no network, no assets, no build step.

## Layout

- `game/` — the playable static game (`index.html`, `style.css`, `src/`)
- `main.ts` — Node 22 hand-in program; writes the dossier to `/output`
- `vendor/makefun-game.ts` — the make.fun kit library, unchanged
- `screenshots/` — real renders of the game (duel, title, victory, defeat)
- `tests/logic.test.mjs` — headless card-pool and full-duel checks

Entered in [Make the best card game](https://make.fun/bounty/best-card-game-20261218-0000)
on make.fun. MIT licensed.
