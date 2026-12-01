/**
 * Interaction harness: renders the plugin panel and drives the real controls,
 * so a missing identifier or a broken handler fails here instead of in the UI.
 *
 * The form is seeded through localStorage (the panel restores its draft on
 * mount), which exercises the real persistence path and lets us assert the
 * new fields end-to-end.
 */
import fs from 'node:fs';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><head></head><body><div id="root"></div></body></html>', { url: 'http://127.0.0.1:51395/', pretendToBeVisual: true });
try { Object.defineProperty(dom.window.navigator, 'language', { value: 'zh-CN', configurable: true }); } catch (e) { /* ignore */ }
global.window = dom.window;
global.document = dom.window.document;
try { Object.defineProperty(global, 'navigator', { value: dom.window.navigator, configurable: true }); } catch (e) { /* ignore */ }
global.HTMLElement = dom.window.HTMLElement;
global.Element = dom.window.Element;
global.Node = dom.window.Node;
for (const key of Object.getOwnPropertyNames(dom.window)) {
  if (key in global) continue;
  const value = dom.window[key];
  if (typeof value === 'function' || typeof value === 'object') {
    try { global[key] = value; } catch (e) { /* ignore */ }
  }
}
global.getComputedStyle = dom.window.getComputedStyle;
global.MutationObserver = dom.window.MutationObserver;
global.requestAnimationFrame = dom.window.requestAnimationFrame?.bind(dom.window) ?? ((cb) => setTimeout(cb, 16));
global.cancelAnimationFrame = dom.window.cancelAnimationFrame?.bind(dom.window) ?? clearTimeout;

const React = (await import('react')).default;
const reactDom = await import('react-dom');

let factory = null;
dom.window.__ModuleLoader__ = { load(def) { factory = def.factory; } };

// seed: one profile with a birth month (auto-age path) + one with manual age
dom.window.localStorage.setItem('dsh-trip-planner/profiles', JSON.stringify([
  { id: 'seed-1', name: '王阿姨', role: 'parent', birth: '1995-06', age: '', energy: 'low', diet: '少盐', notes: '膝盖不适' },
  { id: 'seed-2', name: '小李', role: 'child', birth: '', age: '9', energy: 'high', diet: '', notes: '喜欢动物' },
]));
// seed the draft: full form incl. the new fields
dom.window.localStorage.setItem('dsh-trip-planner/draft', JSON.stringify({
  range: ['2026-12-22 00:00:00', '2026-12-26 23:59:59'],
  from: '北京', to: '京都', budget: '8000 元/人',
  tripType: 'hardcore', mainPurpose: 'both',
  mustSee: '清水寺、伏见稻荷大社', mustEat: '汤豆腐、鳗鱼饭',
  travelerIds: ['seed-1', 'seed-2'], people: '',
}));

new Function('window', 'document', 'navigator', fs.readFileSync('../client.js', 'utf8'))(dom.window, dom.window.document, dom.window.navigator);

const seed = new Map([['react', React], ['react-dom', reactDom]]);
const client = factory((spec) => {
  if (seed.has(spec)) return seed.get(spec);
  throw new Error(`require("${spec}") missed the module table`);
});

const errors = [];
dom.window.addEventListener('error', (e) => errors.push(String(e.error || e.message)));
const origError = console.error;
console.error = (...args) => { errors.push(args.map(String).join(' ')); origError(...args); };

const registrations = [];
const sent = [];
const fakeSession = {
  create: async () => ({ sessionId: 'sess-test-1' }),
  prompt: async (req) => { sent.push(req); return { accepted: true }; },
};
const ctx = {
  effect(fn) { registrations.push(fn()); return () => {}; },
  inject(names, fn) {
    if (typeof fn === 'function') {
      const sub = { remote: { session: fakeSession }, layout: { selectPanel: () => {} }, uiWorkspace: { openSession: () => {} } };
      fn(sub);
    }
    return () => {};
  },
  get() { return undefined; },
  slots: {
    inject(k, cb) { registrations.push(cb()); return () => {}; },
    register(meta, component) { return { meta, component }; },
  },
};
client.apply(ctx);

