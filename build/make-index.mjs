/**
 * Generate a format-1 plugin market index for this package.
 *
 * The index is what DeepSeek Harness reads when a user adds it under
 * Plugins -> Discover -> Index sources. Its shape is fixed by
 * `@deepseek-ai/dsh-plugin-market-index`.
 *
 * Usage:  node build/make-index.mjs [output.json]
 *
 * `publishTimestamp` is the npm publish time in Unix seconds. Run this again
 * after every `npm publish` so the index advertises the real release time.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));

const outFile = process.argv[2] || path.join(root, 'index.json');
const repoUrl = pkg.repository.url.replace(/^git\+/, '').replace(/\.git$/, '');
const iconUrl = 'https://raw.githubusercontent.com/ksj1995/dsh-trip-planner/main/assets/icon-180.png';

// The npm publish time, refreshed after each release.
const fromRegistry = process.argv.includes('--from-registry');
let publishTimestamp = Number(process.env.PUBLISH_TIMESTAMP || 0);
if (!publishTimestamp) {
  const stampFile = path.join(root, 'build', '.publish-timestamp');
  if (fs.existsSync(stampFile)) publishTimestamp = Number(fs.readFileSync(stampFile, 'utf8').trim());
}
if (!publishTimestamp && fromRegistry) {
  // Read the real publish time of this version from the npm registry.
  const res = await fetch(`https://registry.npmjs.org/${pkg.name}`);
  if (res.ok) {
    const packument = await res.json();
    const times = packument.time || {};
    const stamp = times[pkg.version];
    if (stamp) publishTimestamp = Math.floor(new Date(stamp).getTime() / 1000);
  }
}
if (!publishTimestamp) {
  console.warn('! no publish timestamp yet — set PUBLISH_TIMESTAMP or write build/.publish-timestamp after npm publish');
  publishTimestamp = Math.floor(Date.now() / 1000);
}

const index = {
  format: 1,
  title: { en: 'ksj1995 · Travel Planner', zh: 'ksj1995 · 旅游规划' },
  metadata: {
    categories: {
      ui: { title: { en: 'UI Enhancements', zh: 'UI 增强' } },
      workflow: { title: { en: 'Workflow & Productivity', zh: '工作流与效率' } },
    },
    labels: {
      travel: { title: { en: 'Travel', zh: '旅行' } },
      planning: { title: { en: 'Planning', zh: '规划' } },
    },
    sortKeys: {},
  },
  plugins: [
    {
      name: pkg.name,
      title: { en: 'Travel Planner', zh: '旅游计划' },
      description: {
        en: 'Plan a trip from the DSH sidebar: set the travel window, trip type, purpose, must-visit sights and must-eat food, pick traveler profiles, then apply it to the conversation for a detailed day-by-day itinerary.',
        zh: '在 DSH 侧栏规划行程：设定出行时间区间、旅游类型、主要目的、必去景点与想吃食物，勾选同行人员档案，一键应用到对话，生成逐日详细旅游计划。',
      },
      icon: iconUrl,
      author: pkg.author,
      homepage: repoUrl,
      repository: { url: repoUrl },
      metadata: {
        category: 'ui',
        keywords: pkg.keywords.filter((k) => !['deepseek', 'harness'].includes(k)),
        labels: ['travel', 'planning'],
        sortKeys: {},
      },
      versions: [
        {
          version: pkg.version,
          publishTimestamp,
          source: { type: 'npm', registry: pkg.publishConfig.registry },
          engines: { dsh: pkg.engines.dsh },
        },
      ],
    },
  ],
};

fs.writeFileSync(outFile, JSON.stringify(index, null, 2) + '\n', 'utf8');
console.log('index written:', outFile);
console.log('  package   :', pkg.name + '@' + pkg.version);
console.log('  timestamp :', publishTimestamp);
console.log('  icon      :', iconUrl);
