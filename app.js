/* THP Members — ledenapp. Vanilla JS, geen build. Data via Supabase (RLS), login met e-mailcode / magic link. */
'use strict';
(function () {
const C = window.THP_CONFIG;
const sb = supabase.createClient(C.supabaseUrl, C.supabaseKey, {
  auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'thpm-auth' }
});
const $ = (s, r = document) => r.querySelector(s);
const app = $('#app');
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const S = { user: null, profile: null, booted: false };
const PILLARS = ['Academy', 'Lifestyle', 'Movement', 'Apparel'];
const RANK = { lid: 0, member: 0, leader: 1, admin: 2 };
const PCOLS = 'id,display_name,avatar_url,role,pillars,membership,membership_until,created_at';
const MISSING = ['PGRST205', '42P01', 'PGRST202', '42883'];

/* ---------- icons ---------- */
const P = {
  academy: '<path d="M2.5 9 12 4.5 21.5 9 12 13.5z"/><path d="M6.5 11v4.5c1.6 1.6 3.4 2.4 5.5 2.4s3.9-.8 5.5-2.4V11M21.5 9v5"/>',
  pulse: '<path d="M2.5 12.5h4l2-5 3.5 10 3-7.5 1.5 2.5h5"/>',
  content: '<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><path d="M10 9.5v5l4.5-2.5z"/>',
  events: '<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  progress: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  user: '<circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20c1.3-3.6 4-5.4 7.5-5.4s6.2 1.8 7.5 5.4"/>',
  home: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8"/>',
  map: '<circle cx="12" cy="12" r="2.5"/><circle cx="5" cy="6" r="1.8"/><circle cx="19" cy="7" r="1.8"/><circle cx="17" cy="19" r="1.8"/><path d="M6.4 7.2 10 10.4M17.5 8.3 14 10.6M13.6 14l2.4 3.3"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  timeline: '<path d="M12 3v18"/><circle cx="12" cy="7" r="2"/><circle cx="12" cy="17" r="2"/><path d="M14 7h5M5 17h5"/>',
  bolt: '<path d="M13 2.5 4.5 13.5H11l-1 8 8.5-11H12z"/>',
  book: '<path d="M4 5.5A2 2 0 0 1 6 3.5h13v15H6a2 2 0 0 0-2 2z"/><path d="M4 20.5a2 2 0 0 1 2-2h13v2"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  phone: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>',
  chev: '<path d="m9 6 6 6-6 6"/>', back: '<path d="m15 6-6 6 6 6"/>',
  out: '<path d="M14 4h4.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H14M10 16l-4-4 4-4M6 12h10"/>',
  trash: '<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.6v.4"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  shield: '<path d="M12 3 4.5 6v5.5c0 4.5 3.2 8 7.5 9.5 4.3-1.5 7.5-5 7.5-9.5V6z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.6-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.6 4.5L20 16M20 20v-4h-4"/>'
};
const ic = (k, cls = 'ic') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[k] || P.info}</svg>`;

/* ---------- helpers ---------- */
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2600); }
const go = h => { if (location.hash === h) render(); else location.hash = h; };
const meta = () => (S.user && S.user.user_metadata) || {};
const nameOf = () => (S.profile && S.profile.display_name) || meta().display_name || '';
const roleOf = () => (S.profile && S.profile.role) || 'lid';
const pillarsOf = () => S.profile && Array.isArray(S.profile.pillars) ? S.profile.pillars : (Array.isArray(meta().pillars) ? meta().pillars : []);
const initials = n => (n || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?';
const fmtDate = (d, o) => new Date(d).toLocaleDateString('nl-NL', o || { day: 'numeric', month: 'short', year: 'numeric' });
const isMissing = e => !!e && (MISSING.includes(e.code) || /does not exist|schema cache/i.test(e.message || ''));
async function q(p) { try { const r = await p; return { data: r.data || null, count: r.count, error: r.error, missing: isMissing(r.error) }; } catch (e) { return { data: null, error: e, missing: false }; } }
const ctx = () => ({ sb, user: S.user, profile: S.profile, role: roleOf(), esc, toast, go, ic });
const backBtn = (h = '#/home', label = 'Home') => `<a class="app-back" href="${h}">${ic('back')}<span>${esc(label)}</span></a>`;
const empty = (icon, txt) => `<div class="empty">${ic(icon, 'ic empty-ic')}<b>${esc(txt)}</b></div>`;
function sheet(html) {
  return new Promise(res => {
    const d = document.createElement('div'); d.className = 'sheet-wrap';
    d.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`;
    document.body.appendChild(d); requestAnimationFrame(() => d.classList.add('open'));
    const close = v => { d.classList.remove('open'); setTimeout(() => d.remove(), 200); res(v); };
    d.addEventListener('click', e => { if (e.target === d) close(null); const b = e.target.closest('[data-v]'); if (b) close(b.dataset.v); });
  });
}

