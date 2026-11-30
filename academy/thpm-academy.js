/* THP Academy voor THP Members (TruziqScripting/thp-members). Lazy geladen via addons.js (src van de 'academy'-add-on).
   Laadt academy.min.js/.min.css (dezelfde tools als het Command Center) met een storage-adapter op public.member_academy_entries
   (per lid via RLS: member_id = auth.uid()). Leest bij het openen alle eigen rijen; schrijft gewijzigde rijen gedebounced terug
   (upsert; verwijderd = deleted:true). Geen service-role key: alleen ctx.sb (ingelogde publishable client). */
(() => {
'use strict';
const BASE = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '') || 'academy/', V = '2', T = 'member_academy_entries';
const ICONS = {
  plus: '<path d="M12 5v14M5 12h14"/>', edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>', trash: '<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>', list: '<path d="M9.5 6.5h11M9.5 12h11M9.5 17.5h11"/><circle cx="4.5" cy="6.5" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="17.5" r="1"/>',
  reset: '<path d="M4 11a8 8 0 1 1 2.3 5.7M4 4v7h7"/>', search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>', chev: '<path d="M9.5 6l6 6-6 6"/>', left: '<path d="M14.5 6 8.5 12l6 6"/>',
  history: '<path d="M4 12a8 8 0 1 0 2.3-5.7M4 4v4.5h4.5"/><path d="M12 8v4.5l3 2"/>', cc: '<path d="M2.5 12.5h4l2-5 3.5 10 3-7.5 1.5 2.5h5"/>',
  academy: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11.2V16c3.5 2.5 8.5 2.5 12 0v-4.8M22 9v6"/>'
};
const ic = (n, c = '') => `<svg class="ic ${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;
const css = h => { if (!document.querySelector(`link[href="${h}"]`)) document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: h })); };
const js = s => new Promise((ok, no) => document.head.append(Object.assign(document.createElement('script'), { src: s, onload: ok, onerror: no })));
const XT = [['habits', 'Habit tracker', 'xhabit'], ['todo', 'To do', 'xtodo'], ['notes', 'Notes', 'xnote']], EXT = { habits: 'thp-tools', todo: 'thp-tools', notes: 'thp-tools', courses: 'courses' };
Object.assign(ICONS, { xhabit: '<circle cx="12" cy="13" r="8"/><path d="m8.5 13 2.5 2.5 4.5-5M12 5V3"/>', xtodo: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="m8 12 3 3 5-6"/>',
  xnote: '<path d="M5 3.5h10l4 4v13H5z"/><path d="M14.5 3.5V8H19M8.5 12.5h7M8.5 16h5"/>', xcourse: '<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><path d="M10 9.5v5l4.5-2.5z"/>' });
/* range-uitvoer zonder inline handler (CSP) */
document.addEventListener('input', e => { const r = e.target; if (r && r.matches && r.matches('input[type=range][data-out]') && r.previousElementSibling) r.previousElementSibling.value = r.value; });
const addon = id => (window.THPM_ADDONS || []).find(x => x.id === id);
async function mountExt(id, target, ctx) {   // andere add-on (THP Tools / Courses) in het Academy-slot, lazy via zijn src
  const a = addon(id); if (!a) return false;
  if (!a.mount && a.src) { a._loading = a._loading || js(a.src).catch(() => {}); await a._loading; }
  const live = addon(id); if (!live.mount) return false;
  await live.mount(target, ctx); return true;
}
/* Academy-hub = Courses + THP Tools (zes Academy-tools + Habit tracker, To do, Notes) */
function hub(html) {
  const i = html.indexOf('<div class="hub-grid ac-hub">'); if (i < 0) return html;
  const tile = (h, n, k, wide) => `<a class="thp-tile${wide ? ' thp-tile--wide' : ''}" href="#/academy/${h}" data-x="${h}"><span class="thp-tile__icon">${ic(k)}</span><span class="thp-tile__label">${n}</span><span class="thp-tile__sub" data-line></span></a>`;
  return html.slice(0, i) + `<div class="thp-grid">${tile('courses', 'Courses', 'xcourse', 1)}</div><div class="sec">THP Tools</div>` + html.slice(i, -6) + XT.map(t => tile(...t)).join('') + '</div>';
}
async function hubLines(sb) {
  const t = addon('thp-tools'); if (!t || !sb) return;
  if (!THPM.toolsProgress && t.progress) await js(t.progress).catch(() => {});
  if (!THPM.toolsProgress) return;
  const p = await THPM.toolsProgress(sb), L = { habits: `${p.habits_done_today}/${p.habits_total} vandaag`, todo: `${p.todos_open} open`, notes: `${p.notes} ${p.notes === 1 ? 'note' : 'notes'}` };
  Object.keys(L).forEach(k => { const s = el && el.querySelector(`[data-x=${k}] [data-line]`); if (s) s.textContent = L[k]; });
}
let sbc = null;
const NAMES = { map: 'Pulse Mapping', story: 'Story Reflection', daily: 'Daily Reflection' };
let el = null, store = null, storeUser = null, dlg = null;

/* Storage-adapter: load() synchroon uit cache, save(obj) → diff → upsert */
async function membersStore(sb, user, debounce = 800) {
  const key = r => r.tool + ':' + r.entry_id, sent = new Map();
  const { data, error } = await sb.from(T).select('tool,entry_id,data,deleted');
  if (error) throw error;
  data.filter(r => !r.deleted).forEach(r => sent.set(key(r), JSON.stringify(r.data)));
  let cache = null, timer;
  const flush = async () => {
    const rows = ACADEMY.toRows(cache), now = new Set(rows.map(key));
    const up = rows.filter(r => sent.get(key(r)) !== JSON.stringify(r.data)).map(r => ({ member_id: user.id, ...r, deleted: false }));
    const gone = [...sent.keys()].filter(k => !now.has(k)).map(k => { const i = k.indexOf(':'); return { member_id: user.id, tool: k.slice(0, i), entry_id: k.slice(i + 1), data: {}, deleted: true }; });
    if (!up.length && !gone.length) return;
    const { error: e } = await sb.from(T).upsert([...up, ...gone], { onConflict: 'member_id,tool,entry_id' });
    if (e) { console.error('Academy sync', e); return; }
    up.forEach(r => sent.set(key(r), JSON.stringify(r.data))); gone.forEach(r => sent.delete(key(r)));
  };
  return { load: () => cache || (cache = ACADEMY.fromRows(data)), save: o => { cache = o; clearTimeout(timer); timer = setTimeout(flush, debounce); }, flush };
}
function draw() {
  if (!el || !el.isConnected || !window.ACADEMY) return;
  const m = location.hash.match(/^#\/academy\/(\w+)(\/[^/]+)?/), k = m && m[2] && NAMES[m[1]] ? m[1] : '';
  /* THP Members: root = THP Academy-hub (Courses + THP Tools); data-sleutels en ids ongewijzigd. */
  el.innerHTML = `<div class="acm">${m ? `<a class="app-back" href="#/academy${k && '/' + k}">${ic('left')}<span>${k ? NAMES[k] : 'THP Academy'}</span></a>` : ''}${m ? ACADEMY.view() : hub(ACADEMY.view()).replace('<h1 class="h1">Academy</h1>', '<h1 class="h1">THP Academy</h1>')}</div>`;
  if (!m) hubLines(sbc).catch(e => console.error('Tools', e));
}
THPM.register({ id: 'academy', async mount(target, ctx) {
  const seg = String(ctx.route || '').split('/')[0];
  if (EXT[seg]) {
    el = null;
    const sub = EXT[seg] === 'thp-tools' ? ctx.route : String(ctx.route).slice(seg.length + 1);
    if (!(await mountExt(EXT[seg], target, Object.assign({}, ctx, { route: sub, base: '#/academy', home: '#/academy', baseLabel: 'THP Academy' }))))
      target.innerHTML = `<a class="app-back" href="#/academy">${ic('left')}<span>THP Academy</span></a><div class="empty"><b>Binnenkort</b></div>`;
    return;
  }
  el = target; sbc = ctx.sb; css(BASE + 'academy-base.css?v=' + V); css(BASE + 'academy.min.css?v=' + V);
  window.ACADEMY_HOST = window.ACADEMY_HOST || { esc: ctx.esc, ic, icons: o => Object.assign(ICONS, o), render: draw,
    uid: () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7), badge: (t, k = 'grey') => `<span class="badge badge-${k}">${ctx.esc(t)}</span>`,
    modal: () => dlg || (dlg = document.body.appendChild(Object.assign(document.createElement('dialog'), { className: 'ac-dlg', innerHTML: '<form id="modalForm"></form>' }))),
    store: { load: () => store && store.load(), save: o => store && store.save(o) } };
  try {
    if (!ctx.sb || !ctx.user) throw new Error('niet ingelogd');
    if (storeUser !== ctx.user.id) { if (store) await store.flush(); store = null; store = await membersStore(ctx.sb, ctx.user); storeUser = ctx.user.id; }
    if (!window.ACADEMY) await js(BASE + 'academy.min.js?v=' + V);
    draw();
  } catch (e) { el.innerHTML = `<div class="empty"><b>Academy kon niet laden</b></div>`; console.error('Academy', e); }
} });
addEventListener('pagehide', () => { if (store) store.flush(); });
})();
