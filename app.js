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
const PILLARS = ['Academy', 'Lifestyle', 'Movement'];   // leerpijlers; Apparel is mode en merchandise (website), geen pijler meer
const LEGACY_PILLAR = 'Apparel';   // bestaande profielwaarde blijft bewaard en leesbaar
const pillarChoices = sel => sel.has(LEGACY_PILLAR) ? PILLARS.concat(LEGACY_PILLAR) : PILLARS;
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
  quote: '<path d="M7 17c-1.7 0-3-1.3-3-3 0-3 2-6 5-7M17 17c-1.7 0-3-1.3-3-3 0-3 2-6 5-7"/><circle cx="7" cy="14" r="3"/><circle cx="17" cy="14" r="3"/>',
  bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  phone: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>',
  chev: '<path d="m9 6 6 6-6 6"/>', back: '<path d="m15 6-6 6 6 6"/>',
  out: '<path d="M14 4h4.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H14M10 16l-4-4 4-4M6 12h10"/>',
  trash: '<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.6v.4"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  insta: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".6" fill="currentColor"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  shield: '<path d="M12 3 4.5 6v5.5c0 4.5 3.2 8 7.5 9.5 4.3-1.5 7.5-5 7.5-9.5V6z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/>',
  feed: '<rect x="4" y="3.5" width="16" height="17" rx="3"/><path d="M8 8.5h8M8 12h8M8 15.5h5"/>',
  chat: '<path d="M4 5.5h16v11H9l-5 4z"/>', tools: '<path d="M14.5 6.5a4 4 0 0 0-5 5L4 17l3 3 5.5-5.5a4 4 0 0 0 5-5l-2.5 2.5-2.5-.5-.5-2.5z"/>',
  habit: '<path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v4h-4"/><path d="m8.5 12 2.5 2.5 4.5-5"/>', check: '<rect x="3.5" y="3.5" width="17" height="17" rx="4.5"/><path d="m8 12.2 2.8 2.8L16 9.5"/>',
  notes: '<path d="M6 3.5h8.5L19 8v11a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19V5a1.5 1.5 0 0 1 1-1.5z"/><path d="M14 3.5V8h5M8.5 12.5h7M8.5 16h5"/>',
  apparel: '<path d="M8.5 3 12 5.5 15.5 3l5.5 3.2-2.2 4.6H16V21H8V10.8H5.2L3 6.2z"/>',
  leaf: '<path d="M5 19c0-8 5-13 15-14-1 10-6 15-14 15"/><path d="M5 19 13 11"/>', run: '<circle cx="14" cy="4.5" r="1.8"/><path d="m6 20 3.5-5 3 2V12l-3-2-3 2.5M12.5 10l2.5 3h4"/>',
  heart: '<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>', comment: '<path d="M20 11.5a7.5 7.5 0 0 1-11 6.6L4 19.5l1.4-4.6A7.5 7.5 0 1 1 20 11.5z"/>',
  send: '<path d="M4 12 20 4l-6 16-2.5-6.5z"/><path d="m11.5 13.5 3-3"/>', more: '<circle cx="5.5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18.5" cy="12" r="1.3"/>',
  pin: '<path d="M9 4h6l-1 5 3 3H7l3-3zM12 12v8"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.6-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.6 4.5L20 16M20 20v-4h-4"/>'
};
Object.assign(P, {
  bell: '<path d="M6 16.5V11a6 6 0 1 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 8.5-8.5M16 7l2.5 2.5M14 9l2 2"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>', back: '<path d="m14.5 5-7 7 7 7"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  tools: '<path d="M14.5 6.5a4 4 0 0 0 5 5L13 18a2.1 2.1 0 0 1-3-3z"/><path d="m4 20 4-4"/>' });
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
/* Lessen die leden zien en die meetellen: gepubliceerd en niet in het Archief (ingetrokken weken). RLS verbergt ongepubliceerde lessen al voor leden; admins krijgen ze wel, dus ook hier filteren. */
const lessonLive = l => !!l && l.published !== false && !/^archief/i.test(String(l.module || '').trim());
async function lessonsQ(cols, courseId) {
  const mk = c => { let x = sb.from('course_lessons').select(c); if (courseId) x = x.eq('course_id', courseId); return q(x.order('sort')); };
  let r = await mk(cols + ',module,published'); if (r.error) r = await mk(cols + ',module');
  return r.error ? r : Object.assign(r, { data: (r.data || []).filter(lessonLive) });
}
/* Afgeronde lessen tellen alleen als de les nog live is (voortgang op ingetrokken lessen blijft bewaard, maar telt niet mee) */
async function lessonCounts() {
  const [lr, pr] = await Promise.all([lessonsQ('id'), q(sb.from('course_progress').select('lesson_id').eq('member_id', S.user.id))]);
  if (lr.error || pr.error) return { error: lr.error || pr.error, done: 0, total: 0 };
  const ids = new Set(lr.data.map(l => l.id));
  return { done: new Set((pr.data || []).map(p => p.lesson_id).filter(id => ids.has(id))).size, total: ids.size };
}
async function q(p) { try { const r = await p; return { data: r.data || null, count: r.count, error: r.error, missing: isMissing(r.error) }; } catch (e) { return { data: null, error: e, missing: false }; } }
const ctx = () => ({ sb, user: S.user, profile: S.profile, role: roleOf(), esc, toast, go, ic, onLeave: fn => CLEAN.push(fn) });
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
    const pl = old.filter(x => PILLARS.includes(x) || x === LEGACY_PILLAR);
    if (!S.profile.pillars || !S.profile.pillars.length) { const u = await q(sb.from('profiles').update({ pillars: pl }).eq('id', S.user.id).select(PCOLS).maybeSingle()); if (u.data) S.profile = u.data; }
    const c = await sb.auth.updateUser({ data: { pillars: null } }); if (!c.error) S.user = c.data.user;
  }
}
/* Rol = public.profiles.role (dezelfde bron als RLS: private.my_role()/is_admin()). Bij terugkeren naar de app opnieuw lezen,
   zodat een gewijzigde rol (bijv. admin → lid) meteen het label en de admin-functies volgt. */
