import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, lstatSync, mkdtempSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const template = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

function fixture() {
  const parent = mkdtempSync(path.join(os.tmpdir(), 'lab-kit-core-'));
  const lab = path.join(parent, 'lab');
  cpSync(template, lab, {
    recursive: true,
    filter: (source) => {
      const relative = path.relative(template, source).split(path.sep).join('/');
      const parts = relative.split('/');
      const stat = lstatSync(source);
      if (stat.isSymbolicLink()) return false;
      if (['node_modules', '.git', '.repo-lint-cache', '.pi', '.codex'].some((name) => parts.includes(name))) {
        return false;
      }
      if (parts.includes('reports') || parts.includes('private') || parts.includes('large')) return false;
      if (['knowledge', 'research', 'results'].includes(parts[0]) && stat.isFile() && path.basename(source) !== 'README.md') {
        return false;
      }
      if (relative.startsWith('.lab-kit/local/') && relative !== '.lab-kit/local/README.md') return false;
      if (relative.startsWith('.lab-kit/experimental/') && relative !== '.lab-kit/experimental/README.md') return false;
      if (relative.startsWith('.scratch/') && relative !== '.scratch/README.md') return false;
      if (relative === '.lab-kit/tmp' || relative.startsWith('.lab-kit/tmp/')) return false;
      return true;
    },
  });
  const dependencies = new Set();
  const dependencyRoot = process.env.LABKIT_TEST_DEPENDENCY_ROOT
    ? path.resolve(process.env.LABKIT_TEST_DEPENDENCY_ROOT)
    : path.join(template, 'node_modules');
  const visit = (name) => {
    if (dependencies.has(name)) return;
    dependencies.add(name);
    const packagePath = path.join(dependencyRoot, name);
    const pkg = JSON.parse(readFileSync(path.join(packagePath, 'package.json'), 'utf8'));
    for (const dep of Object.keys(pkg.dependencies ?? {})) visit(dep);
  };
  visit('ajv');
  visit('yaml');
  mkdirSync(path.join(lab, 'node_modules'), { recursive: true });
  for (const name of dependencies) {
    cpSync(path.join(dependencyRoot, name), path.join(lab, 'node_modules', name), { recursive: true });
  }
  const lock = JSON.parse(readFileSync(path.join(lab, 'package-lock.json'), 'utf8'));
  for (const [relative, lockedPackage] of Object.entries(lock.packages ?? {})) {
    if (!relative.startsWith('node_modules/') || lockedPackage.optional === true || typeof lockedPackage.version !== 'string') continue;
    const packageDirectory = path.join(lab, relative);
    const packageFile = path.join(packageDirectory, 'package.json');
    if (existsSync(packageFile)) continue;
    assert.equal(typeof lockedPackage.version, 'string', `fixture lockfile entry for ${relative}`);
    mkdirSync(packageDirectory, { recursive: true });
    writeFileSync(packageFile, `${JSON.stringify({ name: relative, version: lockedPackage.version })}\n`);
  }
  return { parent, lab };
}

function run(lab, script, args = [], env = process.env) {
  return spawnSync(process.execPath, [path.join(lab, script), ...args], { cwd: lab, encoding: 'utf8', env });
}

test('bootstrap plans without writes, then initializes an idempotent local UUID', (t) => {
  const { parent, lab } = fixture();
  t.after(() => rmSync(parent, { recursive: true, force: true }));
  const plan = run(lab, '.lab-kit/scripts/bootstrap.mjs');
  assert.equal(plan.status, 1, plan.stdout + plan.stderr);
  assert.equal(JSON.parse(plan.stdout).status, 'PLAN');
  assert.equal(existsSync(path.join(lab, '.lab-kit/local/lab.json')), false);

  const applied = run(lab, '.lab-kit/scripts/bootstrap.mjs', ['--apply']);
  assert.equal(applied.status, 0, applied.stdout + applied.stderr);
  assert.equal(JSON.parse(applied.stdout).status, 'APPLIED');
  const first = JSON.parse(readFileSync(path.join(lab, '.lab-kit/local/lab.json'), 'utf8')).id;
  assert.match(first, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);

  const localPolicy = path.join(lab, '.lab-kit/local/policy-extension.yaml');
  const localKnowledge = path.join(lab, 'knowledge/notes/local-note.md');
  const experiment = path.join(lab, '.lab-kit/experimental/local-candidate.md');
  writeFileSync(localPolicy, 'network: deny\n');
  writeFileSync(localKnowledge, 'Synthetic local knowledge; preserve on bootstrap.\n');
  writeFileSync(experiment, 'Synthetic experiment; preserve on bootstrap.\n');
  const policyBefore = readFileSync(path.join(lab, 'policy.yaml'), 'utf8');

  const repeated = run(lab, '.lab-kit/scripts/bootstrap.mjs', ['--apply']);
  assert.equal(repeated.status, 0, repeated.stdout + repeated.stderr);
  assert.equal(JSON.parse(readFileSync(path.join(lab, '.lab-kit/local/lab.json'), 'utf8')).id, first);
  assert.equal(readFileSync(localPolicy, 'utf8'), 'network: deny\n');
  assert.equal(readFileSync(localKnowledge, 'utf8'), 'Synthetic local knowledge; preserve on bootstrap.\n');
  assert.equal(readFileSync(experiment, 'utf8'), 'Synthetic experiment; preserve on bootstrap.\n');
  assert.equal(readFileSync(path.join(lab, 'policy.yaml'), 'utf8'), policyBefore);
  assert.equal(run(lab, '.lab-kit/scripts/config-check.mjs').status, 0);
});

