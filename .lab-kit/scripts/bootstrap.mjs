import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const apply = process.argv.includes('--apply');
const labFile = path.join(root, '.lab-kit', 'local', 'lab.json');
const lab = existsSync(labFile) ? JSON.parse(readFileSync(labFile, 'utf8')) : null;
const policy = readFileSync(path.join(root, 'policy.yaml'), 'utf8');
const [major, minor, patch] = process.versions.node.split('.').map(Number);
const nodeOk = major > 22 || (major === 22 && (minor > 19 || (minor === 19 && patch >= 0)));
const runVersion = (command) => process.platform === 'win32'
  ? spawnSync(process.env.ComSpec || 'cmd.exe', ['/d', '/s', '/c', `${command} --version`], { encoding: 'utf8' })
  : spawnSync(command, ['--version'], { encoding: 'utf8' });
const git = runVersion('git');
const npm = runVersion('npm');
function dependencyState() {
  try {
    const packageJson = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));
    const lock = JSON.parse(readFileSync(path.join(root, 'package-lock.json'), 'utf8'));
    const direct = {
      ...packageJson.dependencies,
      ...packageJson.devDependencies,
      ...packageJson.optionalDependencies,
    };
    const lockRoot = lock.packages?.[''] ?? {};
    const lockDirect = {
      ...lockRoot.dependencies,
      ...lockRoot.devDependencies,
      ...lockRoot.optionalDependencies,
    };
    const nodeModules = path.resolve(root, 'node_modules');
    const missing = new Set();

    for (const [name, declared] of Object.entries(direct)) {
      if (lockDirect[name] !== declared || !lock.packages?.[`node_modules/${name}`]?.version) missing.add(name);
    }

    for (const [relative, lockedPackage] of Object.entries(lock.packages ?? {})) {
      if (!relative.startsWith('node_modules/') || lockedPackage.optional === true || typeof lockedPackage.version !== 'string') {
        continue;
      }
      const packageFile = path.resolve(root, relative, 'package.json');
      if (!packageFile.startsWith(`${nodeModules}${path.sep}`) || !existsSync(packageFile)) {
        missing.add(relative);
        continue;
      }
      try {
        const installed = JSON.parse(readFileSync(packageFile, 'utf8'));
        if (installed.version !== lockedPackage.version) missing.add(relative);
      } catch {
        missing.add(relative);
      }
    }
    return { ready: missing.size === 0, missing: [...missing].sort() };
  } catch {
    return { ready: false, missing: ['package manifest or lockfile'] };
  }
}
const dependencies = dependencyState();
const runtimeBlocked = !nodeOk || git.status !== 0 || npm.status !== 0;
const applyBlocked = apply && (runtimeBlocked || !dependencies.ready);
const findings = [
  { requirement: 'Node.js >=22.19.0', status: nodeOk ? 'passed' : 'unmet', observed: process.version },
  { requirement: 'Git available', status: git.status === 0 ? 'passed' : 'blocked-by-environment', observed: git.status === 0 ? git.stdout.trim() : 'not found' },
  { requirement: 'npm available', status: npm.status === 0 ? 'passed' : 'blocked-by-environment', observed: npm.status === 0 ? npm.stdout.trim() : 'not found' },
  {
    requirement: 'Required lockfile packages match package-lock.json',
    status: dependencies.ready ? 'passed' : apply ? 'blocked-by-environment' : 'unverified',
    observed: dependencies.ready
      ? 'Every non-optional lockfile package is installed at the locked version.'
      : dependencies.missing.length ? `Missing or mismatched: ${dependencies.missing.join(', ')}` : 'not verified',
  },
  { requirement: 'Organization policy', status: 'unverified', observed: 'Human and organizational review is required; this script does not enforce policy.' },
];

if (applyBlocked) {
  findings.push(typeof lab?.id === 'string'
    ? { requirement: 'Stable local lab UUID', status: 'passed', observed: lab.id, changed: null }
    : { requirement: 'Stable local lab UUID', status: 'blocked-by-environment', observed: 'UUID was not created because runtime tools or lockfile dependencies are unavailable.' });
} else if (apply && lab === null) {
  mkdirSync(path.dirname(labFile), { recursive: true });
  const created = { schemaVersion: 1, id: randomUUID() };
  writeFileSync(labFile, `${JSON.stringify(created, null, 2)}\n`, { flag: 'wx' });
  findings.push({ requirement: 'Stable local lab UUID', status: 'passed', observed: created.id, changed: '.lab-kit/local/lab.json' });
} else if (typeof lab?.id === 'string') {
  findings.push({ requirement: 'Stable local lab UUID', status: 'passed', observed: lab.id, changed: null });
} else {
  findings.push({ requirement: 'Stable local lab UUID', status: 'unmet', observed: 'No local identity exists; run with --apply after reviewing the deployment plan.' });
}

const nextActions = [
    !nodeOk ? 'Provide an organization-approved Node.js >=22.19.0 runtime.' : null,
    git.status !== 0 ? 'Provide an organization-approved Git installation.' : null,
    npm.status !== 0 ? 'Provide an organization-approved npm installation or Node.js bundle.' : null,
    apply && !dependencies.ready ? 'Install the exact lockfile dependencies with npm ci from policy-approved sources, then retry bootstrap.' : null,
    !apply && !dependencies.ready ? 'Review approved dependency sources, then install the exact lockfile dependencies with npm ci before applying bootstrap.' : null,
    'Confirm the planned dependency sources and organization permissions are approved; this script does not enforce policy.',
  ].filter(Boolean);
const result = {
  command: apply ? 'bootstrap-apply' : 'bootstrap-plan',
  status: runtimeBlocked || applyBlocked ? 'BLOCKED' : apply ? 'APPLIED' : 'PLAN',
  policyPresent: Boolean(policy.trim()),
  findings,
  nextActions,
};
console.log(JSON.stringify(result, null, 2));
if (runtimeBlocked || applyBlocked || findings.some((item) => item.status === 'unmet' || item.status === 'blocked-by-environment')) process.exitCode = 1;
