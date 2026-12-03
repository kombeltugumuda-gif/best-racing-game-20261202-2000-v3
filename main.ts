// Monsoon Ridge Rally — the hand-in program (Node 22, standard library
// only). It copies game/ and screenshots/ from beside this file to /output
// and writes /output/dossier.json, the summary the judge reads, with the
// vendored make.fun library. Outside the grader's container,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function checkTree(): string[] {
  // A short pre-flight over the same caps buildDossier enforces, so a
  // local run names every problem instead of stopping at the first.
  const problems: string[] = [];
  const gameDir = join(here, 'game');
  let entries = 0;
  let bytes = 0;
  const stack = [gameDir];
  while (stack.length > 0) {
    const dir = stack.pop()!;
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      entries += 1;
      const full = join(dir, e.name);
      const rel = full.slice(gameDir.length + 1);
      if (Buffer.byteLength(rel) > 1000) problems.push(`game/${rel}: path over 1000 bytes`);
      if (e.isDirectory()) stack.push(full);
      else if (e.isFile()) bytes += lstatSync(full).size;
      else problems.push(`game/${rel}: not a plain file or directory`);
    }
  }
  if (entries > 993) problems.push(`game/: ${entries} files and directories (max 993)`);
  if (bytes > 50331648) problems.push(`game/: ${bytes} bytes in all (max 48 MiB)`);
  if (!existsSync(join(gameDir, 'index.html'))) problems.push('game/index.html is missing');
  const shotsDir = join(here, 'screenshots');
  if (!existsSync(shotsDir)) {
    problems.push('screenshots/ is missing');
  } else {
    const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort();
    if (shots.length === 0) problems.push('screenshots/ holds no image');
    if (shots.length > 4) problems.push(`screenshots/ has ${shots.length} files (max 4)`);
    for (const name of shots) {
      const size = lstatSync(join(shotsDir, name)).size;
      if (size > 262144) problems.push(`screenshots/${name} is ${size} bytes (max 256 KiB)`);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) problems.push(`screenshots/${name}: bad name`);
    }
  }
  return problems;
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

const preflight = checkTree();
if (preflight.length > 0) {
  console.error(`main.ts: entry fails the local caps check (${preflight.length} problem(s)):`);
  for (const p of preflight) console.error(`  ${p}`);
  process.exitCode = 1;
} else {
  try {
    writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  }
}
