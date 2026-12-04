// LASTLIGHT SURVEY — main.ts (Node 22, standard library only)
// The program that hands the game in: it copies this repository's game/
// and screenshots/ beside it to /output and writes /output/dossier.json
// with the vendored make.fun library, exactly as the kit's starter does.
// The entry it hands in is LASTLIGHT SURVEY: 9 named charters, 9 sites,
// 3 crew, 40 sols before Veyra dies, fuel priced per AU, every discovery
// logged. Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps (reference/gate.json): text_max_bytes shapes the
// dossier text; the others refuse an entry the scorer would refuse.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`dossier written: ${join(out, 'dossier.json')} (LASTLIGHT SURVEY)`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalReport(out, err));
  process.exitCode = 1;
}

// ---- refusal report: every cap the entry breaks, one line each ----
// A small walk of game/ and screenshots/ that names what buildDossier
// stopped at, so a local run shows the fix instead of one bare error.

function walkTree(root: string, rel: string, out: { files: number; bytes: number; entries: number; longPaths: string[] }): void {
  for (const entry of readdirSync(join(root, rel), { withFileTypes: true })) {
    const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
    out.entries++;
    if (Buffer.byteLength(path) > 1000) out.longPaths.push(`game/${path}`);
    const st = lstatSync(join(root, path));
    if (st.isDirectory()) walkTree(root, path, out);
    else if (st.isFile()) { out.files++; out.bytes += st.size; }
    else out.longPaths.push(`game/${path} is not a plain file`);
  }
}

function refusalReport(dir: string, err: Error): string {
  const found: string[] = [];
  const gameRoot = join(dir, 'game');
  const tally = { files: 0, bytes: 0, entries: 0, longPaths: [] as string[] };
  try {
    walkTree(gameRoot, '', tally);
  } catch {
    found.push('dossier: game/ cannot be read');
  }
  if (tally.entries > 993) found.push(`dossier cap: game/ has ${tally.entries} files and directories (max 993)`);
  if (tally.bytes > 50331648) found.push(`dossier cap: game/ files come to ${tally.bytes} bytes (max 50331648)`);
  for (const p of tally.longPaths.slice(0, 5)) found.push(`dossier: ${p} breaks a path rule`);
  const shotsDir = join(dir, 'screenshots');
  try {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image');
    if (shots.length > 4) found.push(`dossier cap: screenshots/ has ${shots.length} files (max 4)`);
    for (const name of shots) {
      const bytes = lstatSync(join(shotsDir, name)).size;
      if (bytes > 262144) found.push(`dossier cap: screenshots/${name} is ${bytes} bytes (max 262144)`);
    }
  } catch {
    found.push('dossier: screenshots/ cannot be read');
  }
  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    'main.ts: no dossier.json written: buildDossier refuses this entry:',
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
