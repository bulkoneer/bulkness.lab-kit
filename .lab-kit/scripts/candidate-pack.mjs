import { createHash } from 'node:crypto';
import { existsSync, lstatSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2);
const getArg = (name) => {
  const index = args.indexOf(name);
  return index < 0 ? undefined : args[index + 1];
};
const manifestArg = getArg('--manifest');
const outputArg = getArg('--out');
if (!manifestArg || !outputArg) {
  console.error('Usage: npm run candidate:prepare -- --manifest PATH --out PATH');
  process.exit(2);
}

const safeRelative = (value) => typeof value === 'string'
  && value.length > 0
  && !value.includes('\\')
  && !path.isAbsolute(value)
  && !/^(?:[/\\]|[A-Za-z]:)/.test(value)
  && !value.split('/').some((part) => part === '' || part === '.' || part === '..')
  && !value.includes(':');
const forbiddenTarget = (value) => /^(?:\.git|\.lab-kit|node_modules|policy\.yaml|projects\.yaml|lab\.json|package(?:-lock)?\.json|backlog|reports|results|research)(?:\/|$)/i.test(value);
const forbiddenSource = (value) => /^(?:\.git|\.lab-kit\/local(?:\/|$)|policy\.yaml|projects\.yaml|lab\.json|backlog|reports)(?:\/|$)/i.test(value);
const secretPatterns = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /\bAKIA[0-9A-Z]{16}\b/,
  /\bgh[pousr]_[A-Za-z0-9]{16,}\b/,
  /\bnpm_[A-Za-z0-9]{20,}\b/,
  /\b(?:token|secret|password|api[_-]?key)\b.{0,24}[:=]\s*["']?[A-Za-z0-9_+/=.:-]{12,}/i,
  /(?:\/home\/[^/\s]+|[A-Za-z]:\\Users\\[^\\\s]+)/,
];

function assertNoSymlinkComponents(base, target, label) {
  const resolvedBase = path.resolve(base);
  const resolvedTarget = path.resolve(target);
  const relative = path.relative(resolvedBase, resolvedTarget);
  if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
    throw new Error(`${label} escapes its allowed tree.`);
  }
  let current = resolvedBase;
  const parts = relative.split(path.sep).filter(Boolean);
  for (const [index, part] of parts.entries()) {
    current = path.join(current, part);
    let stat;
    try {
      stat = lstatSync(current);
    } catch (error) {
      if (error?.code === 'ENOENT') break;
      throw error;
    }
    if (stat.isSymbolicLink()) throw new Error(`${label} contains a symbolic link.`);
    if (index < parts.length - 1 && !stat.isDirectory()) {
      throw new Error(`${label} has a non-directory parent.`);
    }
  }
}

const policy = YAML.parse(readFileSync(path.join(root, 'policy.yaml'), 'utf8'));
const manifestPath = path.resolve(root, manifestArg);
if (!manifestPath.startsWith(`${root}${path.sep}`)) throw new Error('Manifest must be inside this laboratory repository.');
assertNoSymlinkComponents(root, manifestPath, 'Candidate manifest path');
if (!lstatSync(manifestPath).isFile()) throw new Error('Candidate manifest must be a regular file.');
const manifest = YAML.parse(readFileSync(manifestPath, 'utf8'));
if (policy.knowledge.export === 'deny') throw new Error('Knowledge export is blocked by local policy.');
if (manifest?.rightsReview?.status !== 'approved'
  || typeof manifest.rightsReview.date !== 'string'
  || typeof manifest.rightsReview.basis !== 'string'
  || manifest.rightsReview.basis.trim() === '') {
  throw new Error('An explicit rights-holder review with date and basis is required.');
}
if (!/^[a-z0-9][a-z0-9-]{0,62}$/.test(manifest.product ?? '')
  || !/^\d+\.\d+\.\d+$/.test(manifest.fromVersion ?? '')
  || !/^\d+\.\d+\.\d+$/.test(manifest.targetVersion ?? '')
  || !Array.isArray(manifest.files)
  || manifest.files.length === 0) {
  throw new Error('Manifest must declare a product, exact versions and a non-empty explicit file list.');
}

const output = path.resolve(outputArg);
if (output === root || output.startsWith(`${root}${path.sep}`)) throw new Error('Candidate output must be outside the laboratory repository.');
const outputFilesystemRoot = path.parse(output).root;
assertNoSymlinkComponents(outputFilesystemRoot, output, 'Candidate output path');
if (existsSync(output)) throw new Error('Candidate output already exists; choose a new empty destination.');

const entries = [];
const seenTargets = new Set();
for (const item of manifest.files) {
  const sourceName = item?.source?.replaceAll('\\', '/');
  const targetName = item?.target?.replaceAll('\\', '/');
  if (!safeRelative(item?.source) || !safeRelative(item?.target) || forbiddenSource(sourceName) || forbiddenTarget(targetName)) {
    throw new Error('Each source and target must be a safe relative path; private laboratory state cannot be a target.');
  }
  if (seenTargets.has(targetName)) throw new Error(`Duplicate candidate target: ${targetName}`);
  seenTargets.add(targetName);
  const source = path.resolve(root, item.source);
  if (!source.startsWith(`${root}${path.sep}`) || !existsSync(source) || !lstatSync(source).isFile()) {
    throw new Error(`Candidate source is missing or is not a regular file: ${item.source}`);
  }
  assertNoSymlinkComponents(root, source, 'Candidate source path');
  const content = readFileSync(source);
  if (content.includes(0)) throw new Error(`Binary candidate files require a separate reviewed process: ${item.target}`);
  const text = content.toString('utf8');
  const matched = secretPatterns.find((pattern) => pattern.test(text));
  const identityPath = path.join(root, '.lab-kit', 'local', 'lab.json');
  const localIdentity = existsSync(identityPath) ? JSON.parse(readFileSync(identityPath, 'utf8')).id : null;
  if (matched || (typeof localIdentity === 'string' && text.includes(localIdentity))) {
    throw new Error(`Candidate file matched a sensitive-data heuristic: ${targetName}`);
  }
  entries.push({ source, target: targetName, content, sha256: createHash('sha256').update(content).digest('hex') });
}

entries.sort((a, b) => a.target.localeCompare(b.target));
mkdirSync(path.dirname(output), { recursive: true });
assertNoSymlinkComponents(outputFilesystemRoot, path.dirname(output), 'Candidate output parent');
mkdirSync(output);
assertNoSymlinkComponents(outputFilesystemRoot, output, 'Candidate output path');
try {
  for (const entry of entries) {
    const destination = path.join(output, entry.target);
    mkdirSync(path.dirname(destination), { recursive: true });
    writeFileSync(destination, entry.content, { flag: 'wx' });
  }
  const bundle = {
    schemaVersion: 1,
    product: manifest.product,
    fromVersion: manifest.fromVersion,
    targetVersion: manifest.targetVersion,
    rightsReview: { status: 'approved', date: manifest.rightsReview.date },
    files: entries.map(({ target, sha256 }) => ({ target, sha256 })),
    note: 'Review this isolated candidate and its provenance before opening an MR or PR. This bundle is not published automatically.',
  };
  writeFileSync(path.join(output, 'candidate-manifest.json'), `${JSON.stringify(bundle, null, 2)}\n`, { flag: 'wx' });
} catch (error) {
  console.error(`Candidate staging stopped; inspect and remove the incomplete output directory: ${path.basename(output)}`);
  throw error;
}

console.log(JSON.stringify({ status: 'prepared-for-review', bundle: path.basename(output), files: entries.length, rightsReview: 'declared', published: false }, null, 2));
