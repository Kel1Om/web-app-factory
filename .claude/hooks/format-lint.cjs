// PostToolUse (Edit|Write|MultiEdit) : formate et lint le fichier modifié avec Biome.
// Exit 2 = erreurs de lint renvoyées à Claude pour correction immédiate.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const input = JSON.parse(fs.readFileSync(0, 'utf8') || '{}');
const file = input.tool_input && input.tool_input.file_path;
const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
if (!file || !/\.(c|m)?[jt]sx?$|\.jsonc?$|\.css$/.test(file)) process.exit(0);

// Lance le script JS de Biome avec node : évite le .cmd Windows et les problèmes de quoting.
const biome = path.join(root, 'node_modules', '@biomejs', 'biome', 'bin', 'biome');
if (!fs.existsSync(biome)) process.exit(0); // shortcut: inactif tant que Biome n'est pas installé (Phase 4, J1)

const r = spawnSync(process.execPath, [biome, 'check', '--write', '--no-errors-on-unmatched', file], {
  cwd: root,
  encoding: 'utf8',
});
if (r.status !== 0) {
  const out = `${r.stdout || ''}${r.stderr || ''}`.split('\n').slice(-40).join('\n');
  process.stderr.write(`Biome signale des erreurs dans ${file} :\n${out}\n`);
  process.exit(2);
}
process.exit(0);
