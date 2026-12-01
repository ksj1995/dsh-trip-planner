import React, { useState, useEffect, useRef } from 'react';
import { Button, Input, InputNumber, DatePicker, Select, Checkbox, Radio, Modal, Message, Card, Avatar, Empty } from '@arco-design/web-react';

import { L, LANG, fmt, ROLES, ENERGY, TRIP_TYPES, PURPOSES, labelOf, ageFromBirth, effectiveAge, normalizeStamp, buildPrompt, NS,
  loadProfiles, saveProfiles, loadDraft, saveDraft, currentSessionId, friendlyError } from './logic.mjs';

let apiSession, layoutApi, uiWorkspaceApi;

function TravelIcon(props) {
  const size = props && typeof props.size === 'number' ? props.size : 20;
  return React.createElement('svg', { xmlns: 'http://www.w3.org/2000/svg', width: size, height: size, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true, style: { display: 'block' } },
    React.createElement('circle', { cx: '18', cy: '6.4', r: '2.6', fill: 'currentColor', opacity: 0.85 }),
    React.createElement('path', { d: 'M15.4 10.3c2.2 0 3.9 1.7 3.9 3.9 0 2.9-3.9 6.9-3.9 6.9s-3.9-4-3.9-6.9c0-2.2 1.7-3.9 3.9-3.9z', fill: 'currentColor' }),
    React.createElement('circle', { cx: '15.4', cy: '14.2', r: '1.6', fill: 'var(--dsw-specific-sidebar-fill)' }),
    React.createElement('rect', { x: '3', y: '9.2', width: '9.4', height: '8.2', rx: '1.8', stroke: 'currentColor', 'stroke-width': '1.6' }),
    React.createElement('path', { d: 'M5.6 9.2V7.9c0-.7.6-1.3 1.3-1.3h1.6c.7 0 1.3.6 1.3 1.3v1.3', stroke: 'currentColor', 'stroke-width': '1.6' })
  );
}

function Field(props) {
  return (
    <div className="tp-field">
      <div className="tp-label">{props.label}{props.hint ? <span className="tp-fhint">{props.hint}</span> : null}</div>
      {props.children}
    </div>
  );
}

function ProfileEditor(props) {
  const { profile, onSave, onCancel } = props;
  const [p, setP] = useState({ ...profile });
  const [err, setErr] = useState('');
  const set = (k, v) => setP((x) => ({ ...x, [k]: v }));
  const computed = ageFromBirth(p.birth);
  const save = () => {
    if (!p.name || !p.name.trim()) { setErr(L('errName')); return; }
    const next = { ...p, name: p.name.trim() };
    if (next.birth) { next.age = ''; }        // birth drives the age; never back-fill a birth date from an age
    onSave(next);
  };
  return (
    <Modal title={profile.name ? L('profileEdit') : L('profileNew')} visible onCancel={onCancel} onOk={save} okText={L('save')} cancelText={L('cancel')} autoFocus={false} unmountOnExit>
      <div className="tp-mgrid">
        <Field label={L('pName')}><Input value={p.name} placeholder={L('pNamePh')} onChange={(v) => { set('name', v); setErr(''); }} status={err ? 'error' : undefined} /></Field>
        <Field label={L('pRole')}><Select value={p.role} onChange={(v) => set('role', v)} options={ROLES.map((o) => ({ label: L(o.t), value: o.k }))} /></Field>
        <Field label={L('pBirth')}><DatePicker.MonthPicker format="YYYY-MM" value={p.birth || undefined} allowClear onChange={(v) => set('birth', v || '')} style={{ width: '100%' }} placeholder="1990-01" /></Field>
        <Field label={L('pAge')} hint={computed !== null ? L('pAgeAuto') : null}>
          <InputNumber value={computed !== null ? computed : (p.age ? Number(p.age) : undefined)} disabled={computed !== null} min={0} max={129} onChange={(v) => set('age', v == null ? '' : String(v))} style={{ width: '100%' }} placeholder={L('pAgePh')} />
        </Field>
        <div className="tp-col2">
          <Field label={L('pEnergy')}>
            <Radio.Group type="button" value={p.energy} onChange={(v) => set('energy', v)}>
              {ENERGY.map((o) => <Radio key={o.k} value={o.k}>{L(o.t)}</Radio>)}
            </Radio.Group>
          </Field>
        </div>
        <Field label={L('pDiet')}><Input value={p.diet} placeholder={L('pDietPh')} onChange={(v) => set('diet', v)} /></Field>
        <Field label={L('pNotes')}><Input value={p.notes} placeholder={L('pNotesPh')} onChange={(v) => set('notes', v)} /></Field>
        {err ? <div className="tp-coler">{err}</div> : null}
      </div>
    </Modal>
  );
}

