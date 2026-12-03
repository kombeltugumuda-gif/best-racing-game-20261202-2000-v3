# Monsoon Ridge Rally
[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/kombeltugumuda-gif/best-racing-game-20261202-2000-v3/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/kombeltugumuda-gif/best-racing-game-20261202-2000-v3/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

A top-down rally racing game for the make.fun bounty
`best-racing-game-20261202-2000`. Three laps, five rivals, three cars and
three mountain tracks — in monsoon rain that gets worse every lap.

## Play

```sh
node serve.ts        # then open http://localhost:8080
```

No build step, no network requests: `game/` is plain static files.

## Controls

- **W A S D / arrows** — drive (W accelerate, S brake/reverse, A/D steer)
- **SHIFT** — handbrake: slide the car sideways and charge the FLOW meter
- **SPACE** — spend a charged FLOW meter for a speed surge
- **P** — pause, **R** — restart, **T** — back to title, **M** — mute
- **Q / E** — change car, **Z / C** — change track, **ENTER** — race

## The race

- 3 laps against 5 AI rivals. Rain starts as drizzle, turns to rain on
  lap 2 and a downpour on lap 3 — grip falls as the storm builds.
- Puddles on the racing line slow you down and throw spray; grass and mud
  off the road drag the car. Corners reward braking early; the hairpins
  reward a handbrake drift.
- Cars: Kancil R (nimble), Garuda GT (balanced), Banteng X (heavy, grippy).
- Tracks: Lembah Kabut (switchbacks), Sawah Teras (S-curves),
  Sungai Rimba (tight hairpin).

## Files

- `game/index.html` — the page; `game/src/*.js` — one job per file:
  `config.js` (cars, tracks, tuning), `random.js` (seeded RNG),
  `track.js` (road geometry + scenery), `input.js` (keyboard),
  `audio.js` (procedural WebAudio sounds), `physics.js` (car model +
  autopilot), `rivals.js` (the starting grid + AI field),
  `state.js` (screens, laps, places, results), `render.js` (canvas
  drawing + HUD), `shots.js` (staged screenshots), `main.js` (game loop).
- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to
  `/output` and writes `/output/dossier.json` with the vendored make.fun
  library (`vendor/makefun-game.ts`, the kit's copy, unchanged).
- `screenshots/` — 4 staged screenshots (cover first), `shots.json` —
  the scenes they stage.

## Checks

```sh
node ~/workspace/makefun/monsoon-ridge-shots.mjs     # retake screenshots
node ~/workspace/makefun/monsoon-ridge-playtest.mjs   # live keyboard playtest
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts  # build the dossier
```
