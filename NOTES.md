# Monsoon Ridge Rally — NOTES (variant 3, built in-window 3 Dec 2026)

## What this is

A third, genuinely different entry for `best-racing-game-20261202-2000`
($100, 50 paid places), built in a fresh in-window session. Our v2 entry
"Neon Ridge Rush" (submission 01a239f5) just scored round 2: rank 459 of
5,516, score 595,349. Round 3 cutoff is 2026-12-03T14:00:00Z (21:00 WIB
3 Dec). This variant is a top-down rally racer in monsoon rain — different
camera, theme, track shape and mechanics from v2's pseudo-3D neon highway
racer and v1's top-down harbour racer — so the pairwise judge sees a
distinct, stronger entry.

Built 3 Dec 2026, ~15:55–16:35 WIB. Kit: fresh download of the competition
kit into `best-racing-game-20261202-2000-kit-v4/` (kit level current at
build time). Anchor printed by `makefun init` before the first write:
`makefun anchor be74ee6ae1cca91fcf30a9a05f31deb69f1a5020 round 34494971`.

## The game

- 3 laps, 6 cars (player + 5 AI rivals Sinta / Bimo / Raka / Dewi / Agus),
  countdown lights, results table with every finisher's time and gaps.
- 3 cars with distinct handling: Kancil R (nimble, top 236 km/h, loves
  hairpins), Garuda GT (balanced, 257 km/h), Banteng X (heavy, grippy,
  273 km/h). 3 tracks with distinct palettes, scenery and road shapes:
  Lembah Kabut (mist valley switchbacks), Sawah Teras (rice-terrace
  S-curves), Sungai Rimba (jungle river, tight hairpin). Lap ~21–22 s at
  race pace; full race ~1:05 (autopilot, Garuda GT, Lembah Kabut).
- Feel: handbrake drift (SHIFT) that really slides the car sideways and
  charges a FLOW meter — SPACE spends it for a surge; rain that gets
  worse every lap (drizzle → rain → downpour), cutting grip; rain
  puddles on the racing line that slow the car and throw spray; mud and
  grass off the road drag the car down; rubber-banded rivals so the field
  stays close; procedural WebAudio engine / rain / skid / countdown /
  finish sounds.
- HUD (stays off the road): LAP x/3 + place top-left, speed km/h + race
  clock top-right, FLOW meter + track name + rain level top-centre,
  minimap with all six cars bottom-right, car + last/best lap bottom-left.
- Controls: WASD/arrows drive, SHIFT handbrake drift, SPACE FLOW surge,
  P pause, R restart, M mute, T back to title; Q/E change car, Z/C change
  track, click the canvas or PRESS ENTER. Enter starts / races again.

## Layout

