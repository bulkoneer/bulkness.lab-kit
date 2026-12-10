import Ajv from 'ajv';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const ajv = new Ajv({ allErrors: true, strict: false });
const checks = [
  ['lab.json', 'schemas/lab.schema.json', 'json'],
  ['policy.yaml', 'schemas/policy.schema.json', 'yaml'],
  ['projects.yaml', 'schemas/projects.schema.json', 'yaml'],
];
const results = [];

for (const [file, schemaFile, format] of checks) {
  try {
    const source = readFileSync(path.join(root, file), 'utf8');
    const value = format === 'json' ? JSON.parse(source) : YAML.parse(source);
    const schema = JSON.parse(readFileSync(path.join(root, '.lab-kit', schemaFile), 'utf8'));
    const valid = ajv.validate(schema, value);
    results.push({ requirement: file, status: valid ? 'passed' : 'unmet', errors: valid ? [] : ajv.errors });
  } catch (error) {
    results.push({ requirement: file, status: 'unmet', errors: [{ message: error.message }] });
  }
}

const localLabFile = path.join(root, '.lab-kit', 'local', 'lab.json');
try {
  const localLab = JSON.parse(readFileSync(localLabFile, 'utf8'));
  const schema = JSON.parse(readFileSync(path.join(root, '.lab-kit', 'schemas', 'local-lab.schema.json'), 'utf8'));
  const valid = ajv.validate(schema, localLab);
  results.push({ requirement: 'local laboratory identity', status: valid ? 'passed' : 'unmet', errors: valid ? [] : ajv.errors });
} catch (error) {
  const missing = error.code === 'ENOENT';
  results.push({
    requirement: 'local laboratory identity',
    status: missing ? 'unverified' : 'unmet',
    errors: [{ message: missing ? 'No local UUID has been initialized; run the reviewed bootstrap apply step.' : error.message }],
  });
}

const failed = results.some((result) => result.status === 'unmet');
const unverified = results.some((result) => result.status === 'unverified');
const status = failed ? 'unmet' : unverified ? 'unverified' : 'passed';
console.log(JSON.stringify({ check: 'lab-kit-config', status, results }, null, 2));
process.exitCode = failed ? 1 : unverified ? 2 : 0;
