/* Regressie: personal selects (habits, habit_logs, todos, notes, …) filteren op member_id = user.id.
   Zonder die filter ziet een admin (admin_read RLS) gewoontes van anderen en faalt "Opslaan" bij een tik.
   Nep-Supabase, rol admin, geen netwerk. */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { start } = require('/workspace/thp/serve.js');
const APP = path.resolve(process.argv[2] || path.join(__dirname, '..')), PORT = +(process.env.PORT || 8973);
const MINE = ['habits', 'habit_logs', 'todos', 'todo_lists', 'notes', 'member_academy_entries', 'course_progress'];
let n = 0; const ok = (c, m) => { n++; if (!c) throw new Error('FAIL: ' + m); console.log('  ✓ ' + m); };
(async () => {
  const srv = start(APP, PORT, '/'), b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', timezoneId: 'Europe/Amsterdam' });
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  await ctx.route(/vendor\/supabase-[\d.]+\.js/, r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(__dirname, 'fake-supabase.js'), 'utf8') }));
  await ctx.addInitScript(() => { window.FAKE_ROLE = 'admin'; window.FAKE_RPC = false; });
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  try {
    await p.goto(`http://127.0.0.1:${PORT}/index.html#/home`);
    await p.waitForSelector('.thp-tile[data-id=habits]');
    // Simuleer admin_read: SELECT zonder member_id-filter geeft rijen van anderen terug; schrijven blijft eigen rijen.
    await p.evaluate(() => {
      const UID = 'u-omar', orig = FAKE_CLIENT.from.bind(FAKE_CLIENT);
      FAKE_CLIENT.from = t => {
        const q = orig(t), run = q.run.bind(q);
        q.run = function () {
          if (this.op === 'select') {
            const T = FAKE_DB[t];
            if (!T) return run();
            const rows = T.filter(r => this.f.every(f => f(r)));
            FAKE_LOG.push({ t, op: 'select', v: null, eqs: this.eqs && this.eqs.slice() });
            if (this.head) return { data: null, count: rows.length, error: null };
            return this.out(this.lim != null ? rows.slice(0, this.lim) : rows);
          }
          return run();
        };
        return q;
      };
    });
    const T = await p.evaluate(() => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam' }).format(new Date()));
    await p.evaluate(T => {
      const s = FAKE_CLIENT;
      return Promise.all([
        s.from('habits').insert({ title: 'Water', pillar: 'Lifestyle' }).then(r => r),
        s.from('todos').insert({ title: 'Eigen taak', due_date: '2020-01-01' }),
        s.from('notes').insert({ title: 'Eigen note', body: 'x' })
      ]).then(async () => {
        const h = FAKE_DB.habits.find(x => x.member_id === 'u-omar');
        await s.from('habit_logs').insert({ habit_id: h.id, done_on: T });
      });
    }, T);
    await p.evaluate(() => { FAKE_LOG.length = 0; });
    const go = async h => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(400); };
    await go('#/profiel'); await p.waitForTimeout(200); await go('#/home'); await p.waitForFunction(() => { const s = document.querySelector('[data-id=habits] [data-line]'); return s && s.textContent && s.textContent !== ''; }, { timeout: 5000 });
    const homeHab = await p.evaluate(() => (document.querySelector('[data-id=habits] [data-line]') || {}).textContent || '');
    ok(homeHab === '1/1 vandaag', 'Home-tegel telt alleen eigen habits (niet GEHEIM): ' + homeHab);
    await go('#/a/habits'); await p.waitForSelector('.tl-hab, .tl .empty, [data-f=habit]');
    const habitsTxt = await p.evaluate(() => document.querySelector('.tl').innerText);
    ok(/Water/.test(habitsTxt) && !/GEHEIM/.test(habitsTxt), 'Habit tracker toont alleen eigen rijen');
    const toggle = await p.evaluate(async () => {
      const id = FAKE_DB.habits.find(h => h.member_id === 'u-omar').id;
      const row = document.querySelector(`.tl-hab[data-id="${id}"] .tl-ck`);
      if (!row) return 'geen knop';
      row.click(); await new Promise(r => setTimeout(r, 250));
      return document.body.innerText.includes('Opslaan mislukt') ? 'mislukt' : 'ok';
    });
    ok(toggle === 'ok', 'eigen habit afvinken lukt (niet Opslaan mislukt): ' + toggle);
    await go('#/voortgang'); await p.waitForSelector('#pg');
    await p.waitForTimeout(400);
    ok(!(await p.evaluate(() => document.body.innerText.includes('GEHEIM'))), 'Voortgang toont geen rijen van een ander lid');
    await go('#/pijler/lifestyle'); await p.waitForSelector('#ph'); await p.waitForTimeout(300);
    ok(!(await p.evaluate(() => document.body.innerText.includes('GEHEIM'))), 'Pijler toont geen rijen van een ander lid');
    const pr = await p.evaluate(() => THPM.toolsProgress(FAKE_CLIENT));
    ok(pr.habits_total === 1 && pr.habits_done_today <= 1 && pr.todos_open === 1 && pr.notes === 1, 'toolsProgress telt alleen eigen rijen: ' + JSON.stringify({ h: pr.habits_total, t: pr.todos_open, n: pr.notes, src: pr.source }));
    const leaked = await p.evaluate(tables => {
      const UID = 'u-omar';
      return FAKE_LOG.filter(l => l.op === 'select' && tables.includes(l.t)).map(l => {
        const ok = (l.eqs || []).some(([k, v]) => k === 'member_id' && v === UID);
        return { t: l.t, ok, eqs: l.eqs || [] };
      });
    }, MINE);
    ok(leaked.length > 0, 'er zijn selects op persoonlijke tabellen gelogd (' + leaked.length + ')');
    const bad = leaked.filter(x => !x.ok);
    ok(!bad.length, 'elke select op habits/habit_logs/todos/notes/… filtert member_id = user.id' + (bad.length ? ': ' + JSON.stringify(bad) : ' (' + leaked.length + ' queries)'));
    const habitQ = leaked.filter(x => x.t === 'habits' || x.t === 'habit_logs');
    ok(habitQ.length >= 4 && habitQ.every(x => x.ok), 'habits en habit_logs worden meermaals met member_id gefilterd (' + habitQ.length + ')');
    ok(!errs.length, 'geen fouten ' + errs.join('|'));
    console.log(`OWN OK ${n}/${n}`);
  } catch (e) { console.error(e && e.message || e); process.exit(1); }
  finally { await b.close(); srv.close && srv.close(); }
})();
