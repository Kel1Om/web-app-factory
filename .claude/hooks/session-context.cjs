// SessionStart : injecte une ligne de contexte (branche, fichiers modifiés, WIP) et alerte si WIP > 2.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const git = (args) => {
  const r = spawnSync('git', args, { cwd: root, encoding: 'utf8' });
  return r.status === 0 ? r.stdout.trim() : '';
};

const branch = git(['branch', '--show-current']) || '(pas de dépôt git)';
const dirty = git(['status', '--porcelain']).split('\n').filter(Boolean).length;

const wip = [];
const apps = path.join(root, 'apps');
if (fs.existsSync(apps)) {
  for (const app of fs.readdirSync(apps)) {
    const dir = path.join(apps, app, 'product', 'stories');
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir)) {
      if (/^Statut:\s*EN COURS/im.test(fs.readFileSync(path.join(dir, f), 'utf8'))) wip.push(`${app}/${f}`);
    }
  }
}

console.log(
  `Contexte : branche ${branch} · ${dirty} fichier(s) modifié(s) · WIP ${wip.length}/2${wip.length ? ` : ${wip.join(', ')}` : ''}`,
);
if (wip.length > 2) console.log('WIP > 2 : terminer une story avant d’en tirer une nouvelle.');