function TravelPanel() {
  const [form, setForm] = useState(() => loadDraft());
  const [profiles, setProfiles] = useState(() => loadProfiles());
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const submittingRef = useRef(false);
  const timerRef = useRef(null);

  useEffect(() => { saveDraft(form); }, [form]);
  useEffect(() => { saveProfiles(profiles); }, [profiles]);
  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current); }, []);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const selCount = form.travelerIds.filter((id) => profiles.some((p) => p.id === id)).length;
  const effectivePeople = selCount > 0 ? selCount : (Number(form.people) || 0);
  const toggleTraveler = (id) => setForm((f) => ({ ...f, travelerIds: f.travelerIds.indexOf(id) >= 0 ? f.travelerIds.filter((x) => x !== id) : f.travelerIds.concat([id]) }));
  const removeProfile = (id) => { setProfiles((prev) => prev.filter((p) => p.id !== id)); setForm((f) => ({ ...f, travelerIds: f.travelerIds.filter((x) => x !== id) })); };
  const saveProfile = (p) => {
    setProfiles((prev) => prev.some((x) => x.id === p.id) ? prev.map((x) => (x.id === p.id ? p : x)) : prev.concat([p]));
    setForm((f) => ({ ...f, travelerIds: f.travelerIds.indexOf(p.id) >= 0 ? f.travelerIds : f.travelerIds.concat([p.id]) }));
    setEditing(null);
  };
  const goConversation = (sessionId, created) => {
    let opened = false;
    if (created && uiWorkspaceApi && typeof uiWorkspaceApi.openSession === 'function') { try { uiWorkspaceApi.openSession(sessionId); opened = true; } catch (e) { opened = false; } }
    if (!opened) { try { if (layoutApi && typeof layoutApi.selectPanel === 'function') layoutApi.selectPanel(null); } catch (e) { /* stay */ } }
    setBusy(false); submittingRef.current = false;
  };
  const submit = async () => {
    if (submittingRef.current) return;
    const hasRange = !!(form.range && form.range[0] && form.range[1]);
    if (!effectivePeople || !hasRange || !form.from || !form.to) { Message.error(L('errRequired')); return; }
    if (!apiSession) { Message.error(L('errNoRemote')); return; }
    submittingRef.current = true; setBusy(true);
    try {
      let sessionId = currentSessionId(); let created = false;
      if (!sessionId) { const res = await apiSession.create({}); sessionId = res && res.sessionId; if (!sessionId) throw new Error('no-session'); created = true; }
      const requestId = 'travel-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
      await apiSession.prompt({ requestId: requestId, sessionId: sessionId, mode: 'queue', content: [{ type: 'text', text: buildPrompt(form, profiles) }] }, new AbortController().signal);
      Message.success(L('btnApply') + ' ✓');
      timerRef.current = window.setTimeout(() => goConversation(sessionId, created), 850);
    } catch (e) { Message.error(friendlyError(e)); setBusy(false); submittingRef.current = false; }
  };
  const renderProfile = (p) => {
    const on = form.travelerIds.indexOf(p.id) >= 0;
    const age = effectiveAge(p);
    const meta = [p.role ? labelOf(ROLES, p.role) : '', age !== null ? age + (LANG === 'zh' ? ' 岁' : '') : '', '活力：' + labelOf(ENERGY, p.energy), p.diet || ''].filter(Boolean).join(' · ');
    return (
      <div key={p.id} className={'tp-prow' + (on ? ' is-on' : '')} onClick={() => toggleTraveler(p.id)}>
        <span onClick={(e) => e.stopPropagation()}><Checkbox checked={on} onChange={() => toggleTraveler(p.id)} /></span>
        <Avatar size={32} className="tp-ava">{(p.name || '?').trim().charAt(0).toUpperCase()}</Avatar>
        <div className="tp-pmain"><div className="tp-pname">{p.name}</div><div className="tp-pmeta">{meta || L('roleOther')}</div></div>
        <Button size="mini" type="text" onClick={(e) => { e.stopPropagation(); setEditing({ ...p }); }}>{L('editProfile')}</Button>
        <Button size="mini" type="text" status="danger" onClick={(e) => { e.stopPropagation(); removeProfile(p.id); }}>{L('deleteProfile')}</Button>
      </div>
    );
  };

  const rangeText = (form.range && form.range[0]) ? (form.range[0].slice(0, 10) + ' → ' + (form.range[1] || '').slice(0, 10)) : L('tbd');
  const summary = [form.from || L('tbd'), '→', form.to || L('tbd'), '·', rangeText, '·', (effectivePeople || 0) + ' ' + L('unitPeople')];

  return (
    <div className="tp-page">
      <div className="tp-wrap">
        <div className="tp-hero">
          <span className="tp-badge">✦ {L('brandBadge')}</span>
          <h2 className="tp-title">{L('pageTitle')}</h2>
          <p className="tp-sub">{L('pageSubtitle')}</p>
        </div>
        <div className="tp-cols">
          <Card className="tp-card" title={L('secTrip')} bordered>
            <div className="tp-grid">
              <div className="tp-col2">
                <Field label={L('fRange')}>
                  <DatePicker.RangePicker
                    value={form.range[0] && form.range[1] ? form.range : []}
                    onChange={(vals) => set('range', [normalizeStamp(vals && vals[0], false), normalizeStamp(vals && vals[1], true)])}
                    showTime={{ format: 'HH:mm:ss', defaultValue: ['00:00:00', '23:59:59'] }}
                    format="YYYY-MM-DD HH:mm:ss"
                    style={{ width: '100%' }}
                    placeholder={[L('rangePh'), '']}
                  />
                </Field>
              </div>
              <Field label={L('fPeople')} hint={selCount > 0 ? L('peopleFromProfiles') : L('peopleHint')}><InputNumber value={selCount > 0 ? selCount : (form.people ? Number(form.people) : undefined)} min={1} max={30} disabled={selCount > 0} onChange={(v) => set('people', v == null ? '' : String(v))} style={{ width: '100%' }} placeholder="2" /></Field>
              <Field label={L('fBudget')}><Input value={form.budget} placeholder={L('budgetPlaceholder')} onChange={(v) => set('budget', v)} /></Field>
              <Field label={L('fFrom')}><Input value={form.from} placeholder={L('fromPlaceholder')} onChange={(v) => set('from', v)} /></Field>
              <Field label={L('fTo')}><Input value={form.to} placeholder={L('toPlaceholder')} onChange={(v) => set('to', v)} /></Field>
              <Field label={L('fTripType')}>
                <Radio.Group type="button" value={form.tripType} onChange={(v) => set('tripType', v)}>
                  {TRIP_TYPES.map((o) => <Radio key={o.k} value={o.k}>{L(o.t)}</Radio>)}
                </Radio.Group>
              </Field>
              <Field label={L('fPurpose')}>
                <Radio.Group type="button" value={form.mainPurpose} onChange={(v) => set('mainPurpose', v)}>
                  {PURPOSES.map((o) => <Radio key={o.k} value={o.k}>{L(o.t)}</Radio>)}
                </Radio.Group>
              </Field>
              <div className="tp-col2">
                <Field label={L('fMustSee')}>
                  <Input.TextArea value={form.mustSee} placeholder={L('mustSeePh')} onChange={(v) => set('mustSee', v)} autoSize={{ minRows: 2, maxRows: 4 }} />
                </Field>
              </div>
              <div className="tp-col2">
                <Field label={L('fMustEat')}>
                  <Input.TextArea value={form.mustEat} placeholder={L('mustEatPh')} onChange={(v) => set('mustEat', v)} autoSize={{ minRows: 2, maxRows: 4 }} />
                </Field>
              </div>
            </div>
          </Card>
          <Card className="tp-card" bordered title={<span className="tp-ptitle">{L('secPeople')}<span className="tp-count">{selCount > 0 ? fmt('selectedCount', selCount) : L('noneSelected')}</span></span>} extra={<Button size="small" type="primary" onClick={() => setEditing({ id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: '', role: 'self', birth: '', age: '', energy: 'normal', diet: '', notes: '' })}>+ {L('addProfile')}</Button>}>
            {profiles.length === 0 ? <Empty description={L('noProfiles')} /> : <div className="tp-plist">{profiles.map(renderProfile)}</div>}
          </Card>
        </div>
        <div className="tp-bar">
          <div className="tp-summary">{summary.map((s, i) => <span key={i} className={i % 2 === 0 ? 'tp-sumv' : 'tp-sums'}>{s}</span>)}</div>
          <Button type="primary" loading={busy} onClick={submit}>{busy ? L('busy') : L('btnApply')}</Button>
        </div>
        <div className="tp-hint">{L('hint')}</div>
      </div>
      {editing ? <ProfileEditor profile={editing} onSave={saveProfile} onCancel={() => setEditing(null)} /> : null}
    </div>
  );
}

