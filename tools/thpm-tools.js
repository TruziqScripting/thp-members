/* THP Tools voor THP Members: Habit tracker, To do en Notes. Lazy geladen via addons.js (src van de 'tools'-add-on).
   Data per lid in Supabase (RLS member_id = auth.uid()): habits + habit_logs, todos, notes. Alleen ctx.sb (publishable client).
   Routes (onder ctx.base, standaard #/tools; in THP Members #/academy): <base> · /habits · /todo · /notes · /notes/<id|new>.
   In THP Members mount thpm-academy.js deze module voor #/academy/habits|todo|notes (THP Academy › THP Tools). */
(() => {
'use strict';
const BASE = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '') || 'tools/', V = '1';
const PILLARS = ['Academy', 'Lifestyle', 'Movement', 'Apparel'];
const I = {
  habit: '<path d="M12 21a8 8 0 1 1 0-16 8 8 0 0 1 0 16z"/><path d="m8.5 13 2.5 2.5 4.5-5"/><path d="M12 5V3"/>',
  todo: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="m8 12 3 3 5-6"/>',
  note: '<path d="M5 3.5h10l4 4v13H5z"/><path d="M14.5 3.5v4.5H19M8.5 12.5h7M8.5 16h5"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>',
  left: '<path d="m15 6-6 6 6 6"/>', right: '<path d="m9 6 6 6-6 6"/>', trash: '<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>',
  pin: '<path d="M9 3.5h6l-1 6 3.5 3.5h-11L10 9.5z"/><path d="M12 13v7.5"/>', search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>', flame: '<path d="M12 21c-4 0-6.5-2.6-6.5-6 0-4 3.5-5.5 3.5-9.5 3 1.5 4.5 4 4.5 6 1-.5 1.8-1.6 2-3 1.8 1.6 3 4 3 6.5 0 3.4-2.5 6-6.5 6z"/>'
};
const ic = (n, c = 'ic') => `<svg class="${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n] || ''}</svg>`;
const load = (tag, a) => new Promise((ok, no) => document.head.append(Object.assign(document.createElement(tag), a, { onload: ok, onerror: no })));
const D = () => THPM.toolsDate;
const WD = ['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'];
const dl = (s, o) => new Date(s + 'T12:00:00Z').toLocaleDateString('nl-NL', o || { day: 'numeric', month: 'short' });
const byOrder = (a, b) => (a.sort - b.sort) || String(a.created_at).localeCompare(String(b.created_at));
let C = null, el = null, user = null, B = '#/tools', HOME = '#/home', BL = 'Tools';
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const bad = r => { if (!r.error) return false; console.error('Tools', r.error); (C.toast || alert)('Opslaan mislukt'); return true; };
const back = (h, t) => `<a class="app-back" href="${h}">${ic('left')}<span>${t}</span></a>`;
const head = (t, extra = '') => back(B, BL) + `<div class="tl-head"><h1 class="h1">${t}</h1>${extra}</div>`;
const pill = p => p ? `<span class="tl-pill">${esc(p)}</span>` : '';
const pillSel = v => `<label class="fl"><span>Pijler</span><select name="pillar"><option value="">Geen</option>${PILLARS.map(p => `<option${p === v ? ' selected' : ''}>${p}</option>`).join('')}</select></label>`;
const field = (lbl, name, v, a = '') => `<label class="fl"><span>${lbl}</span><input name="${name}" value="${esc(v == null ? '' : v)}" ${a}></label>`;

/* bottom sheet met formulier → Promise<object | 'del' | null> */
function sheet(title, body, del) {
  return new Promise(res => {
    const w = document.createElement('div'); w.className = 'sheet-wrap tl-sheet';
    w.innerHTML = `<form class="sheet" role="dialog" aria-modal="true" novalidate><div class="tl-sh-h"><b class="sh-t">${title}</b><button type="button" class="tl-ib" data-x aria-label="Sluiten">${ic('x')}</button></div>
      <div class="tl-sh-f">${body}</div><div class="tl-sh-b">${del ? `<button type="button" class="btn btn-ghost tl-del" data-del>${ic('trash')}Verwijderen</button>` : '<span></span>'}<button class="btn btn-primary">Opslaan</button></div></form>`;
    document.body.append(w); requestAnimationFrame(() => w.classList.add('open'));
    const f = w.firstChild, close = v => { w.classList.remove('open'); setTimeout(() => w.remove(), 200); res(v); };
    w.addEventListener('click', e => { if (e.target === w || e.target.closest('[data-x]')) close(null); else if (e.target.closest('[data-del]')) THPM.ui.confirm({ title: 'Verwijderen?', confirm: 'Verwijderen', danger: true }).then(ok => { if (ok) close('del'); }); });
    f.onsubmit = e => { e.preventDefault(); const t = f.querySelector('[name=title]'); if (t && !t.value.trim()) { t.focus(); return; } close(Object.fromEntries(new FormData(f))); };
  });
}

/* ───────── Hub ───────── */
const TOOLS = [
  ['habits', 'Habit tracker', 'habit', p => `${p.habits_done_today}/${p.habits_total} vandaag${p.best_streak ? ` · ${p.best_streak} d reeks` : ''}`],
  ['todo', 'To do', 'todo', p => `${p.todos_open} open${p.todos_overdue ? ` · ${p.todos_overdue} te laat` : ''}`],
  ['notes', 'Notes', 'note', p => `${p.notes} ${p.notes === 1 ? 'note' : 'notes'}`]
];
async function vHub() {
  el.innerHTML = back(HOME, 'Home') + `<h1 class="h1">Tools</h1><div class="hub-grid">${TOOLS.map(t => `<a class="hub-tile" href="${B}/${t[0]}" data-t="${t[0]}"><span class="ht-ic">${ic(t[2])}</span><span class="ht-tx"><b>${t[1]}</b><small data-line></small></span></a>`).join('')}</div>`;
  try { const p = await THPM.toolsProgress(C.sb); TOOLS.forEach(t => { const s = el.querySelector(`[data-t=${t[0]}] [data-line]`); if (s) s.textContent = t[3](p); }); } catch (e) { console.error('Tools', e); }
}

/* ───────── Habit tracker ───────── */
const H = { list: [], logs: {}, week: 0 };
const has = (id, d) => !!(H.logs[id] && H.logs[id].has(d));
const HC = 'id,title,pillar,target_per_week,archived,sort,created_at', OC = 'id,title,done,done_at,due_date,pillar,sort,created_at', NC = 'id,title,body,pinned,sort,created_at,updated_at';
function setHabits(list, logs) { H.list = list.sort(byOrder); H.logs = {}; logs.forEach(r => (H.logs[r.habit_id] = H.logs[r.habit_id] || new Set()).add(r.done_on)); }
function vHabits() {
  const t = D().today(), dow = (new Date(t + 'T12:00:00Z').getUTCDay() + 6) % 7, mon = D().add(t, 7 * H.week - dow);
  const days = WD.map((_, i) => D().add(mon, i)), act = H.list.filter(h => !h.archived), arch = H.list.filter(h => h.archived);
  const wc = h => days.filter(d => has(h.id, d)).length, st = h => D().streak(H.logs[h.id] || new Set(), t);
  const goal = act.reduce((n, h) => n + h.target_per_week, 0), got = act.reduce((n, h) => n + Math.min(wc(h), h.target_per_week), 0);
  const row = h => `<div class="card tl-hab" data-id="${h.id}"><div class="tl-hr">
      <button class="tl-ck${has(h.id, t) ? ' on' : ''}" data-a="hk" data-d="${t}" aria-label="Vandaag gedaan">${ic('check')}</button>
      <button class="tl-tx" data-a="hedit"><b>${esc(h.title)}</b><small>${ic('flame', 'ic tl-fl')}${st(h)} · ${wc(h)}/${h.target_per_week} week</small></button>${pill(h.pillar)}</div>
    <div class="tl-days">${days.map((d, i) => `<button class="tl-d${has(h.id, d) ? ' on' : ''}${d === t ? ' now' : ''}" data-a="hk" data-d="${d}"${d > t ? ' disabled' : ''} aria-label="${WD[i]} ${dl(d)}"><small>${WD[i]}</small><span>${+d.slice(8)}</span></button>`).join('')}</div></div>`;
  el.innerHTML = head('Habit tracker') + `<div class="stats"><div class="stat hot"><b>${act.filter(h => has(h.id, t)).length}/${act.length}</b><span>Vandaag</span></div>
      <div class="stat"><b>${act.length ? Math.max(...act.map(st)) : 0}</b><span>Beste reeks</span></div><div class="stat"><b>${goal ? Math.round(100 * got / goal) : 0}%</b><span>${H.week ? 'Die week' : 'Deze week'}</span></div></div>
    <div class="tl-week"><button class="tl-ib" data-a="wk" data-v="-1" aria-label="Vorige week">${ic('left')}</button><b>${dl(days[0])} – ${dl(days[6])}</b><button class="tl-ib" data-a="wk" data-v="1" aria-label="Volgende week"${H.week >= 0 ? ' disabled' : ''}>${ic('right')}</button></div>
    <div class="tl-stack">${act.map(row).join('')}</div>
    <form class="tl-add" data-f="habit"><input name="title" maxlength="120" placeholder="Nieuwe gewoonte" autocomplete="off" aria-label="Nieuwe gewoonte"><button class="btn btn-primary btn-sm" aria-label="Toevoegen">${ic('plus')}</button></form>
    ${arch.length ? `<div class="sec">Gearchiveerd</div><div class="list">${arch.map(h => `<button class="li" data-id="${h.id}" data-a="hedit"><span class="li-tx"><b>${esc(h.title)}</b></span>${pill(h.pillar)}</button>`).join('')}</div>` : ''}`;
}
async function habitToggle(id, d) {
  const s = H.logs[id] = H.logs[id] || new Set(), on = !s.has(d);
  on ? s.add(d) : s.delete(d); vHabits();
  const r = on ? await C.sb.from('habit_logs').upsert({ habit_id: id, done_on: d }, { onConflict: 'habit_id,done_on', ignoreDuplicates: true })
    : await C.sb.from('habit_logs').delete().eq('habit_id', id).eq('done_on', d);
  if (bad(r)) { on ? s.delete(d) : s.add(d); vHabits(); }
}
async function habitEdit(id) {
  const h = H.list.find(x => x.id === id); if (!h) return;
  const v = await sheet('Gewoonte', field('Naam', 'title', h.title, 'maxlength="120" required') + pillSel(h.pillar)
    + `<label class="fl"><span>Doel per week</span><select name="target_per_week">${[7, 6, 5, 4, 3, 2, 1].map(n => `<option value="${n}"${n === h.target_per_week ? ' selected' : ''}>${n === 7 ? 'Elke dag' : n + '× per week'}</option>`).join('')}</select></label>
      <label class="tl-sw"><span>Gearchiveerd</span><input type="checkbox" name="archived"${h.archived ? ' checked' : ''}></label>`, true);
  if (!v) return;
  if (v === 'del') { if (!bad(await C.sb.from('habits').delete().eq('id', id))) { H.list = H.list.filter(x => x !== h); delete H.logs[id]; } return vHabits(); }
  const p = { title: v.title.trim(), pillar: v.pillar || null, target_per_week: +v.target_per_week, archived: !!v.archived };
  if (!bad(await C.sb.from('habits').update(p).eq('id', id))) Object.assign(h, p);
  vHabits();
}
async function habitAdd(f) {
  const title = f.title.value.trim(); if (!title) return f.title.focus();
  const r = await C.sb.from('habits').insert({ title, sort: H.list.reduce((m, h) => Math.max(m, h.sort), 0) + 1 }).select(HC).single();
  if (!bad(r)) { H.list.push(r.data); vHabits(); const i = el.querySelector('[data-f=habit] input'); if (i) i.focus(); }
}

/* ───────── To do ───────── */
const O = { list: [], f: 'open', p: '' };
const dueTx = (d, t) => !d ? '' : d < t ? `Te laat · ${dl(d)}` : d === t ? 'Vandaag' : d === D().add(t, 1) ? 'Morgen' : dl(d, { weekday: 'short', day: 'numeric', month: 'short' });
function vTodo() {
  const t = D().today(), open = O.list.filter(x => !x.done), inP = x => !O.p || x.pillar === O.p;
  const sets = { open: open, today: open.filter(x => x.due_date && x.due_date <= t), done: O.list.filter(x => x.done) };
  const rows = sets[O.f].filter(inP).sort(O.f === 'done' ? (a, b) => String(b.done_at).localeCompare(String(a.done_at))
    : (a, b) => (a.due_date || '9').localeCompare(b.due_date || '9') || byOrder(a, b));
  const used = PILLARS.filter(p => O.list.some(x => x.pillar === p));
  const chip = (k, lbl, a = 'tf') => `<button class="chip${(a === 'tf' ? O.f : O.p) === k ? ' on' : ''}" data-a="${a}" data-v="${k}">${lbl}</button>`;
  el.innerHTML = head('To do') + `<form class="tl-add tl-add2" data-f="todo"><input name="title" maxlength="300" placeholder="Nieuwe taak" autocomplete="off" aria-label="Nieuwe taak">
      <input type="date" name="due_date" aria-label="Deadline"><select name="pillar" aria-label="Pijler"><option value="">Pijler</option>${PILLARS.map(p => `<option>${p}</option>`).join('')}</select>
      <button class="btn btn-primary btn-sm" aria-label="Toevoegen">${ic('plus')}</button></form>
    <div class="chips scroll">${chip('open', `Open ${sets.open.length}`)}${chip('today', `Vandaag ${sets.today.length}`)}${chip('done', `Gedaan ${sets.done.length}`)}</div>
    ${used.length ? `<div class="chips scroll tl-pf">${chip('', 'Alle', 'tp')}${used.map(p => chip(p, p, 'tp')).join('')}</div>` : ''}
    ${rows.length ? `<div class="list">${rows.map(x => `<div class="li tl-todo${x.done ? ' done' : ''}${!x.done && x.due_date && x.due_date < t ? ' late' : ''}" data-id="${x.id}">
        <button class="tl-ck sm${x.done ? ' on' : ''}" data-a="tk" aria-label="${x.done ? 'Niet gedaan' : 'Gedaan'}">${ic('check')}</button>
        <button class="li-tx" data-a="tedit"><b>${esc(x.title)}</b>${x.due_date ? `<small class="tl-due">${dueTx(x.due_date, t)}</small>` : ''}</button>${pill(x.pillar)}</div>`).join('')}</div>`
      : `<div class="empty sm">${ic('todo', 'ic empty-ic')}<b>${O.f === 'done' ? 'Nog niets afgerond' : 'Niets open'}</b></div>`}
    ${O.f === 'done' && sets.done.length ? `<button class="btn btn-ghost btn-sm tl-clear" data-a="tclear">${ic('trash')}Voltooide wissen</button>` : ''}`;
}
async function todoAdd(f) {
  const title = f.title.value.trim(); if (!title) return f.title.focus();
  const r = await C.sb.from('todos').insert({ title, due_date: f.due_date.value || null, pillar: f.pillar.value || null, sort: O.list.reduce((m, x) => Math.max(m, x.sort), 0) + 1 })
    .select(OC).single();
  if (bad(r)) return;
  O.list.push(r.data); if (O.f === 'done') O.f = 'open'; vTodo(); const i = el.querySelector('[data-f=todo] input'); if (i) i.focus();
}
async function todoToggle(id) {
  const x = O.list.find(o => o.id === id); if (!x) return;
  const old = { done: x.done, done_at: x.done_at }, p = { done: !x.done, done_at: x.done ? null : new Date().toISOString() };
  Object.assign(x, p); vTodo();
  if (bad(await C.sb.from('todos').update(p).eq('id', id))) { Object.assign(x, old); vTodo(); }
}
async function todoEdit(id) {
  const x = O.list.find(o => o.id === id); if (!x) return;
  const v = await sheet('Taak', field('Taak', 'title', x.title, 'maxlength="300" required') + field('Deadline', 'due_date', x.due_date, 'type="date"') + pillSel(x.pillar), true);
  if (!v) return;
  if (v === 'del') { if (!bad(await C.sb.from('todos').delete().eq('id', id))) O.list = O.list.filter(o => o !== x); return vTodo(); }
  const p = { title: v.title.trim(), due_date: v.due_date || null, pillar: v.pillar || null };
  if (!bad(await C.sb.from('todos').update(p).eq('id', id))) Object.assign(x, p);
  vTodo();
}
async function todoClear() {
  if (!(await THPM.ui.confirm({ title: 'Alle voltooide taken wissen?', confirm: 'Wissen', danger: true }))) return;
  if (!bad(await C.sb.from('todos').delete().eq('done', true))) { O.list = O.list.filter(x => !x.done); vTodo(); }
}

/* ───────── Notes ───────── */
const N = { list: [], q: '', cur: null, timer: 0, saving: null };
const nTitle = n => n.title.trim() || n.body.trim().split('\n')[0].slice(0, 80) || 'Zonder titel';
function noteRows() {
  const q = N.q.trim().toLowerCase(), rows = N.list.filter(n => !q || (n.title + '\n' + n.body).toLowerCase().includes(q))
    .sort((a, b) => (b.pinned - a.pinned) || String(b.updated_at).localeCompare(String(a.updated_at)));
  return rows.length ? `<div class="list">${rows.map(n => `<a class="li" href="${B}/notes/${n.id}">${n.pinned ? ic('pin', 'ic tl-pin') : ''}<span class="li-tx"><b>${esc(nTitle(n))}</b><small>${esc((n.title.trim() ? n.body : n.body.split('\n').slice(1).join(' ')).replace(/\s+/g, ' ').slice(0, 90)) || '&nbsp;'}</small></span><span class="li-meta">${new Date(n.updated_at).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' })}</span></a>`).join('')}</div>`
    : `<div class="empty sm">${ic('note', 'ic empty-ic')}<b>${q ? 'Niets gevonden' : 'Nog geen notes'}</b></div>`;
}
function vNotes() {
  el.innerHTML = head('Notes', `<a class="btn btn-primary btn-sm" href="${B}/notes/new">${ic('plus')}Nieuw</a>`)
    + `<label class="tl-search">${ic('search')}<input type="search" data-f="nq" placeholder="Zoeken" value="${esc(N.q)}" aria-label="Zoeken"></label><div data-nl>${noteRows()}</div>`;
}
function vNote(id) {
  const n = id === 'new' ? { id: null, title: '', body: '', pinned: false } : N.list.find(x => x.id === id);
  if (!n) { el.innerHTML = back(B + '/notes', 'Notes') + `<div class="empty">${ic('note', 'ic empty-ic')}<b>Note niet gevonden</b></div>`; return; }
  N.cur = n;
  el.innerHTML = back(B + '/notes', 'Notes') + `<div class="tl-ed"><div class="tl-edbar"><span class="mute small" data-st></span>
      <button class="tl-ib${n.pinned ? ' on' : ''}" data-a="npin" aria-label="Vastzetten">${ic('pin')}</button><button class="tl-ib" data-a="ndel" aria-label="Verwijderen">${ic('trash')}</button></div>
    <input class="tl-nt" data-f="nt" maxlength="200" placeholder="Titel" value="${esc(n.title)}" aria-label="Titel">
    <textarea class="tl-nb" data-f="nb" maxlength="20000" placeholder="Schrijf…" aria-label="Note">${esc(n.body)}</textarea></div>`;
  const ta = el.querySelector('.tl-nb'); grow(ta); if (!n.id) el.querySelector('.tl-nt').focus();
}
const grow = ta => { ta.style.height = 'auto'; ta.style.height = Math.max(240, ta.scrollHeight) + 'px'; };
const status = t => { const s = el && el.querySelector('[data-st]'); if (s) s.textContent = t; };
function noteSchedule() { clearTimeout(N.timer); status(''); N.timer = setTimeout(noteSave, 600); }
async function noteSave() {
  clearTimeout(N.timer); N.timer = 0;
  const n = N.cur; if (!n) return;
  if (N.saving) await N.saving;
  const p = { title: n.title, body: n.body };
  if (!n.id && !(p.title.trim() || p.body.trim())) return;
  N.saving = (async () => {
    const r = n.id ? await C.sb.from('notes').update(p).eq('id', n.id).select('updated_at').single()
      : await C.sb.from('notes').insert({ ...p, pinned: n.pinned }).select(NC).single();
    if (bad(r)) return status('Niet opgeslagen');
    if (!n.id) { Object.assign(n, r.data, p); N.list.push(n); if (location.hash === B + '/notes/new') history.replaceState(null, '', B + '/notes/' + n.id); }
    else n.updated_at = r.data.updated_at;
    status('Opgeslagen');
  })();
  await N.saving; N.saving = null;
}
async function noteLeave() {   // bij navigeren: openstaande wijziging opslaan, lege note opruimen
  const n = N.cur; if (!n) return; N.cur = null;
  if (N.timer) { N.cur = n; await noteSave(); N.cur = null; } else if (N.saving) await N.saving;
  if (n.id && !n.title.trim() && !n.body.trim() && !bad(await C.sb.from('notes').delete().eq('id', n.id))) N.list = N.list.filter(x => x !== n);
}
async function notePin() {
  const n = N.cur; n.pinned = !n.pinned; el.querySelector('[data-a=npin]').classList.toggle('on', n.pinned);
  if (n.id && bad(await C.sb.from('notes').update({ pinned: n.pinned }).eq('id', n.id))) { n.pinned = !n.pinned; el.querySelector('[data-a=npin]').classList.toggle('on', n.pinned); }
}
async function noteDel() {
  const n = N.cur; if (!(await THPM.ui.confirm({ title: 'Note verwijderen?', confirm: 'Verwijderen', danger: true }))) return;
  clearTimeout(N.timer); N.timer = 0; if (N.saving) await N.saving;
  if (n.id && bad(await C.sb.from('notes').delete().eq('id', n.id))) return;
  N.list = N.list.filter(x => x !== n); N.cur = null; location.hash = B + '/notes';
}

/* ───────── events (gedelegeerd op el) ───────── */
const ACT = {
  wk: b => { H.week = Math.min(0, H.week + +b.dataset.v); vHabits(); },
  hk: b => habitToggle(b.closest('[data-id]').dataset.id, b.dataset.d),
  hedit: b => habitEdit(b.closest('[data-id]').dataset.id),
  tf: b => { O.f = b.dataset.v; vTodo(); }, tp: b => { O.p = b.dataset.v; vTodo(); },
  tk: b => todoToggle(b.closest('[data-id]').dataset.id), tedit: b => todoEdit(b.closest('[data-id]').dataset.id), tclear: todoClear,
  npin: notePin, ndel: noteDel
};
function bind(node) {
  if (node._tl) return; node._tl = 1;
  node.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && node.contains(b) && !b.disabled && ACT[b.dataset.a]) { e.preventDefault(); ACT[b.dataset.a](b); } });
  node.addEventListener('submit', e => { const f = e.target.closest('[data-f]'); if (!f) return; e.preventDefault(); (f.dataset.f === 'habit' ? habitAdd : todoAdd)(f); });
  node.addEventListener('input', e => {
    const k = e.target.dataset.f;
    if (k === 'nq') { N.q = e.target.value; node.querySelector('[data-nl]').innerHTML = noteRows(); }
    else if ((k === 'nt' || k === 'nb') && N.cur) { N.cur[k === 'nt' ? 'title' : 'body'] = e.target.value; if (k === 'nb') grow(e.target); noteSchedule(); }
  });
}

