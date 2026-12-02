# Comet Rush

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/ardanfthllh/best-arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/ardanfthllh/best-arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

An original arcade space shooter, built for the make.fun bounty
**"Make the best arcade game"** ($100, closes 3 Dec 2026 03:00 WIB).

## The game

You pilot a little mint-green salvage rocket through a meteor storm. Blast the
falling rocks apart and catch the star gems they drop — gems are the score, and
a chain of quick pickups raises your combo multiplier up to **x5**. Every wave
you clear spawns the next one faster, with more meteors and wider drifts.
Three ships. One clear reason for every death: a rock you did not dodge.

- **Meteors** in three sizes: big ones split into mediums, mediums into smalls.
- **Power-ups**: `S` shield (one free hit), `R` rapid fire, `M` gem magnet.
- **Score** big across the top, **ships** as icons in the top-left corner,
  **wave** number top right, **combo** meter under the score, best score saved.
- Title screen, pause, and a game-over screen with the final score.
- All art is drawn in code on one canvas; all sound is synthesized live with
  WebAudio. No image, font or audio files, no network request, no build step.

## Controls

| Input | Action |
| --- | --- |
| WASD / arrow keys | Steer the rocket |
| Mouse | Steer toward the pointer |
| Space (hold) / mouse button (hold) | Fire |
| P / Esc | Pause |
| Space / click on title or game-over screen | Start / play again |

## Screenshots

Four real renders of the game's own code (`?shot=…&seed=1`, 1280×800):

1. `1-start.jpg` — title screen over the drifting attract mode.
2. `2-play.jpg` — mid-wave play: score, ships, wave, combo on screen.
3. `3-wave.jpg` — a later wave, faster and busier.
4. `4-end.jpg` — game over with the final score.

## Play it

```sh
node serve.ts        # serves game/ on http://localhost:8080
```

Open http://localhost:8080 in a desktop browser and fly. `?seed=N` fixes the
falling pattern; `?shot=start|play|wave|end&seed=1` stages a screenshot scene.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` with the vendored
`vendor/makefun-game.ts` library.

## Layout

- `game/index.html` — the page: one canvas, one module script.
- `game/src/main.js` — boot, the fixed-step loop, the four screens.
- `game/src/world.js` — the simulation: rocket, meteors, gems, power-ups, waves.
- `game/src/render.js` — all drawing: nebula, meteors, rocket, HUD, screens.
- `game/src/input.js` — keyboard + mouse.
- `game/src/audio.js` — synthesized WebAudio sound effects.
- `game/src/shots.js` — the `?shot=` scenes and their autopilot.
- `game/src/config.js` — every tuning number in one place.
- `game/src/random.js` — seeded random source for reproducible runs.
- `screenshots/` — real renders of the game's own code (title, play, wave, end).
- `main.ts` — the hand-in program. `serve.ts` — a tiny local static server.
