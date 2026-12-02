# Gate notes — Comet Rush (best-arcade-game-20261201-2000)

Local verification before submit (2 Dec 2026, headless Chromium + Node 24):

- `main.ts` runs clean with `MAKEFUN_OUTPUT_DIR=out` (exit 0) and writes
  `dossier.json` (352,603 bytes, under the 1.5 MiB cap) with 4 screenshots,
  cover `1-start.jpg`.
- Screenshots are real renders of the game's own code (`?shot=…&seed=1`,
  1280×800): `1-start.jpg` 85,196 B · `2-play.jpg` 37,057 B ·
  `3-wave.jpg` 46,855 B · `4-end.jpg` 53,845 B — each under the 256 KiB cap,
  long side 1280, short side 800.
- `main.ts` never deletes `/output` (grader mounts it): only `mkdirSync` +
  copy over.
- All game code was written with the write/edit tools in the build session,
  no starter file copied verbatim, no heredoc/cat code, no committed data
  files. `vendor/makefun-game.ts` is the kit's copy, unchanged (sha256
  `dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129`,
  verified against the kit).
- Live smoke test in headless Chromium: no console/page errors; Space starts
  the game, WASD steers, Space fires, mouse steers and fires, HUD/score/
  ships/wave update.
- Game is offline static files only: no network request, no `eval`, no
  cookies, no service worker. All sound is synthesized live with WebAudio.
- Screenshot scenes verified in Node (seed 1): play 26 s → score 975, wave 2,
  3 ships; wave 90 s → score 6,670, wave 6, 106 meteors blasted; end →
  game over at 70 s, final score 815, wave 2, 20 meteors blasted.
- Balance fix found during testing: the first spawn cap (quota + 6) could
  soft-lock a wave when meteors slipped past unshot, so spawning now runs
  until the wave quota is destroyed, capped only by how many rocks share the
  field at once (7 + wave).
- Gate re-checked after the fix (same run): `main.ts` exit 0, dossier written,
  all four screenshots re-rendered and re-inspected in this session.
