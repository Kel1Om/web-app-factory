// PreToolUse (Bash|PowerShell) :
// - BLOQUE l'irréversible : push forcé, perte de volumes/base, contournement des hooks, déploiement local, secrets ;
// - DEMANDE validation pour les destructions locales récupérables, ssh/scp/nc, et la configuration de sécurité ;
// - curl/wget : seulement localhost et les domaines de .devcontainer/allowed-domains.txt (même liste que le pare-feu).
// Exit 2 = refusé (stderr renvoyé à l'agent). JSON "ask" = l'opérateur doit approuver.
const fs = require('node:fs');
const path = require('node:path');

const input = JSON.parse(fs.readFileSync(0, 'utf8') || '{}');
const cmd = String((input.tool_input && input.tool_input.command) || '');
const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const START = String.raw`(?:^|[;&|(]\s*)`; // début d'une commande dans une chaîne composée

const BLOCK = [
  [
    /\bgit\s+push\b[^;&|]*(\s--force(-with-lease)?\b|\s-f\b|\s\+\S)/,
    'git push forcé interdit (réécrit l’historique partagé).',
  ],
  [/\s--no-verify\b/, 'Contournement des hooks git (gitleaks) interdit.'],
  [
    /\bdocker(-compose|\s+compose)\b[^;&|]*\bdown\b[^;&|]*(\s-v\b|\s--volumes\b)/,
    'docker compose down -v interdit (détruit les volumes, donc la base).',
  ],
  [/\bdocker\s+(system\s+prune|volume\s+(prune|rm))\b/, 'Suppression de volumes Docker interdite.'],
  [/\bdrizzle-kit\s+(push|drop)\b/, 'drizzle-kit push/drop interdit : utiliser db:generate puis db:migrate.'],
  [
    /\bwrangler\s+(deploy|publish|delete|rollback|secret|versions\s+deploy)\b/,
    'wrangler deploy/secret en local interdit : passer par GitHub Actions (/deploy).',
  ],
  [
    /(^|[\s'"=/\\])\.env(\.(?!example\b)[\w-]+)?(?=$|[\s'";|&)])/,
    'Accès aux fichiers .env interdit (seul .env.example est autorisé).',
  ],
  [/(^|[\s'"=/\\])\.dev\.vars\b/, 'Accès à .dev.vars (secrets wrangler locaux) interdit.'],
  [
    /(~|\$HOME|\$env:USERPROFILE|%USERPROFILE%)[\\/]\.(ssh|aws|wrangler|config[\\/]\.wrangler)\b/i,
    'Accès aux identifiants du poste (~/.ssh, ~/.aws, wrangler) interdit.',
  ],
  [/(^|[\s'"=/\\])secrets[\\/]/, 'Accès au dossier secrets/ interdit.'],
  [
    new RegExp(START + String.raw`(printenv|env)\s*($|[;&|])`),
    'Affichage de toutes les variables d’environnement interdit.',
  ],
  [/\b(Get-ChildItem|gci|dir|ls)\s+env:/i, 'Affichage de toutes les variables d’environnement interdit.'],
];

const ASK = [
  [/\bgit\s+reset\b[^;&|]*--hard\b/, 'git reset --hard (perte des modifications non commitées)'],
  [/\bgit\s+clean\b[^;&|]*\s-[a-zA-Z]*f/, 'git clean -f (suppression des fichiers non suivis)'],
  [/\bgit\s+(checkout|restore)\b[^;&|]*\s\.(\s|$)/, 'abandon global des modifications'],
  [
    new RegExp(
      START +
        String.raw`(sudo\s+)?rm\b(?=[^;&|]*\s-(?:-recursive\b|[a-zA-Z]*[rR]))(?=[^;&|]*\s-(?:-force\b|[a-zA-Z]*f))`,
    ),
    'rm -rf',
  ],
  [/\bRemove-Item\b(?=[^;|]*-Recurse)(?=[^;|]*-Force)/i, 'Remove-Item -Recurse -Force'],
  [/\b(rd|rmdir)\s+\/s\b/i, 'rmdir /s'],
  [
    new RegExp(START + String.raw`(ssh|scp|sftp|nc|ncat|netcat|telnet|ftp)\b`),
    'connexion réseau sortante (ssh/scp/nc)',
  ],
];
const CONFIG = /(^|[\s'"=/\\])(\.github|\.claude|\.devcontainer|\.githooks)[\\/]|\.mcp\.json\b/;
const WRITE =
  /(\bsed\s+-i|>>?|\btee\b|\bmv\b|\bcp\b|\brm\b|\bchmod\b|Set-Content|Add-Content|Out-File|New-Item|Remove-Item|Move-Item|Copy-Item|\bgit\s+(checkout|restore|rm|mv)\b)/i;

const block = (why) => {
  process.stderr.write(`Bloqué par guard-bash : ${why}\n`);
  process.exit(2);
};

for (const [re, why] of BLOCK) if (re.test(cmd)) block(why);
if (/(psql|\bsql\b)/i.test(cmd) && /\b(DROP\s+(DATABASE|SCHEMA|TABLE)|TRUNCATE\b)/i.test(cmd)) {
  block('SQL destructif interdit, passer par une migration revue.');
}

// curl / wget / Invoke-WebRequest : uniquement vers la liste blanche partagée avec le pare-feu.
if (new RegExp(START + String.raw`(curl|wget|iwr|irm|Invoke-WebRequest|Invoke-RestMethod)\b`, 'i').test(cmd)) {
  let allowed = ['localhost', '127.0.0.1', 'github.com', 'api.github.com'];
  try {
    allowed = allowed.concat(
      fs
        .readFileSync(path.join(root, '.devcontainer', 'allowed-domains.txt'), 'utf8')
        .split('\n')
        .map((l) => l.replace(/#.*/, '').trim().toLowerCase())
        .filter(Boolean),
    );
  } catch {} // fichier absent : localhost et GitHub seulement
  const hosts = [...cmd.matchAll(/https?:\/\/([^/\s:'"]+)/gi)].map((m) => m[1].toLowerCase());
  const refused = hosts.filter((h) => !allowed.includes(h));
  if (!hosts.length || refused.length) {
    block(
      `Requête HTTP vers un domaine hors liste blanche (${refused.join(', ') || 'URL absente'}). Ajouter le domaine à .devcontainer/allowed-domains.txt (validation humaine) ou utiliser WebFetch.`,
    );
  }
}

const reasons = ASK.filter(([re]) => re.test(cmd)).map(([, why]) => why);
if (CONFIG.test(cmd) && WRITE.test(cmd))
  reasons.push('modification de la configuration de sécurité (.github, .claude, .mcp.json, .devcontainer, .githooks)');

if (reasons.length) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'ask',
        permissionDecisionReason: `Validation humaine requise : ${reasons.join(' ; ')}.`,
      },
    }),
  );
}
process.exit(0);
