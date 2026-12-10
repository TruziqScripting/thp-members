/* Geen zichtbare middot (·) of pijl (→ ← ↔) in de gerenderde schermen (standaardregel Omar): innerText, titel, placeholder, aria-label, title, alt en CSS-pseudo-inhoud.
   Alle routes van de app met gevulde nep-data (cursussen, Fundament, Movement-events, community, habits). NODE_PATH=/workspace/thp/node_modules node test/nosymbols-test.js [repo-map] */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { start } = require('/workspace/thp/serve.js');
const APP = path.resolve(process.argv[2] || path.join(__dirname, '..')), PORT = +(process.env.PORT || 8964);
const FX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/courses-5weeks-sim.json'), 'utf8')), KB = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/kb-kader.json'), 'utf8')).docs;
const FAKE = fs.readFileSync(path.join(__dirname, 'fake-supabase.js'), 'utf8') + '\n' + fs.readFileSync(path.join(__dirname, 'fake-community.js'), 'utf8');
(async () => {
  const srv = start(APP, PORT, '/'), b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }), hits = [];
  for (const theme of ['light', 'dark']) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', timezoneId: 'Europe/Amsterdam' });
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
    await ctx.route(/vendor\/supabase-[\d.]+\.js/, r => r.fulfill({ contentType: 'text/javascript', body: FAKE }));
    await ctx.addInitScript(([fx, kb, th]) => { window.FAKE_COURSE_DB = fx; window.FAKE_AS = 'm1'; window.FAKE_KB = kb; window.FAKE_RPC = true; localStorage.setItem('thpm-theme', th); }, [FX, KB, theme]);
    const p = await ctx.newPage(); p.on('dialog', d => d.dismiss());
    await p.goto(`http://127.0.0.1:${PORT}/index.html#/home`); await p.waitForSelector('.thp-tile[data-id=academy]');
    await p.evaluate(() => { const D = FAKE_DB, d = n => new Date(Date.now() + n * 864e5).toISOString(); D.profiles[0].pillars = ['Movement', 'Lifestyle'];
      D.events.push({ id: 'e1', title: 'Cold plunge', starts_at: d(5), location: 'Scheveningen', details: { pillar: 'Movement', text: 'Tekst' }, published: true }, { id: 'e3', title: 'Oud', starts_at: d(-5), location: 'A', details: { pillar: 'Movement' }, published: true });
      FAKE_COMM.feed_posts.push({ id: 'pm1', member_id: 'u-lead', body: 'Run\n\nTekst', pillar: 'Movement', image_url: null, hidden: false, created_at: d(-1), announcement: false, pinned: false });
      D.habits.push({ id: 'h1', member_id: 'u-omar', title: 'Lopen', pillar: 'Movement', target_per_week: 5, archived: false, sort: 1, created_at: d(-5) }); D.todos.push({ id: 't1', member_id: 'u-omar', title: 'Plan', done: false, pillar: 'Movement', due_date: null, sort: 1, priority: 1, created_at: d(-1), updated_at: d(-1), done_at: null, list_id: null }); });
    const lesson = FX.course_lessons.find(l => l.published && l.module === 'Week 2'), crs = FX.courses.find(c => c.id === lesson.course_id);
    const routes = ['#/home', '#/feed', '#/chat', '#/academy', '#/academy/courses', `#/academy/courses/${crs.slug}`, `#/academy/courses/${crs.slug}/${lesson.id}`, '#/academy/tools', '#/academy/map', '#/academy/challenges', '#/academy/timeline', '#/academy/triggers', '#/academy/shock', '#/academy/story', '#/academy/daily',
      '#/a/habits', '#/a/todo', '#/a/notes', '#/a/widget', '#/kader', '#/kader/msp', '#/kader/msp/shock', '#/kader/fundamentals', '#/kader/core-values/truth', '#/kader/levels/elevation', '#/pijler/lifestyle', '#/pijler/academy', '#/movement', '#/movement/events', '#/movement/events/e1', '#/movement/community',
      '#/lifestyle', '#/lifestyle/quotes', '#/lifestyle/daily', '#/lifestyle/insights', '#/events', '#/events/e1', '#/voortgang', '#/profiel', '#/instellingen', '#/instellingen/meldingen', '#/werkwijze'];
    for (const h of routes) {
      await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(550);
      const r = await p.evaluate(() => {
        const out = [], bad = /[·→←↔⇒⟶]|&middot;|&rarr;|&larr;/;
        const chk = (k, s) => { if (s && bad.test(s)) out.push(k + ': ' + String(s).replace(/\s+/g, ' ').slice(Math.max(0, String(s).search(bad) - 30), String(s).search(bad) + 30)); };
        chk('tekst', document.body.innerText); chk('titel', document.title);
        document.querySelectorAll('[placeholder],[aria-label],[title],[alt]').forEach(e => ['placeholder', 'aria-label', 'title', 'alt'].forEach(a => chk(a, e.getAttribute(a))));
        document.querySelectorAll('body *').forEach(e => ['::before', '::after'].forEach(ps => { const c = getComputedStyle(e, ps).content; if (c && c !== 'none' && c !== 'normal') chk('css' + ps, c); }));
        return out;
      });
      r.forEach(x => hits.push(`${theme} ${h}  ${x}`));
    }
    await ctx.close();
  }
  await b.close(); srv.close && srv.close();
  if (hits.length) { console.log('FAIL: zichtbare · → ↔ in de UI'); hits.slice(0, 25).forEach(h => console.log('    ' + h)); process.exit(1); }
  console.log('  ✓ geen · → ↔ in 42 schermen (licht en donker)');
})().catch(e => { console.log('FAIL: ' + e.message); process.exit(1); });
