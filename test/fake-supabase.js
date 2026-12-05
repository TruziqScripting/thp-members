/* Nep-Supabase-client voor tests (geen netwerk, geen DB). Vervangt vendor/supabase-*.js in de testbrowser.
   Emuleert: RLS per lid (member_id = ingelogde gebruiker), defaults, CHECK-constraints, kolommen van het live schema
   (onbekende kolom = fout, zoals PostgREST), PK-conflicten, ON DELETE CASCADE habits → habit_logs, ON DELETE SET NULL todo_lists → todos.list_id, touch() op todos/notes/todo_lists,
   trigger todos_done_sync (done ↔ done_at), policy todos_own (list_id alleen eigen lijst) en rpc my_progress() (window.FAKE_RPC = true). */
(() => {
const UID = 'u-omar', OTHER = 'u-other', PILL = ['Academy', 'Lifestyle', 'Movement', 'Apparel'];
const now = () => new Date().toISOString(), uuid = () => crypto.randomUUID();
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam' }).format(new Date());
const COLS = {
  habits: ['id', 'member_id', 'title', 'pillar', 'target_per_week', 'archived', 'created_at', 'sort'],
  habit_logs: ['habit_id', 'member_id', 'done_on'],
  todos: ['id', 'member_id', 'title', 'done', 'due_date', 'pillar', 'created_at', 'updated_at', 'sort', 'done_at', 'priority', 'list_id'],
  todo_lists: ['id', 'member_id', 'title', 'sort', 'created_at', 'updated_at'],
  notes: ['id', 'member_id', 'title', 'body', 'pinned', 'created_at', 'updated_at', 'sort', 'tags', 'pillar']
};
const DEF = {
  habits: r => ({ id: uuid(), member_id: UID, pillar: null, target_per_week: 7, archived: false, created_at: now(), sort: 0, ...r }),
  habit_logs: r => ({ member_id: UID, done_on: today(), ...r }),
  todos: r => ({ id: uuid(), member_id: UID, done: false, due_date: null, pillar: null, created_at: now(), updated_at: now(), sort: 0, done_at: null, priority: 0, list_id: null, ...r }),
  todo_lists: r => ({ id: uuid(), member_id: UID, sort: 0, created_at: now(), updated_at: now(), ...r }),
  notes: r => ({ id: uuid(), member_id: UID, title: '', body: '', pinned: false, created_at: now(), updated_at: now(), sort: 0, tags: [], pillar: null, ...r })
};
const CHECK = {
  habits: r => r.title.length >= 1 && r.title.length <= 120 && (r.pillar == null || PILL.includes(r.pillar)) && r.target_per_week >= 1 && r.target_per_week <= 7,
  habit_logs: r => DB.habits.some(h => h.id === r.habit_id && h.member_id === r.member_id),   // = policy habit_logs_own + FK
  todos: r => r.title.length >= 1 && r.title.length <= 300 && (r.pillar == null || PILL.includes(r.pillar)) && Number.isInteger(r.priority) && r.priority >= 0 && r.priority <= 3
    && (r.list_id == null || DB.todo_lists.some(l => l.id === r.list_id && l.member_id === r.member_id)),   // + policy todos_own
  todo_lists: r => typeof r.title === 'string' && r.title.length >= 1 && r.title.length <= 120,
  member_academy_entries: r => (window.FAKE_TOOLS || ['map', 'challenge', 'moment', 'trigger', 'shock', 'story', 'daily']).includes(r.tool),   // = member_academy_entries_tool_check (live, incl. 'shock')
  notes: r => r.title.length <= 200 && r.body.length <= 20000 && Array.isArray(r.tags) && (r.pillar == null || PILL.includes(r.pillar))
};
const PK = { habit_logs: r => r.habit_id + '|' + r.done_on, member_academy_entries: r => r.member_id + '|' + r.tool + '|' + r.entry_id };   // = unique (member_id, tool, entry_id), het onConflict-doel van de adapter
const DB = window.FAKE_DB = {
  profiles: [{ id: UID, display_name: window.FAKE_NAME || 'Omar Test', role: window.FAKE_ROLE || 'lid', pillars: [], membership: 'free', created_at: '2026-11-01T10:00:00Z' }],
  habits: [{ id: 'h-other', member_id: OTHER, title: 'GEHEIM habit', pillar: null, target_per_week: 7, archived: false, created_at: now(), sort: 0 }],
  habit_logs: [{ habit_id: 'h-other', member_id: OTHER, done_on: today() }],
  todos: [DEF.todos({ id: 't-other', member_id: OTHER, title: 'GEHEIM todo' })],
  notes: [DEF.notes({ id: 'n-other', member_id: OTHER, title: 'GEHEIM note' })],
  todo_lists: [DEF.todo_lists({ id: 'l-other', member_id: OTHER, title: 'GEHEIM lijst' })],
  member_academy_entries: [], notification_settings: [], content: [], events: [], deletion_requests: [], widget_keys: []
};
// Courses (alleen met window.FAKE_COURSES = true; tekststructuur zoals de THP Database-drafts: quote, intro, ##-secties, Jouw opdracht)
if (window.FAKE_COURSES) {
  const body = (q, intro, vr) => `> ${q}\n\n${intro}\n\n## Het thema\n\nJe staat stil bij waar je nu staat.\n\n## Wat je ontvangt\n\n- Een introvideo\n- Een werkblad\n\n## Zo werk je deze week\n\n- Dag 1: bekijk de video\n- Dag 2: vul het werkblad in\n\n## In één zin\n\n${q}\n\n## Werkbladen in THP Tools\n\n- Moment Timeline: #/academy/timeline, voor vraag 2\n- Notes: #/a/notes\n\n## Jouw opdracht\n\n` + vr.map((v, i) => `${i + 1}. ${v}`).join('\n');
  DB.courses = [{ id: 'c1', slug: 'intro-protocol', title: 'Intro Protocol', description: 'Drie dagen kennismaken met THP.', cover_url: null, pillar: 'Academy', min_membership: 'free', sort: 1 },
    { id: 'c2', slug: 'the-pulse-within', title: 'The Pulse Within', description: 'Vijf weken, 35 dagen. Van bewustwording naar integratie.', cover_url: null, pillar: 'Academy', min_membership: 'free', sort: 2 }];
  DB.course_lessons = [
    ...['Welkom bij THP', 'De THP-mentaliteit', 'Jouw plek in THP'].map((t, i) => ({ id: 'l1' + i, course_id: 'c1', module: 'Dag ' + (i + 1), title: t, body: body('Je bent hier niet per ongeluk.', 'Vandaag maak je kennis met Project THP.', ['Waarom trok THP jou aan?', 'Wat voel je bij The Heart Pulse?']), video_url: null, file_path: null, duration_min: 10, sort: i })),
    ...['Self Check', 'The Moment', 'The Shock', 'Discover Your Pulse', 'Integration'].map((t, i) => ({ id: 'l2' + i, course_id: 'c2', module: 'Week ' + (i + 1), published: true, title: t, body: body('Jij bent het beginpunt.', 'Deze week sta je stil bij waar je nu staat.', ['Wat zie je als je eerlijk kijkt?', 'Wat wil je niet meer negeren?', 'Wie ben jij vandaag?']), video_url: null, file_path: null, duration_min: 15, sort: i })),
    // The Pulse Within 5 weken: drie ingetrokken oude weken (published = false, module Archief), zoals de draft-SQL van THP Tools; RLS geeft ze alleen aan admins
    ...[3, 5, 7].map((w, i) => ({ id: 'l2' + (5 + i), course_id: 'c2', module: 'Archief, was Week ' + w, published: false, title: 'Oude week ' + w, body: '> Oud', video_url: null, file_path: null, duration_min: 15, sort: 5 + i }))];
  if (window.FAKE_ROLE !== 'admin') DB.course_lessons = DB.course_lessons.filter(l => l.published !== false);   // RLS lessons_read: leden zien alleen published
  DB.course_progress = [{ member_id: UID, lesson_id: 'l10', completed_at: now() }, { member_id: UID, lesson_id: 'l26', completed_at: now() }];   // l26: oude week 5 (nu Archief) afgerond, telt niet mee
  PK.course_progress = r => r.member_id + '|' + r.lesson_id;
}
// Courses uit een fixture (window.FAKE_COURSE_DB = { courses, course_lessons, course_progress, members }, bv. de lokale simulatie van de draft-SQL).
// RLS zoals live: leden zien alleen gepubliceerde courses en lessen, admins alles. FAKE_AS kiest welk lid (m1, m2) de ingelogde gebruiker is.
if (window.FAKE_COURSE_DB) {
  const F = window.FAKE_COURSE_DB, me = (F.members || {})[window.FAKE_AS || 'm1'], adm = window.FAKE_ROLE === 'admin';
  DB.courses = F.courses.filter(c => adm || c.published);
  DB.course_lessons = F.course_lessons.filter(l => adm || (l.published && DB.courses.some(c => c.id === l.course_id)));
  DB.course_progress = F.course_progress.filter(r => r.member_id === me).map(r => ({ member_id: UID, lesson_id: r.lesson_id, completed_at: now() }));
  PK.course_progress = r => r.member_id + '|' + r.lesson_id;
}
// kb_docs uit een fixture (window.FAKE_KB = [...]); RLS kb_read: leden zien alleen visibility = members
if (window.FAKE_KB) DB.kb_docs = window.FAKE_KB.filter(d => d.visibility === 'members' || window.FAKE_ROLE === 'admin');
const LOG = window.FAKE_LOG = [];
// trigger todos_done_sync (zoals live): insert/done gewijzigd → done_at; anders done_at gewijzigd → done
const sync = (t, n, o) => { if (t !== 'todos') return n; if (!o || n.done !== o.done) n.done_at = n.done ? (n.done_at || now()) : null; else if (n.done_at !== o.done_at) n.done = n.done_at != null; return n; };
const err = (message, code) => ({ data: null, error: { message, code } });
const own = r => !('member_id' in r) || r.member_id === UID;
const cp = x => JSON.parse(JSON.stringify(x));
class Q {
  constructor(t) { this.t = t; this.f = []; this.op = 'select'; this.o = []; this.lim = null; this.one = null; this.ret = null; }
  select(c, o = {}) { if (this.op === 'select') { this.head = o.head; this.count = o.count; } else this.ret = c || '*'; return this; }
  eq(k, v) { const g = r => k.includes('->>') ? ((r[k.split('->>')[0]] || {})[k.split('->>')[1]]) : r[k]; this.f.push(r => g(r) === v); (this.eqs = this.eqs || []).push([k, v]); return this; }
  lt(k, v) { this.f.push(r => r[k] < v); return this; } in(k, v) { this.f.push(r => v.includes(r[k])); return this; } neq(k, v) { this.f.push(r => r[k] !== v); return this; }
  /* PostgREST or-filter: 'a.eq.x,and(b.is.null,c->>d.eq.y)' */
  or(expr) { const val = (r, k) => k.includes('->>') ? ((r[k.split('->>')[0]] || {})[k.split('->>')[1]]) : r[k];
    const split = s => { const out = []; let d = 0, cur = ''; for (const ch of s) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && !d) { out.push(cur); cur = ''; } else cur += ch; } if (cur) out.push(cur); return out; };
    const one = c => { const m = c.match(/^(and|or)\((.*)\)$/); if (m) { const fs = split(m[2]).map(one); return m[1] === 'and' ? r => fs.every(f => f(r)) : r => fs.some(f => f(r)); }
      const [, k, op, v] = c.match(/^(.+?)\.(eq|is|neq)\.(.*)$/); return op === 'is' ? r => (val(r, k) ?? null) === null : op === 'eq' ? r => String(val(r, k)) === v && val(r, k) != null : r => String(val(r, k)) !== v; };
    const fs = split(expr).map(one); this.f.push(r => fs.some(f => f(r))); return this; }
  gte(k, v) { this.f.push(r => r[k] >= v); return this; } lte(k, v) { this.f.push(r => r[k] <= v); return this; }
  order(k, o = {}) { this.o.push([k, o.ascending !== false]); return this; } limit(n) { this.lim = n; return this; }
  single() { this.one = 'single'; return this; } maybeSingle() { this.one = 'maybe'; return this; }
  insert(v) { this.op = 'insert'; this.v = v; return this; } upsert(v, o) { this.op = 'upsert'; this.v = v; this.uo = o || {}; return this; }
  update(v) { this.op = 'update'; this.v = v; return this; } delete() { this.op = 'delete'; return this; }
  then(a, b) { return Promise.resolve().then(() => this.run()).then(a, b); }
  out(rows) {
    rows = cp(rows);
    if (this.one) { if (rows.length > 1 || (this.one === 'single' && !rows.length)) return err('JSON object requested, multiple (or no) rows returned', 'PGRST116'); return { data: rows[0] || null, error: null }; }
    return { data: rows, error: null };
  }
  badCols(v) { const c = COLS[this.t]; return c && Object.keys(v).find(k => !c.includes(k)); }
  run() {
    const t = this.t, T = DB[t];
    LOG.push({ t, op: this.op, v: this.v && cp(this.v), eqs: this.eqs && this.eqs.slice() });
    if (window.FAKE_FAIL && window.FAKE_FAIL(t, this.op)) return err('nep-fout', 'XX000');
    if (!T) return err(`relation "public.${t}" does not exist`, '42P01');
    const match = () => T.filter(r => own(r) && (t !== 'events' || r.published || window.FAKE_ROLE === 'admin') && this.f.every(f => f(r)));   // events_read: published OR admin
    if (this.op === 'select') {
      let rows = match();
      this.o.forEach(([k, asc]) => rows.sort((a, b) => (a[k] > b[k] ? 1 : a[k] < b[k] ? -1 : 0) * (asc ? 1 : -1)));
      if (this.lim != null) rows = rows.slice(0, this.lim);
      if (this.head) return { data: null, count: rows.length, error: null };
      return this.out(rows);
    }
    if (this.op === 'insert' || this.op === 'upsert') {
      const res = [];
      for (const v of [].concat(this.v)) {
        const b = this.badCols(v); if (b) return err(`Could not find the '${b}' column of '${t}' in the schema cache`, 'PGRST204');
        const r = sync(t, DEF[t] ? DEF[t](cp(v)) : cp(v));
        if (r.member_id !== UID) return err('new row violates row-level security policy', '42501');
        if (CHECK[t] && !CHECK[t](r)) return err('violates check constraint', '23514');
        const k = PK[t] ? PK[t](r) : r.id, i = T.findIndex(x => (PK[t] ? PK[t](x) : x.id) === k);
        if (i >= 0) { if (this.op === 'insert') return err('duplicate key value', '23505'); if (this.uo.ignoreDuplicates) continue; T[i] = r; } else T.push(r);
        res.push(r);
      }
      return this.ret ? this.out(res) : { data: null, error: null };
    }
    if (this.op === 'update') {
      const b = this.badCols(this.v); if (b) return err(`Could not find the '${b}' column of '${t}' in the schema cache`, 'PGRST204');
      const rows = match();
      for (const r of rows) { const n = { ...r, ...cp(this.v) }; if (n.member_id !== UID || (CHECK[t] && !CHECK[t](n))) return err('violates check constraint', '23514'); }
      rows.forEach(r => { Object.assign(r, sync(t, { ...r, ...cp(this.v) }, r)); if ('updated_at' in r) r.updated_at = new Date(Date.now() + LOG.length).toISOString(); });
      return this.ret ? this.out(rows) : { data: null, error: null };
    }
    if (this.op === 'delete') {
      const rows = match(); if (!this.f.length) return err('DELETE requires a WHERE clause', '21000');
      rows.forEach(r => { T.splice(T.indexOf(r), 1); if (t === 'habits') DB.habit_logs = DB.habit_logs.filter(l => l.habit_id !== r.id); if (t === 'todo_lists') DB.todos.forEach(x => { if (x.list_id === r.id) x.list_id = null; }); });
      return this.ret ? this.out(rows) : { data: null, error: null };
    }
  }
}
// my_progress() = private.member_progress(auth.uid()) (habits/todos/notes-deel, zelfde regels als live)
function myProgress() {
  const t = today(), add = (s, n) => { const d = new Date(s + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const mine = k => DB[k].filter(r => r.member_id === UID), logs = mine('habit_logs');
  const hs = mine('habits').filter(h => !h.archived).sort((a, b) => a.sort - b.sort).map(h => {
    const d = new Set(logs.filter(l => l.habit_id === h.id).map(l => l.done_on)); let s = 0, x = d.has(t) ? t : add(t, -1); while (d.has(x)) { s++; x = add(x, -1); }
    return { id: h.id, title: h.title, pillar: h.pillar, done_today: d.has(t), streak: s };
  });
  const td = mine('todos'), open = td.filter(x => !x.done), ago = Date.now() - 7 * 864e5;
  return { name: 'Omar Test', role: 'lid', counts: {}, streak: 0, next_event: null,
    habits: { active: hs.length, done_today: hs.filter(h => h.done_today).length, best_streak: Math.max(0, ...hs.map(h => h.streak)), checks_7d: logs.filter(l => l.done_on > add(t, -7)).length, items: hs },
    todos: { open: open.length, overdue: open.filter(x => x.due_date && x.due_date < t).length, due_today: open.filter(x => x.due_date === t).length, done_7d: td.filter(x => x.done && Date.parse(x.done_at) > ago).length },
    notes: mine('notes').length };
}
const user = { id: UID, email: window.FAKE_EMAIL || 'omar@test.nl', user_metadata: { display_name: window.FAKE_NAME || 'Omar Test' }, created_at: '2026-11-01T10:00:00Z' };
const client = {
  from: t => new Q(t),
  channel: () => { const ch = { on: () => ch, subscribe: () => ch, unsubscribe: () => Promise.resolve('ok') }; return ch; }, removeChannel: () => Promise.resolve('ok'),
  rpc: (fn, args) => Promise.resolve().then(() => { LOG.push({ t: 'rpc:' + fn, op: 'rpc', args });
    return fn === 'my_progress' && window.FAKE_RPC ? { data: myProgress(), error: null } : err('function does not exist', '42883'); }),
  auth: {
    getSession: async () => ({ data: { session: { user } }, error: null }), getUser: async () => ({ data: { user }, error: null }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
    updateUser: async () => ({ data: { user }, error: null }), signOut: async () => ({ error: null }), verifyOtp: async () => ({ data: {}, error: null })
  }
};
window.FAKE_CLIENT = client;
window.supabase = { createClient: () => client };
})();
