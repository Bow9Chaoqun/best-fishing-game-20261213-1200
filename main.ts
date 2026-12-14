// Last Light Lake — hand-in program.
//
// Copies the static game and its screenshots into the output
// directory (MAKEFUN_OUTPUT_DIR when set, /output in the grader),
// then writes dossier.json with the kit's buildDossier so the
// judge sees exactly the files that were handed in.

import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

// Caps from the competition rules: dossier text, screenshot count
// and size, and the game tree's file/byte/path limits.
const DOSSIER_CAPS = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function freshCopy(from: string, to: string): void {
  rmSync(to, { recursive: true, force: true });
  cpSync(from, to, { recursive: true });
}

mkdirSync(outputDir, { recursive: true });
freshCopy(join(repoRoot, "game"), join(outputDir, "game"));
freshCopy(join(repoRoot, "screenshots"), join(outputDir, "screenshots"));

const dossier = buildDossier(outputDir, DOSSIER_CAPS);
writeFileSync(join(outputDir, "dossier.json"), dossier);
console.log(`Last Light Lake handed in: dossier.json is ${dossier.length} bytes.`);