/* ---------- auth / profile ---------- */
async function loadProfile() {
  S.profile = null; if (!S.user) return;
  const r = await q(sb.from('profiles').select(PCOLS).eq('id', S.user.id).maybeSingle());
  S.profile = r.data || null;
  const old = meta().pillars;
  if (S.profile && Array.isArray(old)) {
    const pl = old.filter(x => PILLARS.includes(x));
    if (!S.profile.pillars || !S.profile.pillars.length) { const u = await q(sb.from('profiles').update({ pillars: pl }).eq('id', S.user.id).select(PCOLS).maybeSingle()); if (u.data) S.profile = u.data; }
    const c = await sb.auth.updateUser({ data: { pillars: null } }); if (!c.error) S.user = c.data.user;
  }
}
sb.auth.onAuthStateChange((ev, session) => {
  const u = session ? session.user : null, changed = (u && u.id) !== (S.user && S.user.id);
  S.user = u;
  if (!S.booted) return;
  if (ev === 'SIGNED_OUT') { S.profile = null; go('#/login'); return; }
  if (changed) setTimeout(async () => { await loadProfile(); if (/^#\/(login)?$/.test(location.hash || '#/')) location.hash = '#/home'; else render(); }, 0);
  else if (ev === 'USER_UPDATED') S.user = u;
});

/* ---------- router ---------- */
const ROUTES = [
  [/^#\/login$/, viewLogin, { open: true }], [/^#\/werkwijze$/, viewWerkwijze, { open: true, tab: 'profiel' }],
  [/^#\/welkom$/, viewOnboarding], [/^#\/home$/, viewHome, { tab: 'home' }], [/^#\/academy((?:\/[\w-]+){0,2})$/, viewAcademy, { tab: 'academy' }],
  [/^#\/pulse$/, viewPulse, { tab: 'pulse' }], [/^#\/content(\/[\w-]+)?$/, viewContent, { tab: 'home' }],
  [/^#\/events(\/[\w-]+)?$/, viewEvents, { tab: 'events' }], [/^#\/voortgang$/, viewProgress, { tab: 'home' }],
  [/^#\/profiel$/, viewProfile, { tab: 'profiel' }], [/^#\/a\/([\w-]+)$/, viewAddon, { tab: 'home' }]
];
let renderSeq = 0;
async function render() {
  const h = location.hash || '#/home', seq = ++renderSeq;
  let hit = ROUTES.find(r => r[0].test(h));
  if (!hit) { location.replace('#/home'); return; }
  const opt = hit[2] || {};
  if (!S.user && !opt.open) { location.replace('#/login'); return; }
  if (S.user && h === '#/login') { location.replace('#/home'); return; }
  if (S.user && !opt.open && h !== '#/welkom' && !nameOf()) { location.replace('#/welkom'); return; }
  const chrome = !!S.user && h !== '#/welkom';
  $('#topbar').hidden = !chrome; $('#tabbar').hidden = !chrome; document.body.classList.toggle('no-chrome', !chrome);
  if (chrome) { $('#avatar').textContent = initials(nameOf()); renderTabs(opt.tab); }
  const el = document.createElement('div'); el.className = 'page';
  app.replaceChildren(el); window.scrollTo(0, 0);
  try { await hit[1](el, h.match(hit[0])); } catch (e) { console.error(e); if (seq === renderSeq) el.innerHTML = empty('info', 'Er ging iets mis'); }
}
function renderTabs(active) {
  const tabs = [['home', 'Home', '#/home', 'home'], ['academy', 'Academy', '#/academy', 'academy'], ['pulse', 'Pulse', '#/pulse', 'pulse'], ['events', 'Events', '#/events', 'events'], ['profiel', 'Profiel', '#/profiel', 'user']];
  $('#tabbar').innerHTML = tabs.map(t => `<a href="${t[2]}" class="${t[0] === active ? 'active' : ''}">${ic(t[3])}<span>${t[1]}</span></a>`).join('');
}

/* ---------- login ---------- */
function viewLogin(el) {
  const pending = sessionStorage.getItem('thpm-email');
  el.className = 'page login';
  el.innerHTML = `<div class="login-brand"><span class="logo login-mark" aria-hidden="true"></span><span class="logo logo-wordmark login-word" aria-hidden="true"></span><span class="eyebrow">Members</span></div><div id="lf"></div>`;
  const lf = $('#lf', el);
  const stepEmail = (val = '') => {
    lf.innerHTML = `<form class="card form" id="fEmail" novalidate>
      <label class="fl"><span>E-mail</span><input type="email" name="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" required placeholder="naam@voorbeeld.nl" value="${esc(val)}"></label>
      <button class="btn btn-primary btn-block" type="submit">Stuur code</button><p class="err" hidden></p></form>`;
    const f = $('#fEmail', lf), err = $('.err', f);
    f.onsubmit = async e => {
      e.preventDefault(); const email = f.email.value.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { err.hidden = false; err.textContent = 'Vul een geldig e-mailadres in'; return; }
      const b = f.querySelector('button'); b.disabled = true; b.textContent = 'Versturen…'; err.hidden = true;
      const ok = await sendCode(email, err); b.disabled = false; b.textContent = 'Stuur code';
      if (ok) stepCode(email);
    };
  };
  const stepCode = email => {
    sessionStorage.setItem('thpm-email', email);
    lf.innerHTML = `<form class="card form" id="fCode" novalidate>
      <div class="sent">${ic('mail')}<span>${esc(email)}</span></div>
      <label class="fl"><span>Code</span><input name="code" class="code-in" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]*" maxlength="10" required placeholder="••••••"></label>
      <button class="btn btn-primary btn-block" type="submit">Inloggen</button><p class="err" hidden></p>
      <div class="row-btns"><button type="button" class="btn btn-ghost btn-sm" data-a="resend">Opnieuw sturen</button><button type="button" class="btn btn-ghost btn-sm" data-a="other">Ander e-mailadres</button></div></form>`;
    const f = $('#fCode', lf), err = $('.err', f), rs = f.querySelector('[data-a=resend]');
    const cool = () => { let n = 60; rs.disabled = true; const t = setInterval(() => { rs.textContent = `Opnieuw sturen (${--n})`; if (n <= 0) { clearInterval(t); rs.disabled = false; rs.textContent = 'Opnieuw sturen'; } }, 1000); };
    cool(); setTimeout(() => f.code.focus(), 50);
    f.code.oninput = () => { f.code.value = f.code.value.replace(/\D/g, ''); };
    f.onsubmit = async e => {
      e.preventDefault(); const token = f.code.value.trim();
      if (token.length < 6) { err.hidden = false; err.textContent = 'Vul de code uit de e-mail in'; return; }
      const b = f.querySelector('[type=submit]'); b.disabled = true; b.textContent = 'Controleren…'; err.hidden = true;
      const { data, error } = await sb.auth.verifyOtp({ email, token, type: 'email' });
      b.disabled = false; b.textContent = 'Inloggen';
      if (error) { err.hidden = false; err.textContent = /expired|invalid/i.test(error.message) ? 'Code ongeldig of verlopen' : 'Inloggen mislukt'; return; }
      sessionStorage.removeItem('thpm-email'); S.user = data.user; await loadProfile(); location.hash = '#/home';
    };
    rs.onclick = async () => { if (await sendCode(email, err)) { toast('Nieuwe code verstuurd'); cool(); } };
    f.querySelector('[data-a=other]').onclick = () => { sessionStorage.removeItem('thpm-email'); stepEmail(email); };
  };
  pending ? stepCode(pending) : stepEmail();
}
async function sendCode(email, err) {
  const redirect = location.origin + location.pathname;
  const { error } = await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: true, emailRedirectTo: redirect } });
  if (!error) return true;
  err.hidden = false;
  err.textContent = (error.status === 429 || /rate limit/i.test(error.message)) ? 'Te veel aanvragen. Probeer het later opnieuw.'
    : /not authorized/i.test(error.message) ? 'Dit e-mailadres kan nog niet inloggen'
    : /signups? not allowed|disabled/i.test(error.message) ? 'Aanmelden staat uit' : 'Versturen mislukt';
  console.warn('otp', error.status, error.message);
  return false;
}

/* ---------- onboarding ---------- */
function viewOnboarding(el) {
  const sel = new Set(pillarsOf());
  el.className = 'page onboard';
  el.innerHTML = `<div class="login-brand sm"><span class="logo login-mark" aria-hidden="true"></span></div>
    <h1 class="h1">Welkom</h1>
    <form class="card form" id="fOn" novalidate>
      <label class="fl"><span>Naam</span><input name="name" maxlength="60" autocomplete="given-name" required value="${esc(nameOf())}"></label>
      <div class="fl"><span>Pijlers</span><div class="chips" id="pl">${PILLARS.map(p => `<button type="button" class="chip${sel.has(p) ? ' on' : ''}" data-p="${p}">${p}</button>`).join('')}</div></div>
      <button class="btn btn-primary btn-block" type="submit">Start</button><p class="err" hidden></p></form>`;
  $('#pl', el).onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; b.classList.toggle('on'); sel.has(b.dataset.p) ? sel.delete(b.dataset.p) : sel.add(b.dataset.p); };
  const f = $('#fOn', el);
  f.onsubmit = async e => {
    e.preventDefault(); const name = f.name.value.trim().slice(0, 60), err = $('.err', f);
    if (!name) { err.hidden = false; err.textContent = 'Vul je naam in'; return; }
    const b = f.querySelector('[type=submit]'); b.disabled = true;
    const ok = await saveProfile({ name, pillars: [...sel] });
    b.disabled = false;
    if (!ok) { err.hidden = false; err.textContent = 'Opslaan mislukt'; return; }
    location.hash = '#/home';
  };
}
async function saveProfile({ name, pillars }) {
  const row = {}; if (name != null) row.display_name = name; if (pillars) row.pillars = pillars.filter(x => PILLARS.includes(x));
  const r = await q(sb.from('profiles').update(row).eq('id', S.user.id).select(PCOLS).maybeSingle());
  if (r.error || !r.data) { console.warn('profile', r.error); return false; }
  S.profile = r.data;
  if (name != null && meta().display_name !== name) { const u = await sb.auth.updateUser({ data: { display_name: name } }); if (!u.error) S.user = u.data.user; }
  return true;
}

/* ---------- home ---------- */
async function viewHome(el) {
  const hr = new Date().getHours(), greet = hr < 6 ? 'Goedenacht' : hr < 12 ? 'Goedemorgen' : hr < 18 ? 'Goedemiddag' : 'Goedenavond';
  const tiles = THPM_ADDONS.filter(a => a.placement === 'home');
  el.innerHTML = `<div class="hub-head"><div><span class="eyebrow">${esc(fmtDate(Date.now(), { weekday: 'long', day: 'numeric', month: 'long' }))}</span><h1 class="h1">${greet}, ${esc(nameOf().split(' ')[0])}</h1></div>${roleOf() !== 'lid' ? `<span class="badge">${esc(roleOf())}</span>` : ''}</div>
    <div class="hub-grid">${tiles.map(a => `<a class="hub-tile${a.wide ? ' wide' : ''}" href="${a.route || '#/a/' + a.id}" data-id="${a.id}"><span class="ht-ic">${ic(a.icon)}</span><span class="ht-tx"><b>${esc(a.name)}</b><small data-line></small></span>${a.wide ? `<span class="ht-go">${ic('chev')}</span>` : ''}</a>`).join('')}
    ${RANK[roleOf()] >= 2 ? `<a class="hub-tile" href="${C.adminUrl}" target="_blank" rel="noopener"><span class="ht-ic">${ic('shield')}</span><span class="ht-tx"><b>Command Center</b><small>Admin</small></span></a>` : ''}</div>`;
  const lines = homeLines();
  tiles.forEach(async a => {
    const fn = a.line || lines[a.id]; if (!fn) return;
    try { const v = await fn(ctx()); const s = el.querySelector(`[data-id="${a.id}"] [data-line]`); if (s && v) s.textContent = v; } catch (e) {}
  });
}
function homeLines() {
  return {
    academy: async () => { const r = await q(sb.from('member_academy_entries').select('tool', { count: 'exact', head: true }).eq('deleted', false)); return r.error ? '6 tools' : `6 tools · ${r.count || 0} items`; },
    pulse: () => fmtDate(Date.now(), { day: 'numeric', month: 'long' }),
    content: async () => { const r = await q(sb.from('content').select('id', { count: 'exact', head: true })); return r.error ? '' : `${r.count || 0} items`; },
    events: async () => { const r = await q(sb.from('events').select('starts_at').gte('starts_at', new Date().toISOString()).order('starts_at').limit(1)); return r.data && r.data[0] ? fmtDate(r.data[0].starts_at, { day: 'numeric', month: 'short' }) : r.error ? '' : 'Geen gepland'; },
    progress: () => { const d = Math.max(1, Math.ceil((Date.now() - new Date((S.profile && S.profile.created_at) || S.user.created_at)) / 864e5)); return `${d} ${d === 1 ? 'dag' : 'dagen'} lid`; },
    profile: () => roleOf() === 'lid' ? 'Lid' : roleOf().charAt(0).toUpperCase() + roleOf().slice(1)
  };
}

/* ---------- academy (slot) ---------- */
function loadScript(src) { return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }
async function mountAddon(a, el, extra) {
  if (!a.mount && a.src && !a._loading) { a._loading = loadScript(a.src).catch(() => {}); }
  if (a._loading) await a._loading;
  const live = THPM_ADDONS.find(x => x.id === a.id) || a;
  if (typeof live.mount === 'function') { await live.mount(el, Object.assign(ctx(), extra || {})); return true; }
  return false;
}
async function viewAcademy(el, m) {
  const sub = m && m[1] ? m[1].slice(1) : '';
  const main = THPM_ADDONS.find(a => a.id === 'academy');
  if (main && (main.mount || main.src)) { const host = document.createElement('div'); el.appendChild(host); if (await mountAddon(main, host, { route: sub })) return; host.remove(); }
  const tools = THPM_ADDONS.filter(a => a.placement === 'academy');
  if (sub) {
    const t = tools.find(a => a.id === 'academy-' + sub || a.tool === sub);
    el.innerHTML = backBtn('#/academy', 'Academy') + `<h1 class="h1">${esc(t ? t.name : 'Academy')}</h1><div id="slot"></div>`;
    if (!t || !(await mountAddon(t, $('#slot', el)))) $('#slot', el).innerHTML = empty(t ? t.icon : 'academy', 'Binnenkort');
    return;
  }
  const counts = {};
  const r = await q(sb.from('member_academy_entries').select('tool').eq('deleted', false));
  (r.data || []).forEach(x => { counts[x.tool] = (counts[x.tool] || 0) + 1; });
  el.innerHTML = `<h1 class="h1">Academy</h1><div class="hub-grid">${tools.map(t => {
    const live = !!(t.mount || t.src);
    return `<a class="hub-tile${live ? '' : ' soon'}" href="#/academy/${t.id.replace('academy-', '')}"><span class="ht-ic">${ic(t.icon)}</span><span class="ht-tx"><b>${esc(t.name)}</b><small>${live ? (counts[t.tool] || 0) + ' items' : 'Binnenkort'}</small></span></a>`;
  }).join('')}</div>`;
}
async function viewAddon(el, m) {
  const a = THPM_ADDONS.find(x => x.id === m[1]);
  const fromProfile = a && a.placement === 'profile';
  if (fromProfile) renderTabs('profiel');
  el.innerHTML = (fromProfile ? backBtn('#/profiel', 'Profiel') : backBtn()) + `<h1 class="h1">${esc(a ? a.name : 'Add-on')}</h1><div id="slot"></div>`;
  if (!a || !(await mountAddon(a, $('#slot', el)))) $('#slot', el).innerHTML = empty(a ? a.icon : 'info', 'Binnenkort');
}

/* ---------- daily pulse ---------- */
async function viewPulse(el) {
  el.innerHTML = `<h1 class="h1">Daily Pulse</h1><div class="pulse-card card" id="pw"><div class="skel"></div></div><div class="sec">Pulse</div><div id="pl"></div>`;
  const pw = $('#pw', el);
  const fallback = () => { pw.innerHTML = `<div class="empty sm">${ic('pulse', 'ic empty-ic')}<b>Daily Pulse niet beschikbaar</b><button class="btn btn-outline btn-sm" type="button">${ic('refresh')}Opnieuw</button></div>`; pw.querySelector('button').onclick = () => viewPulse(el); };
  if (!navigator.onLine) fallback();
  else {
    const f = document.createElement('iframe'); f.className = 'pulse-frame'; f.title = 'Daily Pulse'; f.loading = 'eager';
    f.referrerPolicy = 'no-referrer';
    const src = C.pulseWidget + (document.documentElement.dataset.theme === 'dark' ? '&theme=dark' : '');
    let ok = false; const t = setTimeout(() => { if (!ok) fallback(); }, 9000);
    f.onload = () => { ok = true; clearTimeout(t); pw.classList.add('loaded'); };
    f.src = src; pw.replaceChildren(f);
  }
  const r = await q(sb.from('content').select('id,kind,title,body,min_role,published_at').eq('kind', 'pulse').order('published_at', { ascending: false }).limit(20));
  $('#pl', el).innerHTML = list(r.data, 'Nog geen content');
}

/* ---------- content ---------- */
const KINDS = [['', 'Alles'], ['pulse', 'Pulse'], ['les', 'Lessen'], ['artikel', 'Artikelen'], ['video', "Video's"]];
const bodyText = b => (b && (b.text || b.summary || b.body)) || '';
function list(rows, emptyTxt) {
  if (!rows || !rows.length) return empty('content', emptyTxt);
  return `<div class="list">${rows.map(x => `<a class="li" href="#/content/${x.id}"><span class="li-ic">${ic(x.kind === 'video' ? 'content' : x.kind === 'les' ? 'academy' : x.kind === 'pulse' ? 'pulse' : 'book')}</span><span class="li-tx"><b>${esc(x.title)}</b><small>${esc(bodyText(x.body).slice(0, 90)) || esc(x.kind)}</small></span><span class="li-meta">${x.published_at ? esc(fmtDate(x.published_at, { day: 'numeric', month: 'short' })) : ''}</span></a>`).join('')}</div>`;
}
async function viewContent(el, m) {
  const id = m && m[1] ? m[1].slice(1) : '';
  if (id) {
    const r = await q(sb.from('content').select('id,kind,title,body,min_role,published_at').eq('id', id).maybeSingle());
    const x = r.data; el.innerHTML = backBtn('#/content', 'Content');
    if (!x) { el.innerHTML += empty('content', 'Niet gevonden'); return; }
    const b = x.body || {};
    el.innerHTML += `<span class="eyebrow">${esc(x.kind)}${x.published_at ? ' · ' + esc(fmtDate(x.published_at)) : ''}</span><h1 class="h1">${esc(x.title)}</h1>
      ${b.image ? `<img class="hero" src="${esc(b.image)}" alt="">` : ''}${bodyText(b) ? `<div class="prose allow-select">${esc(bodyText(b)).replace(/\n/g, '<br>')}</div>` : ''}
      ${b.url && /^https:\/\//.test(b.url) ? `<a class="btn btn-primary btn-block" href="${esc(b.url)}" target="_blank" rel="noopener">${ic('link')}Openen</a>` : ''}`;
    return;
  }
  const kind = sessionStorage.getItem('thpm-kind') || '';
  el.innerHTML = backBtn() + `<h1 class="h1">Content</h1><div class="chips scroll" id="kf">${KINDS.map(k => `<button type="button" class="chip${k[0] === kind ? ' on' : ''}" data-k="${k[0]}">${k[1]}</button>`).join('')}</div><div id="cl"><div class="skel"></div></div>`;
  $('#kf', el).onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; sessionStorage.setItem('thpm-kind', b.dataset.k); viewContent(el); };
  let qy = sb.from('content').select('id,kind,title,body,min_role,published_at').order('published_at', { ascending: false }).limit(50);
  if (kind) qy = qy.eq('kind', kind);
  const r = await q(qy);
  $('#cl', el).innerHTML = list(r.data, 'Nog geen content');
}

/* ---------- events ---------- */
async function viewEvents(el, m) {
  const id = m && m[1] ? m[1].slice(1) : '';
  if (id) {
    const r = await q(sb.from('events').select('id,title,starts_at,location,details').eq('id', id).maybeSingle());
    const x = r.data, d = (x && x.details) || {}; el.innerHTML = backBtn('#/events', 'Events');
    if (!x) { el.innerHTML += empty('events', 'Niet gevonden'); return; }
    el.innerHTML += `<span class="eyebrow">${esc(fmtDate(x.starts_at, { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }))}</span><h1 class="h1">${esc(x.title)}</h1>
      ${x.location ? `<div class="kv">${esc(x.location)}</div>` : ''}${d.text ? `<div class="prose allow-select">${esc(d.text).replace(/\n/g, '<br>')}</div>` : ''}
      ${d.url && /^https:\/\//.test(d.url) ? `<a class="btn btn-primary btn-block" href="${esc(d.url)}" target="_blank" rel="noopener">${ic('link')}Openen</a>` : ''}`;
    return;
  }
  el.innerHTML = `<h1 class="h1">Events</h1><div id="el"><div class="skel"></div></div>`;
  const since = new Date(Date.now() - 864e5).toISOString();
  const r = await q(sb.from('events').select('id,title,starts_at,location').gte('starts_at', since).order('starts_at').limit(50));
  const rows = r.data || [];
  $('#el', el).innerHTML = rows.length ? `<div class="list">${rows.map(x => { const d = new Date(x.starts_at); return `<a class="li" href="#/events/${x.id}"><span class="li-date"><b>${d.getDate()}</b><small>${esc(d.toLocaleDateString('nl-NL', { month: 'short' }))}</small></span><span class="li-tx"><b>${esc(x.title)}</b><small>${esc(d.toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' }))}${x.location ? ' · ' + esc(x.location) : ''}</small></span>${ic('chev')}</a>`; }).join('')}</div>` : empty('events', 'Nog geen events');
}

/* ---------- progress ---------- */
async function viewProgress(el) {
  const tools = THPM_ADDONS.filter(a => a.placement === 'academy');
  el.innerHTML = backBtn() + `<h1 class="h1">Voortgang</h1><div id="pg"><div class="skel"></div></div>`;
  const r = await q(sb.from('member_academy_entries').select('tool,updated_at').eq('deleted', false));
  const rows = r.data || [], counts = {}; rows.forEach(x => { counts[x.tool] = (counts[x.tool] || 0) + 1; });
  const last = rows.reduce((m, x) => x.updated_at > m ? x.updated_at : m, '');
  const since = (S.profile && S.profile.created_at) || S.user.created_at;
  $('#pg', el).innerHTML = `<div class="stats"><div class="stat hot"><b>${rows.length}</b><span>Academy-items</span></div><div class="stat"><b>${pillarsOf().length}</b><span>Pijlers</span></div><div class="stat"><b>${Math.max(1, Math.ceil((Date.now() - new Date(since)) / 864e5))}</b><span>Dagen lid</span></div></div>
    <div class="sec">Academy</div><div class="list">${tools.map(t => `<a class="li" href="#/academy/${t.id.replace('academy-', '')}"><span class="li-ic">${ic(t.icon)}</span><span class="li-tx"><b>${esc(t.name)}</b></span><span class="li-meta num">${counts[t.tool] || 0}</span></a>`).join('')}</div>
    ${pillarsOf().length ? `<div class="sec">Pijlers</div><div class="chips">${pillarsOf().map(p => `<span class="chip on">${esc(p)}</span>`).join('')}</div>` : ''}
    ${last ? `<p class="mute small">Laatst actief ${esc(fmtDate(last))}</p>` : ''}`;
}

/* ---------- profile ---------- */
async function viewProfile(el) {
  const sel = new Set(pillarsOf()), dark = document.documentElement.dataset.theme === 'dark';
  const slots = THPM_ADDONS.filter(a => a.placement === 'profile');
  const dr = await q(sb.from('deletion_requests').select('requested_at').eq('member_id', S.user.id).maybeSingle());
  const delReq = dr.data && dr.data.requested_at;
  const pf = S.profile || {}, paid = pf.membership === 'paid' && (!pf.membership_until || new Date(pf.membership_until) > new Date());
  const memTxt = paid ? 'Betaald' + (pf.membership_until ? ' · tot ' + fmtDate(pf.membership_until) : '') : 'Gratis';
  el.innerHTML = `<div class="prof-head"><span class="avatar lg">${esc(initials(nameOf()))}</span><div><h1 class="h1">${esc(nameOf())}</h1><span class="mute">${esc(S.user.email || '')}</span></div><span class="badge">${esc(roleOf())}</span></div>
    <form class="card form" id="fP" novalidate>
      <label class="fl"><span>Naam</span><input name="name" maxlength="60" value="${esc(nameOf())}"></label>
      <div class="fl"><span>Pijlers</span><div class="chips" id="pp">${PILLARS.map(p => `<button type="button" class="chip${sel.has(p) ? ' on' : ''}" data-p="${p}">${p}</button>`).join('')}</div></div>
      <button class="btn btn-primary btn-block" type="submit">Opslaan</button></form>
    <div class="sec">Lidmaatschap</div>
    <div class="list"><div class="li"><span class="li-ic">${ic('shield')}</span><span class="li-tx"><b>${esc(memTxt)}</b></span><span class="badge${paid ? '' : ' soft'}">${paid ? 'Paid' : 'Free'}</span></div></div>
    <div class="sec">App</div>
    <div class="list">
      <label class="li"><span class="li-ic">${ic('moon')}</span><span class="li-tx"><b>Donker</b></span><span class="switch"><input type="checkbox" id="dk"${dark ? ' checked' : ''}><i></i></span></label>
      ${slots.map(a => `<a class="li" href="#/a/${a.id}"><span class="li-ic">${ic(a.icon)}</span><span class="li-tx"><b>${esc(a.name)}</b></span>${a.mount || a.src ? ic('chev') : '<span class="li-meta">Binnenkort</span>'}</a>`).join('')}
      <a class="li" href="#/werkwijze"><span class="li-ic">${ic('info')}</span><span class="li-tx"><b>Werkwijze</b></span>${ic('chev')}</a>
    </div>
    <div class="sec">Account</div>
    <div class="list">
      <button class="li" type="button" id="lo"><span class="li-ic">${ic('out')}</span><span class="li-tx"><b>Uitloggen</b></span></button>
      <button class="li danger" type="button" id="del"${delReq ? ' disabled' : ''}><span class="li-ic">${ic('trash')}</span><span class="li-tx"><b>Account verwijderen</b>${delReq ? `<small>Aangevraagd ${esc(fmtDate(delReq))}</small>` : ''}</span></button>
    </div>
    <p class="ver mute">THP Members v${esc(C.version)}</p>`;
  $('#pp', el).onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; b.classList.toggle('on'); sel.has(b.dataset.p) ? sel.delete(b.dataset.p) : sel.add(b.dataset.p); };
  $('#fP', el).onsubmit = async e => {
    e.preventDefault(); const name = e.target.name.value.trim().slice(0, 60);
    if (!name) { toast('Vul je naam in'); return; }
    const ok = await saveProfile({ name, pillars: [...sel] });
    toast(ok ? 'Opgeslagen' : 'Opslaan mislukt'); if (ok) { $('#avatar').textContent = initials(name); viewProfile(el); }
  };
  $('#dk', el).onchange = e => { const d = e.target.checked; document.documentElement.dataset.theme = d ? 'dark' : ''; try { localStorage.setItem('thpm-theme', d ? 'dark' : 'light'); } catch (x) {} };
  $('#lo', el).onclick = async () => { await sb.auth.signOut(); };
  $('#del', el).onclick = async () => {
    const v = await sheet(`<b class="sh-t">Account verwijderen?</b><p class="mute">Je account en gegevens worden verwijderd. Dit kan niet ongedaan worden.</p><button class="btn btn-danger btn-block" data-v="yes">Verwijderen aanvragen</button><button class="btn btn-ghost btn-block" data-v="">Annuleren</button>`);
    if (v !== 'yes') return;
    const { error } = await sb.from('deletion_requests').insert({ member_id: S.user.id });
    if (error) { toast('Aanvraag mislukt'); return; }
    toast('Aanvraag verstuurd'); await sb.auth.signOut();
  };
}

/* ---------- werkwijze ---------- */
function viewWerkwijze(el) {
  const W = [
    ['Inloggen', 'Vul je e-mailadres in en tik op Stuur code. Je krijgt een e-mail met een code (of een inloglink). Vul de code in en tik op Inloggen. Er is geen wachtwoord. Geen e-mail? Kijk in je spam of tik na 60 seconden op Opnieuw sturen.'],
    ['Installeren op iPhone', 'Open de site in Safari, tik op Deel en kies "Zet op beginscherm". Daarna opent THP Leden als app. Log in de app zelf in met de code uit de e-mail.'],
    ['Home', 'Grote knoppen naar Academy, Daily Pulse, Content, Events, Voortgang en Profiel. De onderste balk brengt je altijd terug.'],
    ['Academy', 'De zes THP Academy Tools: Pulse Mapping, Challenges, Moment Timeline, Trigger Journal, Story Reflection en Daily Reflection. Wat je invult wordt automatisch bewaard en is alleen voor jou zichtbaar.'],
    ['Pulse Mapping', 'Maak per onderwerp een map met gedachten (rondje), gevoelens, ervaringen (vierkant) en patronen (ruit). Hoe groter het punt, hoe sterker. Sleep punten om ze te ordenen. Tik op Verbinden en daarna op twee punten om ze te koppelen (nog een keer tikken ontkoppelt). Tik op een punt om het te bewerken.'],
    ['Challenges', 'Opdrachten om uit je comfortzone te stappen, in categorieën en drie niveaus. Tik op Start en daarna op Voltooid, en schrijf op wat je hebt geleerd. Verras me kiest een willekeurige challenge. Je kunt ook eigen challenges toevoegen en challenges verbergen.'],
    ['Moment Timeline', 'Leg belangrijke momenten vast met datum, soort (Moment, Shock, Verandering, Mijlpaal, Inzicht), impact van −5 tot +5 en wat je ervan leerde. Reflecteer maakt er een Story Reflection van.'],
    ['Trigger Journal', 'Schrijf op wat je triggerde, welke emoties je voelde, hoe sterk (0–10), wat je dacht en deed, en welk patroon eronder zit. Onder Inzichten zie je wat steeds terugkomt.'],
    ['Story Reflection', 'Zeven stappen van ervaring naar les en volgende stap. Mijn lessen verzamelt al je lessen.'],
    ['Daily Reflection', 'Elke dag een nieuwe tekst met drie vragen. Je reeks, favorieten en archief staan eronder. Met de pijlen blader je naar eerdere dagen.'],
    ['Daily Pulse', 'Elke dag een nieuwe THP-quote. Daaronder staan de Pulse-berichten van THP.'],
    ['Content & Events', 'Lessen, artikelen, video\'s en events die THP voor leden klaarzet. Tik op een item om het te openen.'],
    ['Voortgang', 'Hoeveel je in elke Academy-tool hebt gedaan, je pijlers en hoe lang je lid bent.'],
    ['Profiel', 'Pas je naam en pijlers aan en kies licht of donker. Uitloggen kan hier ook. Met Account verwijderen vraag je aan dat je account en gegevens worden verwijderd.'],
    ['Privacy', 'Je gegevens staan beveiligd in de database van THP. Elk lid ziet alleen zijn eigen profiel en Academy-gegevens.']
  ];
  el.innerHTML = (S.user ? backBtn('#/profiel', 'Profiel') : backBtn('#/login', 'Inloggen')) + `<h1 class="h1">Werkwijze</h1><div class="acc">${W.map((w, i) => `<details${i ? '' : ' open'}><summary>${esc(w[0])}${ic('chev')}</summary><p>${esc(w[1])}</p></details>`).join('')}</div>`;
}

/* ---------- boot ---------- */
window.addEventListener('hashchange', render);
document.addEventListener('gesturestart', e => e.preventDefault());
document.addEventListener('dblclick', e => { if (!e.target.closest('input,textarea')) e.preventDefault(); }, { passive: false });
window.THPM.onRegister = () => { if (S.booted && /^#\/(home|academy|profiel|a\/)/.test(location.hash)) render(); };
(async function boot() {
  const qs = new URLSearchParams(location.search);
  if (qs.get('token_hash')) { const r = await sb.auth.verifyOtp({ token_hash: qs.get('token_hash'), type: qs.get('type') || 'email' }); if (r.error) console.warn('link', r.error.message); }
  const { data } = await sb.auth.getSession();
  S.user = data.session ? data.session.user : null;
  if (/[?&](code|error|token_hash)=/.test(location.search)) history.replaceState(null, '', location.pathname + (location.hash || '#/home'));
  if (S.user) await loadProfile();
  S.booted = true;
  if (!location.hash) location.replace(S.user ? '#/home' : '#/login');
  render();
})();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js?v=5').catch(() => {});
})();
