// Stop : avant de rendre la main, vérifie le typage si des fichiers TypeScript ont changé.
// Exit 2 = Claude doit corriger avant de s'arrêter. stop_hook_active évite une boucle infinie.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const input = JSON.parse(fs.readFileSync(0, 'utf8') || '{}');
if (input.stop_hook_active) process.exit(0);

const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const turbo = path.join(root, 'node_modules', 'turbo', 'bin', 'turbo');
if (!fs.existsSync(turbo)) process.exit(0); // shortcut: inactif tant que le monorepo n'est pas installé (Phase 4, J1)

const status = spawnSync('git', ['status', '--porcelain'], { cwd: root, encoding: 'utf8' });
if (status.status !== 0 || !/\.(c|m)?tsx?\s*$/m.test(status.stdout)) process.exit(0);

// Turborepo met en cache : seuls les packages modifiés sont re-vérifiés.
const r = spawnSync(process.execPath, [turbo, 'run', 'typecheck', '--output-logs=errors-only'], {
  cwd: root,
  encoding: 'utf8',
});
if (r.status !== 0) {
  const out = `${r.stdout || ''}${r.stderr || ''}`.split('\n').slice(-40).join('\n');
  process.stderr.write(`Typecheck en échec, corriger avant de terminer :\n${out}\n`);
  process.exit(2);
}
process.exit(0);
