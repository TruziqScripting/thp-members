/* THP Tools: voortgangscijfers (los laadbaar, ±2 KB). Voor de Tools-tegel, Voortgang en widgets.
   THPM.toolsProgress(sb) → Promise<{ date, habits_total, habits_done_today, best_streak, streaks:[{id,title,streak}],
     checks_7d, todos_open, todos_overdue, todos_done, todos_done_7d, notes }>. Leest alleen eigen rijen (RLS).
   "Vandaag" = datum in Europe/Amsterdam (zoals widget_today en de default van habit_logs.done_on). */
(() => {
'use strict';
const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam' });
const today = () => fmt.format(new Date());
const add = (s, n) => { const d = new Date(s + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
// aaneengesloten dagen met een vinkje, eindigend vandaag of gisteren (anders 0)
const streak = (set, t = today()) => { let d = set.has(t) ? t : add(t, -1), n = 0; while (set.has(d)) { n++; d = add(d, -1); } return n; };
async function toolsProgress(sb) {
  const t = today(), wk = add(t, -6), ago = Date.now() - 7 * 864e5;
  const [h, l, o, n] = await Promise.all([
    sb.from('habits').select('id,title').eq('archived', false),
    sb.from('habit_logs').select('habit_id,done_on').gte('done_on', add(t, -400)),
    sb.from('todos').select('done,done_at,due_date'),
    sb.from('notes').select('id', { count: 'exact', head: true })]);
  const bad = [h, l, o, n].find(r => r.error); if (bad) throw bad.error;
  const by = {}; l.data.forEach(r => (by[r.habit_id] = by[r.habit_id] || new Set()).add(r.done_on));
  const streaks = h.data.map(x => ({ id: x.id, title: x.title, streak: streak(by[x.id] || new Set(), t) })).sort((a, b) => b.streak - a.streak);
  const open = o.data.filter(x => !x.done);
  return { date: t, habits_total: h.data.length, habits_done_today: h.data.filter(x => by[x.id] && by[x.id].has(t)).length,
    best_streak: streaks.length ? streaks[0].streak : 0, streaks,
    checks_7d: l.data.filter(r => r.done_on >= wk && h.data.some(x => x.id === r.habit_id)).length,
    todos_open: open.length, todos_overdue: open.filter(x => x.due_date && x.due_date < t).length,
    todos_done: o.data.length - open.length, todos_done_7d: o.data.filter(x => x.done && x.done_at && Date.parse(x.done_at) > ago).length,
    notes: n.count || 0 };
}
window.THPM = window.THPM || {};
Object.assign(window.THPM, { toolsProgress, toolsDate: { today, add, streak } });
})();