let profAt = 0;
document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState !== 'visible' || !S.user || !S.booted || Date.now() - profAt < 30000) return;
  profAt = Date.now(); const was = roleOf();
  const r = await q(sb.from('profiles').select(PCOLS).eq('id', S.user.id).maybeSingle());
  if (r.error) return; S.profile = r.data || null;
  if (roleOf() !== was) render();
});
sb.auth.onAuthStateChange((ev, session) => {
  const u = session ? session.user : null, changed = (u && u.id) !== (S.user && S.user.id);
  S.user = u;
  if (ev === 'PASSWORD_RECOVERY') { S.recovery = true; if (S.booted) setTimeout(() => go('#/wachtwoord'), 0); }
  if (!S.booted) return;
  if (ev === 'SIGNED_OUT') { S.profile = null; go('#/login'); return; }
  if (changed) setTimeout(async () => { await loadProfile(); if (/^#\/(login)?$/.test(location.hash || '#/')) location.hash = '#/home'; else render(); }, 0);
  else if (ev === 'USER_UPDATED') S.user = u;
});

/* ---------- router ---------- */
const ROUTES = [
  [/^#\/login$/, viewLogin, { open: true }], [/^#\/werkwijze$/, viewWerkwijze, { open: true, tab: 'profiel' }],
  [/^#\/welkom$/, viewOnboarding], [/^#\/home$/, viewHome, { tab: 'home' }], [/^#\/academy\/courses(\/[\w-]+)?(\/[\w-]+)?$/, viewCourses, { tab: 'academy' }], [/^#\/academy((?:\/[\w-]+){0,2})$/, viewAcademy, { tab: 'academy' }],
  [/^#\/pulse$/, viewPulse, { tab: 'feed' }], [/^#\/content(\/[\w-]+)?$/, viewContent, { tab: 'feed' }],
  [/^#\/feed(\/[\w-]+)?$/, viewFeed, { tab: 'feed' }], [/^#\/chats?(\/[\w-]+)?$/, viewChat, { tab: 'chat' }], [/^#\/pijler\/(lifestyle|academy)$/, viewPillar, { tab: 'home' }], [/^#\/(?:pijler\/movement|movement)(?:\/(events|community))?(?:\/([\w-]+))?$/, viewMovement, { tab: 'home' }], [/^#\/kader(?:\/([\w-]+))?(?:\/([\w-]+))?$/, viewKader, { tab: 'academy' }], [/^#\/lifestyle(?:\/([\w-]+))?$/, viewLifestyle, { tab: 'home' }],
  [/^#\/events(\/[\w-]+)?$/, viewEvents, { tab: 'feed' }], [/^#\/voortgang$/, viewProgress, { tab: 'home' }],
  [/^#\/profiel$/, viewProfile, { tab: 'profiel' }], [/^#\/instellingen$/, viewSettings, { tab: 'profiel' }], [/^#\/instellingen\/meldingen$/, viewNotifications, { tab: 'profiel' }], [/^#\/wachtwoord$/, viewPassword, { tab: 'profiel' }], [/^#\/a\/([\w-]+)((?:\/[\w-]+)*)$/, viewAddon, { tab: 'home' }]
];
let renderSeq = 0, prevHash = '';
const CLEAN = [];
async function render() {
  const h = location.hash || '#/home', seq = ++renderSeq;
  CLEAN.splice(0).forEach(f => { try { f(); } catch (e) {} });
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
  const from = prevHash; prevHash = h; S.from = from;
  try { await hit[1](el, h.match(hit[0])); } catch (e) { console.error(e); if (seq === renderSeq) el.innerHTML = empty('info', 'Er ging iets mis'); }
}
function renderTabs(active) {
  const tabs = [['home', 'Home', '#/home', 'home'], ['feed', 'Feed', '#/feed', 'feed'], ['chat', 'Chat', '#/chat', 'chat'], ['academy', 'Academy', '#/academy', 'academy'], ['profiel', 'Profiel', '#/profiel', 'user']];
  $('#tabbar').innerHTML = tabs.map(t => `<a href="${t[2]}" class="${t[0] === active ? 'active' : ''}">${ic(t[3])}<span>${t[1]}</span></a>`).join('');
}

/* ---------- login (v8): link per e-mail (primair), code (optioneel), wachtwoord (inloggen / account maken) ---------- */
const RATE_MSG = 'De e-maildienst heeft zijn limiet bereikt (een paar e-mails per uur). Probeer het later opnieuw of log in met je wachtwoord.';
const authErr = (error, kind) => {
  const m = String(error && error.message || '');
  if (isGateErr(error)) return 'Je kunt pas een account maken nadat je aanvraag is goedgekeurd.';
  if (error && (error.status === 429 || /rate limit|too many/i.test(m))) return kind === 'password' && !/email/i.test(m) ? 'Te veel pogingen. Wacht even en probeer het opnieuw.' : RATE_MSG;
  if (/invalid login credentials/i.test(m)) return 'E-mail of wachtwoord klopt niet';
  if (/email not confirmed/i.test(m)) return 'Bevestig eerst je e-mailadres via de link in je mail';
  if (/already registered|already exists/i.test(m)) return 'Er bestaat al een account met dit e-mailadres. Log in met je wachtwoord of via een link.';
  if (/not authorized/i.test(m)) return 'Dit e-mailadres kan nog geen e-mail ontvangen';
  if (/signups? not allowed|disabled/i.test(m)) return 'Aanmelden staat uit';
  if (/weak|pwned|leaked/i.test(m)) return 'Kies een sterker wachtwoord';
  return kind === 'password' ? 'Inloggen mislukt' : 'Versturen mislukt';
};
/* Have I Been Pwned k-anonymity: alleen de eerste 5 tekens van de SHA-1 gaan de deur uit. */
async function pwnedCount(pw) {
  try {
    const h = [...new Uint8Array(await crypto.subtle.digest('SHA-1', new TextEncoder().encode(pw)))].map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
    const r = await fetch('https://api.pwnedpasswords.com/range/' + h.slice(0, 5), { headers: { 'Add-Padding': 'true' }, cache: 'no-store', referrerPolicy: 'no-referrer' });
    if (!r.ok) return -1;
    const line = (await r.text()).split('\n').find(l => l.slice(0, 35) === h.slice(5));
    return line ? parseInt(line.split(':')[1], 10) || 0 : 0;
  } catch (e) { return -1; }
}
async function checkNewPassword(pw, pw2) {
  if (pw.length < 10) return 'Minimaal 10 tekens';
  if (pw2 != null && pw !== pw2) return 'De wachtwoorden zijn niet gelijk';
  const n = await pwnedCount(pw);
  if (n > 0) return `Dit wachtwoord komt ${n.toLocaleString('nl-NL')} keer voor in gelekte wachtwoordlijsten. Kies een ander.`;
  return '';
}
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
/* Sign-up gate (THP Database, trigger enforce_approved_signup op auth.users): een nieuw account kan alleen met het e-mailadres van een aanvraag met status 'goedgekeurd'.
   Bij weigering geeft Auth HTTP 500 met code P0001 en 'Account aanmaken kan alleen na een goedgekeurde aanvraag.'; GoTrue kan dat ook als 'Database error saving new user' teruggeven.
   Geen controle vooraf; bestaande leden loggen gewoon in (de trigger draait alleen bij een nieuw account). */
const APPLY_URL = 'https://truziqscripting.github.io/thp-website/';
const isGateErr = e => !!e && (e.code === 'P0001' || /P0001|goedgekeurde aanvraag|database error saving new user/i.test(String(e.message || '') + ' ' + String(e.code || '')));
const gateHtml = () => `<div class="gate-msg">${ic('lock')}<span>Je kunt pas een account maken nadat je aanvraag is goedgekeurd.</span></div><a class="btn btn-outline btn-block gate-apply" href="${APPLY_URL}" target="_blank" rel="noopener">Apply Now</a>`;
function viewLogin(el) {
  const pending = sessionStorage.getItem('thpm-email');
  el.className = 'page login';
  el.innerHTML = `<div class="login-brand"><span class="logo login-mark" aria-hidden="true"></span><span class="logo logo-wordmark login-word" aria-hidden="true"></span><span class="eyebrow">Members</span></div>
    <div class="seg login-seg" role="tablist"><button type="button" role="tab" data-m="link">Link per e-mail</button><button type="button" role="tab" data-m="pw">Wachtwoord</button></div><div id="lf"></div>`;
  const lf = $('#lf', el), seg = $('.login-seg', el);
  const setMode = m => { seg.querySelectorAll('button').forEach(b => { const on = b.dataset.m === m; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); }); try { localStorage.setItem('thpm-login', m); } catch (e) {} };
  seg.onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; const v = (lf.querySelector('[name=email]') || {}).value || ''; b.dataset.m === 'pw' ? stepPw(v) : stepEmail(v); };
  const stepEmail = (val = '') => {
    setMode('link');
    lf.innerHTML = `<form class="card form" id="fEmail" novalidate>
      <label class="fl"><span>E-mail</span><input type="email" name="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" required placeholder="naam@voorbeeld.nl" value="${esc(val)}"></label>
      <button class="btn btn-primary btn-block" type="submit">Stuur inloglink</button><p class="err" hidden></p><div class="gate" hidden></div></form>`;
    const f = $('#fEmail', lf), err = $('.err', f), gate = $('.gate', f);
    f.onsubmit = async e => {
      e.preventDefault(); const email = f.email.value.trim().toLowerCase();
      if (!EMAIL_RE.test(email)) { err.hidden = false; err.textContent = 'Vul een geldig e-mailadres in'; return; }
      const b = f.querySelector('button'); b.disabled = true; b.textContent = 'Versturen'; err.hidden = true; gate.hidden = true;
      const ok = await sendCode(email, err, gate); b.disabled = false; b.textContent = 'Stuur inloglink';
      if (ok) stepSent(email);
    };
  };
  const stepSent = email => {
    setMode('link'); sessionStorage.setItem('thpm-email', email);
    lf.innerHTML = `<form class="card form" id="fCode" novalidate>
      <div class="sent">${ic('mail')}<span>${esc(email)}</span></div>
      <p class="sent-tx">Open de link in je e-mail op dit apparaat.</p>
      <details class="code-alt"><summary>Code invoeren</summary>
        <label class="fl"><span>Code</span><input name="code" class="code-in" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]*" maxlength="10" placeholder="000000"></label>
        <button class="btn btn-primary btn-block" type="submit">Inloggen</button></details>
      <p class="err" hidden></p>
      <div class="row-btns"><button type="button" class="btn btn-ghost btn-sm" data-a="resend">Opnieuw sturen</button><button type="button" class="btn btn-ghost btn-sm" data-a="other">Ander e-mailadres</button></div></form>`;
    const f = $('#fCode', lf), err = $('.err', f), rs = f.querySelector('[data-a=resend]');
    const cool = () => { let n = 60; rs.disabled = true; const t = setInterval(() => { rs.textContent = `Opnieuw sturen (${--n})`; if (n <= 0 || !rs.isConnected) { clearInterval(t); rs.disabled = false; rs.textContent = 'Opnieuw sturen'; } }, 1000); };
    cool();
    f.code.oninput = () => { f.code.value = f.code.value.replace(/\D/g, ''); };
    f.onsubmit = async e => {
      e.preventDefault(); const token = f.code.value.trim();
      if (token.length < 6) { err.hidden = false; err.textContent = 'Vul de code uit de e-mail in'; return; }
      const b = f.querySelector('[type=submit]'); b.disabled = true; b.textContent = 'Controleren'; err.hidden = true;
      const { data, error } = await sb.auth.verifyOtp({ email, token, type: 'email' });
      b.disabled = false; b.textContent = 'Inloggen';
      if (error) { err.hidden = false; err.textContent = /expired|invalid/i.test(error.message) ? 'Code ongeldig of verlopen' : 'Inloggen mislukt'; return; }
      sessionStorage.removeItem('thpm-email'); S.user = data.user; await loadProfile(); location.hash = '#/home';
    };
    rs.onclick = async () => { if (await sendCode(email, err)) { toast('Nieuwe link verstuurd'); cool(); } };
    f.querySelector('[data-a=other]').onclick = () => { sessionStorage.removeItem('thpm-email'); stepEmail(email); };
  };
  const stepPw = (val = '', signup = false) => {
    setMode('pw');
    lf.innerHTML = `<form class="card form" id="fPw" novalidate>
      <label class="fl"><span>E-mail</span><input type="email" name="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" required placeholder="naam@voorbeeld.nl" value="${esc(val)}"></label>
      <label class="fl"><span>Wachtwoord</span><input type="password" name="pw" autocomplete="${signup ? 'new-password' : 'current-password'}" required minlength="${signup ? 10 : 1}" placeholder="${signup ? 'Minimaal 10 tekens' : ''}"></label>
      ${signup ? '<label class="fl"><span>Herhaal wachtwoord</span><input type="password" name="pw2" autocomplete="new-password" required></label>' : ''}
      <button class="btn btn-primary btn-block" type="submit">${signup ? 'Account maken' : 'Inloggen'}</button><p class="err" hidden></p><div class="gate" hidden></div>
      <div class="row-btns"><button type="button" class="btn btn-ghost btn-sm" data-a="mode">${signup ? 'Ik heb al een account' : 'Account maken'}</button>${signup ? '' : '<button type="button" class="btn btn-ghost btn-sm" data-a="forgot">Wachtwoord vergeten</button>'}</div></form>`;
    const f = $('#fPw', lf), err = $('.err', f), gate = $('.gate', f), say = t => { err.hidden = !t; err.textContent = t || ''; gate.hidden = true; }, deny = () => { say(''); gate.innerHTML = gateHtml(); gate.hidden = false; };
    f.querySelector('[data-a=mode]').onclick = () => stepPw(f.email.value, !signup);
    const fg = f.querySelector('[data-a=forgot]');
    if (fg) fg.onclick = async () => {
      const email = f.email.value.trim().toLowerCase(); if (!EMAIL_RE.test(email)) return say('Vul eerst je e-mailadres in');
      fg.disabled = true; const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname + '#/wachtwoord' }); fg.disabled = false;
      if (error) return say(authErr(error, 'mail')); say(''); toast('Herstellink verstuurd');
    };
    f.onsubmit = async e => {
      e.preventDefault(); const email = f.email.value.trim().toLowerCase(), pw = f.pw.value;
      if (!EMAIL_RE.test(email)) return say('Vul een geldig e-mailadres in');
      if (!pw) return say('Vul je wachtwoord in');
      const b = f.querySelector('[type=submit]'), lbl = b.textContent; b.disabled = true; b.textContent = signup ? 'Controleren' : 'Inloggen'; say('');
      try {
        if (signup) {
          const bad = await checkNewPassword(pw, f.pw2.value); if (bad) return say(bad);
          const { data, error } = await sb.auth.signUp({ email, password: pw, options: { emailRedirectTo: location.origin + location.pathname } });
          if (error) return isGateErr(error) ? deny() : say(authErr(error, 'mail'));
          if (!data.session) { lf.innerHTML = `<div class="card form"><div class="sent">${ic('mail')}<span>${esc(email)}</span></div><p class="sent-tx">Bevestig je account via de link in je e-mail en log daarna in.</p></div>`; return; }
          S.user = data.user;
        } else {
          const { data, error } = await sb.auth.signInWithPassword({ email, password: pw });
          if (error) return say(authErr(error, 'password'));
          S.user = data.user;
        }
        await loadProfile(); location.hash = '#/home';
      } finally { if (b.isConnected) { b.disabled = false; b.textContent = lbl; } }
    };
  };
  let m = 'link'; try { m = localStorage.getItem('thpm-login') || 'link'; } catch (e) {}
  pending ? stepSent(pending) : m === 'pw' ? stepPw() : stepEmail();
}
/* inloglink: bestaande leden krijgen altijd een link; voor een nieuw adres weigert de server zonder goedgekeurde aanvraag (P0001) */
async function sendCode(email, err, gate) {
  const redirect = location.origin + location.pathname;
  const { error } = await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: true, emailRedirectTo: redirect } });
  if (!error) return true;
  if (isGateErr(error)) { if (gate) { err.hidden = true; gate.innerHTML = gateHtml(); gate.hidden = false; } else { err.hidden = false; err.textContent = 'Je kunt pas een account maken nadat je aanvraag is goedgekeurd.'; } return false; }
  err.hidden = false; err.textContent = authErr(error, 'mail');
  console.warn('otp', error.status, error.message);
  return false;
}
/* wachtwoord instellen / wijzigen (ook na een herstellink) */
function viewPassword(el) {
  if (!S.user) { go('#/login'); return; }
  el.innerHTML = backBtn('#/instellingen', 'Instellingen') + `<h1 class="h1">Wachtwoord</h1>
    <form class="card form" id="fNp" novalidate>
      <input type="email" name="u" autocomplete="username" value="${esc(S.user.email || '')}" hidden>
      <label class="fl"><span>Nieuw wachtwoord</span><input type="password" name="pw" autocomplete="new-password" minlength="10" required placeholder="Minimaal 10 tekens"></label>
      <label class="fl"><span>Herhaal</span><input type="password" name="pw2" autocomplete="new-password" required></label>
      <button class="btn btn-primary btn-block" type="submit">Opslaan</button><p class="err" hidden></p></form>`;
  const f = $('#fNp', el), err = $('.err', f), say = t => { err.hidden = !t; err.textContent = t || ''; };
  f.onsubmit = async e => {
    e.preventDefault(); const b = f.querySelector('[type=submit]'); b.disabled = true; say('');
    const bad = await checkNewPassword(f.pw.value, f.pw2.value); if (bad) { b.disabled = false; return say(bad); }
    const { error } = await sb.auth.updateUser({ password: f.pw.value }); b.disabled = false;
    if (error) return say(/reauth|recent/i.test(error.message) ? 'Log opnieuw in en probeer het nog eens' : /same|different/i.test(error.message) ? 'Kies een ander wachtwoord dan je huidige' : authErr(error, 'password'));
    f.reset(); toast('Wachtwoord opgeslagen'); go('#/instellingen');
  };
}

/* ---------- instellingen + meldingen (web push) ---------- */
const TOPICS = [['announcements', 'Aankondigingen'], ['chat', 'Chat'], ['habits', 'Habits'], ['todo_due', "To do's met deadline"], ['daily_reflection', 'Daily Reflection'], ['daily_pulse', 'Daily Pulse'], ['content', 'THP Content']];
const VAPID_PUBLIC = 'BPieTjf93-6cOZRnk-e6IiqPb-p5vk8idfRIkoNtNCs3fBzsro1iWSUGjjO9usTghCfNPcK-ktd-Iv6yTWZOCDo';
const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const isIOS = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const b64u = s => { const p = '='.repeat((4 - s.length % 4) % 4), b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, c => c.charCodeAt(0)); };
const u8b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function pushReg() { if (!pushSupported()) return null; return Promise.race([navigator.serviceWorker.ready, new Promise(r => setTimeout(() => r(null), 4000))]); }
async function pushSub() { const r = await pushReg(); return r ? r.pushManager.getSubscription() : null; }
async function pushSubscribe(topics) {
  if (await Notification.requestPermission() !== 'granted') throw new Error('denied');
  const reg = await pushReg(); if (!reg) throw new Error('nosw');
  let key = VAPID_PUBLIC; const k = await q(sb.rpc('push_public_key')); if (!k.error && typeof k.data === 'string' && k.data.length > 40) key = k.data;
  const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(key) });
  const device = (isIOS() ? 'iOS' : /Android/.test(navigator.userAgent) ? 'Android' : 'Web') + (standalone() ? ' app' : ' browser');
  const r = await q(sb.from('push_subscriptions').upsert({ member_id: S.user.id, endpoint: sub.endpoint, p256dh: u8b64u(sub.getKey('p256dh')), auth: u8b64u(sub.getKey('auth')), app: 'members', device, topics }, { onConflict: 'endpoint' }));
  if (r.error) throw r.error;
  return sub;
}
async function pushUnsubscribe() { const sub = await pushSub(); if (!sub) return; await q(sb.from('push_subscriptions').delete().eq('endpoint', sub.endpoint)); await sub.unsubscribe().catch(() => {}); }
function viewSettings(el) {
  el.innerHTML = backBtn('#/profiel', 'Profiel') + `<h1 class="h1">Instellingen</h1>
    <div class="list"><a class="li" href="#/instellingen/meldingen"><span class="li-ic">${ic('bell')}</span><span class="li-tx"><b>Meldingen</b></span>${ic('chev')}</a></div>
    <div class="sec">Account</div>
    <div class="list"><a class="li" href="#/wachtwoord"><span class="li-ic">${ic('key')}</span><span class="li-tx"><b>Wachtwoord</b><small>${esc(S.user.email || '')}</small></span>${ic('chev')}</a></div>
    <div class="sec">Over</div>
    <div class="list"><a class="li" href="#/werkwijze"><span class="li-ic">${ic('info')}</span><span class="li-tx"><b>Werkwijze</b></span>${ic('chev')}</a></div>`;
}
async function viewNotifications(el) {
  el.innerHTML = backBtn('#/instellingen', 'Instellingen') + `<h1 class="h1">Meldingen</h1><div id="nt"><div class="skel"></div></div>`;
  const [ns, sub] = await Promise.all([q(sb.from('notification_settings').select('*').eq('member_id', S.user.id).maybeSingle()), pushSub().catch(() => null)]);
  const box = $('#nt', el); if (!box) return;
  const D = { enabled: true, habit_time: '20:00', reflection_time: '08:00', daily_pulse_time: '08:00', pulse_lang: 'nl', quiet_start: '22:00', quiet_end: '07:00' };
  const st = Object.assign({}, D, ns.data || {}); ['habit_time', 'reflection_time', 'daily_pulse_time', 'quiet_start', 'quiet_end'].forEach(k => { st[k] = st[k] ? String(st[k]).slice(0, 5) : ''; });
  let row = null; if (sub) { const r = await q(sb.from('push_subscriptions').select('topics').eq('endpoint', sub.endpoint).maybeSingle()); row = r.data; }
  const topics = new Set(row ? row.topics : TOPICS.map(t => t[0]));
  const canPush = pushSupported() && !(isIOS() && !standalone()), denied = 'Notification' in window && Notification.permission === 'denied';
  const sw = (id, on, dis) => `<span class="switch"><input type="checkbox" id="${id}"${on ? ' checked' : ''}${dis ? ' disabled' : ''}><i></i></span>`;
  const tm = (k, l) => `<label class="li"><span class="li-tx"><b>${l}</b></span><input class="time-in" type="time" data-k="${k}" value="${esc(st[k])}"></label>`;
  box.innerHTML = `<div class="list">
      <label class="li"><span class="li-ic">${ic('bell')}</span><span class="li-tx"><b>Op dit apparaat</b><small>${!pushSupported() ? 'Niet ondersteund in deze browser' : isIOS() && !standalone() ? 'Open de app vanaf je beginscherm' : denied ? 'Geblokkeerd in je instellingen' : sub && row ? 'Aan' : 'Uit'}</small></span>${sw('pdev', !!(sub && row), !canPush || denied)}</label>
      <label class="li"><span class="li-tx"><b>Alle meldingen</b></span>${sw('pall', st.enabled)}</label></div>
    <div class="sec">Onderwerpen</div><div class="list" id="ptop">${TOPICS.map(t => `<label class="li"><span class="li-tx"><b>${t[1]}</b></span>${sw('t-' + t[0], topics.has(t[0]), !(sub && row))}</label>`).join('')}</div>
    <div class="sec">Tijden</div><div class="list">${tm('habit_time', 'Habits')}${tm('reflection_time', 'Daily Reflection')}${tm('daily_pulse_time', 'Daily Pulse')}</div>
    <div class="sec">Taal</div><div class="list">
      <div class="li" id="plangRow"><span class="li-tx"><b>Meldingen &amp; Daily Pulse</b></span><div class="seg seg-sm" id="plang" role="radiogroup" aria-label="Taal van meldingen en Daily Pulse"><button type="button" role="radio" aria-checked="${st.pulse_lang === 'nl'}" data-l="nl" class="${st.pulse_lang === 'nl' ? 'on' : ''}">Nederlands</button><button type="button" role="radio" aria-checked="${st.pulse_lang === 'en'}" data-l="en" class="${st.pulse_lang === 'en' ? 'on' : ''}">English</button></div></div></div>
    <div class="sec">Stil</div><div class="list">${tm('quiet_start', 'Vanaf')}${tm('quiet_end', 'Tot')}</div>`;
  const save = async patch => { Object.assign(st, patch); const r = await q(sb.from('notification_settings').upsert({ member_id: S.user.id, ...patch, updated_at: new Date().toISOString() }, { onConflict: 'member_id' })); if (r.error) toast('Opslaan mislukt'); return !r.error; };
  $('#pall', box).onchange = e => save({ enabled: e.target.checked });
  box.querySelectorAll('.time-in').forEach(i => { i.onchange = () => save({ [i.dataset.k]: i.value || null }); });
  $('#plang', box).onclick = e => { const b = e.target.closest('[data-l]'); if (!b) return; box.querySelectorAll('#plang button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', String(x === b)); }); save({ pulse_lang: b.dataset.l }); };
  $('#ptop', box).onchange = async e => {
    const k = e.target.id.slice(2); e.target.checked ? topics.add(k) : topics.delete(k);
    const s = await pushSub(); if (!s) return;
    const r = await q(sb.from('push_subscriptions').update({ topics: [...topics] }).eq('endpoint', s.endpoint)); if (r.error) { toast('Opslaan mislukt'); e.target.checked = !e.target.checked; }
  };
  $('#pdev', box).onchange = async e => {
    const on = e.target.checked; e.target.disabled = true;
    try {
      if (on) { await pushSubscribe([...topics]); if (!ns.data) await save({ enabled: true }); toast('Meldingen aan'); }
      else { await pushUnsubscribe(); toast('Meldingen uit'); }
    } catch (x) { e.target.checked = !on; toast(x && x.message === 'denied' ? 'Meldingen geweigerd' : 'Lukt niet op dit apparaat'); console.warn('push', x); }
    viewNotifications(el);
  };
}