const PANEL_CSS = `
.tp-page{box-sizing:border-box;width:100%;height:100%;overflow:auto;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary)}
.tp-wrap{max-width:1080px;margin:0 auto;padding:26px 24px 40px}
.tp-hero{position:relative;overflow:hidden;border-radius:16px;padding:22px 24px;margin-bottom:18px;
  background:linear-gradient(135deg,rgba(var(--primary-6),0.14),rgba(var(--primary-6),0.02) 60%);
  border:1px solid rgba(var(--primary-6),0.22)}
.tp-badge{display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:700;color:rgb(var(--primary-6));
  background:rgba(var(--primary-6),0.12);border-radius:999px;padding:4px 11px;margin-bottom:10px}
.tp-title{margin:0;font-size:24px;line-height:1.22;font-weight:800;letter-spacing:-.02em}
.tp-sub{margin:8px 0 0;color:var(--dsw-alias-label-secondary);font-size:13px}
.tp-cols{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:18px;align-items:start}
@media (max-width:860px){.tp-cols{grid-template-columns:minmax(0,1fr)}}
.tp-card{border-radius:16px!important}
.tp-grid{display:grid;grid-template-columns:1fr 1fr;gap:16px 16px}
.tp-col2{grid-column:1/-1}
.tp-field{display:flex;flex-direction:column;gap:7px;min-width:0}
.tp-label{font-size:12.5px;font-weight:600;color:var(--dsw-alias-label-primary)}
.tp-fhint{font-weight:400;color:var(--dsw-alias-label-secondary);margin-left:8px;font-size:11px}
.tp-ptitle{display:inline-flex;align-items:center;gap:8px}
.tp-count{font-size:11px;font-weight:700;color:rgb(var(--primary-6));background:rgba(var(--primary-6),0.12);border-radius:999px;padding:1px 9px}
.tp-plist{display:flex;flex-direction:column;gap:9px}
.tp-prow{display:flex;align-items:center;gap:10px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;padding:9px 11px;cursor:pointer;transition:all .12s ease;background:var(--dsw-alias-bg-layer-2)}
.tp-prow:hover{border-color:var(--dsw-alias-border-l2)}
.tp-prow.is-on{border-color:rgb(var(--primary-6));background:rgba(var(--primary-6),0.06)}
.tp-ava{background:rgb(var(--primary-6))!important;color:#fff!important;font-weight:700}
.tp-pmain{flex:1 1 auto;min-width:0}
.tp-pname{font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tp-pmeta{font-size:11px;color:var(--dsw-alias-label-secondary);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tp-bar{position:sticky;bottom:0;z-index:20;margin-top:18px;display:flex;align-items:center;gap:14px;flex-wrap:wrap;
  background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1);border-radius:14px;padding:12px 16px;
  box-shadow:0 -2px 16px rgba(0,0,0,.08)}
.tp-summary{flex:1 1 240px;min-width:0;display:flex;align-items:center;gap:7px;flex-wrap:wrap;font-size:12.5px;color:var(--dsw-alias-label-secondary)}
.tp-sumv{color:var(--dsw-alias-label-primary);font-weight:700}
.tp-sums{opacity:.5}
.tp-hint{margin-top:14px;color:var(--dsw-alias-label-secondary);font-size:11.5px;line-height:1.6}
.tp-mgrid{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.tp-coler{grid-column:1/-1;color:rgb(var(--danger-6));font-size:12px}
`;