test('bootstrap reports BLOCKED and writes no identity when npm or Git is unavailable', (t) => {
  const { parent, lab } = fixture();
  t.after(() => rmSync(parent, { recursive: true, force: true }));
  const emptyPath = path.join(parent, 'empty-tools');
  mkdirSync(emptyPath);
  const env = { ...process.env, PATH: emptyPath };

  const plan = run(lab, '.lab-kit/scripts/bootstrap.mjs', [], env);
  assert.equal(plan.status, 1, plan.stdout + plan.stderr);
  assert.equal(JSON.parse(plan.stdout).status, 'BLOCKED');
  assert.equal(JSON.parse(plan.stdout).nextActions.length > 0, true);
  assert.equal(existsSync(path.join(lab, '.lab-kit/local/lab.json')), false);

  const apply = run(lab, '.lab-kit/scripts/bootstrap.mjs', ['--apply'], env);
  assert.equal(apply.status, 1, apply.stdout + apply.stderr);
  assert.equal(JSON.parse(apply.stdout).status, 'BLOCKED');
  assert.equal(existsSync(path.join(lab, '.lab-kit/local/lab.json')), false);
});

test('bootstrap does not create a UUID until direct locked dependencies are installed', (t) => {
  const { parent, lab } = fixture();
  t.after(() => rmSync(parent, { recursive: true, force: true }));
  rmSync(path.join(lab, 'node_modules/bulkness'), { recursive: true, force: true });

  const apply = run(lab, '.lab-kit/scripts/bootstrap.mjs', ['--apply']);
  assert.equal(apply.status, 1, apply.stdout + apply.stderr);
  const result = JSON.parse(apply.stdout);
  assert.equal(result.status, 'BLOCKED');
  assert.match(result.findings.find((item) => item.requirement === 'Required lockfile packages match package-lock.json').observed, /bulkness/);
  assert.equal(result.nextActions.some((item) => item.includes('npm ci')), true);
  assert.equal(existsSync(path.join(lab, '.lab-kit/local/lab.json')), false);
});

test('configuration check distinguishes an uninitialized identity and rejects absolute project paths', (t) => {
  const { parent, lab } = fixture();
  t.after(() => rmSync(parent, { recursive: true, force: true }));
  const before = run(lab, '.lab-kit/scripts/config-check.mjs');
  assert.equal(before.status, 2);
  assert.equal(JSON.parse(before.stdout).status, 'unverified');

  writeFileSync(path.join(lab, 'projects.yaml'), 'version: 1\nprojects:\n  - id: invalid\n    path: /private/project\n    mode: observe\n    purpose: test\n');
  const invalid = run(lab, '.lab-kit/scripts/config-check.mjs');
  assert.equal(invalid.status, 1);
  assert.equal(JSON.parse(invalid.stdout).status, 'unmet');
});

test('structure check reports missing local tooling as blocked', (t) => {
  const { parent, lab } = fixture();
  t.after(() => rmSync(parent, { recursive: true, force: true }));
  const result = run(lab, '.lab-kit/scripts/structure-check.mjs');
  assert.equal(result.status, 2);
  assert.equal(JSON.parse(result.stdout).status, 'blocked');
});

