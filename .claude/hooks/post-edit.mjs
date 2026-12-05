// PostToolUse hook for Edit|Write.
// - Frontend source: formats the file with the project's Prettier.
// - Backend Java: rejects imports of another module's repository (docs/adr/0001-monolito-modular.md).
// Exit 2 sends stderr back to Claude so it fixes the edit; other failures are non-blocking.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { toProjectPath } from './lib/paths.mjs';

const input = JSON.parse(readFileSync(0, 'utf8'));
const { projectDir, relPath } = toProjectPath(input);
if (!relPath) process.exit(0);

if (/^frontend\/src\/.+\.(ts|html|scss)$/.test(relPath)) {
  const prettier = path.join(projectDir, 'frontend/node_modules/prettier/bin/prettier.cjs');
  if (!existsSync(prettier)) process.exit(0); // npm install not run yet
  try {
    execFileSync(process.execPath, [prettier, '--write', relPath.slice('frontend/'.length)], {
      cwd: path.join(projectDir, 'frontend'),
      stdio: ['ignore', 'ignore', 'pipe'],
    });
  } catch (err) {
    process.stderr.write(`Prettier failed on ${relPath}: ${err.stderr ?? err.message}`);
    process.exit(1);
  }
  process.exit(0);
}

const javaModule = relPath.match(/^backend\/src\/(?:main|test)\/java\/com\/anaquelcommerce\/([a-z0-9_]+)\/.+\.java$/);
if (javaModule) {
  const ownModule = javaModule[1];
  const source = readFileSync(path.join(projectDir, relPath), 'utf8');
  const violations = [...source.matchAll(/^\s*import\s+com\.anaquelcommerce\.([a-z0-9_]+)\.[\w.]*Repository\s*;/gm)]
    .filter(([, module]) => module !== ownModule && module !== 'shared')
    .map(([line]) => line.trim());

  if (violations.length > 0) {
    process.stderr.write(
      `${relPath} (module "${ownModule}") imports another module's repository:\n` +
        violations.map((v) => `  ${v}`).join('\n') +
        '\nA module must not use another module\'s repository; call that module\'s service instead ' +
        '(docs/adr/0001-monolito-modular.md).\n',
    );
    process.exit(2);
  }
}
