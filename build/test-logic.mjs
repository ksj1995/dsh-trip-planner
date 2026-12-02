import { buildPrompt, normalizeStamp, ageFromBirth, effectiveAge } from './logic.mjs';

let failures = 0;
function eq(actual, expected, label) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) { failures++; console.log('FAIL', label, '\n  actual  :', JSON.stringify(actual), '\n  expected:', JSON.stringify(expected)); }
  else console.log('ok  ', label, '=>', JSON.stringify(actual));
}

// --- normalizeStamp: default times ----------------------------------------
eq(normalizeStamp('2026-12-22', false), '2026-12-22 00:00:00', 'start without time -> 00:00:00');
eq(normalizeStamp('2026-12-26', true), '2026-12-26 23:59:59', 'end without time -> 23:59:59');
eq(normalizeStamp('2026-12-22 08:30:00', false), '2026-12-22 08:30:00', 'explicit time kept');
eq(normalizeStamp('2026-12-26 23:59:59', true), '2026-12-26 23:59:59', 'explicit end time kept');
eq(normalizeStamp('', false), '', 'empty stays empty');

// --- age ------------------------------------------------------------------
eq(ageFromBirth('1994-03'), new Date().getFullYear() - 1994 - (new Date().getMonth() + 1 < 3 ? 1 : 0), 'age from birth month');
eq(ageFromBirth(''), null, 'no birth -> null age');
eq(effectiveAge({ birth: '', age: '31' }), 31, 'manual age used when no birth');
eq(effectiveAge({ birth: '1994-03', age: '31' }), ageFromBirth('1994-03'), 'birth wins over manual age');

// --- prompt ---------------------------------------------------------------
const profiles = [
  { id: 'a', name: '张先生', role: 'self', birth: '1994-03', age: '', energy: 'high', diet: '不吃辣', notes: '摄影爱好者' },
  { id: 'b', name: '李女士', role: 'spouse', birth: '', age: '31', energy: 'normal', diet: '少吃辛辣', notes: '' },
];
const prompt = buildPrompt(
  {
    range: ['2026-12-22 00:00:00', '2026-12-26 23:59:59'], from: '北京', to: '京都', budget: '8000 元/人',
    tripType: 'hardcore', mainPurpose: 'both', mustSee: '清水寺、伏见稻荷大社', mustEat: '汤豆腐、鳗鱼饭',
    people: '', travelerIds: ['a', 'b'],
  },
  profiles,
  'zh',
);
console.log('\n----- PROMPT -----\n' + prompt + '\n------------------\n');
for (const needle of ['travel-planner', '出行时间区间', '开始 2026-12-22 00:00:00', '结束 2026-12-26 23:59:59', '出行人数：2 人', '张先生', '李女士', '活力值：高', '活力值：正常', '32 岁', '31 岁', '不吃辣', '8000 元/人', '天数由上述时间区间推算', '旅游类型：特种兵', '主要目的（偏向）：景+吃（均衡）', '必去的景点：清水寺、伏见稻荷大社', '想吃的食物：汤豆腐、鳗鱼饭']) {
  if (prompt.indexOf(needle) < 0) { failures++; console.log('FAIL prompt missing:', needle); }
  else console.log('ok   prompt contains:', needle);
}
for (const needle of ['出行方式', '旅行偏好', '特别说明', '行程天数']) {
  if (prompt.indexOf(needle) >= 0) { failures++; console.log('FAIL prompt should NOT contain:', needle); }
  else console.log('ok   prompt excludes:', needle);
}

// trip type / purpose options
for (const [form, expected] of [[{ tripType: 'relaxed' }, '旅游类型：休闲'], [{ mainPurpose: 'sight' }, '主要目的（偏向）：景点'], [{ mainPurpose: 'food' }, '主要目的（偏向）：美食']]) {
  const p = buildPrompt({ range: ['', ''], from: '', to: '', budget: '', people: '', travelerIds: [], ...form }, [], 'zh');
  if (p.indexOf(expected) < 0) { failures++; console.log('FAIL prompt missing:', expected); }
  else console.log('ok   prompt contains:', expected);
}


// --- the prompt language is explicit, not ambient ----------------------------
// The same form must produce an English prompt when English is requested,
// whatever locale the machine happens to use.
const promptEn = buildPrompt(
  {
    range: ['2026-12-22 00:00:00', '2026-12-26 23:59:59'], from: 'Beijing', to: 'Kyoto', budget: '8000 CNY/person',
    tripType: 'hardcore', mainPurpose: 'both', mustSee: 'Kiyomizu-dera', mustEat: 'Tofu',
    people: '', travelerIds: ['a'],
  },
  profiles,
  'en',
);
for (const needle of ['Travelers: 1', 'Travel window: start 2026-12-22 00:00:00', 'Travel type: Hardcore', 'Must-visit sights: Kiyomizu-dera', 'energy: High', 'Beijing', 'Kyoto']) {
  if (promptEn.indexOf(needle) < 0) { failures++; console.log('FAIL english prompt missing:', needle); }
  else console.log('ok   english prompt contains:', needle);
}
if (promptEn.indexOf('出行时间区间') >= 0) { failures++; console.log('FAIL english prompt contains Chinese labels'); }
else console.log('ok   english prompt excludes Chinese labels');

console.log(failures === 0 ? '\nALL TESTS PASSED' : `\n${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
