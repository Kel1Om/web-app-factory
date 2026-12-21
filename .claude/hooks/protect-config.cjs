// PreToolUse (Edit|Write|MultiEdit|NotebookEdit) : toute modification de la configuration de sécurité
// (.github, .claude, .devcontainer, .githooks, .mcp.json) exige une validation humaine explicite.
const fs = require('node:fs');

const input = JSON.parse(fs.readFileSync(0, 'utf8') || '{}');
const file = String((input.tool_input && (input.tool_input.file_path || input.tool_input.notebook_path)) || '').replace(
  /\\/g,
  '/',
);

if (/(^|\/)(\.github|\.claude|\.devcontainer|\.githooks)\/|(^|\/)\.mcp\.json$/.test(file)) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'ask',
        permissionDecisionReason: `Modification de la configuration de sécurité (${file}) : validation humaine requise.`,
      },
    }),
  );
}
process.exit(0);
