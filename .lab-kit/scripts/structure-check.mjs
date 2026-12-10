import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const bin = path.join(root, 'node_modules', '.bin');
const bun = path.join(bin, process.platform === 'win32' ? 'bun.exe' : 'bun');
const repoLint = path.join(root, 'node_modules', '@rikalabs', 'repo-lint', 'dist', 'index.js');

if (!existsSync(bun) || !existsSync(repoLint)) {
  const missing = [!existsSync(bun) && 'Bun', !existsSync(repoLint) && '@rikalabs/repo-lint'].filter(Boolean);
  console.log(JSON.stringify({ check: 'repository-structure', status: 'blocked', missing, reason: 'Install the exact dependencies from an approved source, then retry.' }, null, 2));
  process.exit(2);
}

const result = spawnSync(bun, [repoLint, 'check', '--no-cache', '--json'], { cwd: root, encoding: 'utf8' });
process.stdout.write(result.stdout || '');
if (result.stderr) process.stderr.write(result.stderr);
if (result.status !== 0) process.exitCode = result.status ?? 1;