THPM.register({ id: 'thp-tools', async mount(target, ctx) {
  await noteLeave(); if (ctx.onLeave) ctx.onLeave(() => { noteLeave(); });
  if (!document.querySelector('link[href*="tools.css"]')) document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: BASE + 'tools.css?v=' + V }));
  const uid = ctx.user && ctx.user.id, [tool, id] = String(ctx.route || '').split('/'), node = document.createElement('div');
  node.className = 'tl'; node.innerHTML = '<div class="skel"></div>'; target.replaceChildren(node);
  const show = () => { if (!target.isConnected) return false; C = ctx; B = ctx.base || '#/tools'; HOME = ctx.home || '#/home'; BL = ctx.baseLabel || 'Tools'; el = node; bind(el); return true; };  // alleen een zichtbare mount tekent
  try {
    if (!ctx.sb || !uid) throw new Error('niet ingelogd');
    if (user !== uid) { user = uid; Object.assign(H, { list: [], logs: {}, week: 0 }); Object.assign(O, { list: [], f: 'open', p: '' }); Object.assign(N, { list: [], q: '' }); }
    if (!THPM.toolsProgress) await load('script', { src: BASE + 'progress.js?v=' + V });
    C = C || ctx;
    const sb = ctx.sb, get = (t, c) => sb.from(t).select(c).then(r => { if (r.error) throw r.error; return r.data; });
    if (tool === 'habits') { const [a, b] = await Promise.all([get('habits', HC), sb.from('habit_logs').select('habit_id,done_on').gte('done_on', D().add(D().today(), -400)).then(r => { if (r.error) throw r.error; return r.data; })]); if (show()) { setHabits(a, b); vHabits(); } }
    else if (tool === 'todo') { const a = await get('todos', OC); if (show()) { O.list = a; vTodo(); } }
    else if (tool === 'notes') { const a = id && N.list.length ? N.list : await get('notes', NC); if (show()) { N.list = a; id ? vNote(id) : vNotes(); } }
    else if (show()) await vHub();
  } catch (e) { console.error('Tools', e); if (show()) el.innerHTML = back(tool ? B : HOME, tool ? BL : 'Home') + `<div class="empty">${ic('todo', 'ic empty-ic')}<b>Tools konden niet laden</b></div>`; }
} });
addEventListener('pagehide', () => { if (N.timer) noteSave(); });
})();
