/**
 * Validate the marketplace entry file against the registry's rules, so a
 * mistake shows up here instead of as a red X on the pull request.
 *
 * The registry's own check is `npm ci && node scripts/generate-readme.mjs` in
 * their repository. This mirrors the rules that CI enforces.
 *
 * Usage:  node build/check-market-entry.mjs [path/to/entry.yml]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..');
const entryPath = process.argv[2] || path.join(root, 'market', 'data', 'plugins', 'ksj1995__dsh-trip-planner.yml');

const CATEGORIES = [
  'agi', 'ui', 'usage', 'theme', 'model', 'identity', 'session', 'memory', 'tools', 'wsl',
  'browser', 'vision', 'voice', 'docs', 'skill', 'workflow', 'git', 'notify', 'dev', 'security',
  'remote', 'market', 'fun',
];

let failures = 0;
function ok(label, cond, extra = '') {
  if (cond) console.log('ok    ' + label);
  else { failures++; console.log('FAIL  ' + label + (extra ? ' — ' + extra : '')); }
}

ok('entry file exists', fs.existsSync(entryPath), entryPath);
if (!fs.existsSync(entryPath)) process.exit(1);

// Minimal parser for the flat entry shape the registry accepts.
const text = fs.readFileSync(entryPath, 'utf8');
const entry = { description: {} };
let inDescription = false;
for (const rawLine of text.split('\n')) {
  if (!rawLine.trim() || rawLine.trim().startsWith('#')) continue;
  const indent = rawLine.length - rawLine.trimStart().length;
  const line = rawLine.trim();
  if (indent === 0 && line === 'description:') { inDescription = true; continue; }
  if (indent === 2 && inDescription) {
    const m = /^([a-z]{2}):\s*(.*)$/.exec(line);
    if (m) entry.description[m[1]] = m[2].replace(/^'(.*)'$/, '$1').replace(/^"(.*)"$/, '$1');
    continue;
  }
  if (indent === 0 && !line.endsWith(':')) {
    const m = /^([a-zA-Z]+):\s*(.*)$/.exec(line);
    if (m) { entry[m[1]] = m[2].replace(/^'(.*)'$/, '$1').replace(/^"(.*)"$/, '$1'); inDescription = false; }
  }
}

// filename must equal the slug the url produces
const fileName = path.basename(entryPath);
const url = entry.url || '';
const urlMatch = /^https:\/\/github\.com\/([^/]+)\/([^/]+)(?:\/tree\/[^/]+\/(.+))?$/.exec(url);
ok('url is a github repository link', !!urlMatch, url);
if (urlMatch) {
  const [, owner, repo, subdir] = urlMatch;
  const expected = subdir
    ? `${owner}__${repo}--${subdir.split('/').join('-')}.yml`
    : `${owner}__${repo}.yml`;
  ok('filename matches the url slug', fileName === expected, `expected ${expected}, got ${fileName}`);
  ok('name matches owner/repo', entry.name === `${owner}/${repo}` + (subdir ? '#' + subdir.split('/').pop() : ''), entry.name);
}

ok('category is a known value', CATEGORIES.includes(entry.category), entry.category);
ok('description.en present', typeof entry.description.en === 'string' && entry.description.en.trim().length > 0);
ok('description.en is a single line', !String(entry.description.en || '').includes('\n'));
ok('description.en ends with a period', /[.。]$/.test(String(entry.description.en || '').trim()));
if (entry.description.zh) ok('description.zh ends with a period', /[.。]$/.test(entry.description.zh.trim()));

if (entry.icon) {
  ok('icon is hosted on github', /^https:\/\/raw\.githubusercontent\.com\//.test(entry.icon), entry.icon);
  ok('icon is a raster image', /\.(png|jpe?g|webp)$/i.test(entry.icon), entry.icon);
}
if (entry.tarball) {
  ok('tarball is a .tgz on github', /^https:\/\/github\.com\/.+\.tgz$/.test(entry.tarball), entry.tarball);
}

// the referenced repository must actually contain the plugin manifest
ok('repository declares a dsh.bundle manifest', !!(JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).dsh || {}).bundle);

console.log(failures === 0 ? '\n✅ market entry looks valid' : `\n❌ ${failures} problem(s)`);
process.exit(failures === 0 ? 0 : 1);
