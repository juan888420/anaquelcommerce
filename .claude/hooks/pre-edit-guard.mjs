// PreToolUse hook for Edit|Write: enforces the harness's critical file constraints.
// - deny: modifying a Flyway migration already tracked by git (applied migrations are immutable).
// - ask: dependency/infra manifests and the harness's own config, so the author confirms the change.
// Reads the hook payload from stdin; prints a permission decision as JSON, or nothing to defer.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { toProjectPath } from './lib/paths.mjs';

const MIGRATIONS_DIR = 'backend/src/main/resources/db/migration/';

const ASK_PATHS = new Map([
  ['backend/pom.xml', 'Backend dependency change: confirm it belongs to the current phase.'],
  ['frontend/package.json', 'Frontend dependency change: confirm it belongs to the current phase.'],
  ['infra/docker-compose.yml', 'Infrastructure change: confirm it belongs to the current phase.'],
  ['.claude/settings.json', 'Change to the agent harness permissions or hooks.'],
]);

function decide(permissionDecision, permissionDecisionReason) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision, permissionDecisionReason },
    }),
  );
  process.exit(0);
}

function isTracked(projectDir, relPath) {
  try {
    execFileSync('git', ['ls-files', '--error-unmatch', relPath], { cwd: projectDir, stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

const input = JSON.parse(readFileSync(0, 'utf8'));
const { projectDir, relPath } = toProjectPath(input);
if (!relPath) process.exit(0);

if (relPath.startsWith(MIGRATIONS_DIR) && isTracked(projectDir, relPath)) {
  decide('deny', `${relPath} is a committed Flyway migration and must not change. Create a new migration instead.`);
}

if (ASK_PATHS.has(relPath)) decide('ask', ASK_PATHS.get(relPath));
if (relPath.startsWith('.claude/hooks/')) decide('ask', 'Change to the agent harness hooks.');
