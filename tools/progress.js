/* THP Tools: voortgangscijfers (los laadbaar). THPM.toolsProgress(sb) → Promise<{
     source: 'rpc' | 'browser', date, habits_total, habits_done_today, best_streak, streaks: [{ id, title, streak, done_today }],
     checks_7d, todos_open, todos_overdue, todos_due_today, todos_done_7d, notes, raw? }>.
   Eerst my_progress() van THP Database (raw = het volledige antwoord, o.a. courses/counts/streak); bij een fout dezelfde berekening
   in de browser (eigen rijen via RLS). "Vandaag" = datum in Europe/Amsterdam. */
(() => {
'use strict';
const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam' });
const today = () => fmt.format(new Date());
const add = (s, n) => { const d = new Date(s + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
// aaneengesloten dagen met een vinkje, eindigend vandaag of gisteren (anders 0); zelfde regel als my_progress
const streak = (set, t = today()) => { let d = set.has(t) ? t : add(t, -1), n = 0; while (set.has(d)) { n++; d = add(d, -1); } return n; };
const desc = (a, b) => b.streak - a.streak;
function fromRpc(d) {
  const h = d.habits || {}, o = d.todos || {};
  return { source: 'rpc', date: today(), habits_total: h.active || 0, habits_done_today: h.done_today || 0, best_streak: h.best_streak || 0,
    streaks: (h.items || []).map(x => ({ id: x.id, title: x.title, streak: x.streak || 0, done_today: !!x.done_today })).sort(desc), checks_7d: h.checks_7d || 0,
    todos_open: o.open || 0, todos_overdue: o.overdue || 0, todos_due_today: o.due_today || 0, todos_done_7d: o.done_7d || 0, notes: d.notes || 0, raw: d };
}
async function uidOf(sb) {
  try {
    if (sb.auth && sb.auth.getSession) { const r = await sb.auth.getSession(); const u = r && r.data && r.data.session && r.data.session.user; if (u && u.id) return u.id; }
    if (sb.auth && sb.auth.getUser) { const r = await sb.auth.getUser(); if (r && r.data && r.data.user && r.data.user.id) return r.data.user.id; }
  } catch (e) {}
  return null;
}
async function browser(sb) {
  const t = today(), ago = Date.now() - 7 * 864e5, uid = await uidOf(sb);
  if (!uid) throw new Error('niet ingelogd');
  const [h, l, o, n] = await Promise.all([
    sb.from('habits').select('id,title,sort').eq('member_id', uid).eq('archived', false),
    sb.from('habit_logs').select('habit_id,done_on').eq('member_id', uid).gte('done_on', add(t, -400)),
    sb.from('todos').select('done,done_at,due_date').eq('member_id', uid),
    sb.from('notes').select('id', { count: 'exact', head: true }).eq('member_id', uid)]);
  const bad = [h, l, o, n].find(r => r.error); if (bad) throw bad.error;
  const by = {}; l.data.forEach(r => (by[r.habit_id] = by[r.habit_id] || new Set()).add(r.done_on));
  const streaks = h.data.map(x => ({ id: x.id, title: x.title, streak: streak(by[x.id] || new Set(), t), done_today: !!(by[x.id] && by[x.id].has(t)) })).sort(desc);
  const open = o.data.filter(x => !x.done);
  return { source: 'browser', date: t, habits_total: h.data.length, habits_done_today: streaks.filter(x => x.done_today).length,
    best_streak: streaks.length ? streaks[0].streak : 0, streaks, checks_7d: l.data.filter(r => r.done_on > add(t, -7)).length,
    todos_open: open.length, todos_overdue: open.filter(x => x.due_date && x.due_date < t).length, todos_due_today: open.filter(x => x.due_date === t).length,
    todos_done_7d: o.data.filter(x => x.done && x.done_at && Date.parse(x.done_at) > ago).length, notes: n.count || 0 };
}
async function toolsProgress(sb) {
  try { const r = await sb.rpc('my_progress'); if (!r.error && r.data && r.data.habits) return fromRpc(r.data); } catch (e) {}
  return browser(sb);
}
window.THPM = window.THPM || {};
Object.assign(window.THPM, { toolsProgress, toolsDate: { today, add, streak } });
})();
