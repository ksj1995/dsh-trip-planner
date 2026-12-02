const SKILL_NAME = 'travel-planner';
const NS = 'dsh-trip-planner';
const DRAFT_KEY = 'dsh-trip-planner/draft';
const PROFILES_KEY = 'dsh-trip-planner/profiles';
const DICT = {
  zh: {
    sidebarLabel: '旅游', brandBadge: 'AI 旅行规划',
    pageTitle: '规划你的下一段旅程', pageSubtitle: '填写出行时间与同行人员，提交后按规范生成详细旅游计划',
    secTrip: '行程信息', secPeople: '出游人员',
    fPeople: '出行人数', fRange: '出行时间区间', fFrom: '出发地点', fromPlaceholder: '如 北京',
    fTo: '目的地', toPlaceholder: '如 京都', fBudget: '预算', budgetPlaceholder: '如 8000 元/人',
    fTripType: '旅游类型', fPurpose: '主要目的（偏向）',
    fMustSee: '必去的景点', mustSeePh: '如 清水寺、伏见稻荷大社（每个都会安排进行程）',
    fMustEat: '想吃的食物', mustEatPh: '如 汤豆腐、鳗鱼饭、抹茶甜点（会写进具体餐次）',
    peopleFromProfiles: '按所选档案计', peopleHint: '未选档案时手动输入',
    addProfile: '新增档案', noProfiles: '还没有人员档案，点击“新增档案”添加同行者。',
    selectedCount: '已选 {n} 人', noneSelected: '未选择',
    editProfile: '编辑', deleteProfile: '删除',
    profileNew: '新增人员档案', profileEdit: '编辑人员档案',
    pName: '称呼 / 姓名', pNamePh: '如 张先生', pRole: '关系', pBirth: '出生年月', pAge: '年龄',
    pAgeAuto: '由出生年月自动计算', pAgePh: '如 32', pEnergy: '活力值',
    pDiet: '饮食忌口', pDietPh: '如 不吃辣 / 素食', pNotes: '备注', pNotesPh: '如 摄影爱好者',
    save: '保存', cancel: '取消',
    btnApply: '应用到对话并生成计划', btnReset: '清空', btnSample: '填入示例', busy: '正在发送…',
    errRequired: '请至少填写：出行人数（或选择档案）、出行时间区间、出发地点、目的地。',
    errName: '请填写称呼 / 姓名。', errNoRemote: '无法连接到对话服务，请刷新后重试。', errSend: '发送失败，请稍后重试。', errBusy: '当前对话正在处理中，请稍后再试。',
    hint: '点击“应用到对话并生成计划”会调用 travel-planner 规划规范，把以上参数作为一条新消息发送到当前对话并触发模型生成（会消耗额度）。档案与参数仅保存在本浏览器。',
    roleSelf: '本人', roleSpouse: '配偶', roleParent: '父母', roleChild: '子女', roleFriend: '朋友', roleColleague: '同事', roleOther: '其他',
    eHigh: '高', eNormal: '正常', eLow: '低',
    ttRelaxed: '休闲', ttHardcore: '特种兵',
    mpSight: '景点', mpFood: '美食', mpBoth: '景+吃（均衡）',
    tbd: '待定', unitPeople: '人', rangePh: '选择开始与结束时间',
  },
  en: {
    sidebarLabel: 'Travel', brandBadge: 'AI travel planning',
    pageTitle: 'Plan your next journey', pageSubtitle: 'Fill travel dates and companions, then generate a detailed plan in the standard format',
    secTrip: 'Trip details', secPeople: 'Travelers',
    fPeople: 'Travelers', fRange: 'Travel window', fFrom: 'Departure', fromPlaceholder: 'e.g. Beijing',
    fTo: 'Destination', toPlaceholder: 'e.g. Kyoto', fBudget: 'Budget', budgetPlaceholder: 'e.g. 8000 CNY/person',
    fTripType: 'Travel type', fPurpose: 'Main purpose (leaning toward)',
    fMustSee: 'Must-visit sights', mustSeePh: 'e.g. Kiyomizu-dera, Fushimi Inari (all scheduled)',
    fMustEat: 'Must-eat food', mustEatPh: 'e.g. tofu hotpot, unagi, matcha desserts (placed in meals)',
    peopleFromProfiles: 'From selected profiles', peopleHint: 'Or enter a count',
    addProfile: 'Add profile', noProfiles: 'No traveler profiles yet. Click "Add profile".',
    selectedCount: '{n} selected', noneSelected: 'None',
    editProfile: 'Edit', deleteProfile: 'Delete',
    profileNew: 'New traveler profile', profileEdit: 'Edit traveler profile',
    pName: 'Name', pNamePh: 'e.g. Mr. Zhang', pRole: 'Relation', pBirth: 'Birth year-month', pAge: 'Age',
    pAgeAuto: 'Computed from birth date', pAgePh: 'e.g. 32', pEnergy: 'Energy level',
    pDiet: 'Dietary notes', pDietPh: 'e.g. no spicy', pNotes: 'Notes', pNotesPh: 'e.g. photographer',
    save: 'Save', cancel: 'Cancel',
    btnApply: 'Apply & generate plan', btnReset: 'Clear', btnSample: 'Fill example', busy: 'Sending…',
    errRequired: 'Please fill travelers (or pick profiles), travel window, departure and destination.',
    errName: 'Please enter a name.', errNoRemote: 'Cannot reach the conversation service.', errSend: 'Failed to send. Please try again.', errBusy: 'The conversation is busy right now.',
    hint: 'Applies the travel-planner planning standard and sends the parameters above as a new message in the active conversation, starting a model request (token cost). Data stays in this browser.',
    roleSelf: 'Self', roleSpouse: 'Spouse', roleParent: 'Parent', roleChild: 'Child', roleFriend: 'Friend', roleColleague: 'Colleague', roleOther: 'Other',
    eHigh: 'High', eNormal: 'Normal', eLow: 'Low',
    ttRelaxed: 'Relaxed', ttHardcore: 'Hardcore',
    mpSight: 'Sights', mpFood: 'Food', mpBoth: 'Sights + food (balanced)',
    tbd: 'TBD', unitPeople: 'p', rangePh: 'Pick start and end time',
  },
};
// The panel follows the browser language. `buildPrompt` can override it for a
// single call, which keeps the generated prompt deterministic and testable
// regardless of the machine locale.
let LANG = (function () { try { const l = (navigator.language || '').toLowerCase(); return l.indexOf('zh') === 0 ? 'zh' : 'en'; } catch (e) { return 'zh'; } })();
function L(k) { const d = DICT[LANG] || DICT.zh; return d[k] !== undefined ? d[k] : (DICT.zh[k] !== undefined ? DICT.zh[k] : k); }
function fmt(k, n) { return L(k).replace('{n}', String(n)); }

