#!/usr/bin/env node
// Feature lock checker. Locked code is either whole files or marked blocks:
//   JS:  // @lock:name ... // @endlock:name      CSS: /* @lock:name */ ... /* @endlock:name */
// governance/locks.json stores a SHA-256 of each lock. Any change to locked content fails the check.
//
//   node scripts/check-locks.mjs                  verify (runs before every build and commit)
//   node scripts/check-locks.mjs --list           list locks
//   node scripts/check-locks.mjs --update <name>  OWNER ONLY: re-approve a lock after an intentional change
//   node scripts/check-locks.mjs --add <name> (--block <file> | --files a,b) --desc "..."   OWNER ONLY
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const flag = name => { const i = args.indexOf(name); return i < 0 ? undefined : args[i + 1]; };
const root = resolve(flag('--root') ?? join(dirname(fileURLToPath(import.meta.url)), '..'));
const manifestPath = join(root, 'governance', 'locks.json');
const SCANNED = ['app.js', 'style.css', 'scene.js', 'index.html'];

const read = file => {
  const path = join(root, file);
  if (!existsSync(path)) throw new Error(`missing file ${file}`);
  return readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
};
const sha = text => createHash('sha256').update(text).digest('hex');
const marker = (line, kind, name) => new RegExp(`@${kind}:${name}(?![\\w-])`).test(line);

function blockText(file, name) {
  const lines = read(file).split('\n');
  const starts = lines.flatMap((l, i) => marker(l, 'lock', name) ? [i] : []);
  const ends = lines.flatMap((l, i) => marker(l, 'endlock', name) ? [i] : []);
  if (starts.length !== 1 || ends.length !== 1) throw new Error(`markers for "${name}" removed or duplicated in ${file}`);
  if (starts[0] >= ends[0]) throw new Error(`markers for "${name}" are out of order in ${file}`);
  return lines.slice(starts[0] + 1, ends[0]).join('\n');
}

function hashLock(lock) {
  if (lock.type === 'block') return sha(blockText(lock.file, lock.name));
  return sha(lock.files.map(file => `## ${file}\n${read(file)}\n`).join(''));
}

const load = () => JSON.parse(readFileSync(manifestPath, 'utf8'));
const save = manifest => writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');

if (args.includes('--add')) {
  const name = flag('--add');
  const desc = flag('--desc') ?? '';
  const manifest = existsSync(manifestPath) ? load() : { locks: [] };
  if (!name || manifest.locks.some(l => l.name === name)) { console.error(`Lock "${name}" is missing or already exists.`); process.exit(2); }
  const lock = flag('--block')
    ? { name, type: 'block', file: flag('--block'), description: desc }
    : { name, type: 'file', files: (flag('--files') ?? '').split(',').filter(Boolean), description: desc };
  lock.sha256 = hashLock(lock);
  manifest.locks.push(lock);
  save(manifest);
  console.log(`Locked "${name}" (${lock.sha256.slice(0, 12)}).`);
  process.exit(0);
}

const manifest = load();

if (args.includes('--update')) {
  const lock = manifest.locks.find(l => l.name === flag('--update'));
  if (!lock) { console.error('Unknown lock.'); process.exit(2); }
  lock.sha256 = hashLock(lock);
  save(manifest);
  console.log(`Re-approved "${lock.name}" (${lock.sha256.slice(0, 12)}).`);
  process.exit(0);
}

if (args.includes('--list')) {
  for (const l of manifest.locks) console.log(`${l.name.padEnd(18)} ${l.type === 'block' ? l.file + ' (block)' : l.files.join(', ')}\n  ${l.description}`);
  process.exit(0);
}

let failed = 0;
for (const lock of manifest.locks) {
  let problem = '';
  try { if (hashLock(lock) !== lock.sha256) problem = 'content changed'; }
  catch (error) { problem = error.message; }
  if (problem) { failed++; console.error(`LOCKED  ${lock.name}: ${problem}`); }
  else console.log(`ok      ${lock.name}`);
}

const known = new Set(manifest.locks.map(l => l.name));
for (const file of SCANNED) {
  if (!existsSync(join(root, file))) continue;
  for (const [, name] of read(file).matchAll(/@lock:([\w-]+)/g)) {
    if (!known.has(name)) console.warn(`warning: marker "${name}" in ${file} is not registered in governance/locks.json`);
  }
}

if (failed) {
  console.error(`\n${failed} locked feature(s) were modified. Locked features are finished and must not be changed.`);
  console.error('Undo the change (git restore <file>) or add new behaviour outside the locked region.');
  console.error('Only the repository owner may unlock: edit deliberately, review, then run --update <name>.');
  process.exit(1);
}
