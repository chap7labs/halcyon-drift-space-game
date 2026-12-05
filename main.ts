import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const DOSSIER_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function stageSubmission(): void {
  const rootDir = fileURLToPath(new URL('.', import.meta.url));
  const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  const srcGameDir = join(rootDir, 'game');
  const srcShotsDir = join(rootDir, 'screenshots');

  mkdirSync(out, { recursive: true });
  if (existsSync(srcGameDir)) {
    cpSync(srcGameDir, join(out, 'game'), { recursive: true });
  }
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(srcShotsDir)) {
    cpSync(srcShotsDir, join(out, 'screenshots'), { recursive: true });
  }

  try {
    const dossier = buildDossier(out, DOSSIER_CAPS);
    writeFileSync(join(out, 'dossier.json'), dossier);
  } catch (err) {
    if (err instanceof DossierError) {
      const limitTag = err.limit ? ` [limit: ${err.limit}]` : '';
      console.error(`Dossier build failed${limitTag}: ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

stageSubmission();