/* ---------- onboarding ---------- */
function viewOnboarding(el) {
  const sel = new Set(pillarsOf());
  el.className = 'page onboard';
  el.innerHTML = `<div class="login-brand sm"><span class="logo login-mark" aria-hidden="true"></span></div>
    <h1 class="h1">Welkom</h1>
    <form class="card form" id="fOn" novalidate>
      <label class="fl"><span>Naam</span><input name="name" maxlength="60" autocomplete="given-name" required value="${esc(nameOf())}"></label>
      <div class="fl"><span>Pijlers</span><div class="chips" id="pl">${pillarChoices(sel).map(p => `<button type="button" class="chip${sel.has(p) ? ' on' : ''}" data-p="${p}">${p}</button>`).join('')}</div></div>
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
  const row = {}; if (name != null) row.display_name = name; if (pillars) row.pillars = pillars.filter(x => PILLARS.includes(x) || x === LEGACY_PILLAR);
  const r = await q(sb.from('profiles').update(row).eq('id', S.user.id).select(PCOLS).maybeSingle());
  if (r.error || !r.data) { console.warn('profile', r.error); return false; }
  S.profile = r.data;
  if (name != null && meta().display_name !== name) { const u = await sb.auth.updateUser({ data: { display_name: name } }); if (!u.error) S.user = u.data.user; }
  return true;
}

/* ---------- home ---------- */
async function viewHome(el) {
  const hr = new Date().getHours(), greet = hr < 6 ? 'Goedenacht' : hr < 12 ? 'Goedemorgen' : hr < 18 ? 'Goedemiddag' : 'Goedenavond';
  const tiles = THPM_ADDONS.filter(a => a.placement === 'home' || a.home);
  el.innerHTML = `<div class="hub-head"><div><span class="eyebrow">${esc(fmtDate(Date.now(), { weekday: 'long', day: 'numeric', month: 'long' }))}</span><h1 class="h1">${greet}, ${esc(nameOf().split(' ')[0])}</h1></div>${roleOf() !== 'lid' ? `<span class="badge">${esc(roleOf())}</span>` : ''}</div><div id="hc"></div>
    <div class="thp-grid">${tiles.map(a => `<a class="thp-tile${a.wide ? ' thp-tile--wide' : ''}" href="${a.route || '#/a/' + a.id}"${a.ext ? ' target="_blank" rel="noopener"' : ''} data-id="${a.id}"><span class="thp-tile__icon">${ic(a.icon)}</span><span class="thp-tile__label">${esc(a.name)}</span><span class="thp-tile__sub" data-line></span></a>`).join('')}
    ${RANK[roleOf()] >= 2 ? `<a class="thp-tile" href="${C.adminUrl}" target="_blank" rel="noopener"><span class="thp-tile__icon">${ic('shield')}</span><span class="thp-tile__label">Command Center</span><span class="thp-tile__sub">Admin</span></a>` : ''}</div>`;
  (async () => { const [cr, lr, pr] = await Promise.all([q(sb.from('courses').select('id,slug,title').order('sort')), lessonsQ('id,course_id,title,sort'), q(sb.from('course_progress').select('lesson_id,completed_at').eq('member_id', S.user.id))]);
    if (cr.error || lr.error || pr.error) return; const hc = $('#hc', el); if (hc) hc.innerHTML = contHtml(findContinue(cr.data || [], lr.data || [], pr.data || [])); })().catch(() => {});
  const lines = homeLines();
  tiles.forEach(async a => {
    const fn = a.line || lines[a.id]; if (!fn) return;
    try { const v = await fn(ctx()); const s = el.querySelector(`[data-id="${a.id}"] [data-line]`); if (s && v) s.textContent = v; } catch (e) {}
  });
}
/* Cursussen tellen: leden zien via RLS alleen gepubliceerde, admins ook concepten (published = false) */
async function courseStats() {
  let r = await q(sb.from('courses').select('id,published'));
  if (r.error) r = await q(sb.from('courses').select('id'));
  if (r.error) return null;
  const rows = r.data || [], drafts = rows.filter(c => c.published === false).length;
  return isAdmin() ? { n: rows.length, drafts } : { n: rows.length - drafts, drafts: 0 };
}
const cursussen = n => `${n} ${n === 1 ? 'cursus' : 'cursussen'}`;
const courseLine = st => st ? cursussen(st.n) + (st.drafts ? `, ${st.drafts} concept` : '') : '';
function homeLines() {
  const today = isoDay(Date.now());
  return {
    academy: async () => { const st = await courseStats(); return st ? `${courseLine(st)} en THP Tools` : 'THP Tools'; },
    feed: async () => { const r = await q(sb.from('feed_posts').select('created_at').order('created_at', { ascending: false }).limit(1)); return r.data && r.data[0] ? timeAgo(r.data[0].created_at) : ''; },
    chat: () => ['leader', 'admin'].includes(roleOf()) ? 'Gesprekken' : 'Leader',
    habits: async () => { const [h, l] = await Promise.all([q(sb.from('habits').select('id', { count: 'exact', head: true }).eq('member_id', S.user.id).eq('archived', false)), q(sb.from('habit_logs').select('habit_id', { count: 'exact', head: true }).eq('member_id', S.user.id).eq('done_on', today))]); return h.error ? '' : `${l.count || 0}/${h.count || 0} vandaag`; },
    todo: async () => { const r = await q(sb.from('todos').select('id', { count: 'exact', head: true }).eq('member_id', S.user.id).eq('done', false)); return r.error ? '' : `${r.count || 0} open`; },
    notes: async () => { const r = await q(sb.from('notes').select('id', { count: 'exact', head: true }).eq('member_id', S.user.id)); return r.error ? '' : `${r.count || 0} notes`; },
    lifestyle: async () => { const r = await q(sb.from('content_items').select('title,sections').eq('category', 'daily').order('publish_at', { ascending: false }).limit(1)); const d = r.data && r.data[0]; return d ? contentTitle(d) : 'Daily, Quotes, Insights'; },
    movement: async () => { const r = await q(mvEvents().gte('starts_at', new Date().toISOString()).order('starts_at').limit(1)), x = r.data && r.data[0]; return x ? `${fmtDate(x.starts_at, { weekday: 'short', day: 'numeric', month: 'short' })}, ${x.title}` : 'Events en community'; },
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
/* Persoonlijk-kaarten onder THP Academy › THP Tools: regels uit THPM.toolsProgress (my_progress met browser-fallback), zelfde teksten als de Tools-hub; balkje = vandaag afgevinkt. */
async function personalLines(box, ids) {
  const set = (id, t, pct) => { const a = ids.includes(id) && box.querySelector(`[data-id="${id}"]`); if (!a) return; a.querySelector('[data-line]').textContent = t; const b = a.querySelector('.ac-prog'); if (b && pct != null) { b.classList.remove('is-off'); b.firstChild.style.width = pct + '%'; } };
  try {
    if (!THPM.toolsProgress) await loadScript('tools/progress.js?v=' + C.version);
    const p = await THPM.toolsProgress(sb);
    set('habits', `${p.habits_done_today}/${p.habits_total} vandaag${p.best_streak ? `, ${p.best_streak} d reeks` : ''}`, p.habits_total ? Math.round(p.habits_done_today / p.habits_total * 100) : null);
    set('todo', `${p.todos_open} open${p.todos_overdue ? `, ${p.todos_overdue} te laat` : ''}`);
    set('notes', `${p.notes} ${p.notes === 1 ? 'note' : 'notes'}`);
  } catch (e) { console.error('Persoonlijk', e); }
}
async function viewAcademy(el, m) {
  const sub = m && m[1] ? m[1].slice(1) : '';
  const main = THPM_ADDONS.find(a => a.id === 'academy');
  if (!sub) {
    el.innerHTML = `<h1 class="h1">THP Academy</h1><div class="hub-grid">
      <a class="thp-tile thp-tile--wide" href="#/academy/courses"><span class="thp-tile__icon">${ic('book')}</span><span class="thp-tile__label">Cursussen</span><span class="thp-tile__sub" data-l="c"></span></a>
      <a class="thp-tile thp-tile--wide thp-tile--alt" href="#/academy/tools"><span class="thp-tile__icon">${ic('tools')}</span><span class="thp-tile__label">THP Tools</span><span class="thp-tile__sub" data-l="t"></span></a>
      <a class="thp-tile thp-tile--wide" href="#/kader"><span class="thp-tile__icon">${ic('book')}</span><span class="thp-tile__label">Fundament</span><span class="thp-tile__sub">Moment, Shock, Pulse en meer</span></a></div>`;
    const [cst, lc0, ar] = await Promise.all([courseStats(), lessonCounts(), q(sb.from('member_academy_entries').select('tool', { count: 'exact', head: true }).eq('member_id', S.user.id).eq('deleted', false))]);
    const lc = $('[data-l=c]', el), lt = $('[data-l=t]', el);
    if (lc) lc.textContent = cst ? `${courseLine(cst)}, ${lc0.done} lessen klaar` : '';
    if (lt) lt.textContent = `${ar.error ? "" : (ar.count || 0) + (ar.count === 1 ? " item, " : " items, ")}Habits, To do, Notes`;
    return;
  }
  if (main && (main.mount || main.src)) {
    const host = document.createElement('div'); el.appendChild(host);
    if (await mountAddon(main, host, { route: sub })) {
      if (sub === 'tools') {
        const sl = THPM_ADDONS.filter(a => ['habits', 'todo', 'notes'].includes(a.id));
        const box = document.createElement('div');
        box.className = 'acm-personal'; box.innerHTML = `<div class="sec">Persoonlijk</div><div class="thp-grid ac-hub">${sl.map(a => `<a class="thp-tile hub-tile ac-card${a.mount || a.src ? '' : ' is-soon'}" href="${a.route}" data-id="${a.id}"><span class="thp-tile__icon">${ic(a.icon)}</span><span class="thp-tile__label">${esc(a.name)}</span><span class="thp-tile__sub" data-line>${a.mount || a.src ? '' : 'Binnenkort'}</span><span class="ac-prog is-off" aria-hidden="true"><i></i></span></a>`).join('')}</div>`;
        el.appendChild(box); personalLines(box, sl.filter(a => a.mount || a.src).map(a => a.id));
      }
      return;
    }
    host.remove();
  }
  el.innerHTML = backBtn('#/academy', 'THP Academy') + `<h1 class="h1">THP Tools</h1>` + empty('tools', 'Binnenkort');
}

/* ---------- courses (THP Academy) ---------- */
/* Media voor Bibliotheek-content. THP Academy (lessen) is tekst: de lezer gebruikt dit niet, leest geen video_url en toont geen speler of embed. */
function mediaHtml(url, kind) {
  if (!url || !/^https:\/\//.test(url)) return '';
  const path = url.split('?')[0].toLowerCase();
  if (/\.(mp4|mov|m4v|webm)$/.test(path)) return `<video class="vidf" src="${esc(url)}" controls playsinline preload="metadata"></video>`;
  if (/\.(mp3|m4a|wav|aac|ogg)$/.test(path)) return `<audio class="aud" src="${esc(url)}" controls preload="metadata"></audio>`;
  if (/\.(jpe?g|png|gif|webp|avif)$/.test(path)) return `<img class="hero" src="${esc(url)}" alt="">`;
  return `<a class="btn btn-outline btn-block" href="${esc(url)}" target="_blank" rel="noopener">${ic(kind === 'file' ? 'notes' : 'link')}${kind === 'file' ? 'Bestand openen' : 'Openen'}</a>`;
}
/* Lestekst (THP Database-drafts): "> quote", alinea's, "- " en "1. " lijsten, "## " secties. Alles ge-escaped; secties inklapbaar, Jouw opdracht open. */
/* Werkblad-regel: "Naam: #/route", optioneel ", voor vraag 1", ", voor vragen 1 en 2" of een toelichting ("om je actie te plannen"); alleen in-app #/-routes */
const WS_RE = /^([^:#]+?):\s*(#\/[a-z0-9][a-z0-9\/_-]*)\s*(?:[,:]\s*(.+?))?\s*\.?$/i;
const wsNote = t => { const s = String(t || '').trim(), v = s.match(/^voor\s+((?:vraag|vragen|vraagen)\s+\d.*)$/i), x = v ? v[1].replace(/^vraagen/i, 'vragen') : s; return x ? x[0].toUpperCase() + x.slice(1) : ''; };
/* Links in lestekst: [label](#/route) of [label](https://...). Alleen in-app #/-routes en https; label en adres ge-escaped, de rest blijft letterlijke tekst. */
const LINK_RE = /\[([^\[\]\n]{1,160})\]\(\s*(#\/[a-z0-9][a-z0-9\/_-]*|https:\/\/[^\s()<>"'`]+)\s*\)/gi;
const inl = t => { const s = String(t), out = []; let i = 0; s.replace(LINK_RE, (m, l, u, at) => { out.push(esc(s.slice(i, at)), u[0] === '#' ? `<a class="ln" href="${esc(u)}">${esc(l)}</a>` : `<a class="ln" href="${esc(u)}" target="_blank" rel="noopener">${esc(l)}</a>`); i = at + m.length; return m; }); out.push(esc(s.slice(i))); return out.join(''); };
function lessonBody(src) {
  const lines = String(src || '').replace(/\r/g, '').split('\n'), head = [], secs = []; let cur = null;
  const wsRows = [];   // werkblad-regels ("- Naam: #/route, voor vraag N") komen als rijen direct onder Jouw opdracht, zonder kopje
  lines.forEach(ln => { const m = ln.match(/^#{2,4}\s+(.+)$/), w = ln.trim().match(/^[-*]\s+(.+)$/), ws = w && w[1].match(WS_RE);
    if (ws) { wsRows.push(ws); return; }
    if (m) secs.push(cur = { t: m[1].trim(), l: [] }); else (cur ? cur.l : head).push(ln); });
  const wsExtra = []; for (let k = secs.length - 1; k >= 0; k--) if (/^werkblad/i.test(secs[k].t)) wsExtra.unshift(...secs.splice(k, 1)[0].l, '');   // kopje Werkbladen nooit tonen
  const wsHtml0 = wsRows.length ? `<div class="list ws-list">${wsRows.map(w => `<a class="li ws" href="${esc(w[2])}"><span class="li-ic">${ic('notes')}</span><span class="li-tx"><b>${esc(w[1].trim())}</b>${w[3] ? `<small>${esc(wsNote(w[3]))}</small>` : ''}</span>${ic('chev')}</a>`).join('')}</div>` : '';
  const hasTask = secs.some(x => /^jouw opdracht/i.test(x.t));
  const blocks = ls => { const out = []; let list = null, para = [];
    const flushP = () => { if (para.length) out.push(`<p>${para.map(inl).join('<br>')}</p>`); para = []; };
    const flushL = () => { if (!list) return;
      const ws = list.t === 'ul' && list.i.map(x => x.match(WS_RE));
      if (ws && ws.every(Boolean)) out.push(`<div class="list ws-list">${ws.map(w => `<a class="li ws" href="${esc(w[2])}"><span class="li-ic">${ic('notes')}</span><span class="li-tx"><b>${esc(w[1].trim())}</b>${w[3] ? `<small>${esc(wsNote(w[3]))}</small>` : ''}</span>${ic('chev')}</a>`).join('')}</div>`);
      else out.push(`<${list.t} class="${list.t === 'ol' ? 'lq-qs' : ''}">${list.i.map((x, k) => { const w = ws && ws[k]; return `<li>${w ? `<a class="ws-a" href="${esc(w[2])}">${esc(w[1].trim())}</a>${w[3] ? ` <small class="mute">${esc(wsNote(w[3]))}</small>` : ''}` : inl(x)}</li>`; }).join('')}</${list.t}>`);
      list = null; };
    ls.forEach(ln => { const s = ln.trim(); let m;
      if (!s) { flushP(); flushL(); return; }
      if ((m = s.match(/^>\s?(.*)$/))) { flushP(); flushL(); out.push(`<blockquote class="lq">${inl(m[1])}</blockquote>`); return; }
      if ((m = s.match(/^[-*]\s+(.+)$/)) || (m = s.match(/^\d+[.)]\s+(.+)$/))) { flushP(); const t = /^\d/.test(s) ? 'ol' : 'ul'; if (!list || list.t !== t) { flushL(); list = { t, i: [] }; } list.i.push(m[1]); return; }
      flushL(); para.push(s); });
    flushP(); flushL(); return out.join(''); };
  const wsHtml = wsHtml0 + (wsExtra.some(x => x.trim()) ? blocks(wsExtra) : '');
  return blocks(head) + secs.map((s, i) => { const task = /^jouw opdracht/i.test(s.t); return `<section class="ls${task ? ' ls-task' : ''}"><h2 class="ls-h">${esc(s.t)}</h2><div class="ls-b">${blocks(s.l)}${task ? wsHtml : ''}</div></section>`; }).join('') + (hasTask ? '' : wsHtml);
}
async function setLessonDone(id, on) {
  const r = on ? await q(sb.from('course_progress').insert({ member_id: S.user.id, lesson_id: id })) : await q(sb.from('course_progress').delete().eq('lesson_id', id).eq('member_id', S.user.id));
  if (r.error) return /42501|row-level|permission|violates/i.test((r.error.code || '') + ' ' + (r.error.message || '')) ? 'locked' : 'err';
  return 'ok';
}
/* Verder: volgende open les in de course waar het laatst iets is afgerond */
function findContinue(cs, ls, prog) {
  const done = new Set(prog.map(p => p.lesson_id)), by = id => ls.filter(l => l.course_id === id);
  const last = prog.slice().sort((a, b) => String(b.completed_at).localeCompare(String(a.completed_at)))[0], lastL = last && ls.find(l => l.id === last.lesson_id);
  for (const c of (lastL ? [cs.find(c => c.id === lastL.course_id)].concat(cs) : cs.filter(c => by(c.id).some(l => done.has(l.id))))) { if (!c) continue; const n = by(c.id).find(l => !done.has(l.id)); if (n) return { c, l: n }; }
  return null;
}
const contHtml = k => k ? `<a class="card cont" href="#/academy/courses/${esc(k.c.slug)}/${esc(k.l.id)}"><span class="cont-tx"><span class="eyebrow">Verder</span><b>${esc(k.l.title)}</b><small>${esc(k.c.title)}</small></span><span class="cont-go">${ic('chev')}</span></a>` : '';
const pct = (d, t) => t ? Math.round(d / t * 100) : 0;
async function viewCourses(el, m) {
  const slug = m[1] ? m[1].slice(1) : '', lid = m[2] ? m[2].slice(1) : '';
  if (!slug) {
    el.innerHTML = backBtn('#/academy', 'THP Academy') + `<h1 class="h1">Cursussen</h1><div id="cl"><div class="skel"></div></div>`;
    const [cr, lr, pr] = await Promise.all([q(sb.from('courses').select('id,slug,title,description,cover_url,pillar,min_membership,published').order('sort')).then(r => r.error ? q(sb.from('courses').select('id,slug,title,description,cover_url,pillar,min_membership').order('sort')) : r), lessonsQ('id,course_id,title,sort'), q(sb.from('course_progress').select('lesson_id,completed_at').eq('member_id', S.user.id))]);
    const prog = pr.data || [], done = new Set(prog.map(p => p.lesson_id)), ls = lr.data || [], cs = (cr.data || []).filter(c => isAdmin() || c.published !== false);
    const by = id => ls.filter(l => l.course_id === id), cont = findContinue(cs, ls, prog);
    $('#cl', el).innerHTML = contHtml(cont)
      + (cs.length ? `<div class="list">${cs.map(c => { const t = by(c.id).length, d = by(c.id).filter(l => done.has(l.id)).length; return `<a class="li crs" href="#/academy/courses/${esc(c.slug)}"><span class="li-tx"><b>${esc(c.title)}</b><small>${d === t && t ? 'Afgerond' : `${d} van ${t} lessen`}${c.published === false ? '<span class="badge soft">Concept</span>' : ''}${c.min_membership === 'paid' ? '<span class="badge">Paid</span>' : ''}</small><span class="bar"><i style="width:${pct(d, t)}%"></i></span></span>${ic('chev')}</a>`; }).join('')}</div>` : empty('book', 'Nog geen courses'));
    return;
  }
  const cr = await q(sb.from('courses').select('id,slug,title,description,cover_url,pillar').eq('slug', slug).maybeSingle());
  const c = cr.data;
  if (!c) { el.innerHTML = backBtn('#/academy/courses', 'Cursussen') + empty('book', 'Niet gevonden'); return; }
  const [lr, pr] = await Promise.all([lessonsQ('id,title,body,file_path,duration_min,sort', c.id), q(sb.from('course_progress').select('lesson_id,completed_at').eq('member_id', S.user.id))]);
  const ls = lr.data || [], done = new Set((pr.data || []).map(p => p.lesson_id)), base = '#/academy/courses/' + esc(c.slug) + '/';
  if (!lid) {
    const mods = []; ls.forEach(l => { const k = l.module || ''; let g = mods.find(x => x.k === k); if (!g) mods.push(g = { k, ls: [] }); g.ls.push(l); });
    const paint = () => {
      const d = ls.filter(l => done.has(l.id)).length, next = ls.find(l => !done.has(l.id));
      el.innerHTML = backBtn('#/academy/courses', 'Cursussen') + `<h1 class="h1">${esc(c.title)}</h1>
      ${c.description ? `<p class="lead allow-select">${esc(c.description)}</p>` : ''}
      <div class="card course-prog"><div class="cp-row"><b>${d === ls.length && ls.length ? 'Afgerond' : `${d} van ${ls.length}`}</b><span class="mute">${pct(d, ls.length)}%</span></div><span class="bar"><i style="width:${pct(d, ls.length)}%"></i></span>${next ? `<a class="btn btn-primary btn-block" href="${base}${esc(next.id)}">${d ? 'Verder' : 'Start'}</a>` : ''}</div>
      ${mods.length ? mods.map(g => { const gd = g.ls.filter(l => done.has(l.id)).length; return `<div class="mod-h"><span class="sec">${esc(g.k || 'Lessen')}</span><span class="mod-n">${gd}/${g.ls.length}</span></div><span class="bar mod-bar"><i style="width:${pct(gd, g.ls.length)}%"></i></span><div class="list">${g.ls.map(l => `<div class="li les${done.has(l.id) ? ' is-done' : ''}"><a class="les-a" href="${base}${esc(l.id)}"><span class="li-tx"><b>${esc(l.title)}</b>${l.duration_min ? `<small>${l.duration_min} min</small>` : ''}</span></a><button class="ck${done.has(l.id) ? ' on' : ''}" type="button" data-ck="${esc(l.id)}" aria-pressed="${done.has(l.id)}" aria-label="${done.has(l.id) ? 'Gedaan' : 'Markeer als gedaan'}">${ic('check')}</button></div>`).join('')}</div>`; }).join('') : empty('book', 'Nog geen lessen')}`;
      el.querySelectorAll('[data-ck]').forEach(b => b.onclick = async () => {
        const id = b.dataset.ck, on = !done.has(id); b.disabled = true;
        const r = await setLessonDone(id, on);
        if (r === 'ok') { on ? done.add(id) : done.delete(id); paint(); } else { b.disabled = false; toast(r === 'locked' ? 'Vergrendeld' : 'Niet opgeslagen'); }
      });
    };
    paint(); return;
  }
  const i = ls.findIndex(l => l.id === lid), l = ls[i];
  if (!l) { el.innerHTML = backBtn('#/academy/courses/' + c.slug, c.title) + empty('book', 'Niet gevonden'); return; }
  const prev = ls[i - 1], next = ls[i + 1];
  el.innerHTML = backBtn('#/academy/courses/' + c.slug, c.title) + `<article class="reader"><div class="rd-meta"><span class="eyebrow">${esc(l.module || c.title)}</span><span class="eyebrow">${i + 1}/${ls.length}</span></div><span class="bar rd-bar"><i style="width:${pct(i + 1, ls.length)}%"></i></span><h1 class="h1">${esc(l.title)}</h1>
    <div id="lf"></div>
    ${l.body ? `<div class="lesson allow-select">${lessonBody(l.body)}</div>` : ''}
    <button class="btn btn-block ${done.has(l.id) ? 'btn-outline' : 'btn-primary'}" type="button" id="md" aria-pressed="${done.has(l.id)}">${ic('check')}${done.has(l.id) ? 'Gedaan' : 'Markeer als gedaan'}</button>
    ${prev || next ? `<div class="list lesson-nav">${prev ? `<a class="li" href="${base}${esc(prev.id)}">${ic('back')}<span class="li-tx"><small>Vorige</small><b>${esc(prev.title)}</b></span></a>` : ''}${next ? `<a class="li" href="${base}${esc(next.id)}" id="nx"><span class="li-tx"><small>Volgende</small><b>${esc(next.title)}</b></span>${ic('chev')}</a>` : ''}</div>` : ''}</article>`;
  if (l.file_path) {
    let s; try { s = await sb.storage.from('course-media').createSignedUrl(l.file_path, 3600); } catch (e) { s = { error: e }; }
    const lf = $('#lf', el);
    if (lf) lf.innerHTML = !s.error && s.data && s.data.signedUrl && /^https:\/\//.test(s.data.signedUrl) ? `<a class="btn btn-outline btn-block" href="${esc(s.data.signedUrl)}" target="_blank" rel="noopener">${ic('notes')}Bestand openen</a>` : `<div class="locked">${ic('lock')}<b>Vergrendeld</b></div>`;
  }
  let isDone = done.has(l.id);
  $('#md', el).onclick = async e => {
    const b = e.currentTarget; b.disabled = true;
    const r = await setLessonDone(l.id, !isDone);
    b.disabled = false;
    if (r === 'locked') { b.disabled = true; b.innerHTML = ic('lock') + 'Vergrendeld'; return; }
    if (r !== 'ok') { toast('Niet opgeslagen'); return; }
    isDone = !isDone; b.className = 'btn btn-block ' + (isDone ? 'btn-outline' : 'btn-primary'); b.setAttribute('aria-pressed', isDone); b.innerHTML = ic('check') + (isDone ? 'Gedaan' : 'Markeer als gedaan');
    if (isDone) toast('Gedaan');
  };
}
async function viewAddon(el, m) {
  const a = THPM_ADDONS.find(x => x.id === m[1]), sub = m[2] ? m[2].slice(1) : '';
  const fromProfile = a && (S.from === '#/profiel' || (a.placement === 'profile' && !a.home));
  const tool = a && ['habits', 'todo', 'notes'].includes(a.id);   // Persoonlijk-tools horen onder THP Academy › THP Tools
  if (fromProfile) renderTabs('profiel'); else if (tool) renderTabs('academy');
  el.innerHTML = (fromProfile ? backBtn('#/profiel', 'Profiel') : tool ? (sub ? '' : backBtn('#/academy/tools', 'THP Tools')) : backBtn()) + `<h1 class="h1">${esc(a ? a.name : 'Add-on')}</h1><div id="slot"></div>`;
  if (!a || !(await mountAddon(a, $('#slot', el), { route: sub }))) $('#slot', el).innerHTML = empty(a ? a.icon : 'info', 'Binnenkort');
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
    el.innerHTML += `<span class="eyebrow mt">${mt([x.kind, x.published_at ? fmtDate(x.published_at) : ''])}</span><h1 class="h1">${esc(x.title)}</h1>
      ${b.image && /^https:\/\//.test(b.image) ? `<img class="hero" src="${esc(b.image)}" alt="">` : ''}${bodyText(b) ? `<div class="prose allow-select">${esc(bodyText(b)).replace(/\n/g, '<br>')}</div>` : ''}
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
const evTime = t => new Date(t).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });
const evEnd = x => { if (!x.ends_at) return ''; const a = new Date(x.starts_at), b = new Date(x.ends_at); return a.toDateString() === b.toDateString() ? evTime(b) : fmtDate(x.ends_at, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); };
const evRow = (x, base) => { const d = new Date(x.starts_at); return `<a class="li" href="${base}/${x.id}"><span class="li-date"><b>${d.getDate()}</b><small>${esc(d.toLocaleDateString('nl-NL', { month: 'short' }))}</small></span><span class="li-tx"><b>${esc(x.title)}</b><small class="mt">${mt([evTime(x.starts_at) + (x.ends_at ? ' tot ' + evEnd(x) : ''), x.location])}</small></span>${ic('chev')}</a>`; };
async function eventDetail(el, id, back, label) {
  const r = await q(sb.from('events').select('id,title,starts_at,ends_at,location,details').eq('id', id).maybeSingle());
  const x = r.data, d = (x && x.details) || {}; el.innerHTML = backBtn(back, label);
  if (!x) { el.innerHTML += empty('events', 'Niet gevonden'); return; }
  el.innerHTML += `<span class="eyebrow">${esc(fmtDate(x.starts_at, { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) + (x.ends_at ? ' tot ' + evEnd(x) : ''))}</span><h1 class="h1">${esc(x.title)}</h1>
    ${x.location ? `<div class="kv">${esc(x.location)}</div>` : ''}${d.text ? `<div class="prose allow-select">${esc(d.text).replace(/\n/g, '<br>')}</div>` : ''}
    ${d.url && /^https:\/\//.test(d.url) ? `<a class="btn btn-primary btn-block" href="${esc(d.url)}" target="_blank" rel="noopener">${ic('link')}Openen</a>` : ''}`;
}
async function viewEvents(el, m) {
  const id = m && m[1] ? m[1].slice(1) : '';
  if (id) return eventDetail(el, id, '#/events', 'Events');
  el.innerHTML = `<h1 class="h1">Events</h1><div id="el"><div class="skel"></div></div>`;
  const since = new Date(Date.now() - 864e5).toISOString();
  const r = await q(sb.from('events').select('id,title,starts_at,ends_at,location').gte('starts_at', since).order('starts_at').limit(50));
  const rows = r.data || [];
  $('#el', el).innerHTML = rows.length ? `<div class="list">${rows.map(x => evRow(x, '#/events')).join('')}</div>` : empty('events', 'Nog geen events');
}

/* ---------- THP Movement: hub (#/movement), events en community. Events met events.pillar = 'Movement'; oude rijen zonder kolomwaarde vallen terug op details.pillar ---------- */
const mvEvents = () => sb.from('events').select('id,title,starts_at,ends_at,location,pillar,details').or('pillar.eq.Movement,and(pillar.is.null,details->>pillar.eq.Movement)');
async function viewMovement(el, m) {
  const sub = m[1] || '', id = m[2] || '', now = new Date().toISOString();
  if (sub === 'events' && id) return eventDetail(el, id, '#/movement/events', 'Events');
  if (sub === 'events') {
    el.innerHTML = backBtn('#/movement', 'Movement') + `<h1 class="h1">Events</h1><div id="ev"><div class="skel"></div></div>`;
    const [up, pa] = await Promise.all([q(mvEvents().gte('starts_at', now).order('starts_at').limit(50)), q(mvEvents().lt('starts_at', now).order('starts_at', { ascending: false }).limit(30))]);
    const u = up.data || [], o = pa.data || [], box = $('#ev', el); if (!box) return;
    box.innerHTML = (u.length ? `<div class="sec">Aankomend</div><div class="list">${u.map(x => evRow(x, '#/movement/events')).join('')}</div>` : '')
      + (o.length ? `<div class="sec">Geweest</div><div class="list">${o.map(x => evRow(x, '#/movement/events')).join('')}</div>` : '') || empty('events', 'Nog geen events');
    return;
  }
  if (sub === 'community') {
    el.innerHTML = backBtn('#/movement', 'Movement') + `<h1 class="h1">Community</h1><div id="pf"><div class="skel"></div></div>`;
    const items = await feedItems('Movement'), pf = $('#pf', el); if (!pf) return;
    pf.innerHTML = items.length ? items.map(it => postHtml(it)).join('') : empty('feed', 'Nog geen berichten');
    bindPosts(pf, items, () => viewMovement(el, m));
    return;
  }
  el.innerHTML = backBtn() + `<span class="eyebrow">Pijler</span><h1 class="h1">Movement</h1><p class="lead allow-select" id="pk" hidden></p>
    <div id="mn"></div>
    <div class="list ls-hub">
      <a class="li" href="#/movement/events" data-id="events"><span class="li-ic">${ic('events')}</span><span class="li-tx"><b>Events</b><small data-line></small></span><span class="li-meta" data-n></span>${ic('chev')}</a>
      <a class="li" href="#/movement/community" data-id="community"><span class="li-ic">${ic('feed')}</span><span class="li-tx"><b>Community</b><small data-line></small></span><span class="li-meta" data-n></span>${ic('chev')}</a>
      <a class="li" href="#/academy/challenges" data-id="challenges"><span class="li-ic">${ic('run')}</span><span class="li-tx"><b>Challenges</b></span>${ic('chev')}</a>
      <a class="li" href="#/academy/courses" data-id="courses" hidden><span class="li-ic">${ic('academy')}</span><span class="li-tx"><b>Cursussen</b><small data-line></small></span><span class="li-meta" data-n></span>${ic('chev')}</a></div>
    <div class="sec">Habits</div><div id="ph"><div class="skel"></div></div><div class="sec">To do</div><div id="pt"></div>`;
  q(sb.from('kb_docs').select('body').eq('slug', 'pillar-movement').maybeSingle()).then(r => { const t = kaderIntro(r.data || {})[0], e = $('#pk', el); if (e && t) { e.textContent = t; e.hidden = false; } }).catch(() => {});
  const row = k => el.querySelector(`[data-id="${k}"]`), set = (k, line, n) => { const r = row(k); if (!r) return; r.querySelector('[data-line]').textContent = line || ''; r.querySelector('[data-n]').textContent = n || ''; };
  q(mvEvents().gte('starts_at', now).order('starts_at')).then(r => { const u = r.data || [], x = u[0], box = $('#mn', el);
    if (x && box) box.innerHTML = `<a class="card c-today" href="#/movement/events/${esc(x.id)}"><span class="eyebrow mt">${mt([fmtDate(x.starts_at, { weekday: 'long', day: 'numeric', month: 'long' }), x.location])}</span><b class="c-title">${esc(x.title)}</b></a>`;
    set('events', x ? 'Volgende: ' + fmtDate(x.starts_at, { day: 'numeric', month: 'short' }) : '', u.length); });
  q(sb.from('feed_posts').select('id', { count: 'exact', head: true }).eq('pillar', 'Movement')).then(r => set('community', '', r.count || 0));
  q(sb.from('courses').select('id', { count: 'exact', head: true }).eq('pillar', 'Movement')).then(r => { if (r.count) { row('courses').hidden = false; set('courses', '', r.count); } });
  const ws = isoDay(weekStart());
  const [hr, lr, tr] = await Promise.all([
    q(sb.from('habits').select('id,title,target_per_week,archived,sort').eq('member_id', S.user.id).eq('pillar', 'Movement').eq('archived', false).order('sort')),
    q(sb.from('habit_logs').select('habit_id,done_on').eq('member_id', S.user.id).gte('done_on', ws)),
    q(sb.from('todos').select('id,title,done,due_date').eq('member_id', S.user.id).eq('pillar', 'Movement').eq('done', false).order('sort').limit(20))]);
  const cnt = {}; (lr.data || []).forEach(l => { cnt[l.habit_id] = (cnt[l.habit_id] || 0) + 1; });
  const hs = hr.data || [], ts = tr.data || [], ph = $('#ph', el), pt = $('#pt', el); if (!ph || !pt) return;
  ph.innerHTML = hs.length ? `<div class="list">${hs.map(h => `<a class="li" href="#/a/habits"><span class="li-ic">${ic('habit')}</span><span class="li-tx"><b>${esc(h.title)}</b></span><span class="li-meta num">${cnt[h.id] || 0}${h.target_per_week ? '/' + h.target_per_week : ''}</span></a>`).join('')}</div>` : empty('habit', 'Nog geen habits');
  pt.innerHTML = ts.length ? `<div class="list">${ts.map(t => `<a class="li" href="#/a/todo"><span class="li-ic">${ic('check')}</span><span class="li-tx"><b>${esc(t.title)}</b>${t.due_date ? `<small>${esc(fmtDate(t.due_date, { day: 'numeric', month: 'short' }))}</small>` : ''}</span></a>`).join('')}</div>` : empty('check', 'Niets te doen');
}

/* ---------- community helpers ---------- */
const NAMES = new Map();
async function names(ids) {
  const need = [...new Set(ids.filter(id => id && id !== S.user.id && !NAMES.has(id)))];
  if (!need.length) return;
  const r = await q(sb.from('profiles').select('id,display_name,role').in('id', need));
  (r.data || []).forEach(p => NAMES.set(p.id, { n: p.display_name || 'Lid', r: p.role }));
  need.forEach(id => { if (!NAMES.has(id)) NAMES.set(id, { n: 'Lid', r: '' }); });
}
const nm = id => id === S.user.id ? (nameOf() || 'Jij') : ((NAMES.get(id) || {}).n || 'Lid');
const isAdmin = () => roleOf() === 'admin';
const canPost = () => (RANK[roleOf()] || 0) >= 1;
const timeAgo = d => { const s = (Date.now() - new Date(d)) / 1000; if (s < 60) return 'nu'; if (s < 3600) return Math.floor(s / 60) + ' min'; if (s < 86400) return Math.floor(s / 3600) + ' u'; if (s < 7 * 86400) return Math.floor(s / 86400) + ' d'; return fmtDate(d, { day: 'numeric', month: 'short' }); };
const hhmm = d => new Date(d).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });
const text = s => esc(s).replace(/\n/g, '<br>');
function live(name, specs, cb) {
  const ch = sb.channel(name + ':' + Math.random().toString(36).slice(2, 8));
  specs.forEach(sp => ch.on('postgres_changes', Object.assign({ event: '*', schema: 'public' }, sp), cb));
  ch.subscribe(); CLEAN.push(() => sb.removeChannel(ch));
}
const debounce = (fn, ms) => { let t; return () => { clearTimeout(t); t = setTimeout(fn, ms); }; };
function mountPulse(pw, retry) {
  const fallback = () => { pw.innerHTML = `<div class="empty sm">${ic('pulse', 'ic empty-ic')}<b>Daily Pulse niet beschikbaar</b><button class="btn btn-outline btn-sm" type="button">${ic('refresh')}Opnieuw</button></div>`; pw.querySelector('button').onclick = retry || (() => mountPulse(pw)); };
  if (!navigator.onLine) return fallback();
  const f = document.createElement('iframe'); f.className = 'pulse-frame'; f.title = 'Daily Pulse'; f.referrerPolicy = 'no-referrer';
  let ok = false; const t = setTimeout(() => { if (!ok) fallback(); }, 9000);
  f.onload = () => { ok = true; clearTimeout(t); pw.classList.add('loaded'); };
  f.src = C.pulseWidget + (document.documentElement.dataset.theme === 'dark' ? '&theme=dark' : ''); pw.replaceChildren(f);
}

