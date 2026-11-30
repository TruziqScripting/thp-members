/* Nep-Supabase-client voor tests (geen netwerk, geen DB). Vervangt vendor/supabase-*.js in de testbrowser.
   Emuleert: RLS per lid (member_id = ingelogde gebruiker), defaults, CHECK-constraints, kolommen van het live schema
   (onbekende kolom = fout, zoals PostgREST), PK-conflicten, ON DELETE CASCADE habits → habit_logs, touch() op todos/notes. */
(() => {
const UID = 'u-omar', OTHER = 'u-other', PILL = ['Academy', 'Lifestyle', 'Movement', 'Apparel'];
const now = () => new Date().toISOString(), uuid = () => crypto.randomUUID();
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam' }).format(new Date());
const COLS = {
  habits: ['id', 'member_id', 'title', 'pillar', 'target_per_week', 'archived', 'created_at', 'sort'],
  habit_logs: ['habit_id', 'member_id', 'done_on'],
  todos: ['id', 'member_id', 'title', 'done', 'due_date', 'pillar', 'created_at', 'updated_at', 'sort', 'done_at'],
  notes: ['id', 'member_id', 'title', 'body', 'pinned', 'created_at', 'updated_at', 'sort']
};
const DEF = {
  habits: r => ({ id: uuid(), member_id: UID, pillar: null, target_per_week: 7, archived: false, created_at: now(), sort: 0, ...r }),
  habit_logs: r => ({ member_id: UID, done_on: today(), ...r }),
  todos: r => ({ id: uuid(), member_id: UID, done: false, due_date: null, pillar: null, created_at: now(), updated_at: now(), sort: 0, done_at: null, ...r }),
  notes: r => ({ id: uuid(), member_id: UID, title: '', body: '', pinned: false, created_at: now(), updated_at: now(), sort: 0, ...r })
};
const CHECK = {
  habits: r => r.title.length >= 1 && r.title.length <= 120 && (r.pillar == null || PILL.includes(r.pillar)) && r.target_per_week >= 1 && r.target_per_week <= 7,
  habit_logs: r => DB.habits.some(h => h.id === r.habit_id && h.member_id === r.member_id),   // = policy habit_logs_own + FK
  todos: r => r.title.length >= 1 && r.title.length <= 300 && (r.pillar == null || PILL.includes(r.pillar)),
  notes: r => r.title.length <= 200 && r.body.length <= 20000
};
const PK = { habit_logs: r => r.habit_id + '|' + r.done_on };
const DB = window.FAKE_DB = {
  profiles: [{ id: UID, display_name: 'Omar Test', role: 'lid', pillars: [], membership: 'free', created_at: '2026-11-01T10:00:00Z' }],
  habits: [{ id: 'h-other', member_id: OTHER, title: 'GEHEIM habit', pillar: null, target_per_week: 7, archived: false, created_at: now(), sort: 0 }],
  habit_logs: [{ habit_id: 'h-other', member_id: OTHER, done_on: today() }],
  todos: [DEF.todos({ id: 't-other', member_id: OTHER, title: 'GEHEIM todo' })],
  notes: [DEF.notes({ id: 'n-other', member_id: OTHER, title: 'GEHEIM note' })],
  member_academy_entries: [], content: [], events: [], deletion_requests: [], widget_keys: []
};
const LOG = window.FAKE_LOG = [];
const err = (message, code) => ({ data: null, error: { message, code } });
const own = r => !('member_id' in r) || r.member_id === UID;
const cp = x => JSON.parse(JSON.stringify(x));
class Q {
  constructor(t) { this.t = t; this.f = []; this.op = 'select'; this.o = []; this.lim = null; this.one = null; this.ret = null; }
  select(c, o = {}) { if (this.op === 'select') { this.head = o.head; this.count = o.count; } else this.ret = c || '*'; return this; }
  eq(k, v) { this.f.push(r => r[k] === v); return this; } neq(k, v) { this.f.push(r => r[k] !== v); return this; }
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
    LOG.push({ t, op: this.op, v: this.v && cp(this.v) });
    if (window.FAKE_FAIL && window.FAKE_FAIL(t, this.op)) return err('nep-fout', 'XX000');
    if (!T) return err(`relation "public.${t}" does not exist`, '42P01');
    const match = () => T.filter(r => own(r) && this.f.every(f => f(r)));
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
        const r = DEF[t] ? DEF[t](cp(v)) : cp(v);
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
      rows.forEach(r => { Object.assign(r, cp(this.v)); if ('updated_at' in r) r.updated_at = new Date(Date.now() + LOG.length).toISOString(); });
      return this.ret ? this.out(rows) : { data: null, error: null };
    }
    if (this.op === 'delete') {
      const rows = match(); if (!this.f.length) return err('DELETE requires a WHERE clause', '21000');
      rows.forEach(r => { T.splice(T.indexOf(r), 1); if (t === 'habits') DB.habit_logs = DB.habit_logs.filter(l => l.habit_id !== r.id); });
      return this.ret ? this.out(rows) : { data: null, error: null };
    }
  }
}
const user = { id: UID, email: 'omar@test.nl', user_metadata: { display_name: 'Omar Test' }, created_at: '2026-11-01T10:00:00Z' };
const client = {
  from: t => new Q(t),
  rpc: () => Promise.resolve(err('function does not exist', '42883')),
  auth: {
    getSession: async () => ({ data: { session: { user } }, error: null }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
    updateUser: async () => ({ data: { user }, error: null }), signOut: async () => ({ error: null }), verifyOtp: async () => ({ data: {}, error: null })
  }
};
window.FAKE_CLIENT = client;
window.supabase = { createClient: () => client };
})();