export { TravelPanel, PANEL_CSS };
export function createClient() {
  return {
    name: 'travel-planner',
    inject: ['slots'],
    apply(ctx) {
      ctx.effect(() => {
        if (typeof document === 'undefined') return () => {};
        const el = document.createElement('style');
        el.setAttribute('data-plugin', NS + '-panel');
        el.textContent = PANEL_CSS;
        document.head.appendChild(el);
        return () => { if (el.parentNode) el.parentNode.removeChild(el); };
      }, 'travel-planner-panel-css');

      ctx.effect(() => {
        if (typeof document === 'undefined') return () => {};
        const body = document.body;
        const sync = () => { try { body.setAttribute('arco-theme', body.hasAttribute('data-ds-dark-theme') ? 'dark' : 'light'); } catch (e) { /* ignore */ } };
        sync();
        let mo;
        try { mo = new MutationObserver(sync); mo.observe(body, { attributes: true, attributeFilter: ['data-ds-dark-theme', 'class', 'style'] }); } catch (e) { /* ignore */ }
        return () => { try { if (mo) mo.disconnect(); } catch (e) { /* ignore */ } };
      }, 'travel-planner-arco-theme');

      ctx.inject(['remote', 'remote.session'], (sub) => { try { apiSession = sub.remote && sub.remote.session; } catch (e) { apiSession = undefined; } return () => { apiSession = undefined; }; });
      ctx.inject(['layout'], (sub) => { try { layoutApi = sub.layout; } catch (e) { layoutApi = undefined; } return () => { layoutApi = undefined; }; });
      ctx.inject(['uiWorkspace'], (sub) => { try { uiWorkspaceApi = sub.uiWorkspace; } catch (e) { uiWorkspaceApi = undefined; } return () => { uiWorkspaceApi = undefined; }; });

      ctx.slots.inject('sidebar.panellist', () => ctx.slots.register(
        { name: 'sidebar.panellist', id: 'travel', order: 30, label: () => L('sidebarLabel') },
        (p) => React.createElement(TravelIcon, { size: p && typeof p.size === 'number' ? p.size : 20, active: p && p.active })
      ));
      ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: 'travel' }, TravelPanel));
    },
  };
}
