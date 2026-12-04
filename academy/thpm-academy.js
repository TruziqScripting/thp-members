/* THP Academy voor THP Members (TruziqScripting/thp-members). Lazy geladen via addons.js (src van de 'academy'-add-on).
   Laadt academy.min.js/.min.css (dezelfde tools als het Command Center) met een storage-adapter op public.member_academy_entries
   (per lid via RLS: member_id = auth.uid()). Leest bij het openen alle eigen rijen; schrijft gewijzigde rijen gedebounced terug
   (upsert; verwijderd = deleted:true). Geen service-role key: alleen ctx.sb (ingelogde publishable client). */
(() => {
'use strict';
const BASE = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '') || 'academy/', V = '22', T = 'member_academy_entries';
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
/* range-uitvoer zonder inline handler (CSP) */
document.addEventListener('input', e => { const r = e.target; if (r && r.matches && r.matches('input[type=range][data-out]') && r.previousElementSibling) r.previousElementSibling.value = r.value; });
const NAMES = { map: 'Pulse Mapping', shock: 'Shock Breakdown Template', story: 'Story Reflection Page', daily: 'Daily Reflection' };
let el = null, store = null, storeUser = null, dlg = null, loading = null;   // loading: één laadbelofte, zodat snelle hash-wissels het script niet twee keer laden (dubbele klik-handlers)

/* Storage-adapter: load() synchroon uit cache, save(obj) → diff → upsert.
   Weigert de database een tool (CHECK member_academy_entries_tool_check, code 23514; bijv. 'shock' zolang THP Database die niet heeft
   toegevoegd), dan worden de andere tools gewoon gesynct en blijven de rijen van die tool op dit toestel (localStorage) tot het wel lukt. */
async function membersStore(sb, user, debounce = 800) {
  const key = r => r.tool + ':' + r.entry_id, sent = new Map(), LK = 'thpm-academy-local-' + user.id;
  const { data, error } = await sb.from(T).select('tool,entry_id,data,deleted').eq('member_id', user.id);
  if (error) throw error;
  data.filter(r => !r.deleted).forEach(r => sent.set(key(r), JSON.stringify(r.data)));
  let local = []; try { local = JSON.parse(localStorage.getItem(LK) || '[]'); } catch (e) {}
  const rows0 = [...data.filter(r => !local.some(l => key(l) === key(r))), ...local];
  let cache = null, timer, warned = false;
  const keep = rows => { try { rows.length ? localStorage.setItem(LK, JSON.stringify(rows)) : localStorage.removeItem(LK); } catch (e) {} };
  const put = rows => rows.length ? sb.from(T).upsert(rows, { onConflict: 'member_id,tool,entry_id' }) : Promise.resolve({ error: null });
  const flush = async () => {
    const rows = ACADEMY.toRows(cache), now = new Set(rows.map(key));
    const up = rows.filter(r => sent.get(key(r)) !== JSON.stringify(r.data)).map(r => ({ member_id: user.id, ...r, deleted: false }));
    const gone = [...sent.keys()].filter(k => !now.has(k)).map(k => { const i = k.indexOf(':'); return { member_id: user.id, tool: k.slice(0, i), entry_id: k.slice(i + 1), data: {}, deleted: true }; });
    if (!up.length && !gone.length) { keep([]); return; }
    const all = [...up, ...gone], ok = [], fail = new Set();
    let { error: e } = await put(all);
    if (e && e.code === '23514') {   // per tool opnieuw, zodat één geweigerde tool de rest niet blokkeert
      for (const t of [...new Set(all.map(r => r.tool))]) { const g = all.filter(r => r.tool === t), r = await put(g); if (r.error) fail.add(t); else ok.push(...g); }
      e = null;
    } else if (!e) ok.push(...all);
    if (e) { console.error('Academy sync', e); return; }
    ok.forEach(r => { if (r.deleted) sent.delete(key(r)); else sent.set(key(r), JSON.stringify(r.data)); });
    keep(rows.filter(r => fail.has(r.tool)));
    if (fail.size && !warned) { warned = true; console.warn('Academy sync: tool nog niet toegestaan in de database', [...fail]); }
  };
  return { load: () => cache || (cache = ACADEMY.fromRows(rows0)), save: o => { cache = o; clearTimeout(timer); timer = setTimeout(flush, debounce); }, flush };
}
function draw() {
  if (!el || !el.isConnected || !window.ACADEMY) return;
  const m = location.hash.match(/^#\/academy\/(\w+)(\/[^/]+)?/), k = m && m[2] && NAMES[m[1]] ? m[1] : '';
  /* THP Members v7: deze module is de sectie "THP Tools" binnen THP Academy (#/academy/tools); data-sleutels en ids ongewijzigd. */
  const atTools = !m || m[1] === 'tools', back = atTools ? ['#/academy', 'THP Academy'] : k ? ['#/academy/' + k, NAMES[k]] : ['#/academy/tools', 'THP Tools'];
  let v = ACADEMY.view(); if (atTools) v = v.replace('<h1 class="h1">Academy</h1>', '<h1 class="h1">THP Tools</h1>');
  el.innerHTML = `<div class="acm"><a class="app-back" href="${back[0]}">${ic('left')}<span>${back[1]}</span></a>${v}</div>`;
}
THPM.register({ id: 'academy', async mount(target, ctx) {
  el = target; css(BASE + 'academy-base.css?v=' + V); css(BASE + 'academy.min.css?v=' + V);
  window.ACADEMY_HOST = window.ACADEMY_HOST || { esc: ctx.esc, ic, icons: o => Object.assign(ICONS, o), render: draw,
    uid: () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7), badge: (t, k = 'grey') => `<span class="badge badge-${k}">${ctx.esc(t)}</span>`,
    modal: () => dlg || (dlg = document.body.appendChild(Object.assign(document.createElement('dialog'), { className: 'ac-dlg', innerHTML: '<form id="modalForm"></form>' }))),
    store: { load: () => store && store.load(), save: o => store && store.save(o) } };
  try {
    if (!ctx.sb || !ctx.user) throw new Error('niet ingelogd');
    if (storeUser !== ctx.user.id) { if (store) await store.flush(); store = null; store = await membersStore(ctx.sb, ctx.user); storeUser = ctx.user.id; }
    if (!window.ACADEMY) await (loading = loading || js(BASE + 'academy.min.js?v=' + V).catch(e => { loading = null; throw e; }));
    draw();
  } catch (e) { el.innerHTML = `<div class="empty"><b>Academy kon niet laden</b></div>`; console.error('Academy', e); }
} });
addEventListener('pagehide', () => { if (store) store.flush(); });
})();