const slot = registrations.find((r) => r && r.meta && r.meta.name === 'main');
const root = dom.window.document.getElementById('root');
const { createRoot } = reactDom;
createRoot(root).render(React.createElement(slot.component, {}));
const wait = (ms = 250) => new Promise((r) => setTimeout(r, ms));
await wait(450);

let failures = 0;
function check(label, cond, extra = '') {
  if (cond) console.log('ok   ', label);
  else { failures++; console.log('FAIL ', label, extra); }
}
function byText(selector, text) {
  return [...root.querySelectorAll(selector)].find((el) => (el.textContent || '').includes(text));
}
function bodyText() { return root.textContent || ''; }
function modal() { return dom.window.document.querySelector('.arco-modal'); }
function buttonIn(scope, text) {
  return [...(scope?.querySelectorAll('button') || [])].find((b) => (b.textContent || '').trim() === text);
}
function inputValues() {
  return [...root.querySelectorAll('input')].map((i) => i.value);
}
function textareaValues() {
  return [...root.querySelectorAll('textarea')].map((t) => t.value);
}

// 1. labels present, removed buttons gone
for (const label of ['出行时间区间', '出行人数', '出发地点', '目的地', '预算', '旅游类型', '主要目的（偏向）', '必去的景点', '想吃的食物', '出游人员', '应用到对话并生成计划']) {
  check('panel shows 「' + label + '」', bodyText().includes(label));
}
check('「填入示例」button removed', !byText('button', '填入示例'));
check('「清空」button removed', !byText('button', '清空'));
check('no transport/preference/note fields', !bodyText().includes('出行方式') && !bodyText().includes('旅行偏好') && !bodyText().includes('特别说明'));
check('no days field', !bodyText().includes('行程天数'));

// 2. restored draft values (the new fields)
const values = inputValues();
check('travel window restored', values.some((v) => v.includes('2026-12-22')) && values.some((v) => v.includes('2026-12-26')), values.join(' | '));
check('departure restored', values.includes('北京'));
check('destination restored', values.includes('京都'));
check('budget restored', values.some((v) => v.indexOf('8000') >= 0), values.join(' | '));
const areas = textareaValues();
check('must-visit sights restored', areas.includes('清水寺、伏见稻荷大社'), areas.join(' | '));
check('must-eat food restored', areas.includes('汤豆腐、鳗鱼饭'), areas.join(' | '));
// radio groups: 特种兵 + 均衡 must be the checked ones
const checkedRadios = [...root.querySelectorAll('.arco-radio-checked')].map((el) => el.textContent.trim());
check('trip type radio = 特种兵', checkedRadios.includes('特种兵'), checkedRadios.join(','));
check('purpose radio = 均衡', checkedRadios.some((t) => t.includes('均衡')), checkedRadios.join(','));

// 3. profiles restored, auto age + manual age + energy
const expectedAge = new Date().getFullYear() - 1995 - (new Date().getMonth() + 1 < 6 ? 1 : 0);
check('profile row shows auto-computed age', bodyText().includes(expectedAge + ' 岁'), bodyText().slice(0, 200));
check('profile row shows manual age', bodyText().includes('9 岁'));
check('profile row shows energy level', bodyText().includes('活力：低') && bodyText().includes('活力：高'));
check('two profile rows', root.querySelectorAll('.tp-prow').length === 2, String(root.querySelectorAll('.tp-prow').length));

// 4. add-profile flow
const addBtn = byText('button', '新增档案');
check('add profile button exists', !!addBtn);
addBtn?.click();
await wait(350);
const addModal = modal();
check('profile modal opened', !!addModal);
const nameInput = addModal?.querySelector('input[placeholder*="张先生"]');
check('name input present', !!nameInput);
if (nameInput) {
  const setter = Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, 'value').set;
  setter.call(nameInput, '测试用户');
  nameInput.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
  await wait(250);
}
check('birth month picker present (month picker)', !!addModal?.querySelector('.arco-picker'));
check('energy radio group present', !!addModal?.querySelector('.arco-radio-group'));
const saveBtn = buttonIn(addModal, '保存');
check('save button present', !!saveBtn);
saveBtn?.click();
await wait(450);
check('modal closed after save', !modal());
check('new profile row added', bodyText().includes('测试用户'));