/* ---------- feed + chat (modules feed.js / chat.js) ---------- */
let _comm = null;
const COMM = () => _comm || (_comm = (() => { const c = { sb, S, $, q, esc, ic, empty, backBtn, sheet, toast, go, names, nm, isAdmin, timeAgo, hhmm, text, live, debounce, fmtDate, initials, bodyText, CLEAN }; const f = window.THPM_FEED(c); return { ...f, ...window.THPM_CHAT({ ...c, ...f }) }; })());
function viewFeed(el, m) { return COMM().viewFeed(el, m); }
function viewChat(el, m) { return COMM().viewChat(el, m); }
const feedItems = p => COMM().feedItems(p), postHtml = (it, d) => COMM().postHtml(it, d), bindPosts = (r, i, f) => COMM().bindPosts(r, i, f);

/* ---------- pillars ---------- */
const weekStart = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; };
const isoDay = d => { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
async function viewPillar(el, m) {
  const P = m[1] === 'movement' ? 'Movement' : m[1] === 'academy' ? 'Academy' : 'Lifestyle', slug = P.toLowerCase();
  el.innerHTML = (slug === 'lifestyle' ? backBtn('#/lifestyle', 'THP Lifestyle') : slug === 'academy' ? backBtn('#/academy', 'THP Academy') : backBtn()) + `<span class="eyebrow">Pijler</span><h1 class="h1">${P}</h1><p class="lead allow-select" id="pk" hidden></p>
    <div class="row-tiles"><a class="mini-tile" href="#/chat">${ic('chat')}<span>Leader</span></a><a class="mini-tile" href="#/a/habits">${ic('habit')}<span>Habits</span></a><a class="mini-tile" href="#/a/todo">${ic('check')}<span>To do</span></a></div>
    <div class="list" id="pco" hidden><a class="li" href="#/academy/courses"><span class="li-ic">${ic('academy')}</span><span class="li-tx"><b>Cursussen</b></span><span class="li-meta num" id="pcn"></span>${ic('chev')}</a></div>
    <div class="sec">Habits</div><div id="ph"><div class="skel"></div></div><div class="sec">To do</div><div id="pt"></div><div class="sec">Feed</div><div id="pf"><div class="skel"></div></div>`;
  /* intro uit kb_docs pillar-<pijler> (eerste alinea); bestaat het doc (nog) niet, dan blijft de regel weg (pillar-academy volgt van THP Database) */
  q(sb.from('kb_docs').select('body').eq('slug', 'pillar-' + slug).maybeSingle()).then(r => { const t = kaderIntro(r.data || {})[0], e = $('#pk', el); if (e && t) { e.textContent = t; e.hidden = false; } }).catch(() => {});
  /* courses met deze pijler (courses.pillar; de 3 courses staan sinds 12-12 onder Academy) */
  q(sb.from('courses').select('id', { count: 'exact', head: true }).eq('pillar', P)).then(r => { const b = $('#pco', el); if (b && r.count) { b.hidden = false; $('#pcn', el).textContent = r.count; } }).catch(() => {});
  const ws = isoDay(weekStart());
  const [hr, lr, tr] = await Promise.all([
    q(sb.from('habits').select('id,title,target_per_week,archived,sort').eq('member_id', S.user.id).eq('pillar', P).eq('archived', false).order('sort')),
    q(sb.from('habit_logs').select('habit_id,done_on').eq('member_id', S.user.id).gte('done_on', ws)),
    q(sb.from('todos').select('id,title,done,due_date').eq('member_id', S.user.id).eq('pillar', P).eq('done', false).order('sort').limit(20))]);
  const cnt = {}; (lr.data || []).forEach(l => { cnt[l.habit_id] = (cnt[l.habit_id] || 0) + 1; });
  const hs = hr.data || [], ts = tr.data || [];
  $('#ph', el).innerHTML = hs.length ? `<div class="list">${hs.map(h => `<a class="li" href="#/a/habits"><span class="li-ic">${ic('habit')}</span><span class="li-tx"><b>${esc(h.title)}</b></span><span class="li-meta num">${cnt[h.id] || 0}${h.target_per_week ? '/' + h.target_per_week : ''}</span></a>`).join('')}</div>` : empty('habit', 'Nog geen habits');
  $('#pt', el).innerHTML = ts.length ? `<div class="list">${ts.map(t => `<a class="li" href="#/a/todo"><span class="li-ic">${ic('check')}</span><span class="li-tx"><b>${esc(t.title)}</b>${t.due_date ? `<small>${esc(fmtDate(t.due_date, { day: 'numeric', month: 'short' }))}</small>` : ''}</span></a>`).join('')}</div>` : empty('check', 'Niets te doen');
  const items = await feedItems(P), pf = $('#pf', el); if (!pf) return;
  pf.innerHTML = items.length ? items.map(it => postHtml(it)).join('') : empty('feed', 'Nog geen berichten');
  bindPosts(pf, items, () => viewPillar(el, m));
}

/* ---------- THP Lifestyle: content (THP Daily · THP Quotes · THP Insights) ---------- */
const CSECT = {
  daily: { cat: 'daily', name: 'THP Daily', kb: 'content-daily', icon: 'sun', themes: ['Self-awareness', 'Mindset', 'Discipline', 'Consistency', 'Personal Growth', 'Emotions', 'Human Behaviour', 'Life Lessons', 'Decisions & Consequences', 'The Inner War'] },
  quotes: { cat: 'quote', name: 'THP Quotes', kb: 'content-quotes', icon: 'quote', themes: ['The Pulse', 'The Shock', 'The Movement', 'The Inner War', 'The Evolution'] },
  insights: { cat: 'insight', name: 'THP Insights', kb: 'content-insights', icon: 'bulb', themes: ['Human Psychology', 'Consciousness', 'Philosophy', 'Personal Development', 'Discipline & Mindset', 'Human Behaviour', 'Life Perspectives', 'The Inner War'] }
};
const CAT2SEC = { daily: 'daily', quote: 'quotes', insight: 'insights' };
const CCOLS = 'id,code,category,theme,title,format,publication_type,publish_at,sections,media_path,quote_no';
const PARTS = { daily: [['message', 'Bericht'], ['reflection', 'Reflectie'], ['action', 'Actie']], insight: [['introduction', 'Introductie'], ['understanding', 'Begrip'], ['analysis', 'Analyse'], ['application', 'Toepassing'], ['reflection', 'Reflectie'], ['conclusion', 'Conclusie']] };
// Veilige mini-markdown: eerst ALLES escapen, daarna alleen **vet**, *cursief*, alinea's en regeleinden. Geen links, geen HTML.
const md = s => esc(s).split(/\n{2,}/).map(p => p.trim()).filter(Boolean).map(p => '<p>' + p.replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>').replace(/(^|[\s(])\*([^*\n]+)\*/g, '$1<i>$2</i>').replace(/\n/g, '<br>') + '</p>').join('');
/* metaregel zonder scheidingstekens: losse delen met ruimte ertussen (CSS .mt) */
const mt = parts => parts.filter(Boolean).map(x => `<span>${esc(x)}</span>`).join('');
const secOf = (it, k) => { const s = it && it.sections && typeof it.sections === 'object' ? it.sections[k] : null; return typeof s === 'string' ? s : ''; };
const contentTitle = it => secOf(it, 'title') || it.title || '';
const pulseLang = async () => { if (S.pulseLang) return S.pulseLang; const r = await q(sb.from('notification_settings').select('pulse_lang').eq('member_id', S.user.id).maybeSingle()); return (S.pulseLang = r.data && r.data.pulse_lang === 'en' ? 'en' : 'nl'); };
/* Daily Pulse chronologisch: 2026-12-03 = quote 1, elke dag +1, na de laatste weer quote 1 (geen hash of * 37). Dagnummer = dagen sinds 2026-12-03 van de datum in Europe/Amsterdam
   = DB-functie daily_pulse_quote (20261203_daily_pulse_chronological.sql): ((dagen sinds 2026-12-03) mod 50) + 1. Bron: daily_pulse_quotes op `no`; faalt dat, dan de RPC. */
const PULSE_DAY1 = Date.UTC(2026, 11, 3) / 864e5;
const pulseDayNr = (d = new Date()) => { const [y, m, dd] = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam' }).format(d).split('-').map(Number); return Math.floor(Date.UTC(y, m - 1, dd) / 864e5) - PULSE_DAY1; };
const pulseNo = (dayNr, total) => ((dayNr % total) + total) % total + 1;
const pulsePick = (rows, lang, d) => { const a = (rows || []).slice().sort((x, y) => x.no - y.no); if (!a.length) return null; const no = pulseNo(pulseDayNr(d), a.length), r = a.find(x => x.no === no) || a[no - 1]; return { no: r.no, total: a.length, theme: lang === 'en' ? r.theme_en : r.theme_nl, text: lang === 'en' ? r.text_en : r.text_nl }; };
async function pulseToday(lang) {
  const r = await q(sb.from('daily_pulse_quotes').select('no,theme_en,theme_nl,text_en,text_nl').order('no')), t = !r.error && pulsePick(r.data, lang);
  if (t) return t;
  const f = await q(sb.rpc('daily_pulse_quote', { p_lang: lang })); return f.data && typeof f.data === 'object' ? f.data : null;
}
/* ---------- Fundament (route #/kader, ongewijzigd voor bestaande lessenlinks): Moment Shock Pulse, Fundamentals, Core Values, Personal Levels. Alleen tekst uit kb_docs (RLS kb_read: visibility = members). ---------- */
const KADER = [['msp', 'brand-philosophy', 'Moment, Shock, Pulse'], ['fundamentals', 'brand-fundamentals', 'Fundamentals'], ['core-values', 'brand-core-values', 'Core Values'], ['levels', 'personal-levels', 'Personal Levels']];
const kSlug = t => String(t).toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const kRe = t => String(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function kaderItems(k, doc) {
  const b = String(doc.body || ''), d = (typeof doc.data === 'string' ? (() => { try { return JSON.parse(doc.data); } catch (e) { return {}; } })() : doc.data) || {};
  if (k === 'msp') return (d.principles || []).map(p => { const m = b.match(new RegExp('^###\\s*0?' + (+p.no) + '\\.[^\\n]*\\n+([^\\n#][^\\n]*)', 'm')); return { slug: kSlug(p.name), name: p.name, line: p.line || '', text: m ? m[1].trim() : '' }; });
  if (k === 'fundamentals') return (d.fundamentals || []).map(n => ({ slug: kSlug(n), name: n, line: '', text: '' }));
  if (k === 'core-values') return (d.values || []).map(n => { const m = b.match(new RegExp('^\\d+\\.\\s*\\*\\*' + kRe(n) + '\\*\\*\\s*[\u2014-]\\s*(.+)$', 'm')); return { slug: kSlug(n), name: n, line: '', text: m ? m[1].trim() : '' }; });
  if (k === 'levels') return (d.levels || []).map(l => { const m = b.match(new RegExp('^\\|\\s*0?' + (+l.no) + '\\s*\\|\\s*\\*\\*' + kRe(l.name) + '\\*\\*\\s*\\|([^|]+)\\|([^|]+)\\|', 'm')); return { slug: kSlug(l.name), name: l.name, no: String(l.no).padStart(2, '0'), line: l.focus || (m ? m[2].trim() : ''), text: m ? m[1].trim() : '' }; });
  return [];
}
const kaderIntro = doc => String(doc.body || '').split('\n').map(x => x.trim()).filter(x => x && !/^(#|\||\d+\.|[-*]\s)/.test(x)).map(x => x.replace(/\*\*/g, ''));
async function kaderDoc(k) { const g = KADER.find(x => x[0] === k); if (!g) return null; const r = await q(sb.from('kb_docs').select('slug,title,body,data').eq('slug', g[1]).maybeSingle()); return r.data ? { g, doc: r.data, items: kaderItems(k, r.data) } : null; }
async function viewKader(el, m) {
  const k = m[1] || '', it = m[2] || '';
  if (!k) {
    el.innerHTML = backBtn('#/academy', 'THP Academy') + `<h1 class="h1">Fundament</h1><div class="list" id="kl">${KADER.map(([id, , name]) => `<a class="li" href="#/kader/${id}"><span class="li-tx"><b>${esc(name)}</b><small data-kn="${id}"></small></span>${ic('chev')}</a>`).join('')}</div>`;
    KADER.forEach(async ([id]) => { const x = await kaderDoc(id), s = el.querySelector(`[data-kn="${id}"]`); if (s && x) s.textContent = x.items.length + ' onderdelen'; });
    return;
  }
  const x = await kaderDoc(k);
  if (!x || !x.items.length) { el.innerHTML = backBtn('#/kader', 'Fundament') + empty('book', 'Niet gevonden'); return; }
  const name = x.g[2], base = '#/kader/' + k + '/';
  if (!it) {
    el.innerHTML = backBtn('#/kader', 'Fundament') + `<h1 class="h1">${esc(name)}</h1>${kaderIntro(x.doc).map(p => `<p class="lead allow-select">${esc(p)}</p>`).join('')}
      <div class="list">${x.items.map(i => `<a class="li" href="${base}${esc(i.slug)}"><span class="li-tx"><b>${esc((i.no ? i.no + ' ' : '') + i.name)}</b>${i.line ? `<small>${esc(i.line)}</small>` : ''}</span>${ic('chev')}</a>`).join('')}</div>`;
    return;
  }
  const n = x.items.findIndex(i => i.slug === it), i = x.items[n];
  if (!i) { el.innerHTML = backBtn('#/kader/' + k, name) + empty('book', 'Niet gevonden'); return; }
  const prev = x.items[n - 1], next = x.items[n + 1];
  el.innerHTML = backBtn('#/kader/' + k, name) + `<article class="reader kader"><div class="rd-meta"><span class="eyebrow">${esc(name)}</span><span class="eyebrow">${n + 1}/${x.items.length}</span></div>
    <h1 class="h1">${esc((i.no ? i.no + ' ' : '') + i.name)}</h1><div class="lesson allow-select">${k !== 'levels' && i.line ? `<blockquote class="lq">${esc(i.line)}</blockquote>` : ''}${i.text ? `<p>${esc(i.text)}</p>` : ''}${k === 'levels' && i.line ? `<p class="mute">${esc(i.line)}</p>` : ''}${!i.text && !i.line ? kaderIntro(x.doc).map(p => `<p>${esc(p)}</p>`).join('') : ''}</div>
    ${prev || next ? `<div class="list lesson-nav">${prev ? `<a class="li" href="${base}${esc(prev.slug)}">${ic('back')}<span class="li-tx"><small>Vorige</small><b>${esc(prev.name)}</b></span></a>` : ''}${next ? `<a class="li" href="${base}${esc(next.slug)}"><span class="li-tx"><small>Volgende</small><b>${esc(next.name)}</b></span>${ic('chev')}</a>` : ''}</div>` : ''}</article>`;
}
async function kbIntro(slug) {
  const r = await q(sb.from('kb_docs').select('body').eq('slug', slug).maybeSingle());
  const b = (r.data && r.data.body) || '', m = b.match(/\*\*Purpose:\*\*\s*([^\n]+)/);
  return m ? m[1].trim().slice(0, 220) : '';
}
const citem = (it, sec) => `<a class="li" href="#/lifestyle/${esc(it.code)}"><span class="li-ic">${ic(CSECT[sec].icon)}</span><span class="li-tx"><b>${esc(contentTitle(it))}</b><small class="mt">${mt([it.theme, it.publish_at ? fmtDate(it.publish_at, { day: 'numeric', month: 'short' }) : ''])}</small></span>${ic('chev')}</a>`;
const themeChips = (themes, on) => `<div class="chips scroll" id="cth"><button type="button" class="chip${on ? '' : ' on'}" data-t="">Alles</button>${themes.map(t => `<button type="button" class="chip${t === on ? ' on' : ''}" data-t="${esc(t)}">${esc(t)}</button>`).join('')}</div>`;
async function contentMedia(box, path) {
  if (!box || !path) return;
  const s = await q(sb.storage.from('content-media').createSignedUrl(path, 3600));
  box.innerHTML = !s.error && s.data && s.data.signedUrl ? mediaHtml(s.data.signedUrl, 'file') : '';
}
async function viewLifestyle(el, m) {
  const k = m[1] || '';
  if (!k) return viewLifestyleHub(el);
  if (CSECT[k]) return viewContentSection(el, k);
  if (/^THP-[DQI]-\d{3,}$/.test(k)) return viewContentItem(el, k);
  location.replace('#/lifestyle');
}
async function viewLifestyleHub(el) {
  el.innerHTML = backBtn() + `<span class="eyebrow">Pijler</span><h1 class="h1">THP Lifestyle</h1>
    <div id="ltd"><div class="skel"></div></div>
    <div class="list ls-hub">${Object.entries(CSECT).map(([k, s]) => `<a class="li" href="#/lifestyle/${k}" data-id="${k}"><span class="li-ic">${ic(s.icon)}</span><span class="li-tx"><b>${s.name}</b><small data-line></small></span><span class="li-meta" data-n></span>${ic('chev')}</a>`).join('')}
    <a class="li" href="#/pijler/lifestyle" data-id="habits-todo"><span class="li-ic">${ic('leaf')}</span><span class="li-tx"><b>Habits & to do</b></span>${ic('chev')}</a></div>`;
  const [dr, lang] = await Promise.all([q(sb.from('content_items').select(CCOLS).eq('category', 'daily').order('publish_at', { ascending: false }).limit(1)), pulseLang()]);
  const qt = await pulseToday(lang);
  const box = $('#ltd', el); if (!box) return;
  const d = dr.data && dr.data[0];
  box.innerHTML = (d ? `<a class="card c-today" href="#/lifestyle/${esc(d.code)}"><span class="eyebrow mt">${mt(['THP Daily', d.theme])}</span><b class="c-title">${esc(contentTitle(d))}</b>${secOf(d, 'message') ? `<span class="c-snip">${esc(secOf(d, 'message').slice(0, 160))}</span>` : ''}</a>` : '')
    + (qt && qt.text ? `<a class="card c-quote" href="#/lifestyle/quotes"><span class="eyebrow">${esc(qt.theme || 'Daily Pulse')}</span><blockquote>${esc(qt.text)}</blockquote></a>` : '')
    || empty('sun', 'Nog geen content');
  const cnt = await Promise.all(['daily', 'quote', 'insight'].map(c => q(sb.from('content_items').select('id', { count: 'exact', head: true }).eq('category', c))));
  const SUB = { daily: 'Dagelijkse inspiratie', quotes: 'Daily Pulse', insights: 'Verdieping' };
  ['daily', 'quotes', 'insights'].forEach((k, i) => { const r = el.querySelector(`[data-id="${k}"]`); if (!r) return; r.querySelector('[data-line]').textContent = k === 'quotes' ? SUB[k] : (cnt[i].error ? SUB[k] : `${cnt[i].count || 0} items`); if (!cnt[i].error && cnt[i].count) r.querySelector('[data-n]').textContent = cnt[i].count; });
}
async function viewContentSection(el, k, theme) {
  const s = CSECT[k];
  el.innerHTML = backBtn('#/lifestyle', 'THP Lifestyle') + `<h1 class="h1">${s.name}</h1><p class="c-intro" id="cin"></p>${themeChips(s.themes, theme)}<div id="cls"><div class="skel"></div></div>`;
  kbIntro(s.kb).then(t => { const p = $('#cin', el); if (p) { p.textContent = t; p.hidden = !t; } });
  $('#cth', el).onclick = e => { const b = e.target.closest('[data-t]'); if (b) viewContentSection(el, k, b.dataset.t || ''); };
  let qy = sb.from('content_items').select(CCOLS).eq('category', s.cat).order('publish_at', { ascending: false }).limit(100);
  if (theme) qy = qy.eq('theme', theme);
  const r = await q(qy), rows = r.data || [], box = $('#cls', el); if (!box) return;
  if (k === 'quotes') {
    const lang = await pulseLang();
    const [tq, pq] = await Promise.all([theme ? Promise.resolve(null) : pulseToday(lang), (() => { let x = sb.from('daily_pulse_quotes').select('no,theme_en,theme_nl,text_en,text_nl').order('no'); if (theme) x = x.eq('theme_en', theme); return q(x); })()]);
    const t = tq, pqs = (pq.data || []).slice().sort((a, b) => a.no - b.no);   // archief op volgorde van dag (no)
    const own = rows.map(it => `<a class="card c-quote" href="#/lifestyle/${esc(it.code)}"><span class="eyebrow">${esc(it.theme || 'THP Quotes')}</span><blockquote>${esc(contentTitle(it))}</blockquote></a>`).join('');
    box.innerHTML = (t && t.text ? `<div class="card c-quote c-quote--hero"><span class="eyebrow mt">${mt(['Vandaag', t.theme])}</span><blockquote>${esc(t.text)}</blockquote></div>` : '') + own
      + (pqs.length ? `<div class="sec">Daily Pulse</div><div class="list">${pqs.map(p => `<div class="li c-qli"><span class="li-tx"><b>${esc(lang === 'en' ? p.text_en : p.text_nl)}</b><small>${esc(lang === 'en' ? p.theme_en : p.theme_nl)}</small></span></div>`).join('')}</div>` : '')
      || empty('quote', 'Nog geen quotes');
    return;
  }
  if (!rows.length) { box.innerHTML = empty(s.icon, r.error ? 'Kon niet laden' : 'Nog geen items'); return; }
  const top = k === 'daily' && !theme ? rows[0] : null, rest = top ? rows.slice(1) : rows;
  box.innerHTML = (top ? `<a class="card c-today" href="#/lifestyle/${esc(top.code)}"><span class="eyebrow mt">${mt([isoDay(top.publish_at) === isoDay(Date.now()) ? 'Vandaag' : fmtDate(top.publish_at, { day: 'numeric', month: 'long' }), top.theme])}</span><b class="c-title">${esc(contentTitle(top))}</b>${secOf(top, 'message') ? `<span class="c-snip">${esc(secOf(top, 'message').slice(0, 200))}</span>` : ''}</a>` : '')
    + (rest.length ? `${top ? '<div class="sec">Archief</div>' : ''}<div class="list">${rest.map(it => citem(it, k)).join('')}</div>` : '');
}
async function viewContentItem(el, code) {
  el.innerHTML = backBtn('#/lifestyle', 'THP Lifestyle') + '<div class="skel"></div>';
  const r = await q(sb.from('content_items').select(CCOLS).eq('code', code).maybeSingle()), it = r.data;
  if (!it) { el.innerHTML = backBtn('#/lifestyle', 'THP Lifestyle') + empty('info', r.error ? 'Kon niet laden' : 'Niet gevonden'); return; }
  const sec = CAT2SEC[it.category] || 'daily', s = CSECT[sec];
  const meta = mt([s.name, it.theme, it.format]);
  let body = '';
  if (it.category === 'quote') body = `<div class="card c-quote c-quote--hero"><blockquote>${esc(contentTitle(it))}</blockquote></div>`;
  else body = PARTS[it.category].map(([key, label]) => secOf(it, key) ? `<div class="sec">${label}</div><div class="prose allow-select">${md(secOf(it, key))}</div>` : '').join('');
  el.innerHTML = backBtn('#/lifestyle/' + sec, s.name) + `<span class="eyebrow mt">${meta}</span>${it.category === 'quote' ? '' : `<h1 class="h1">${esc(contentTitle(it))}</h1>`}
    <div id="cmd"></div>${body}<p class="mute c-foot mt">${mt([it.code, it.publish_at ? fmtDate(it.publish_at) : ''])}</p>`;
  contentMedia($('#cmd', el), it.media_path);
}

/* ---------- progress ---------- */
async function myProgress() {   // 1) rpc my_progress (THP Database)  2) THPM.toolsProgress (THP Tools)  3) leeg
  const r = await q(sb.rpc('my_progress'));
  if (!r.error && r.data) return { src: 'rpc', ...r.data };
  try {
    if (!THPM.toolsProgress) await new Promise((ok, no) => document.head.append(Object.assign(document.createElement('script'), { src: 'tools/progress.js?v=' + C.version, onload: ok, onerror: no })));
    const p = await THPM.toolsProgress(sb), [ar, lc] = await Promise.all([q(sb.from('member_academy_entries').select('tool').eq('member_id', S.user.id).eq('deleted', false)), lessonCounts()]);
    const counts = {}; (ar.data || []).forEach(x => { counts[x.tool] = (counts[x.tool] || 0) + 1; });
    return { src: 'tools', counts, streak: p.best_streak, notes: p.notes, habits: { active: p.habits_total, done_today: p.habits_done_today, best_streak: p.best_streak, checks_7d: p.checks_7d },
      todos: { open: p.todos_open, overdue: p.todos_overdue, done_7d: p.todos_done_7d }, courses: { lessons_done: lc.done, lessons_total: lc.total } };
  } catch (e) { return { src: 'none', counts: {}, habits: {}, todos: {}, courses: {} }; }
}
async function viewProgress(el) {
  const tools = THPM_ADDONS.filter(a => a.placement === 'academy' && a.tool);
  el.innerHTML = backBtn() + `<h1 class="h1">Voortgang</h1><div id="pg"><div class="skel"></div></div>`;
  const ws = weekStart();
  const [p, hr, lr, tp, np] = await Promise.all([myProgress(),
    q(sb.from('habits').select('id,title,target_per_week,pillar').eq('member_id', S.user.id).eq('archived', false).order('sort')),
    q(sb.from('habit_logs').select('habit_id,done_on').eq('member_id', S.user.id).gte('done_on', isoDay(ws))),
    q(sb.from('todos').select('pillar').eq('member_id', S.user.id).eq('done', false)),
    q(sb.from('notes').select('pillar').eq('member_id', S.user.id))]);
  const pg = $('#pg', el); if (!pg) return;
  const H = p.habits || {}, T = p.todos || {}, Co = p.courses || {}, counts = p.counts || {}, items = Object.values(counts).reduce((a, b) => a + (+b || 0), 0);
  const habits = hr.data || [], wkBy = {}; (lr.data || []).forEach(l => { wkBy[l.habit_id] = (wkBy[l.habit_id] || 0) + 1; });
  const since = (S.profile && S.profile.created_at) || S.user.created_at, st = (v, l, c = '') => `<div class="stat${c}"><b>${v}</b><span>${l}</span></div>`;
  pg.innerHTML = `<div class="stats">${st(p.streak ?? H.best_streak ?? 0, 'Dagen reeks', ' hot')}${st(`${H.done_today || 0}/${H.active || 0}`, 'Habits vandaag')}${st(H.checks_7d || 0, 'Checks 7 dagen')}</div>
    <div class="stats">${st(T.open || 0, T.overdue ? `Open, ${T.overdue} te laat` : 'To do open')}${st(T.done_7d || 0, "To do's klaar 7d")}${st(+p.notes || 0, 'Notes')}</div>
    <div class="stats">${st(`${Co.lessons_done || 0}/${Co.lessons_total || 0}`, 'Lessen klaar')}${st(items, 'THP Tools-items')}${st(Math.max(1, Math.ceil((Date.now() - new Date(since)) / 864e5)), 'Dagen lid')}</div>
    <div class="sec">Habits deze week</div>${habits.length ? `<div class="list">${habits.map(h => { const n = wkBy[h.id] || 0, t = h.target_per_week || 7; return `<a class="li" href="#/a/habits"><span class="li-tx"><b>${esc(h.title)}</b><span class="bar"><i style="width:${Math.min(100, Math.round(n / t * 100))}%"></i></span></span><span class="li-meta num">${n}/${t}</span></a>`; }).join('')}</div>` : empty('habit', 'Nog geen habits')}
    <div class="sec">THP Tools</div><div class="list">${tools.map(t => `<a class="li" href="#/academy/${t.id.replace('academy-', '')}"><span class="li-ic">${ic(t.icon)}</span><span class="li-tx"><b>${esc(t.name)}</b></span><span class="li-meta num">${counts[t.tool] || 0}</span></a>`).join('')}</div>
    <div class="sec">Pijlers</div><div class="stats" id="pgp">${PILLARS.map(x => st(habits.filter(h => h.pillar === x).length + (tp.data || []).filter(t => t.pillar === x).length + (np.data || []).filter(n => n.pillar === x).length, x)).join('')}</div>`;
}

/* ---------- profile ---------- */
async function viewProfile(el) {
  const sel = new Set(pillarsOf()), dark = document.documentElement.dataset.theme === 'dark';
  const slots = THPM_ADDONS.filter(a => a.placement === 'profile');
  const dr = await q(sb.from('deletion_requests').select('requested_at').eq('member_id', S.user.id).maybeSingle());
  const delReq = dr.data && dr.data.requested_at;
  const pf = S.profile || {}, paid = pf.membership === 'paid' && (!pf.membership_until || new Date(pf.membership_until) > new Date());
  const memTxt = paid ? 'Betaald' + (pf.membership_until ? ' tot ' + fmtDate(pf.membership_until) : '') : 'Gratis';
  el.innerHTML = `<div class="prof-head"><span class="avatar lg">${esc(initials(nameOf()))}</span><div><h1 class="h1">${esc(nameOf())}</h1><span class="mute">${esc(S.user.email || '')}</span></div><span class="badge">${esc(roleOf())}</span></div>
    <form class="card form" id="fP" novalidate>
      <label class="fl"><span>Naam</span><input name="name" maxlength="60" value="${esc(nameOf())}"></label>
      <div class="fl"><span>Pijlers</span><div class="chips" id="pp">${pillarChoices(sel).map(p => `<button type="button" class="chip${sel.has(p) ? ' on' : ''}" data-p="${p}">${p}</button>`).join('')}</div></div>
      <button class="btn btn-primary btn-block" type="submit">Opslaan</button></form>
    <div class="sec">Lidmaatschap</div>
    <div class="list"><div class="li"><span class="li-ic">${ic('shield')}</span><span class="li-tx"><b>${esc(memTxt)}</b></span><span class="badge${paid ? '' : ' soft'}">${paid ? 'Paid' : 'Free'}</span></div></div>
    <div class="sec">App</div>
    <div class="list">
      <label class="li"><span class="li-ic">${ic('moon')}</span><span class="li-tx"><b>Donker</b></span><span class="switch"><input type="checkbox" id="dk"${dark ? ' checked' : ''}><i></i></span></label>
      ${slots.map(a => `<a class="li" href="#/a/${a.id}"><span class="li-ic">${ic(a.icon)}</span><span class="li-tx"><b>${esc(a.name)}</b></span>${a.mount || a.src ? ic('chev') : '<span class="li-meta">Binnenkort</span>'}</a>`).join('')}
      <a class="li" href="#/instellingen"><span class="li-ic">${ic('gear')}</span><span class="li-tx"><b>Instellingen</b></span>${ic('chev')}</a>
    </div>
    <div class="sec">Project THP</div>
    <div class="list">
      <a class="li" href="https://truziqscripting.github.io/thp-website/" target="_blank" rel="noopener"><span class="li-ic">${ic('globe')}</span><span class="li-tx"><b>Website</b></span>${ic('chev')}</a>
      <a class="li" href="https://www.instagram.com/projectthp/" target="_blank" rel="noopener"><span class="li-ic">${ic('insta')}</span><span class="li-tx"><b>Instagram</b><small>@projectthp</small></span>${ic('chev')}</a>
    </div>
    <div class="sec">Account</div>
    <div class="list">
      <button class="li" type="button" id="lo"><span class="li-ic">${ic('out')}</span><span class="li-tx"><b>Uitloggen</b></span></button>
      <button class="li danger" type="button" id="del"${delReq ? ' disabled' : ''}><span class="li-ic">${ic('trash')}</span><span class="li-tx"><b>Account verwijderen</b>${delReq ? `<small>Aangevraagd ${esc(fmtDate(delReq))}</small>` : ''}</span></button>
    </div>`;
  $('#pp', el).onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; b.classList.toggle('on'); sel.has(b.dataset.p) ? sel.delete(b.dataset.p) : sel.add(b.dataset.p); };
  $('#fP', el).onsubmit = async e => {
    e.preventDefault(); const name = e.target.name.value.trim().slice(0, 60);
    if (!name) { toast('Vul je naam in'); return; }
    const ok = await saveProfile({ name, pillars: [...sel] });
    toast(ok ? 'Opgeslagen' : 'Opslaan mislukt'); if (ok) { $('#avatar').textContent = initials(name); viewProfile(el); }
  };
  $('#dk', el).onchange = e => { const d = e.target.checked; if (window.thpmTheme) thpmTheme(d); else document.documentElement.dataset.theme = d ? 'dark' : ''; try { localStorage.setItem('thpm-theme', d ? 'dark' : 'light'); } catch (x) {} };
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
    ['Home', 'Knoppen naar Academy, Feed, Chat, Tools, Habit tracker, To do, Notes, Lifestyle, Movement, Voortgang, Widget en Profiel. Onderin staan Home, Feed, Chat, Academy en Profiel.'],
    ['Feed', 'Bovenaan de Daily Pulse-quote en de komende events. Daaronder berichten van THP en leaders, plus lessen en artikelen. Filter op pijler. Tik op het hartje om te liken en op het tekstballonnetje om te reageren. Aankondigingen staan altijd bovenaan. Leaders en admins plaatsen berichten via het invoerveld bovenaan.'],
    ['Chat', 'Kies een kanaal: Algemeen, Lifestyle, Movement (en Leaders voor leaders). Berichten komen direct binnen. Tik op je eigen bericht om het te verwijderen. Admins kunnen elk bericht verwijderen.'],
    ['THP Lifestyle', 'THP Daily: de tekst van vandaag en het archief. THP Quotes: de Daily Pulse van vandaag en alle quotes per thema. THP Insights: langere stukken, te filteren op thema. Tik op een item om het te lezen. Habits & to do brengt je naar je pijleroverzicht.'],
    ['Lifestyle', 'Per pijler je habits van deze week, je open to do\'s met die pijler en de berichten en content uit die pijler. Bij Academy staan ook de cursussen. Via de knoppen bovenaan ga je naar de chat, habits of to do.'],
    ['Movement', 'De pijler van de ervaring. Events: aankomend en geweest, met tijd, plek en uitleg. Community: de berichten van THP en leaders voor Movement, met likes en reacties. Challenges opent je Academy-challenges. Daaronder je Movement-habits en open to do\'s. In Voortgang zie je per pijler hoeveel habits, to do\'s en notes je hebt.'],
    ['Inloggen', 'Kies Link per e-mail: je krijgt een inloglink (open hem op dit apparaat). Heb je een code gekregen, tik dan op Code invoeren. Of kies Wachtwoord: log in, maak een account (minimaal 10 tekens; wachtwoorden die in gelekte lijsten staan worden geweigerd) of vraag een herstellink aan via Wachtwoord vergeten.'],
    ['Instellingen', 'Via Profiel > Instellingen: Meldingen, Wachtwoord en deze Werkwijze.'],
    ['Meldingen', 'Zet Op dit apparaat aan en sta meldingen toe. Op de iPhone werkt dit alleen in de app vanaf je beginscherm (Deel > Zet op beginscherm). Kies daarna welke onderwerpen je wilt (THP Content meldt nieuwe Daily, Quotes en Insights), hoe laat je herinneringen voor habits, Daily Reflection en de Daily Pulse krijgt, in welke taal de Daily Pulse komt en wanneer het stil moet zijn. Alle meldingen zet alles in een keer uit.'],
    ['THP Academy', 'Twee onderdelen: Cursussen (met lessen per module; tik op Markeer als gedaan om je voortgang bij te houden) en THP Tools (de zeven Academy-tools plus Habit tracker, To do en Notes). Alles wordt meteen bewaard en alleen jij ziet het.'],
    ['Cursussen', 'Kies een cursus en daarna een les. Lessen staan per module, in de volgorde van de cursus. Tik op Markeer als gedaan als je een les af hebt (nog een keer tikken zet hem terug); met Vorige en Volgende blader je door de lessen. Op de course-pagina zie je hoeveel lessen je klaar hebt en brengt Verder je naar de eerste open les.'],
    ['THP Tools', 'THP Tools zijn de zeven Academy-tools plus Habit tracker, To do en Notes (onder Persoonlijk). Alles wordt meteen bewaard en alleen jij ziet het.'],
    ['Habit tracker', 'Voeg een habit toe en tik op het rondje als je hem vandaag gedaan hebt. In de week eronder kun je eerdere dagen afvinken; met de pijlen ga je naar vorige weken. Het vlammetje is je reeks: het aantal dagen achter elkaar. Tik op een habit om de naam, pijler of het doel per week te wijzigen, of om hem te archiveren of te verwijderen.'],
    ['To do', 'Typ een taak en kies eventueel een deadline, prioriteit en pijler. Een nieuwe taak komt in de lijst die je bekijkt. Tik op het rondje om af te vinken (nog een keer tikken zet hem terug). Filter op Open, Vandaag of Gedaan, op lijst, prioriteit of pijler, en sorteer op deadline of prioriteit. Met het potlood naast de lijsten maak, hernoem, verschuif of verwijder je lijsten (de taken blijven dan bewaard, zonder lijst). Tik op een taak om hem te wijzigen of te verwijderen.'],
    ['Notes', 'Tik op Nieuw en begin te schrijven: je note wordt automatisch opgeslagen. Kies een pijler en voeg tags toe (Enter of komma); tik op een tag om hem weg te halen. Met de punaise zet je een note bovenaan. Zoeken doorzoekt titel, tekst en tags; filter op tag of pijler. Een lege note wordt vanzelf opgeruimd.'],
    ['Academy-tools', 'De zeven THP Academy Tools: Pulse Mapping, Challenges, Moment Timeline, Pulse Trigger Journal, Shock Breakdown Template, Story Reflection Page en Daily Reflection. Wat je invult wordt automatisch bewaard en is alleen voor jou zichtbaar.'],
    ['Pulse Mapping', 'Maak per onderwerp een map met gedachten (rondje), gevoelens, ervaringen (vierkant) en patronen (ruit). Hoe groter het punt, hoe sterker. Sleep punten om ze te ordenen. Tik op Verbinden en daarna op twee punten om ze te koppelen (nog een keer tikken ontkoppelt). Tik op een punt om het te bewerken.'],
    ['Challenges', 'Opdrachten om uit je comfortzone te stappen, in categorieën en drie niveaus. Tik op Start en daarna op Voltooid, en schrijf op wat je hebt geleerd. Verras me kiest een willekeurige challenge. Je kunt ook eigen challenges toevoegen en challenges verbergen.'],
    ['Moment Timeline', 'Leg belangrijke momenten vast met datum, soort (Moment, Shock, Verandering, Mijlpaal, Inzicht), impact van −5 tot +5 en wat je ervan leerde. Reflecteer maakt er een Story Reflection van.'],
    ['Pulse Trigger Journal', 'Schrijf op wat je triggerde, welke emoties je voelde, hoe sterk (0–10), wat je dacht en deed, en welk patroon eronder zit. Onder Inzichten zie je wat steeds terugkomt.'],
    ['Shock Breakdown Template', 'Ontleed een shockmoment in vijf vragen: wat er gebeurde, wat je lichaam voelde, wat er in je hoofd gebeurde, wat er sindsdien veranderde en wat je jezelf nu in dat moment zou zeggen. Bij een Shock-moment in de Moment Timeline maakt Ontleed er een breakdown van. Wat ik mezelf nu zeg verzamelt je zinnen.'],
    ['Story Reflection Page', 'Zeven stappen van ervaring naar les en volgende stap. Mijn lessen verzamelt al je lessen.'],
    ['Daily Reflection', 'Elke dag een nieuwe tekst met drie vragen. Je reeks, favorieten en archief staan eronder. Met de pijlen blader je naar eerdere dagen.'],
    ['Voortgang', 'Je reeks (dagen op rij met een habit), habits van deze week, to do\'s, Academy-items en hoe lang je lid bent.'],
    ['Widget', 'Maak een widget-sleutel, kies opties en kopieer het script voor Scriptable op je iPhone. Je kunt een sleutel altijd intrekken.'],
    ['Profiel', 'Pas je naam en pijlers aan en kies licht of donker. Je ziet hier ook je lidmaatschap. Uitloggen kan hier ook. Met Account verwijderen vraag je aan dat je account en gegevens worden verwijderd.'],
    ['Privacy', 'Je gegevens staan beveiligd in de database van THP. Notes, habits, to do\'s en Academy zijn alleen voor jou. Chat en Feed zijn zichtbaar voor andere leden.']
  ];
  el.innerHTML = (S.user ? backBtn('#/profiel', 'Profiel') : backBtn('#/login', 'Inloggen')) + `<h1 class="h1">Werkwijze</h1><div class="acc">${W.map((w, i) => `<details${i ? '' : ' open'}><summary>${esc(w[0])}${ic('chev')}</summary><p>${esc(w[1])}</p></details>`).join('')}</div>`;
}

/* ---------- boot ---------- */
window.addEventListener('hashchange', render);
{ const sc = () => document.documentElement.classList.toggle('is-scrolled', window.scrollY > 2); window.addEventListener('scroll', sc, { passive: true }); window.addEventListener('hashchange', () => setTimeout(sc, 0)); }
document.addEventListener('gesturestart', e => e.preventDefault());
document.addEventListener('dblclick', e => { if (!e.target.closest('input,textarea')) e.preventDefault(); }, { passive: false });
THPM.register({ id: 'courses', name: 'Courses', icon: 'book', placement: 'academy', mount: (t, c) => { const p = String(c.route || '').split('/'); return viewCourses(t, [0, p[0] ? '/' + p[0] : '', p[1] ? '/' + p[1] : '']); } });
window.THPM.onRegister = () => { if (S.booted && /^#\/(home|academy|profiel|a\/)/.test(location.hash)) render(); };
(async function boot() {
  const qs = new URLSearchParams(location.search);
  if (qs.get('token_hash')) { const r = await sb.auth.verifyOtp({ token_hash: qs.get('token_hash'), type: qs.get('type') || 'email' }); if (r.error) console.warn('link', r.error.message); else if (qs.get('type') === 'recovery') location.hash = '#/wachtwoord'; }
  const { data } = await sb.auth.getSession();
  S.user = data.session ? data.session.user : null;
  if (/[?&](code|error|token_hash)=/.test(location.search)) history.replaceState(null, '', location.pathname + (location.hash || '#/home'));
  if (S.user) await loadProfile();
  S.booted = true;
  if (S.recovery && S.user) location.replace('#/wachtwoord');
  if (!location.hash) location.replace(S.user ? '#/home' : '#/login');
  render();
})();
/* notificationclick → open deep link in this tab (SW fallback when navigate() is not allowed); only same-app hashes */
if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => { const d = e.data || {}; if (d.type !== 'thpm-nav') return; try { const u = new URL(d.url); if (u.origin === location.origin && /^#\/[\w\/-]*$/.test(u.hash) && location.hash !== u.hash) location.hash = u.hash; } catch (x) {} });
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js?v=' + C.version).catch(() => {});
})();
