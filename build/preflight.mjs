/**
 * Pre-publish preflight: the checks that must hold before a tarball ships.
 *
 * It never builds, so the published artifact is exactly the committed one that
 * passed the test suite.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let failures = 0;

function ok(label, cond, extra = '') {
  if (cond) console.log('ok    ' + label);
  else { failures++; console.log('FAIL  ' + label + (extra ? ' — ' + extra : '')); }
}

const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));

ok('package name is publishable', /^[a-z0-9][a-z0-9._-]*$/.test(pkg.name) && !pkg.name.startsWith('@'), pkg.name);
ok('no private flag', pkg.private !== true);
ok('license declared', !!pkg.license, pkg.license);
ok('repository declared', !!pkg.repository && !!pkg.repository.url);
ok('publishConfig registry is npmjs', pkg.publishConfig && /registry\.npmjs\.org/.test(pkg.publishConfig.registry || ''));
ok('engines.dsh declared', !!pkg.engines && !!pkg.engines.dsh);
ok('dsh.bundle.patch declared', !!(pkg.dsh && pkg.dsh.bundle && pkg.dsh.bundle.patch));
ok('dsh.client declared', !!(pkg.dsh && pkg.dsh.client));

// every packaged file must exist
function globToRegExp(pattern) {
  const escaped = pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*').replace(/\?/g, '[^/]');
  return new RegExp('^' + escaped + '$');
}
function walkFiles(dir, prefix = '') {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix ? prefix + '/' + entry.name : entry.name;
    if (entry.isDirectory()) out.push(...walkFiles(path.join(dir, entry.name), rel));
    else out.push(rel);
  }
  return out;
}
const repoFiles = walkFiles(root).filter((rel) => !rel.startsWith('build/') && !rel.startsWith('node_modules/') && rel !== 'package.json');

for (const entry of pkg.files) {
  if (/[*?]/.test(entry)) {
    const re = globToRegExp(entry);
    const matches = repoFiles.filter((rel) => re.test(rel));
    ok('packaged glob matches files: ' + entry, matches.length > 0, 'no match');
  } else {
    ok('packaged file exists: ' + entry, fs.existsSync(path.join(root, entry)));
  }
}

// exported paths must resolve
for (const [key, value] of Object.entries(pkg.exports)) {
  const pattern = value.replace(/^\.\//, '');
  if (/[*?]/.test(pattern)) {
    const re = globToRegExp(pattern);
    const matches = repoFiles.filter((rel) => re.test(rel));
    ok('export resolves: ' + key, matches.length > 0, value);
  } else {
    ok('export resolves: ' + key, fs.existsSync(path.join(root, pattern)), value);
  }
}

// runtime files must be syntactically valid
const { execFileSync } = await import('node:child_process');
for (const file of ['index.js', 'client.js']) {
  const target = path.join(root, file);
  try {
    execFileSync(process.execPath, ['--check', target], { stdio: 'pipe' });
    ok('syntax valid: ' + file, true);
  } catch (error) {
    ok('syntax valid: ' + file, false, String(error.stderr || error.message).split('\n')[0]);
  }
}

// locale metadata must be complete
for (const locale of ['en', 'zh']) {
  const file = path.join(root, 'locale', locale + '.json');
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  ok('locale ' + locale + ' has meta.title', !!(data.meta && data.meta.title));
  ok('locale ' + locale + ' has meta.description', !!(data.meta && data.meta.description));
  const detail = data.meta && data.meta.detail;
  ok('locale ' + locale + ' detail doc exists', !detail || fs.existsSync(path.join(root, detail)), detail || 'no detail');
}

// the skill body is part of the package
const skill = path.join(root, 'skills', 'travel-planner.md');
ok('skill body present', fs.existsSync(skill));
ok('skill body is non-empty', fs.existsSync(skill) && fs.statSync(skill).size > 1000);

const icon = path.join(root, 'icon.svg');
ok('icon present', fs.existsSync(icon));
ok('icon is svg', fs.existsSync(icon) && /<svg[\s>]/.test(fs.readFileSync(icon, 'utf8')));
ok('icon under 256 KiB', fs.existsSync(icon) && fs.statSync(icon).size < 256 * 1024);

console.log(failures === 0 ? '\n✅ preflight passed' : `\n❌ preflight failed: ${failures} problem(s)`);
process.exit(failures === 0 ? 0 : 1);