const ROLES = [{ k: 'self', t: 'roleSelf' }, { k: 'spouse', t: 'roleSpouse' }, { k: 'parent', t: 'roleParent' }, { k: 'child', t: 'roleChild' }, { k: 'friend', t: 'roleFriend' }, { k: 'colleague', t: 'roleColleague' }, { k: 'other', t: 'roleOther' }];
const ENERGY = [{ k: 'high', t: 'eHigh' }, { k: 'normal', t: 'eNormal' }, { k: 'low', t: 'eLow' }];
const TRIP_TYPES = [{ k: 'relaxed', t: 'ttRelaxed' }, { k: 'hardcore', t: 'ttHardcore' }];
const PURPOSES = [{ k: 'sight', t: 'mpSight' }, { k: 'food', t: 'mpFood' }, { k: 'both', t: 'mpBoth' }];
function labelOf(list, k) { const o = list.find((x) => x.k === k); return o ? L(o.t) : k; }

// ---- age helpers ---------------------------------------------------------
function ageFromBirth(birth) {
  if (!birth) return null;
  const m = /^(\d{4})-(\d{2})$/.exec(String(birth).trim());
  if (!m) return null;
  const by = Number(m[1]);
  const bm = Number(m[2]);
  if (!by || !bm) return null;
  const now = new Date();
  let age = now.getFullYear() - by;
  if (now.getMonth() + 1 < bm) age -= 1;
  return age >= 0 && age < 130 ? age : null;
}
function effectiveAge(p) {
  const fromBirth = ageFromBirth(p.birth);
  if (fromBirth !== null) return fromBirth;
  const manual = Number(p.age);
  return Number.isFinite(manual) && manual > 0 ? manual : null;
}

