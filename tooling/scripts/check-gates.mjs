// Quality gates checked from git alone (docs/lean/quality-gates.md). Native Node only, same command locally and in CI:
//   node tooling/scripts/check-gates.mjs [--base origin/main]
// CI also passes PR_BODY and GITHUB_EVENT_NAME (G5 becomes blocking on pull requests).
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const STORIES = /^(apps\/[^/]+\/product\/stories|docs\/stories)\/.+\.md$/;
const MIGRATION = /(^|\/)migrations\//;
const DEP_FIELDS = ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies'];
const MAX_LINES = 600;

const isSecretFile = (path) => {
  const name = path.split('/').pop();
  return (
    (/^\.env(\..+)?$/.test(name) && name !== '.env.example') ||
    name.startsWith('.dev.vars') ||
    /\.(pem|key)$/.test(name)
  );
};

export function checkGates({ cwd = process.cwd(), base = 'origin/main', isPr = false, prBody = '' } = {}) {
  const git = (...args) =>
    execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  const lines = (text) => (text ? text.split('\n') : []);
  const read = (path) => (existsSync(join(cwd, path)) ? readFileSync(join(cwd, path), 'utf8') : '');
  const status = (text) => /^Statut:\s*(.+)$/m.exec(text)?.[1].trim();

  const mergeBase = git('merge-base', base, 'HEAD');
  const changes = lines(git('diff', '--name-status', '-M', `${mergeBase}...HEAD`)).map((l) => l.split('\t'));
  const changed = changes.map((c) => c.at(-1));
  const tracked = lines(git('ls-files'));
  const results = [];
  const add = (gate, label, failed, detail, kind = 'fail') =>
    results.push({ gate, label, status: failed ? kind : 'ok', detail: failed ? detail : '' });

  // G1 — code d'app sans PRD VALIDÉ ni story prête
  const apps = [...new Set(changed.map((p) => /^apps\/([^/]+)\/src\//.exec(p)?.[1]).filter(Boolean))];
  const blockedApps = apps.filter(
    (app) =>
      status(read(`apps/${app}/product/PRD.md`)) !== 'VALIDÉ' ||
      !tracked.some(
        (p) =>
          p.startsWith(`apps/${app}/product/stories/`) && /^(PRÊTE|EN COURS|TERMINÉE)$/.test(status(read(p)) ?? ''),
      ),
  );
  add(
    'G1',
    'Story avant code',
    blockedApps.length > 0,
    `PRD VALIDÉ ou story prête manquant : ${blockedApps.join(', ')}`,
  );

  // G2 — WIP ≤ 2 stories EN COURS
  const wip = tracked.filter((p) => STORIES.test(p) && status(read(p)) === 'EN COURS');
  add('G2', 'WIP ≤ 2', wip.length > 2, `${wip.length} stories EN COURS : ${wip.join(', ')}`);

  // G3 — migration déjà fusionnée modifiée, renommée ou supprimée
  const touched = changes.filter(([s, from]) => /^[MDR]/.test(s) && MIGRATION.test(from)).map(([, from]) => from);
  add('G3', 'Migrations immuables', touched.length > 0, `migration fusionnée modifiée : ${touched.join(', ')}`);

  // G4 — fichier de secrets suivi par git
  const secrets = tracked.filter(isSecretFile);
  add('G4', 'Aucun fichier de secrets suivi', secrets.length > 0, `fichiers à retirer : ${secrets.join(', ')}`);

  // G5 — nouvelle dépendance non justifiée dans la PR
  const depsAt = (rev, path) => {
    let pkg = {};
    try {
      pkg = JSON.parse(git('show', `${rev}:${path}`));
    } catch {} // absent à cette révision
    return DEP_FIELDS.flatMap((f) =>
      Object.entries(pkg[f] ?? {})
        .filter(([, v]) => !String(v).startsWith('workspace:'))
        .map(([name]) => name),
    );
  };
  const added = [
    ...new Set(
      changed
        .filter((p) => p.endsWith('package.json'))
        .flatMap((p) => {
          const before = new Set(depsAt(mergeBase, p));
          return depsAt('HEAD', p).filter((d) => !before.has(d));
        }),
    ),
  ];
  const section = /^## Dependencies\s*$([\s\S]*?)(?=^## |$(?![\s\S]))/m.exec(prBody)?.[1] ?? '';
  const missing = added.filter((d) => !section.includes(d));
  if (isPr)
    add('G5', 'Dépendances justifiées', missing.length > 0, `absentes de « ## Dependencies » : ${missing.join(', ')}`);
  else add('G5', 'Dépendances justifiées', added.length > 0, `à justifier dans la PR : ${added.join(', ')}`, 'warn');

  // G6 — taille de PR (avertissement)
  const size = lines(git('diff', '--numstat', `${mergeBase}...HEAD`))
    .map((l) => l.split('\t'))
    .filter(([, , path]) => path !== 'pnpm-lock.yaml')
    .reduce((sum, [a, d]) => sum + (Number(a) || 0) + (Number(d) || 0), 0);
  add('G6', `PR < ${MAX_LINES} lignes`, size > MAX_LINES, `${size} lignes modifiées`, 'warn');

  return { ok: results.every((r) => r.status !== 'fail'), results };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const i = process.argv.indexOf('--base');
  const { ok, results } = checkGates({
    base: i > 0 ? process.argv[i + 1] : 'origin/main',
    isPr: process.env.GITHUB_EVENT_NAME === 'pull_request',
    prBody: process.env.PR_BODY ?? '',
  });
  const icon = { ok: '✔', fail: '✖', warn: '⚠' };
  for (const r of results) console.log(`${icon[r.status]} ${r.gate} ${r.label}${r.detail ? ` — ${r.detail}` : ''}`);
  process.exit(ok ? 0 : 1);
}
