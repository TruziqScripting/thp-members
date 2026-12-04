/* THP Tools: Habit tracker, To do en Notes. Lazy geladen via addons.js (src van de slots habits/todo/notes en van 'thp-tools').
   Data per lid in Supabase (RLS member_id = auth.uid()): habits + habit_logs, todos + todo_lists, notes. Alleen ctx.sb (publishable client).
   THP Members: slots #/a/habits · #/a/todo[/lists] · #/a/notes[/<id|new>] (host tekent terugknop + titel).
   Andere host (bijv. Command Center): add-on 'thp-tools' met ctx.base → <base> · /habits · /todo[/lists] · /notes[/<id|new>]. */
(() => {
'use strict';
const BASE = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '') || 'tools/', V = '24';
const PILLARS = ['Academy', 'Lifestyle', 'Movement'];   // Apparel is mode/merch, geen ontwikkelpijler: niet meer aangeboden
/* Keuzelijst pijler: alleen PILLARS; een bestaande andere waarde (bijv. oud 'Apparel') blijft als huidige optie staan, zodat opslaan hem niet stil wist */
const pilOpts = v => (v && !PILLARS.includes(v) ? [...PILLARS, v] : PILLARS);
const I = {
  habit: '<path d="M12 21a8 8 0 1 1 0-16 8 8 0 0 1 0 16z"/><path d="m8.5 13 2.5 2.5 4.5-5"/><path d="M12 5V3"/>',
  todo: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="m8 12 3 3 5-6"/>',
  note: '<path d="M5 3.5h10l4 4v13H5z"/><path d="M14.5 3.5v4.5H19M8.5 12.5h7M8.5 16h5"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>',
  left: '<path d="m15 6-6 6 6 6"/>', right: '<path d="m9 6 6 6-6 6"/>', trash: '<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>',
  pin: '<path d="M9 3.5h6l-1 6 3.5 3.5h-11L10 9.5z"/><path d="M12 13v7.5"/>', search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>', up: '<path d="m6 15 6-6 6 6"/>', down: '<path d="m6 9 6 6 6-6"/>', sort: '<path d="M7 4v16M3.5 16.5 7 20l3.5-3.5M17 20V4M13.5 7.5 17 4l3.5 3.5"/>', flame: '<path d="M12 21c-4 0-6.5-2.6-6.5-6 0-4 3.5-5.5 3.5-9.5 3 1.5 4.5 4 4.5 6 1-.5 1.8-1.6 2-3 1.8 1.6 3 4 3 6.5 0 3.4-2.5 6-6.5 6z"/>'
};
const ic = (n, c = 'ic') => `<svg class="${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n] || ''}</svg>`;
const load = (tag, a) => new Promise((ok, no) => document.head.append(Object.assign(document.createElement(tag), a, { onload: ok, onerror: no })));
const D = () => THPM.toolsDate;
const WD = ['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'];
const dl = (s, o) => new Date(s + 'T12:00:00Z').toLocaleDateString('nl-NL', o || { day: 'numeric', month: 'short' });
const byOrder = (a, b) => (a.sort - b.sort) || String(a.created_at).localeCompare(String(b.created_at));
let C = null, el = null, user = null, B = '#/tools', HOME = '#/home', BL = 'Tools', SLOT = false;
const R = (t, x = '') => (SLOT ? '#/a/' + t : B + '/' + t) + (x ? '/' + x : '');
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* Dialogen via de host (THPM.ui, in het CC THP.ui: confirm/alert/prompt/toast, Promise); anders een eigen sheet. Nooit native. */
const ui = () => (window.THPM && THPM.ui) || (window.THP && THP.ui) || thpUiFallback();
const ask = (title, message, confirm = 'Verwijderen') => ui().confirm({ title, message, confirm, cancel: 'Annuleren', danger: true });
const toast = m => (C && C.toast ? C.toast(m) : ui().toast(m));
const bad = r => { if (!r.error) return false; console.error('Tools', r.error); toast('Opslaan mislukt. Probeer het opnieuw.'); return true; };
const back = (h, t) => `<a class="app-back" href="${h}">${ic('left')}<span>${t}</span></a>`;
// in een host-slot (#/a/<id>) tekent de host terugknop + titel; subpagina's krijgen een eigen terug + h2
const head = (t, extra = '', up) => SLOT ? (up ? back(up[0], up[1]) + `<div class="tl-head"><h2 class="tl-h2">${t}</h2>${extra}</div>` : extra ? `<div class="tl-head">${extra}</div>` : '')
  : back(up ? up[0] : B, up ? up[1] : BL) + `<div class="tl-head"><h1 class="h1">${t}</h1>${extra}</div>`;
const pill = p => p ? `<span class="tl-pill">${esc(p)}</span>` : '';
const opts = (list, v) => list.map(([k, t]) => `<option value="${esc(k)}"${String(k) === String(v == null ? '' : v) ? ' selected' : ''}>${esc(t)}</option>`).join('');
const pillSel = v => `<label class="fl"><span>Pijler</span><select name="pillar"><option value="">Geen</option>${pilOpts(v).map(p => `<option${p === v ? ' selected' : ''}>${esc(p)}</option>`).join('')}</select></label>`;
const field = (lbl, name, v, a = '') => `<label class="fl"><span>${lbl}</span><input name="${name}" value="${esc(v == null ? '' : v)}" ${a}></label>`;

/* bottom sheet met formulier → Promise<object | 'del' | null>; del = naam van het item (bevestigen via ask) */
function sheet(title, body, del, on) {
  return new Promise(res => {
    const w = document.createElement('div'); w.className = 'sheet-wrap tl-sheet';
    w.innerHTML = `<form class="sheet" role="dialog" aria-modal="true" novalidate><div class="tl-sh-h"><b class="sh-t">${title}</b><button type="button" class="tl-ib" data-x aria-label="Sluiten">${ic('x')}</button></div>
      <div class="tl-sh-f">${body}</div><div class="tl-sh-b">${del ? `<button type="button" class="btn btn-ghost tl-del" data-del>${ic('trash')}Verwijderen</button>` : '<span></span>'}<button class="btn btn-primary">Opslaan</button></div></form>`;
    document.body.append(w); requestAnimationFrame(() => w.classList.add('open'));
    const f = w.firstChild, close = v => { w.classList.remove('open'); setTimeout(() => w.remove(), 200); res(v); };
    w.addEventListener('click', e => { if (on && on(e)) return; if (e.target === w || e.target.closest('[data-x]')) close(null); else if (e.target.closest('[data-del]')) ask(title + ' verwijderen?', `“${del}” wordt verwijderd. Dit kun je niet ongedaan maken.`).then(y => { if (y) close('del'); }); });
    f.onsubmit = e => { e.preventDefault(); const t = f.querySelector('[name=title]'); if (t && !t.value.trim()) { t.focus(); return; } close(Object.fromEntries(new FormData(f))); };
  });
}


/* ───────── Hub (alleen bij route '' van 'thp-tools') ───────── */
const TOOLS = [
  ['habits', 'Habit tracker', 'habit', p => `${p.habits_done_today}/${p.habits_total} vandaag${p.best_streak ? `, ${p.best_streak} d reeks` : ''}`],
  ['todo', 'To do', 'todo', p => `${p.todos_open} open${p.todos_overdue ? `, ${p.todos_overdue} te laat` : ''}`],
  ['notes', 'Notes', 'note', p => `${p.notes} ${p.notes === 1 ? 'note' : 'notes'}`]
];
async function vHub() {
  el.innerHTML = back(HOME, 'Home') + `<h1 class="h1">Tools</h1><div class="hub-grid">${TOOLS.map(t => `<a class="hub-tile" href="${R(t[0])}" data-t="${t[0]}"><span class="ht-ic">${ic(t[2])}</span><span class="ht-tx"><b>${t[1]}</b><small data-line></small></span></a>`).join('')}</div>`;
  try { const p = await THPM.toolsProgress(C.sb); TOOLS.forEach(t => { const s = el.querySelector(`[data-t=${t[0]}] [data-line]`); if (s) s.textContent = t[3](p); }); } catch (e) { console.error('Tools', e); }
}

/* ───────── Habit tracker ───────── */
const H = { list: [], logs: {}, week: 0 };
const has = (id, d) => !!(H.logs[id] && H.logs[id].has(d));
const HC = 'id,title,pillar,target_per_week,archived,sort,created_at', OC = 'id,title,done,done_at,due_date,pillar,priority,list_id,sort,created_at',
  LC = 'id,title,sort,created_at', NC = 'id,title,body,pinned,sort,tags,pillar,created_at,updated_at';
function setHabits(list, logs) { H.list = list.sort(byOrder); H.logs = {}; logs.forEach(r => (H.logs[r.habit_id] = H.logs[r.habit_id] || new Set()).add(r.done_on)); }
function vHabits() {
  const t = D().today(), dow = (new Date(t + 'T12:00:00Z').getUTCDay() + 6) % 7, mon = D().add(t, 7 * H.week - dow);
  const days = WD.map((_, i) => D().add(mon, i)), act = H.list.filter(h => !h.archived), arch = H.list.filter(h => h.archived);
  const wc = h => days.filter(d => has(h.id, d)).length, st = h => D().streak(H.logs[h.id] || new Set(), t);
  const goal = act.reduce((n, h) => n + h.target_per_week, 0), got = act.reduce((n, h) => n + Math.min(wc(h), h.target_per_week), 0);
  const row = h => `<div class="li tl-hab" data-id="${h.id}">
      <button class="tl-ck sm${has(h.id, t) ? ' on' : ''}" data-a="hk" data-d="${t}" aria-label="${esc(h.title)}: vandaag ${has(h.id, t) ? 'niet ' : ''}gedaan"><i>${ic('check')}</i></button>
      <button class="li-tx" data-a="hedit"><b>${esc(h.title)}</b><small class="tl-mt"><span>${ic('flame', 'ic tl-fl')}<span class="tl-st">${st(h)}</span></span><span>${wc(h)}/${h.target_per_week} week</span>${h.pillar ? `<span>${esc(h.pillar)}</span>` : ''}</small></button>
      <span class="tl-dots" aria-hidden="true">${days.map(d => `<i class="${has(h.id, d) ? 'on' : ''}${d === t ? ' now' : ''}${d > t ? ' fut' : ''}"></i>`).join('')}</span></div>`;
  el.innerHTML = head('Habit tracker') + `<div class="tl-kpis"><div><b>${act.filter(h => has(h.id, t)).length}/${act.length}</b><small>Vandaag</small></div>
      <div><b>${act.length ? Math.max(...act.map(st)) : 0}</b><small>Beste reeks</small></div><div><b>${goal ? Math.round(100 * got / goal) : 0}%</b><small>${H.week ? 'Die week' : 'Deze week'}</small></div></div>
    <div class="tl-week"><button class="tl-ib" data-a="wk" data-v="-1" aria-label="Vorige week">${ic('left')}</button><b>${dl(days[0])} tot ${dl(days[6])}</b><button class="tl-ib" data-a="wk" data-v="1" aria-label="Volgende week"${H.week >= 0 ? ' disabled' : ''}>${ic('right')}</button></div>
    ${act.length ? `<div class="list">${act.map(row).join('')}</div>` : `<div class="empty sm">${ic('habit', 'ic empty-ic')}<b>Nog geen habits</b><span>Voeg hieronder je eerste habit toe.</span></div>`}
    <form class="tl-add" data-f="habit"><input name="title" maxlength="120" placeholder="Nieuwe habit" autocomplete="off" enterkeyhint="done" aria-label="Nieuwe habit"><button class="btn btn-primary btn-sm" aria-label="Toevoegen">${ic('plus')}</button></form>
    ${arch.length ? `<div class="sec">Gearchiveerd</div><div class="list">${arch.map(h => `<button class="li" data-id="${h.id}" data-a="hedit"><span class="li-tx"><b>${esc(h.title)}</b><small>Tik om terug te zetten of te verwijderen</small></span>${pill(h.pillar)}</button>`).join('')}</div>` : ''}`;
}
/* dagen van de getoonde week (voor het blad: eerdere dagen afvinken) */
function weekDays() { const t = D().today(), dow = (new Date(t + 'T12:00:00Z').getUTCDay() + 6) % 7, mon = D().add(t, 7 * H.week - dow); return WD.map((_, i) => D().add(mon, i)); }
async function habitToggle(id, d) {
  const s = H.logs[id] = H.logs[id] || new Set(), on = !s.has(d);
  on ? s.add(d) : s.delete(d); vHabits();
  const r = on ? await C.sb.from('habit_logs').upsert({ habit_id: id, done_on: d }, { onConflict: 'habit_id,done_on', ignoreDuplicates: true })
    : await C.sb.from('habit_logs').delete().eq('habit_id', id).eq('done_on', d);
  if (bad(r)) { on ? s.delete(d) : s.add(d); vHabits(); }
}
async function habitEdit(id) {
  const h = H.list.find(x => x.id === id); if (!h) return;
  const t = D().today(), days = weekDays();
  const strip = () => days.map((d, i) => `<button type="button" class="tl-d${has(id, d) ? ' on' : ''}${d === t ? ' now' : ''}" data-hk="${d}"${d > t ? ' disabled' : ''} aria-pressed="${has(id, d)}" aria-label="${WD[i]} ${dl(d)}"><small>${WD[i]}</small><span>${+d.slice(8)}</span></button>`).join('');
  const on = e => { const b = e.target.closest('[data-hk]'); if (!b) return false; if (!b.disabled) { const w = b.parentNode; habitToggle(id, b.dataset.hk).then(() => { w.innerHTML = strip(); }); w.innerHTML = strip(); } return true; };
  const v = await sheet('Habit', `<div class="fl"><span>${H.week ? dl(days[0]) + ' tot ' + dl(days[6]) : 'Deze week'}</span><div class="tl-days" data-days>${strip()}</div></div>` + field('Naam', 'title', h.title, 'maxlength="120" required') + pillSel(h.pillar)
    + `<label class="fl"><span>Doel per week</span><select name="target_per_week">${[7, 6, 5, 4, 3, 2, 1].map(n => `<option value="${n}"${n === h.target_per_week ? ' selected' : ''}>${n === 7 ? 'Elke dag' : n + '× per week'}</option>`).join('')}</select></label>
      <label class="tl-sw"><span>Gearchiveerd</span><input type="checkbox" name="archived"${h.archived ? ' checked' : ''}></label>`, h.title, on);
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
const PRIO = ['Geen', 'Laag', 'Middel', 'Hoog'];
const O = { list: [], lists: [], f: 'open', l: '', pr: '', p: '', sort: 'due' };   // l: '' alle · '_' zonder lijst · id
const dueTx = (d, t) => !d ? '' : d < t ? `Te laat ${dl(d)}` : d === t ? 'Vandaag' : d === D().add(t, 1) ? 'Morgen' : dl(d, { weekday: 'short', day: 'numeric', month: 'short' });
const listName = id => (O.lists.find(l => l.id === id) || {}).title || '';
const prioSel = (v, name = 'priority', lbl) => `<select name="${name}" aria-label="Prioriteit">${opts(PRIO.map((t, i) => [i, i ? t : (lbl || t)]), v)}</select>`;
const listSel = v => `<label class="fl"><span>Lijst</span><select name="list_id">${opts([['', 'Geen lijst'], ...O.lists.map(l => [l.id, l.title])], v)}</select></label>`;
function vTodo() {
  const t = D().today(), open = O.list.filter(x => !x.done);
  const inF = x => (!O.l || (O.l === '_' ? !x.list_id : x.list_id === O.l)) && (O.pr === '' || x.priority === +O.pr) && (!O.p || x.pillar === O.p);
  const sets = { open, today: open.filter(x => x.due_date && x.due_date <= t), done: O.list.filter(x => x.done) };
  const due = (a, b) => (a.due_date || '9').localeCompare(b.due_date || '9'), pri = (a, b) => b.priority - a.priority;
  const rows = sets[O.f].filter(inF).sort(O.f === 'done' ? (a, b) => String(b.done_at).localeCompare(String(a.done_at))
    : (a, b) => (O.sort === 'prio' ? pri(a, b) || due(a, b) : due(a, b) || pri(a, b)) || byOrder(a, b));
  const n = k => sets[k].filter(inF).length, used = PILLARS.filter(p => O.list.some(x => x.pillar === p)), prs = [3, 2, 1].filter(i => O.list.some(x => x.priority === i));
  const chip = (a, k, lbl, cur) => `<button class="chip${String(cur) === String(k) ? ' on' : ''}" data-a="${a}" data-v="${esc(k)}">${esc(lbl)}</button>`;
  el.innerHTML = head('To do') + `<form class="tl-add tl-add2" data-f="todo"><input name="title" maxlength="300" placeholder="Nieuwe taak" autocomplete="off" enterkeyhint="done" aria-label="Nieuwe taak">
      <button class="btn btn-primary btn-sm" aria-label="Toevoegen">${ic('plus')}</button>
      <div class="tl-more"><input type="date" name="due_date" aria-label="Deadline">${prioSel(0, 'priority', 'Prioriteit')}<select name="pillar" aria-label="Pijler">${opts([['', 'Pijler'], ...PILLARS.map(p => [p, p])], '')}</select></div></form>
    <div class="tl-seg" role="tablist">${[['open', 'Open'], ['today', 'Vandaag'], ['done', 'Gedaan']].map(([k, l]) => `<button class="${O.f === k ? 'on' : ''}" role="tab" aria-selected="${O.f === k}" data-a="tf" data-v="${k}">${l} <small>${n(k)}</small></button>`).join('')}</div>
    <div class="chips scroll">${O.f === 'done' ? '' : `<button class="chip tl-sort" data-a="tsort" aria-label="Sorteren op ${O.sort === 'prio' ? 'deadline' : 'prioriteit'}">${ic('sort')}${O.sort === 'prio' ? 'Prioriteit' : 'Deadline'}</button>`}${chip('tl', '', 'Alle lijsten', O.l)}${chip('tl', '_', 'Zonder lijst', O.l)}${O.lists.map(l => chip('tl', l.id, l.title, O.l)).join('')}<a class="chip tl-ed-l" href="${R('todo', 'lists')}" aria-label="Lijsten beheren">${ic('edit')}Lijsten</a>${prs.map(i => chip('tpr', i, PRIO[i], O.pr)).join('')}${used.map(p => chip('tp', p, p, O.p)).join('')}</div>
    ${rows.length ? `<div class="list">${rows.map(x => `<div class="li tl-todo${x.done ? ' done' : ''}${!x.done && x.due_date && x.due_date < t ? ' late' : ''}" data-id="${x.id}">
        <button class="tl-ck sm${x.done ? ' on' : ''}" data-a="tk" aria-label="${x.done ? 'Niet gedaan' : 'Gedaan'}"><i>${ic('check')}</i></button>
        <button class="li-tx" data-a="tedit"><b>${esc(x.title)}</b>${x.priority || x.due_date || (x.list_id && O.l !== x.list_id) ? `<small class="tl-mt">${[x.priority ? `<span class="tl-pr p${x.priority}">${PRIO[x.priority]}</span>` : '', x.due_date ? `<span class="tl-due">${dueTx(x.due_date, t)}</span>` : '', x.list_id && O.l !== x.list_id ? `<span>${esc(listName(x.list_id))}</span>` : ''].filter(Boolean).join('')}</small>` : ''}</button>${pill(x.pillar)}</div>`).join('')}</div>`
      : `<div class="empty sm">${ic('todo', 'ic empty-ic')}<b>${O.f === 'done' ? 'Nog niets afgerond' : O.f === 'today' ? 'Niets voor vandaag' : 'Niets open'}</b>${O.f === 'open' && !O.list.length ? '<span>Voeg hierboven je eerste taak toe.</span>' : ''}</div>`}
    ${O.f === 'done' && sets.done.length ? `<button class="btn btn-ghost btn-sm tl-clear" data-a="tclear">${ic('trash')}Voltooide wissen</button>` : ''}`;
}
const maxSort = a => a.reduce((m, x) => Math.max(m, x.sort), 0) + 1;
async function todoAdd(f) {
  const title = f.title.value.trim(); if (!title) return f.title.focus();
  const r = await C.sb.from('todos').insert({ title, due_date: f.due_date.value || null, priority: +f.priority.value, pillar: f.pillar.value || null,
    list_id: O.l && O.l !== '_' ? O.l : null, sort: maxSort(O.list) }).select(OC).single();
  if (bad(r)) return;
  O.list.push(r.data); if (O.f === 'done') O.f = 'open'; vTodo(); const i = el.querySelector('[data-f=todo] input'); if (i) i.focus();
}
async function todoToggle(id) {   // alleen done; done_at zet de trigger todos_done_sync
  const x = O.list.find(o => o.id === id); if (!x) return;
  const old = { done: x.done, done_at: x.done_at };
  Object.assign(x, { done: !x.done, done_at: x.done ? null : new Date().toISOString() }); vTodo();
  const r = await C.sb.from('todos').update({ done: x.done }).eq('id', id).select(OC).single();
  if (bad(r)) Object.assign(x, old); else Object.assign(x, r.data);
  vTodo();
}
async function todoEdit(id) {
  const x = O.list.find(o => o.id === id); if (!x) return;
  const v = await sheet('Taak', field('Taak', 'title', x.title, 'maxlength="300" required') + field('Deadline', 'due_date', x.due_date, 'type="date"')
    + `<label class="fl"><span>Prioriteit</span>${prioSel(x.priority)}</label>` + listSel(x.list_id) + pillSel(x.pillar), x.title);
  if (!v) return;
  if (v === 'del') { if (!bad(await C.sb.from('todos').delete().eq('id', id))) O.list = O.list.filter(o => o !== x); return vTodo(); }
  const p = { title: v.title.trim(), due_date: v.due_date || null, priority: +v.priority, list_id: v.list_id || null, pillar: v.pillar || null };
  if (!bad(await C.sb.from('todos').update(p).eq('id', id))) Object.assign(x, p);
  vTodo();
}
async function todoClear() {
  const n = O.list.filter(x => x.done).length; if (!n || !(await ask('Voltooide taken wissen?', `${n} ${n === 1 ? 'taak wordt' : 'taken worden'} verwijderd. Dit kun je niet ongedaan maken.`, 'Wissen'))) return;
  if (!bad(await C.sb.from('todos').delete().eq('done', true))) { O.list = O.list.filter(x => !x.done); vTodo(); }
}
/* lijsten beheren: <todo>/lists */
function vLists() {
  el.innerHTML = head('Lijsten', '', [R('todo'), 'To do']) + `${O.lists.length ? `<div class="list">${O.lists.map((l, i) => `<div class="li tl-lrow" data-id="${l.id}">
      <input class="tl-ln" data-f="ln" value="${esc(l.title)}" maxlength="120" aria-label="Naam van de lijst" enterkeyhint="done">
      <span class="mute small">${O.list.filter(x => x.list_id === l.id && !x.done).length}</span>
      <button class="tl-ib" data-a="lmv" data-v="-1" aria-label="Omhoog"${i ? '' : ' disabled'}>${ic('up')}</button><button class="tl-ib" data-a="lmv" data-v="1" aria-label="Omlaag"${i < O.lists.length - 1 ? '' : ' disabled'}>${ic('down')}</button>
      <button class="tl-ib tl-del" data-a="ldel" aria-label="Verwijderen">${ic('trash')}</button></div>`).join('')}</div>` : `<div class="empty sm">${ic('todo', 'ic empty-ic')}<b>Nog geen lijsten</b></div>`}
    <form class="tl-add" data-f="list"><input name="title" maxlength="120" placeholder="Nieuwe lijst" autocomplete="off" enterkeyhint="done" aria-label="Nieuwe lijst"><button class="btn btn-primary btn-sm" aria-label="Toevoegen">${ic('plus')}</button></form>`;
}
async function listAdd(f) {
  const title = f.title.value.trim(); if (!title) return f.title.focus();
  const r = await C.sb.from('todo_lists').insert({ title, sort: maxSort(O.lists) }).select(LC).single();
  if (!bad(r)) { O.lists.push(r.data); vLists(); el.querySelector('[data-f=list] input').focus(); }
}
async function listRename(inp) {
  const l = O.lists.find(x => x.id === inp.closest('[data-id]').dataset.id), title = inp.value.trim();
  if (!l || title === l.title) return;
  if (!title) { inp.value = l.title; return; }
  if (!bad(await C.sb.from('todo_lists').update({ title }).eq('id', l.id))) l.title = title; else inp.value = l.title;
}
async function listMove(b) {
  const i = O.lists.findIndex(x => x.id === b.closest('[data-id]').dataset.id), j = i + +b.dataset.v;
  if (i < 0 || j < 0 || j >= O.lists.length) return;
  const a = O.lists.slice(); [a[i], a[j]] = [a[j], a[i]];
  const ch = a.map((l, k) => [l, k + 1]).filter(([l, k]) => l.sort !== k);
  O.lists = a; ch.forEach(([l, k]) => { l.sort = k; }); vLists();
  const rs = await Promise.all(ch.map(([l, k]) => C.sb.from('todo_lists').update({ sort: k }).eq('id', l.id)));
  if (rs.some(bad)) { await reloadTodo(); vLists(); }
}
async function listDel(b) {
  const l = O.lists.find(x => x.id === b.closest('[data-id]').dataset.id); if (!l || !(await ask('Lijst verwijderen?', `“${l.title}” wordt verwijderd. De taken blijven bewaard.`))) return;
  if (bad(await C.sb.from('todo_lists').delete().eq('id', l.id))) return;
  O.lists = O.lists.filter(x => x !== l); O.list.forEach(x => { if (x.list_id === l.id) x.list_id = null; }); if (O.l === l.id) O.l = '';   // FK: on delete set null
  vLists();
}
async function reloadTodo() {
  const [a, b] = await Promise.all([C.sb.from('todos').select(OC).eq('member_id', user), C.sb.from('todo_lists').select(LC).eq('member_id', user)]);
  if (a.error || b.error) throw a.error || b.error;
  O.list = a.data; O.lists = b.data.sort(byOrder); if (O.l && O.l !== '_' && !O.lists.some(l => l.id === O.l)) O.l = '';
}

/* ───────── Notes ───────── */
const N = { list: [], q: '', tag: '', p: '', cur: null, timer: 0, saving: null };
const nTitle = n => n.title.trim() || n.body.trim().split('\n')[0].slice(0, 80) || 'Note van ' + new Date(n.updated_at || n.created_at || Date.now()).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' });
const nEmpty = n => !n.title.trim() && !n.body.trim() && !(n.tags || []).length;
const normTag = s => String(s).replace(/^#+/, '').trim().toLowerCase().replace(/\s+/g, '-').slice(0, 30);
function noteRows() {
  const q = N.q.trim().toLowerCase().replace(/^#/, ''), rows = N.list.filter(n => (!q || (n.title + '\n' + n.body + '\n' + (n.tags || []).join(' ')).toLowerCase().includes(q))
      && (!N.tag || (n.tags || []).includes(N.tag)) && (!N.p || n.pillar === N.p))
    .sort((a, b) => (b.pinned - a.pinned) || String(b.updated_at).localeCompare(String(a.updated_at)));
  return rows.length ? `<div class="list">${rows.map(n => `<a class="li" href="${R('notes', n.id)}">${n.pinned ? ic('pin', 'ic tl-pin') : ''}<span class="li-tx"><b>${esc(nTitle(n))}</b><small>${(n.tags || []).length ? `<span class="tl-tg">${n.tags.map(t => '#' + esc(t)).join(' ')}</span> ` : ''}${esc((n.title.trim() ? n.body : n.body.split('\n').slice(1).join(' ')).replace(/\s+/g, ' ').slice(0, 90)) || ((n.tags || []).length ? '' : '&nbsp;')}</small></span>${pill(n.pillar)}<span class="li-meta">${new Date(n.updated_at).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' })}</span></a>`).join('')}</div>`
    : `<div class="empty sm">${ic('note', 'ic empty-ic')}<b>${q || N.tag || N.p ? 'Niets gevonden' : 'Nog geen notes'}</b>${q || N.tag || N.p ? '' : '<span>Tik op Nieuw om je eerste note te schrijven.</span>'}</div>`;
}
function vNotes() {
  const tags = [...new Set(N.list.flatMap(n => n.tags || []))].sort(), used = PILLARS.filter(p => N.list.some(n => n.pillar === p));
  if (N.tag && !tags.includes(N.tag)) N.tag = '';
  const chip = (a, k, lbl, cur) => `<button class="chip${cur === k ? ' on' : ''}" data-a="${a}" data-v="${esc(k)}">${esc(lbl)}</button>`;
  el.innerHTML = head('Notes', `<a class="btn btn-primary btn-sm" href="${R('notes', 'new')}">${ic('plus')}Nieuw</a>`)
    + `<label class="tl-search">${ic('search')}<input type="search" data-f="nq" placeholder="Zoeken" value="${esc(N.q)}" aria-label="Zoeken" enterkeyhint="search"></label>
    ${tags.length || used.length ? `<div class="chips scroll">${used.map(p => chip('np', p, p, N.p)).join('')}${tags.map(t => chip('ntf', t, '#' + t, N.tag)).join('')}</div>` : ''}<div data-nl>${noteRows()}</div>`;
}
function vNote(id) {
  const n = id === 'new' ? { id: null, title: '', body: '', pinned: false, tags: [], pillar: null } : N.list.find(x => x.id === id);
  if (!n) { el.innerHTML = back(R('notes'), 'Notes') + `<div class="empty">${ic('note', 'ic empty-ic')}<b>Note niet gevonden</b></div>`; return; }
  N.cur = n; n.tags = n.tags || [];
  el.innerHTML = back(R('notes'), 'Notes') + `<div class="tl-ed"><div class="tl-edbar"><span class="mute small" data-st></span>
      <button class="tl-ib${n.pinned ? ' on' : ''}" data-a="npin" aria-label="Vastzetten">${ic('pin')}</button><button class="tl-ib" data-a="ndel" aria-label="Verwijderen">${ic('trash')}</button></div>
    <input class="tl-nt" data-f="nt" maxlength="200" placeholder="Titel" value="${esc(n.title)}" aria-label="Titel">
    <div class="tl-meta"><select data-f="npil" aria-label="Pijler">${opts([['', 'Pijler'], ...pilOpts(n.pillar).map(p => [p, p])], n.pillar)}</select><div class="tl-tags" data-tags>${tagsHtml(n)}</div></div>
    <textarea class="tl-nb" data-f="nb" maxlength="20000" placeholder="Schrijf je note" aria-label="Note">${esc(n.body)}</textarea></div>`;
  const ta = el.querySelector('.tl-nb'); grow(ta); if (!n.id) el.querySelector('.tl-nt').focus();
}
const tagsHtml = n => n.tags.map(t => `<button class="tl-tag" data-a="ntx" data-v="${esc(t)}" aria-label="Tag ${esc(t)} verwijderen"><span>#${esc(t)}${ic('x', 'ic tl-tx-x')}</span></button>`).join('')
  + (n.tags.length < 20 ? `<input class="tl-tagin" data-f="ntag" placeholder="Tag" maxlength="31" autocomplete="off" autocapitalize="off" enterkeyhint="done" aria-label="Tag toevoegen">` : '');
function tagsRedraw(focus) { const w = el.querySelector('[data-tags]'); if (!w || !N.cur) return; w.innerHTML = tagsHtml(N.cur); const i = w.querySelector('input'); if (focus && i) i.focus(); }
function tagAdd(inp) {
  const n = N.cur, t = normTag(inp.value.replace(/,/g, '')); inp.value = '';
  if (!n || !t || n.tags.includes(t) || n.tags.length >= 20) return;
  n.tags = [...n.tags, t]; tagsRedraw(true); noteSave();
}
const grow = ta => { ta.style.height = 'auto'; ta.style.height = Math.max(240, ta.scrollHeight) + 'px'; };
const status = t => { const s = el && el.querySelector('[data-st]'); if (s) s.textContent = t; };
function noteSchedule() { clearTimeout(N.timer); status(''); N.timer = setTimeout(noteSave, 600); }
async function noteSave() {
  clearTimeout(N.timer); N.timer = 0;
  const n = N.cur; if (!n) return;
  if (N.saving) await N.saving;
  const p = { title: n.title, body: n.body, tags: n.tags, pillar: n.pillar || null };
  if (!n.id && nEmpty(n)) return;
  N.saving = (async () => {
    const r = n.id ? await C.sb.from('notes').update(p).eq('id', n.id).select('updated_at').single()
      : await C.sb.from('notes').insert({ ...p, pinned: n.pinned }).select(NC).single();
    if (bad(r)) return status('Niet opgeslagen');
    if (!n.id) { Object.assign(n, r.data, p); N.list.push(n); if (location.hash === R('notes', 'new')) history.replaceState(null, '', R('notes', n.id)); }
    else n.updated_at = r.data.updated_at;
    status('Opgeslagen');
  })();
  await N.saving; N.saving = null;
}
async function noteLeave() {   // bij navigeren: openstaande wijziging opslaan, lege note opruimen
  const n = N.cur; if (!n) return; N.cur = null;
  if (N.timer) { N.cur = n; await noteSave(); N.cur = null; } else if (N.saving) await N.saving;
  if (n.id && nEmpty(n) && !bad(await C.sb.from('notes').delete().eq('id', n.id))) N.list = N.list.filter(x => x !== n);
}
async function notePin() {
  const n = N.cur, b = el.querySelector('[data-a=npin]'); n.pinned = !n.pinned; b.classList.toggle('on', n.pinned);
  if (n.id && bad(await C.sb.from('notes').update({ pinned: n.pinned }).eq('id', n.id))) { n.pinned = !n.pinned; b.classList.toggle('on', n.pinned); }
}
async function noteDel() {
  const n = N.cur; if (!(await ask('Note verwijderen?', `“${nTitle(n)}” wordt verwijderd. Dit kun je niet ongedaan maken.`))) return;
  clearTimeout(N.timer); N.timer = 0; if (N.saving) await N.saving;
  if (n.id && bad(await C.sb.from('notes').delete().eq('id', n.id))) return;
  N.list = N.list.filter(x => x !== n); N.cur = null; location.hash = R('notes');
}

/* ───────── events (gedelegeerd op el) ───────── */
const tog = (o, k, v) => { o[k] = o[k] === v ? '' : v; };
const ACT = {
  wk: b => { H.week = Math.min(0, H.week + +b.dataset.v); vHabits(); },
  hk: b => habitToggle(b.closest('[data-id]').dataset.id, b.dataset.d),
  hedit: b => habitEdit(b.closest('[data-id]').dataset.id),
  tf: b => { O.f = b.dataset.v; vTodo(); }, tl: b => { O.l = b.dataset.v; vTodo(); },
  tp: b => { tog(O, 'p', b.dataset.v); vTodo(); }, tpr: b => { tog(O, 'pr', b.dataset.v); vTodo(); }, tsort: () => { O.sort = O.sort === 'prio' ? 'due' : 'prio'; vTodo(); },
  tk: b => todoToggle(b.closest('[data-id]').dataset.id), tedit: b => todoEdit(b.closest('[data-id]').dataset.id), tclear: todoClear,
  lmv: listMove, ldel: listDel,
  npin: notePin, ndel: noteDel, ntf: b => { tog(N, 'tag', b.dataset.v); vNotes(); }, np: b => { tog(N, 'p', b.dataset.v); vNotes(); },
  ntx: b => { const n = N.cur; if (!n) return; n.tags = n.tags.filter(t => t !== b.dataset.v); tagsRedraw(); noteSave(); }
};
const SUBMIT = { habit: habitAdd, todo: todoAdd, list: listAdd };
function bind(node) {
  if (node._tl) return; node._tl = 1;
  node.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && node.contains(b) && !b.disabled && ACT[b.dataset.a]) { e.preventDefault(); ACT[b.dataset.a](b); } });
  node.addEventListener('submit', e => { const f = e.target.closest('[data-f]'); if (!f || !SUBMIT[f.dataset.f]) return; e.preventDefault(); SUBMIT[f.dataset.f](f); });
  node.addEventListener('input', e => {
    const k = e.target.dataset.f;
    if (k === 'nq') { N.q = e.target.value; node.querySelector('[data-nl]').innerHTML = noteRows(); }
    else if ((k === 'nt' || k === 'nb') && N.cur) { N.cur[k === 'nt' ? 'title' : 'body'] = e.target.value; if (k === 'nb') grow(e.target); noteSchedule(); }
    else if (k === 'ntag' && /,/.test(e.target.value)) tagAdd(e.target);
  });
  node.addEventListener('change', e => {
    const k = e.target.dataset.f;
    if (k === 'npil' && N.cur) { N.cur.pillar = e.target.value || null; noteSave(); }
    else if (k === 'ln') listRename(e.target);
    else if (k === 'ntag') tagAdd(e.target);
  });
  node.addEventListener('keydown', e => {
    const k = e.target.dataset.f;
    if (e.key === 'Enter' && (k === 'ntag' || k === 'ln')) { e.preventDefault(); k === 'ntag' ? tagAdd(e.target) : e.target.blur(); }
    else if (e.key === 'Backspace' && k === 'ntag' && !e.target.value && N.cur && N.cur.tags.length) { N.cur.tags = N.cur.tags.slice(0, -1); tagsRedraw(true); noteSave(); }
  });
}

/* ───────── mount ───────── */
async function mount(fixed, target, ctx) {
  await noteLeave(); if (ctx.onLeave) ctx.onLeave(() => { noteLeave(); });
  if (!document.querySelector('link[href*="tools.css"]')) document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: BASE + 'tools.css?v=' + V }));
  const uid = ctx.user && ctx.user.id, parts = String(ctx.route || '').split('/').filter(Boolean), tool = fixed || parts.shift() || '', id = parts[0] || '';
  const node = document.createElement('div'); node.className = 'tl'; node.innerHTML = '<div class="skel"></div>'; target.replaceChildren(node);
  const show = () => {   // alleen een zichtbare mount tekent (snelle hash-wissels)
    if (!target.isConnected) return false;
    C = ctx; SLOT = !!fixed; B = ctx.base || '#/tools'; HOME = ctx.home || '#/home'; BL = ctx.baseLabel || 'Tools'; el = node; bind(el); return true;
  };
  try {
    if (!ctx.sb || !uid) throw new Error('niet ingelogd');
    if (user !== uid) { user = uid; Object.assign(H, { list: [], logs: {}, week: 0 }); Object.assign(O, { list: [], lists: [], f: 'open', l: '', pr: '', p: '', sort: 'due' }); Object.assign(N, { list: [], q: '', tag: '', p: '' }); }
    if (!THPM.toolsProgress) await load('script', { src: BASE + 'progress.js?v=' + V });
    C = C || ctx;
    const sb = ctx.sb, get = q => q.then(r => { if (r.error) throw r.error; return r.data; });
    if (tool === 'habits') { const [a, b] = await Promise.all([get(sb.from('habits').select(HC).eq('member_id', uid)), get(sb.from('habit_logs').select('habit_id,done_on').eq('member_id', uid).gte('done_on', D().add(D().today(), -400)))]); if (show()) { setHabits(a, b); vHabits(); } }
    else if (tool === 'todo') { const [a, b] = await Promise.all([get(sb.from('todos').select(OC).eq('member_id', uid)), get(sb.from('todo_lists').select(LC).eq('member_id', uid))]); if (show()) { O.list = a; O.lists = b.sort(byOrder); if (O.l && O.l !== '_' && !O.lists.some(l => l.id === O.l)) O.l = ''; id === 'lists' ? vLists() : vTodo(); } }
    else if (tool === 'notes') { const a = id && N.list.length ? N.list : await get(sb.from('notes').select(NC).eq('member_id', uid)); if (show()) { N.list = a; id ? vNote(id) : vNotes(); } }
    else if (show()) await vHub();
  } catch (e) { console.error('Tools', e); if (show()) el.innerHTML = (SLOT ? '' : back(tool ? B : HOME, tool ? BL : 'Home')) + `<div class="empty">${ic('todo', 'ic empty-ic')}<b>Tools konden niet laden</b></div>`; }
}
/* Fallback zolang THP.ui / THPM.ui er niet is: kleine themed sheet (Promise), focus-trap, Esc/achtergrond = annuleren, safe-area. Gedeeld via window.THP_UI_FB. */
function thpUiFallback() {
  if (window.THP_UI_FB) return window.THP_UI_FB;
  const css = '.thp-dlg{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:flex-end;justify-content:center;background:rgba(0,0,0,.6);opacity:0;transition:opacity .15s}.thp-dlg.open{opacity:1}'
    + '.thp-dlg>div{width:100%;max-width:480px;background:var(--panel,var(--bg,#FFF));color:var(--text,#000);border-radius:24px 24px 0 0;padding:20px 16px calc(16px + env(safe-area-inset-bottom,0px));border-top:1px solid var(--line,rgba(0,0,0,.09));transform:translateY(24px);transition:transform .2s var(--ease,ease);font:15px/1.45 var(--body,system-ui,sans-serif)}.thp-dlg.open>div{transform:none}'
    + '.thp-dlg h3{margin:0 0 6px;font:600 18px/1.25 var(--display,inherit)}.thp-dlg p{margin:0 0 16px;color:var(--sec);white-space:pre-wrap}.thp-dlg p:empty{display:none}'
    + '.thp-dlg input{display:block;width:100%;box-sizing:border-box;min-height:48px;margin:0 0 16px;padding:0 14px;border-radius:var(--r-in,14px);border:1px solid var(--line-in,var(--line,rgba(0,0,0,.14)));background:var(--bg,#FFF);color:inherit;font:inherit;font-size:16px}'
    + '.thp-dlg footer{display:flex;gap:8px}.thp-dlg button{flex:1;min-height:48px;border-radius:999px;border:1px solid var(--line-strong,var(--line,rgba(0,0,0,.22)));background:transparent;color:inherit;font:inherit;font-weight:620;cursor:pointer;touch-action:manipulation}'
    + '.thp-dlg .ok{background:var(--text,#000);border-color:transparent;color:var(--bg,#FFF)}.thp-dlg .ok.danger{font-weight:800}.thp-dlg button:active{transform:scale(.98)}'
    + '.thp-toast{position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:2147483001;padding:10px 16px;border-radius:999px;background:var(--text,#000);color:var(--bg,#FFF);font-weight:700;pointer-events:none}'
    + '@media (min-width:600px){.thp-dlg{align-items:center}.thp-dlg>div{border-radius:24px;border:1px solid var(--line,rgba(0,0,0,.09))}}@media (prefers-reduced-motion:reduce){.thp-dlg,.thp-dlg>div{transition:none}}';
  const style = () => { if (!document.getElementById('thp-dlg-css')) document.head.append(Object.assign(document.createElement('style'), { id: 'thp-dlg-css', textContent: css })); };
  const open = ({ title = '', message = '', confirm = 'OK', cancel = 'Annuleren', danger = false, input = null }) => new Promise(res => {
    style();
    const prev = document.activeElement, w = document.createElement('div'), no = input != null ? null : false;
    w.className = 'thp-dlg';
    w.innerHTML = `<div role="alertdialog" aria-modal="true" aria-labelledby="thpDlgT" aria-describedby="thpDlgM"><h3 id="thpDlgT"></h3><p id="thpDlgM"></p>${input != null ? '<input>' : ''}<footer>${cancel ? '<button type="button" class="no"></button>' : ''}<button type="button" class="ok${danger ? ' danger' : ''}"></button></footer></div>`;
    w.querySelector('h3').textContent = title; w.querySelector('p').textContent = message; w.querySelector('.ok').textContent = confirm;
    if (cancel) w.querySelector('.no').textContent = cancel;
    const inp = w.querySelector('input'); if (inp) inp.value = input;
    (document.querySelector('dialog[open]') || document.body).append(w);   // binnen een open <dialog> blijft hij boven de top layer
    const done = v => { document.removeEventListener('keydown', key, true); w.classList.remove('open'); setTimeout(() => w.remove(), 160); if (prev && prev.focus) prev.focus(); res(v); };
    const ok = () => done(inp ? inp.value : true);
    const key = e => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(no); }
      else if (e.key === 'Enter' && e.target === inp) { e.preventDefault(); ok(); }
      else if (e.key === 'Tab') { const f = [...w.querySelectorAll('input,button')], i = f.indexOf(document.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); }
    };
    w.addEventListener('click', e => { if (e.target === w || e.target.closest('.no')) done(no); else if (e.target.closest('.ok')) ok(); });
    document.addEventListener('keydown', key, true);
    requestAnimationFrame(() => w.classList.add('open'));
    (inp || (danger && w.querySelector('.no')) || w.querySelector('.ok')).focus();
  });
  const opt = o => typeof o === 'string' ? { message: o } : o || {};
  return (window.THP_UI_FB = {
    confirm: o => open(opt(o)),
    alert: o => open({ confirm: 'OK', ...opt(o), cancel: '' }).then(() => undefined),
    prompt: o => open({ ...opt(o), input: opt(o).value || '' }),
    toast: m => { style(); const t = Object.assign(document.createElement('div'), { className: 'thp-toast', textContent: m }); t.setAttribute('role', 'status'); document.body.append(t); setTimeout(() => t.remove(), 2400); }
  });
}
THPM.register({ id: 'thp-tools', mount: (el, c) => mount('', el, c) });
['habits', 'todo', 'notes'].forEach(id => THPM.register({ id, mount: (el, c) => mount(id, el, c) }));
addEventListener('pagehide', () => { if (N.timer) noteSave(); });
})();