// 5. edit flow: birth month -> auto age, disabled
const editBtn = byText('button', '编辑');
check('edit button exists', !!editBtn);
editBtn?.click();
await wait(400);
const editModal = modal();
check('edit modal opened', !!editModal);
const ageInput = editModal?.querySelector('.arco-input-number input');
check('age auto-computed from birth month', !!ageInput && Number(ageInput.value) === expectedAge, ageInput ? `got "${ageInput.value}", expected ${expectedAge}` : 'no age input');
check('age input disabled when birth set', ageInput ? ageInput.disabled === true : false);
const birthFieldValue = editModal?.querySelector('.arco-picker input')?.value;
check('birth month shown in editor', birthFieldValue === '1995-06', String(birthFieldValue));
buttonIn(editModal, '取消')?.click();
await wait(300);

// 6. persistence
await wait(200);
const storedProfiles = dom.window.localStorage.getItem('dsh-trip-planner/profiles');
const storedDraft = dom.window.localStorage.getItem('dsh-trip-planner/draft');
check('profiles persisted to localStorage', !!storedProfiles && storedProfiles.includes('测试用户'), storedProfiles || 'null');
check('draft persisted with new fields', !!storedDraft && storedDraft.includes('mustSee') && storedDraft.includes('清水寺'), storedDraft || 'null');

// 6b. legacy storage key migration (pre-rename '@local/travel-planner/*')
// A fresh profile list with no new-key value must pick up the legacy one.
dom.window.localStorage.removeItem('dsh-trip-planner/profiles');
dom.window.localStorage.setItem('@local/travel-planner/profiles', JSON.stringify([
  { id: 'legacy-1', name: '老档案', role: 'friend', birth: '', age: '40', energy: 'low', diet: '', notes: '' },
]));
const root2 = dom.window.document.createElement('div');
dom.window.document.body.appendChild(root2);
createRoot(root2).render(React.createElement(slot.component, {}));
await wait(400);
const migrated = dom.window.localStorage.getItem('dsh-trip-planner/profiles');
check('legacy profile key migrated to new key', !!migrated && migrated.includes('老档案'), migrated || 'null');

// 7. submit path
const applyBtn = byText('button', '应用到对话并生成计划');
check('apply button exists', !!applyBtn);
applyBtn?.click();
await wait(400);
check('prompt sent to session', sent.length === 1, `sent=${sent.length}`);
const payload = sent[0] ? (sent[0].content || []).map((c) => c.text || '').join('\n') : '';
check('prompt names the skill', payload.includes('travel-planner'));
check('prompt carries the travel window', /出行时间区间：开始 \d{4}-\d{2}-\d{2} 00:00:00/.test(payload), payload.slice(0, 200));
check('prompt carries trip type', payload.includes('旅游类型：特种兵'), payload.slice(0, 500));
check('prompt carries main purpose', payload.includes('主要目的（偏向）：景+吃（均衡）'), payload.slice(0, 500));
check('prompt carries must-visit sights', payload.includes('必去的景点：清水寺、伏见稻荷大社'));
check('prompt carries must-eat food', payload.includes('想吃的食物：汤豆腐、鳗鱼饭'));
check('prompt carries energy level', payload.includes('活力值：'));
check('prompt excludes removed fields', !payload.includes('出行方式') && !payload.includes('旅行偏好') && !payload.includes('特别说明'));

// 8. no runtime errors
const realErrors = errors.filter((e) => !/not wrapped in act|createRoot from "react-dom"/i.test(e));
check('no runtime errors', realErrors.length === 0, realErrors.slice(0, 3).join(' | '));

console.log(failures === 0 ? '\n✅ UI HARNESS PASSED' : `\n❌ ${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
