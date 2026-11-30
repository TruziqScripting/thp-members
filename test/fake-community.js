/* Nep-community voor tests (na fake-supabase.js laden). Feed + Chat met het DOEL-RLS-model:
   feed_posts: lezen alle niet-verborgen; insert alleen leader/admin; announcement/pinned alleen admin. Likes/reacties: eigen rijen.
   chat_channels: kind 'group' | 'dm' (+ member_id). Lid ziet alleen het eigen dm-kanaal (en berichten daarin), admin alles. RPC my_leader_thread().
   window.FAKE_ROLE = 'lid' | 'admin' (vóór laden zetten). Realtime: channel().on().subscribe() no-op. */
(() => {
const B = window.FAKE_CLIENT, DB = window.FAKE_DB, UID = 'u-omar', role = window.FAKE_ROLE || 'lid', adm = role === 'admin';
const now = Date.now(), ago = m => new Date(now - m * 60000).toISOString(), uuid = () => crypto.randomUUID();
DB.profiles[0].role = role;
const P = [{ id: 'u-lead', display_name: 'Omar (Leader)', role: 'admin' }, { id: 'u-sara', display_name: 'Sara', role: 'lid' }, { id: 'u-other', display_name: 'Youssef', role: 'lid' }];
const C = window.FAKE_COMM = {
  profiles: P,
  feed_posts: [
    { id: 'p1', member_id: 'u-lead', body: 'Welkom bij THP\n\nVanaf vandaag deel ik hier elke week een update over de community, events en nieuwe lessen.\n\n#/academy', pillar: null, image_url: null, hidden: false, created_at: ago(300), announcement: true, pinned: true },
    { id: 'p2', member_id: 'u-lead', body: 'Nieuwe kaarten in THP Tools\n\nPulse Mapping tot en met Daily Reflection staan nu als compacte kaarten in Academy.', pillar: 'Academy', image_url: null, hidden: false, created_at: ago(45), announcement: false, pinned: false },
    { id: 'p3', member_id: 'u-lead', body: 'Instagram: volg ons op @projectthp\n\nhttps://www.instagram.com/projectthp/', pillar: null, image_url: null, hidden: false, created_at: ago(20), announcement: false, pinned: false },
    { id: 'p4', member_id: 'u-lead', body: 'Verborgen test', pillar: null, image_url: null, hidden: true, created_at: ago(10), announcement: false, pinned: false }],
  feed_likes: [{ post_id: 'p1', member_id: 'u-sara', created_at: ago(200) }],
  feed_comments: [{ id: 'c1', post_id: 'p1', member_id: 'u-sara', body: 'Top!', hidden: false, created_at: ago(100) }],
  chat_channels: [
    { id: 'g-alg', slug: 'algemeen', name: 'Algemeen', kind: 'group', member_id: null, min_role: 'lid', created_at: ago(9000) },
    { id: 'dm-omar', slug: 'dm-u-omar', name: 'Leader', kind: 'dm', member_id: UID, min_role: 'lid', created_at: ago(800) },
    { id: 'dm-sara', slug: 'dm-u-sara', name: 'Leader', kind: 'dm', member_id: 'u-sara', min_role: 'lid', created_at: ago(700) }],
  chat_messages: [
    { id: 'm0', channel_id: 'g-alg', member_id: 'u-other', body: 'GEHEIM groepsbericht', deleted: false, created_at: ago(500) },
    { id: 'm1', channel_id: 'dm-omar', member_id: 'u-lead', body: 'Hoi! Laat hier weten als je ergens hulp bij wilt.', deleted: false, created_at: ago(120) },
    { id: 'm2', channel_id: 'dm-sara', member_id: 'u-sara', body: 'GEHEIM bericht van Sara', deleted: false, created_at: ago(60) }]
};
if (adm) { ['feed_posts', 'chat_messages'].forEach(k => C[k].forEach(r => { if (r.member_id === 'u-lead') r.member_id = UID; })); P.shift(); }
const chanOk = c => adm || (c.kind === 'dm' && c.member_id === UID);
const READ = {
  feed_posts: r => !r.hidden || r.member_id === UID || adm, feed_comments: r => !r.hidden || r.member_id === UID || adm, feed_likes: () => true, profiles: () => true,
  chat_channels: chanOk, chat_messages: r => { const c = C.chat_channels.find(x => x.id === r.channel_id); return !!c && chanOk(c); }
};
const INS = {
  feed_posts: r => (adm || role === 'leader') && r.member_id === UID && ((!r.announcement && !r.pinned) || adm),
  feed_likes: r => r.member_id === UID, feed_comments: r => r.member_id === UID,
  chat_messages: r => r.member_id === UID && READ.chat_messages(r)
};
const DEF = { feed_posts: r => ({ id: uuid(), member_id: UID, pillar: null, image_url: null, hidden: false, announcement: false, pinned: false, created_at: new Date().toISOString(), ...r }),
  feed_comments: r => ({ id: uuid(), member_id: UID, hidden: false, created_at: new Date().toISOString(), ...r }), feed_likes: r => ({ member_id: UID, created_at: new Date().toISOString(), ...r }),
  chat_messages: r => ({ id: uuid(), member_id: UID, deleted: false, created_at: new Date().toISOString(), ...r }) };
const LOG = window.FAKE_CLOG = [];
const err = (message, code) => ({ data: null, error: { message, code } }), cp = x => JSON.parse(JSON.stringify(x));
class Q {
  constructor(t) { this.t = t; this.f = []; this.op = 'select'; this.o = []; }
  select(c, o = {}) { if (this.op === 'select') { this.head = o.head; } else this.ret = true; return this; }
  eq(k, v) { this.f.push(r => r[k] === v); return this; } in(k, v) { this.f.push(r => v.includes(r[k])); return this; } gte(k, v) { this.f.push(r => r[k] >= v); return this; }
  order(k, o = {}) { this.o.push([k, o.ascending !== false]); return this; } limit(n) { this.lim = n; return this; }
  single() { this.one = 's'; return this; } maybeSingle() { this.one = 'm'; return this; }
  insert(v) { this.op = 'insert'; this.v = v; return this; } update(v) { this.op = 'update'; this.v = v; return this; } delete() { this.op = 'delete'; return this; }
  then(a, b) { return Promise.resolve().then(() => this.run()).then(a, b); }
  out(rows) { rows = cp(rows); if (this.one) return { data: rows[0] || null, error: null }; return { data: rows, count: rows.length, error: null }; }
  run() {
    const T = C[this.t]; LOG.push({ t: this.t, op: this.op, v: this.v && cp(this.v) });
    const vis = () => T.filter(r => READ[this.t](r) && this.f.every(f => f(r)));
    if (this.op === 'select') { let rows = vis(); this.o.forEach(([k, asc]) => rows.sort((a, b) => (a[k] > b[k] ? 1 : a[k] < b[k] ? -1 : 0) * (asc ? 1 : -1))); if (this.lim != null) rows = rows.slice(0, this.lim); return this.head ? { data: null, count: rows.length, error: null } : this.out(rows); }
    if (this.op === 'insert') { const r = DEF[this.t] ? DEF[this.t](cp(this.v)) : cp(this.v); if (!INS[this.t] || !INS[this.t](r)) return err('new row violates row-level security policy', '42501'); T.push(r); return this.ret ? this.out([r]) : { data: null, error: null }; }
    const rows = vis().filter(r => adm || r.member_id === UID);
    if (this.op === 'update') { if (!adm && ('pinned' in this.v || 'announcement' in this.v)) return err('only admins can pin or announce', 'P0001'); rows.forEach(r => Object.assign(r, cp(this.v))); return { data: null, error: null }; }
    if (this.op === 'delete') { rows.forEach(r => T.splice(T.indexOf(r), 1)); return { data: null, error: null }; }
  }
}
const from0 = B.from, rpc0 = B.rpc;
const profQ = () => { const calls = []; const px = new Proxy({}, { get: (o, k) => k === 'then' ? (a, b) => {
  const inC = calls.find(c => c[0] === 'in');
  if (inC) { const ids = inC[1][1]; const rows = P.concat(window.FAKE_DB.profiles).filter(r => ids.includes(r.id)); return Promise.resolve({ data: cp(rows), error: null }).then(a, b); }
  let qq = from0('profiles'); calls.forEach(([m, args]) => { qq = qq[m](...args); }); return qq.then(a, b); } : (...args) => { calls.push([k, args]); return px; } }); return px; };
B.from = t => t === 'profiles' ? profQ() : t in C ? new Q(t) : from0(t);
B.rpc = (fn, args) => fn === 'my_leader_thread' ? Promise.resolve(adm ? { data: null, error: { message: 'admin heeft geen eigen thread' } } : { data: 'dm-omar', error: null }) : rpc0(fn, args);
B.channel = () => { const ch = { on: () => ch, subscribe: () => ch }; return ch; }; B.removeChannel = () => {};
})();