test('candidate export requires explicit rights review and excludes local identity', (t) => {
  const { parent, lab } = fixture();
  t.after(() => rmSync(parent, { recursive: true, force: true }));
  mkdirSync(path.join(lab, '.lab-kit/experimental/example'), { recursive: true });
  writeFileSync(path.join(lab, '.lab-kit/experimental/example/standard.md'), '# Reviewed standard\n');
  execFileSync(process.execPath, [path.join(lab, '.lab-kit/scripts/bootstrap.mjs'), '--apply'], { cwd: lab });
  const identity = JSON.parse(readFileSync(path.join(lab, '.lab-kit/local/lab.json'), 'utf8')).id;
  const manifestPath = path.join(lab, '.lab-kit/local/candidate-example.yaml');
  writeFileSync(manifestPath, [
    'schemaVersion: 1',
    'product: bhs-spec',
    'fromVersion: 0.1.0',
    'targetVersion: 0.2.0',
    'rightsReview:',
    '  status: approved',
    '  date: 2099-01-01',
    '  basis: Synthetic rights approval for the test fixture.',
    'files:',
    '  - source: .lab-kit/experimental/example/standard.md',
    '    target: standards/example.md',
  ].join('\n'));
  const output = path.join(parent, 'candidate-bundle');
  const packed = run(lab, '.lab-kit/scripts/candidate-pack.mjs', ['--manifest', '.lab-kit/local/candidate-example.yaml', '--out', output]);
  assert.equal(packed.status, 0, packed.stdout + packed.stderr);
  const bundle = JSON.parse(readFileSync(path.join(output, 'candidate-manifest.json'), 'utf8'));
  assert.equal(bundle.files.length, 1);
  assert.equal(JSON.stringify(bundle).includes(identity), false);
  assert.equal(readFileSync(path.join(output, 'standards/example.md'), 'utf8'), '# Reviewed standard\n');

  writeFileSync(manifestPath, readFileSync(manifestPath, 'utf8').replace('status: approved', 'status: pending'));
  const denied = run(lab, '.lab-kit/scripts/candidate-pack.mjs', ['--manifest', '.lab-kit/local/candidate-example.yaml', '--out', path.join(parent, 'denied')]);
  assert.notEqual(denied.status, 0);

  writeFileSync(manifestPath, readFileSync(manifestPath, 'utf8').replace('status: pending', 'status: approved'));
  const policyPath = path.join(lab, 'policy.yaml');
  writeFileSync(policyPath, readFileSync(policyPath, 'utf8').replace('export: human-approval', 'export: deny'));
  const policyBlocked = run(lab, '.lab-kit/scripts/candidate-pack.mjs', ['--manifest', '.lab-kit/local/candidate-example.yaml', '--out', path.join(parent, 'policy-blocked')]);
  assert.notEqual(policyBlocked.status, 0);
  assert.match(policyBlocked.stderr, /blocked by local policy/);
});

test('candidate export rejects symlinked manifest, source and output paths', (t) => {
  const { parent, lab } = fixture();
  t.after(() => rmSync(parent, { recursive: true, force: true }));
  const external = path.join(parent, 'synthetic-external');
  mkdirSync(external);
  writeFileSync(path.join(external, 'marker.md'), 'SYNTHETIC-OUT-OF-TREE-MARKER\n');

  const sourceLink = path.join(lab, 'source-link');
  symlinkSync(external, sourceLink, 'dir');
  const manifestPath = path.join(lab, '.lab-kit/local/candidate-symlink.yaml');
  writeFileSync(manifestPath, [
    'schemaVersion: 1',
    'product: bhs-spec',
    'fromVersion: 0.1.0',
    'targetVersion: 0.2.0',
    'rightsReview:',
    '  status: approved',
    '  date: 2099-01-01',
    '  basis: Synthetic rights approval for the test fixture.',
    'files:',
    '  - source: source-link/marker.md',
    '    target: standards/marker.md',
  ].join('\n'));

  const sourceEscape = run(lab, '.lab-kit/scripts/candidate-pack.mjs', [
    '--manifest', '.lab-kit/local/candidate-symlink.yaml',
    '--out', path.join(parent, 'source-escape-candidate'),
  ]);
  assert.notEqual(sourceEscape.status, 0);
  assert.match(sourceEscape.stderr, /symbolic link/i);
  assert.equal(existsSync(path.join(parent, 'source-escape-candidate')), false);

  const manifestLink = path.join(lab, 'manifest-link');
  symlinkSync(external, manifestLink, 'dir');
  const manifestEscape = run(lab, '.lab-kit/scripts/candidate-pack.mjs', [
    '--manifest', 'manifest-link/candidate-symlink.yaml',
    '--out', path.join(parent, 'manifest-escape-candidate'),
  ]);
  assert.notEqual(manifestEscape.status, 0);
  assert.match(manifestEscape.stderr, /symbolic link/i);
  assert.equal(existsSync(path.join(parent, 'manifest-escape-candidate')), false);

  const outputLink = path.join(parent, 'output-link');
  symlinkSync(external, outputLink, 'dir');
  const outputEscape = run(lab, '.lab-kit/scripts/candidate-pack.mjs', [
    '--manifest', '.lab-kit/local/candidate-symlink.yaml',
    '--out', path.join(outputLink, 'candidate'),
  ]);
  assert.notEqual(outputEscape.status, 0);
  assert.match(outputEscape.stderr, /symbolic link/i);
  assert.equal(existsSync(path.join(external, 'candidate')), false);
  assert.equal(readFileSync(path.join(external, 'marker.md'), 'utf8'), 'SYNTHETIC-OUT-OF-TREE-MARKER\n');
});
