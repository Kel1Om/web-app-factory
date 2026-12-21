// Lancer : node --test tooling/scripts/check-gates.test.mjs
import assert from 'node:assert';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';
import { checkGates } from './check-gates.mjs';

const dirs = [];
after(() => {
  for (const d of dirs) rmSync(d, { recursive: true, force: true });
});

// Dépôt temporaire : `base` = état de la branche cible, puis un commit de PR.
function repo(baseFiles, prFiles = {}, removed = []) {
  const cwd = mkdtempSync(join(tmpdir(), 'gates-'));
  dirs.push(cwd);
  const git = (...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd });
  const write = (files) => {
    for (const [p, c] of Object.entries(files)) {
      mkdirSync(dirname(join(cwd, p)), { recursive: true });
      writeFileSync(join(cwd, p), c);
    }
  };
  git('init', '-q', '-b', 'main');
  write({ 'README.md': 'x\n', ...baseFiles });
  git('add', '-A');
  git('commit', '-qm', 'base');
  git('branch', 'base');
  write(prFiles);
  for (const p of removed) rmSync(join(cwd, p));
  git('add', '-A');
  git('commit', '-qm', 'pr', '--allow-empty');
  return cwd;
}

const run = (cwd, opts = {}) => checkGates({ cwd, base: 'base', isPr: false, prBody: '', ...opts });
const gate = (r, id) => r.results.find((x) => x.gate === id);

const validApp = {
  'apps/pilot/product/PRD.md': '# PRD\nStatut: VALIDÉ\n',
  'apps/pilot/product/stories/US-001.md': '# US\nStatut: PRÊTE\n',
};

test('a clean PR passes every gate', () => {
  const r = run(repo(validApp, { 'apps/pilot/src/a.ts': 'export {};\n' }));
  assert.strictEqual(r.ok, true, JSON.stringify(r.results));
});

test('G1: code in apps/<app>/src needs a VALIDÉ PRD and a ready story', () => {
  const noPrd = run(repo({}, { 'apps/pilot/src/a.ts': 'x' }));
  assert.strictEqual(gate(noPrd, 'G1').status, 'fail');
  const draftStory = run(
    repo(
      { ...validApp, 'apps/pilot/product/stories/US-001.md': 'Statut: BROUILLON\n' },
      { 'apps/pilot/src/a.ts': 'x' },
    ),
  );
  assert.strictEqual(gate(draftStory, 'G1').status, 'fail');
});

test('G2: at most 2 stories EN COURS', () => {
  const s = (n) => [`docs/stories/US-00${n}.md`, 'Statut: EN COURS\n'];
  assert.strictEqual(gate(run(repo(Object.fromEntries([s(1), s(2)]))), 'G2').status, 'ok');
  assert.strictEqual(gate(run(repo(Object.fromEntries([s(1), s(2), s(3)]))), 'G2').status, 'fail');
});

test('G3: a merged migration is immutable, a new one is allowed', () => {
  const base = { 'packages/db/migrations/0001_init.sql': 'create table a();\n' };
  assert.strictEqual(gate(run(repo(base, { 'packages/db/migrations/0002_b.sql': 'x' })), 'G3').status, 'ok');
  assert.strictEqual(gate(run(repo(base, { 'packages/db/migrations/0001_init.sql': 'drop' })), 'G3').status, 'fail');
  assert.strictEqual(gate(run(repo(base, {}, ['packages/db/migrations/0001_init.sql'])), 'G3').status, 'fail');
});

test('G4: no tracked secret files', () => {
  for (const f of ['.env', 'apps/pilot/.env.production', '.dev.vars', 'certs/server.key', 'tls.pem']) {
    assert.strictEqual(gate(run(repo({}, { [f]: 'x' })), 'G4').status, 'fail', f);
  }
  assert.strictEqual(gate(run(repo({}, { '.env.example': 'A=1' })), 'G4').status, 'ok');
});

test('G5: new dependencies must be named in the PR body', () => {
  const pkg = (deps) => ({ 'package.json': JSON.stringify({ dependencies: deps }) });
  const cwd = repo(pkg({ zod: '^4' }), pkg({ zod: '^4', hono: '^4', '@waf/core': 'workspace:*' }));
  assert.strictEqual(gate(run(cwd), 'G5').status, 'warn');
  assert.strictEqual(gate(run(cwd, { isPr: true, prBody: 'no section' }), 'G5').status, 'fail');
  const body = '## Dependencies\n- hono: HTTP router of the stack\n\n## Tests\n';
  assert.strictEqual(gate(run(cwd, { isPr: true, prBody: body }), 'G5').status, 'ok');
  assert.match(gate(run(cwd), 'G5').detail, /hono/);
  assert.doesNotMatch(gate(run(cwd), 'G5').detail, /@waf\/core|zod/);
});

test('G6: more than 600 changed lines is a warning, lockfile excluded', () => {
  const big = 'x\n'.repeat(601);
  assert.strictEqual(gate(run(repo({}, { 'a.txt': big })), 'G6').status, 'warn');
  const r = run(repo({}, { 'pnpm-lock.yaml': big }));
  assert.strictEqual(gate(r, 'G6').status, 'ok');
  assert.strictEqual(r.ok, true);
});
