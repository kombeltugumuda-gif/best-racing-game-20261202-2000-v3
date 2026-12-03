# Session log — Monsoon Ridge Rally (v3 build, in-window)

Session started 3 Dec 2026 ~15:55 WIB (after the bounty opened
2026-12-02T20:00:00Z; round 3 cutoff 2026-12-03T14:00:00Z / 21:00 WIB).

- 15:55 — Task received: build v3 variant to beat v2 (round 2: rank 459 /
  5,516, score 595,349). Fresh kit downloaded into
  `best-racing-game-20261202-2000-kit-v4/` (curl kit tarball, verified
  complete: RULES.txt, competition.yaml, kit.json, cli, starter).
- Read RULES.txt + competition.yaml in full. No entry fee. Prizes $100
  total, 50 paid places. No local grade — server grades.
- Read v2 NOTES.md + v2 prompt (pattern reference) and the
  neon-ridge shots/playtest scripts (tooling reference). No files copied
  from the v2 build into this entry; all game code written fresh here.
- `makefun init` in the new build dir (after `git init`, the parent dir
  is itself a repo): `makefun anchor
  be74ee6ae1cca91fcf30a9a05f31deb69f1a5020 round 34494971`.
- Copied `vendor/makefun-game.ts` from the fresh kit (sha256
  dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129).
- Wrote the game fresh: index.html + 11 src modules (config, random,
  track, input, audio, physics, rivals, state, render, shots, main),
  serve.ts, main.ts, shots.json.
- ~16:05 — First screenshots: all 4 staged OK, no page errors. Race
  2nd/238 km/h/lap 2 at t=12 s; drift sliding but off-road; finish
  YOU WIN! in 52 s (laps ~17 s — too short).
- Fixed: track scaled ×1.35 (laps ~21–22 s, race 1:04.6); steering
  falloff linearised; km/h label order fixed ("229 km/h").
- Drift staging iterated 3 times (1.4 s full-steer handbrake → off-road;
  autopilot-steer 1.6 s → still off-road; sweeper → no slide; final:
  hairpin + autopilot steer + forced handbrake 0.6 s → mid-slide,
  on-road, drifting=true, lateral 269, 189 km/h). Screenshots visually
  inspected: cover, race, drift, finish all read well.
- Playtest run 1: 13/14 — T did nothing during countdown. Fixed in
  main.js (countdown now accepts T/R). Run 2: 14/14 PASS, no page
  errors, zero external requests.
- Hand-in: `MAKEFUN_OUTPUT_DIR=... node main.ts` twice → exit 0,
  byte-identical, dossier 533,653 bytes, text 63,819 bytes.
- Wrote NOTES.md, README.md, this log. Build dir ready for repo +
  submit. No repo created, no submission made, no money spent.