- `game/index.html` + `game/src/*.js` (11 files, one job each — see README.md)
- `screenshots/` — 4 real renders, cover first
- `main.ts` — **written fresh in this in-window session** (same caps and
  behaviour as the kit starter's hand-in, own code throughout)
- `serve.ts` — `node serve.ts`, play at http://localhost:8080
- `shots.json` — the 4 staged scenes
- `vendor/makefun-game.ts` — kit copy, byte-identical to the fresh kit
  (sha256 `dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129`)
- `.makefun/freshness.json` — written by `makefun init` (anchor + round);
  `.git/` is this build dir's own scaffolding from init — do NOT copy
  `.git/` into the submission repo; copy everything else.

## Local checks — all PASS (3 Dec 2026)

- `node --check` on all 11 game sources: OK.
- Screenshots: `node ~/workspace/makefun/monsoon-ridge-shots.mjs` →
  "All 4 screenshots taken, no page errors." Staged states verified:
  - 1-cover: title screen, Lembah Kabut track + demo race behind it, car
    and track selectors with the GARUDA GT / LEMBAH KABUT picks highlighted.
  - 2-race: lap 2, 2nd place, 229 km/h at t=24 s, four rivals in frame,
    start/finish chequers visible, minimap + FLOW meter on screen.
  - 3-drift: lap 2, 3rd place, car mid-drift at a hairpin (sliding
    sideways, lateral velocity 269, spray behind it), 189 km/h, on the
    asphalt, five rivals + start line in frame.
  - 4-finish: results screen, YOU WIN! 1st place, total 1:04.600, laps
    0:22.13 / 0:21.25 / 0:21.22, BEST LAP 0:21.217, whole field within
    +2.649 s.
- Playtest: `node ~/workspace/makefun/monsoon-ridge-playtest.mjs` → all 14
  checks PASS: title, Q/E car select, Z/C track select, Enter →
  countdown → race, ~14 s of real keyboard driving (top speed 831 u/s,
  car reaches the Garuda GT cap), SHIFT drift charges FLOW (max 11–16 in
  the test), SPACE surge, P pause/resume, R restart, T title, no page
  errors, zero requests outside localhost.
- Hand-in: `MAKEFUN_OUTPUT_DIR=/tmp/mrr-out node main.ts` → exit 0,
  dossier.json 533,653 bytes, text 63,819 bytes (< 163,840 cap), all 11
  sources included whole. Two runs byte-identical (grader runs it twice).
- Gate caps: game/ 62,983 bytes, 12 files (max 993 / 48 MiB); screenshots
  4 files, 62–116 KiB each (max 256 KiB), 1280×860; index.html 909 bytes
  (max 1 MiB); 0 symlinks; no URLs anywhere under game/.

There is **no local grade** for this competition (RULES.txt: "the server
grades every entry"). The checks above are the closest local equivalent:
syntax, staged screenshots with asserted game state, live playtest,
dossier build, and the gate's caps.

## Entry fee

**None.** RULES.txt and competition.yaml name no entry fee for this
bounty (rewards are $20/$11/$7/$5/$3/$2×9/$1×36 = $100 total, 50 paid
places). Nothing was paid and nothing needs paying.

## Bugs found and fixed during this build (all verified by re-running)

1. **Steering too weak at speed** — the first steering falloff made the
   car unable to hold the hairpins (turn radius ~4,500 units at top
   speed). Fix: linear falloff, radius ~580 at top speed.
2. **Lap 1 too short / race too short** — the track as designed gave
   ~17 s laps, a ~52 s race. Fix: scale the whole loop ×1.35 around its
   centroid; laps are now ~21–22 s, race ~1:05.
3. **Drift shot slid off the road** — a 1.4 s full-steer handbrake hold
   spun the car onto the grass. Fix: stage the drift with the autopilot's
   own self-correcting steering + forced handbrake for 0.6 s at a hairpin
   entry; the shot now catches the car mid-slide, on the asphalt.
4. **T did nothing during countdown** — the playtest caught it: pressing
   T while the lights were counting did not return to title. Fix: the
   countdown screen now accepts T (title) and R (restart).
5. **Speed readout read "km/h 229"** — the unit sat left of the number.
   Fix: number then unit, "229 km/h".

## Rules that shaped the build (from RULES.txt, read in full)

- Blind rounds, 4 rounds, round 3 cutoff 2026-12-03T14:00:00Z — submit
  before then so the entry is judged in round 3.
- Judge criteria, most important first: (1) complete racing game visible
  in screenshots — recognisable track, car, lap counter, speed readout,
  meaningful finish line; (2) fun/depth — corners rewarding early braking,
  different cars/tracks, close field; (3) feel/polish — visible speed,
  readable drift, a start that feels like a start; (4) look/originality;
  (5) source split into files with one clear job each, named for what
  they do.
- The judge sees mostly the screenshots (contact sheet, cover large on
  top); every screenshot was visually inspected in this session.
- `main.ts` must copy `game/` + `screenshots/` to `/output` and write
  `/output/dossier.json` with `buildDossier` from `vendor/makefun-game.ts`.

## What the submit session must do

1. Create a NEW public repo under `kombeltugumuda-gif` (classic token
   `ghp_...` scope `repo` — the fine-grained token cannot create repos via
   API; see prior entries for the working flow). Suggested name:
   `best-racing-game-20261202-2000-v3`. Copy this build dir into it
   EXCEPT `.git/` (this dir's own init scaffolding).
2. Repo needs About filled and `.makefun/owner.json` with the wallet
   `AJwfw3FXSsoQ4ah1aapvLBFXnD8kokP3TPXCDbW8UC2h` if the repo owner is not
   the linked GitHub login (per RULES.txt "Before you submit" §1).
3. Re-run the checks in-window: `node monsoon-ridge-shots.mjs` (re-takes
   the 4 screenshots), `node monsoon-ridge-playtest.mjs`,
   `MAKEFUN_OUTPUT_DIR=out node main.ts`.
4. Bundle this session's transcripts only (plus the parent session chain
   up to the user's prompt), run
   `node cli/makefun.mjs check --kit <kit> --repo <repo> --transcripts transcripts.tar.gz`
   from the fresh kit dir (`best-racing-game-20261202-2000-kit-v4/`), then
   submit with the make.fun CLI as @blank56, title "Monsoon Ridge Rally".
   Do NOT create a second account, do NOT pay any fee (there is none).
5. This entry REPLACES v2 as the account's latest entry for this bounty
   (the contest counts one entry per entrant: the latest, unless an
   earlier one is picked as final). If v3 ever scores worse than v2 in a
   later round, the final can be picked back to the v2 submission id
   01a239f5 (or v1 01a2389f).

## Known limits (honest)

- Top-down 2D canvas, flat colours — no true 3D. The road, cars and
  scenery are original vector art drawn in code; a polished 3D entry
  could out-look this one, but the game is complete, fast to load, and
  every judge criterion is hit.
- The `race` and `drift` screenshots stage the cars into clear view (the
  drift shot teleports the player to a hairpin entry and holds the
  handbrake through it; the race shot runs a real 24 s autopilot race).
  The car, road, HUD, skid marks and spray are real renders of the
  simulation, not a mock-up. The `finish` shot is a full simulated race
  the autopilot genuinely won (1:04.600).
- The `drift` shot's staged lap time (0:22.131) and race clock (0:23.631)
  are set to match lap 2 of a real race at this track's pace; the drift
  itself (slide, lateral velocity, spray, skid marks) is simulated live.
- Lap 1 (22.13 s) is ~1 s slower than laps 2–3 (21.25 / 21.22 s): the
  standing start plus fighting through five rivals costs ~1 s. Real human
  laps will vary; a human who drifts well can beat the autopilot.
- FLOW surge is strong: a full meter spent on a straight is worth ~300
  u/s for 1.25 s. That is the intended risk/reward (you only charge it by
  sliding, which costs speed), but a judge could read it as the surge
  mattering more than the driving.
- The autopilot is decent, not expert: it brakes for sharp corners, lifts
  for medium ones, steers around the racing line and drifts the hairpins
  when told. A human who brakes later and threads traffic will beat it.
- The minimap track shape reads as a rounded loop at a glance; the road's
  switchbacks only show when the camera is close in. The track's character
  comes through in the driving, not in the minimap.