/** Read a stored value, migrating the pre-rename key on first sight. */
function readStored(key) {
  try {
    const direct = window.localStorage.getItem(key);
    if (direct !== null) return direct;
    const legacyKey = key.replace(/^dsh-trip-planner\//, '@local/travel-planner/');
    if (legacyKey === key) return null;
    const legacy = window.localStorage.getItem(legacyKey);
    if (legacy === null) return null;
    window.localStorage.setItem(key, legacy);
    return legacy;
  } catch (e) {
    return null;
  }
}

function loadProfiles() {
  try {
    const arr = JSON.parse(readStored(PROFILES_KEY) || '[]');
    if (!Array.isArray(arr)) return [];
    return arr.filter((p) => p && typeof p.id === 'string' && typeof p.name === 'string').map((p) => ({
      id: p.id, name: p.name,
      role: typeof p.role === 'string' ? p.role : 'other',
      birth: typeof p.birth === 'string' ? p.birth : '',
      age: typeof p.age === 'string' ? p.age : '',
      energy: typeof p.energy === 'string' ? p.energy : 'normal',
      diet: typeof p.diet === 'string' ? p.diet : '',
      notes: typeof p.notes === 'string' ? p.notes : '',
    }));
  } catch (e) { return []; }
}
function saveProfiles(list) { try { window.localStorage.setItem(PROFILES_KEY, JSON.stringify(list)); } catch (e) { /* ignore */ } }

const EMPTY = { range: ['', ''], from: '', to: '', budget: '', travelerIds: [], people: '',
  tripType: 'relaxed', mainPurpose: 'both', mustSee: '', mustEat: '' };
function normalizeDraft(obj) {
  const out = { ...EMPTY, range: ['', ''] };
  if (!obj || typeof obj !== 'object') return out;
  out.from = typeof obj.from === 'string' ? obj.from : '';
  out.to = typeof obj.to === 'string' ? obj.to : '';
  out.budget = typeof obj.budget === 'string' ? obj.budget : '';
  out.tripType = typeof obj.tripType === 'string' ? obj.tripType : 'relaxed';
  out.mainPurpose = typeof obj.mainPurpose === 'string' ? obj.mainPurpose : 'both';
  out.mustSee = typeof obj.mustSee === 'string' ? obj.mustSee : '';
  out.mustEat = typeof obj.mustEat === 'string' ? obj.mustEat : '';
  out.people = typeof obj.people === 'string' ? obj.people : '';
  if (Array.isArray(obj.range)) {
    out.range = [typeof obj.range[0] === 'string' ? obj.range[0] : '', typeof obj.range[1] === 'string' ? obj.range[1] : ''];
  } else if (typeof obj.startDate === 'string') {
    // legacy draft: single date -> a one-day window
    out.range = [obj.startDate ? obj.startDate + ' 00:00:00' : '', obj.startDate ? obj.startDate + ' 23:59:59' : ''];
  }
  out.travelerIds = Array.isArray(obj.travelerIds) ? obj.travelerIds.filter((x) => typeof x === 'string') : [];
  return out;
}
function loadDraft() { try { return normalizeDraft(JSON.parse(readStored(DRAFT_KEY) || 'null')); } catch (e) { return { ...EMPTY, range: ['', ''] }; } }
function saveDraft(f) { try { window.localStorage.setItem(DRAFT_KEY, JSON.stringify(f)); } catch (e) { /* ignore */ } }
function currentSessionId() {
  try {
    const raw = window.localStorage.getItem('dsh.sessions.current');
    if (!raw) return undefined;
    let v; try { v = JSON.parse(raw); } catch (e) { v = raw; }
    if (typeof v === 'string' && v) return v;
    if (v && typeof v === 'object' && typeof v.sessionId === 'string' && v.sessionId) return v.sessionId;
    return undefined;
  } catch (e) { return undefined; }
}
function pad2(n) { return String(n).padStart(2, '0'); }
function ymd(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
function isoLocalDate(off) { const d = new Date(); d.setDate(d.getDate() + off); return ymd(d); }
function normalizeStamp(s, isEnd) {
  if (!s) return '';
  const t = String(s).trim();
  const m = t.match(/^(\d{4}-\d{2}-\d{2})[ T]?(\d{2}:\d{2}(:\d{2})?)?$/);
  if (!m) return t;
  const time = m[2] ? (m[2].length === 5 ? m[2] + ':00' : m[2]) : (isEnd ? '23:59:59' : '00:00:00');
  return m[1] + ' ' + time;
}

// ---- prompt --------------------------------------------------------------
/**
 * Build the message that is sent to the conversation.
 *
 * `lang` overrides the detected UI language for this call only. The panel
 * passes nothing and follows the browser language; tests pass an explicit
 * value so the result never depends on the machine locale.
 */
function buildPrompt(form, profiles, lang) {
  const previous = LANG;
  if (lang === 'zh' || lang === 'en') LANG = lang;
  try {
    return buildPromptIn(form, profiles);
  } finally {
    LANG = previous;
  }
}

function buildPromptIn(form, profiles) {
  const sel = form.travelerIds.map((id) => profiles.find((p) => p.id === id)).filter(Boolean);
  const count = sel.length > 0 ? sel.length : (Number(form.people) || 0);
  const start = form.range && form.range[0] ? form.range[0] : '';
  const end = form.range && form.range[1] ? form.range[1] : '';
  const out = [];
  if (LANG === 'zh') {
    out.push('请先调用 `' + SKILL_NAME + '` skill，并严格按照该 skill 中的「分模块规划」与「输出格式规范」完成本次规划。', '');
    out.push('本次表单参数：');
    if (count) out.push('- 出行人数：' + count + ' 人');
    if (start || end) out.push('- 出行时间区间：开始 ' + (start || L('tbd')) + '，结束 ' + (end || L('tbd')));
    if (form.from) out.push('- 出发地点：' + form.from);
    if (form.to) out.push('- 目的地：' + form.to);
    if (form.budget) out.push('- 预算：' + form.budget);
    if (form.tripType) out.push('- 旅游类型：' + labelOf(TRIP_TYPES, form.tripType));
    if (form.mainPurpose) out.push('- 主要目的（偏向）：' + labelOf(PURPOSES, form.mainPurpose));
    if (form.mustSee) out.push('- 必去的景点：' + form.mustSee);
    if (form.mustEat) out.push('- 想吃的食物：' + form.mustEat);
    if (sel.length) {
      out.push('- 出游人员档案：');
      sel.forEach((p) => {
        const parts = [];
        const age = effectiveAge(p);
        if (p.role) parts.push(labelOf(ROLES, p.role));
        if (age !== null) parts.push(age + ' 岁');
        parts.push('活力值：' + labelOf(ENERGY, p.energy));
        if (p.diet) parts.push('饮食：' + p.diet);
        if (p.notes) parts.push(p.notes);
        out.push('    · ' + p.name + '（' + parts.join('，') + '）');
      });
    }
    out.push('');
    out.push('执行要求：');
    out.push('1. 天数由上述时间区间推算，不要另行询问用户；全部行程必须排在区间内。');
    out.push('2. 旅游类型决定整体节奏：休闲=悠闲游，特种兵=早起晚归、多点覆盖；档案活力值只在此基础上微调个体强度（活力高可多排一个点，活力低需减少步行并加午休）。');
    out.push('3. 主要目的决定每日重点配比：景点=每半天至少一个景点并压缩用餐时间；美食=每天安排正餐与小吃穿插并适度压缩景点；景+吃（均衡）=上午景点、午间美食为主轴。');
    out.push('4. 必去的景点必须全部排入行程（可与其它景点做取舍提示，但必去点不可删），并优先安排在动线上。');
    out.push('5. 想吃的食物必须写进具体餐次的推荐里；饮食忌口必须落实到每一餐。');
    out.push('6. 严格按 skill 规定的固定结构输出：行程概要 → 每日行程表格 → 六张附表 → 结尾提醒。');
    out.push('7. 用中文回答，并按输出规范使用完整表格与图标。');
  } else {
    out.push('First load the `' + SKILL_NAME + '` skill and follow its planning modules and output format strictly.', '');
    out.push('Form parameters:');
    if (count) out.push('- Travelers: ' + count);
    if (start || end) out.push('- Travel window: start ' + (start || L('tbd')) + ', end ' + (end || L('tbd')));
    if (form.from) out.push('- Departure: ' + form.from);
    if (form.to) out.push('- Destination: ' + form.to);
    if (form.budget) out.push('- Budget: ' + form.budget);
    if (form.tripType) out.push('- Travel type: ' + labelOf(TRIP_TYPES, form.tripType));
    if (form.mainPurpose) out.push('- Main purpose (leaning toward): ' + labelOf(PURPOSES, form.mainPurpose));
    if (form.mustSee) out.push('- Must-visit sights: ' + form.mustSee);
    if (form.mustEat) out.push('- Must-eat food: ' + form.mustEat);
    if (sel.length) {
      out.push('- Traveler profiles:');
      sel.forEach((p) => {
        const parts = [];
        const age = effectiveAge(p);
        if (p.role) parts.push(labelOf(ROLES, p.role));
        if (age !== null) parts.push('age ' + age);
        parts.push('energy: ' + labelOf(ENERGY, p.energy));
        if (p.diet) parts.push('diet: ' + p.diet);
        if (p.notes) parts.push(p.notes);
        out.push('    - ' + p.name + ' (' + parts.join(', ') + ')');
      });
    }
    out.push('');
    out.push('Requirements:');
    out.push('1. Derive the number of days from the travel window; do not ask the user. Every activity must fit inside the window.');
    out.push('2. The travel type sets the overall pace: relaxed = easy pace, hardcore = early starts and full coverage. Per-person energy levels only fine-tune individual intensity within that pace.');
    out.push('3. The main purpose sets the daily mix: sights = at least one sight per half day with shorter meals; food = proper meals and snacks woven through the day; sights + food (balanced) = sights in the morning, food around midday.');
    out.push('4. Every must-visit sight must appear in the itinerary (you may flag other sights as optional, but never drop a must-visit one).');
    out.push('5. Must-eat food must be placed in specific meals; dietary restrictions must be applied to every meal.');
    out.push('6. Follow the skill output structure exactly: summary -> day-by-day tables -> six appendix tables -> closing reminders.');
    out.push('7. Answer in English, using full tables and the required icons.');
  }
  return out.join('\n');
}
function friendlyError(err) { const code = String((err && (err.code || err.message)) || ''); if (code.indexOf('session/agent-busy') >= 0 || code.indexOf('writer-held') >= 0) return L('errBusy'); return L('errSend'); }


export { DICT, L, LANG, fmt, ROLES, ENERGY, TRIP_TYPES, PURPOSES, labelOf, ageFromBirth, effectiveAge, normalizeStamp, buildPrompt, SKILL_NAME, NS,
  loadProfiles, saveProfiles, EMPTY, normalizeDraft, loadDraft, saveDraft, currentSessionId, pad2, ymd, isoLocalDate, friendlyError };
