/* The Pulse Within in 5 weken: de app met de toestand NA de draft-SQL van THP Tools (lokaal toegepast in PGlite, zie test/fixtures/courses-5weeks-sim.json).
   Lid en admin: geen Archief-lessen, juiste tellers en voortgang, elke toolregel in elke vernieuwde les wordt een werkende link, geen 8 weken meer.
   NODE_PATH=/workspace/thp/node_modules node test/courses5-test.js [repo-map] */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { start } = require('/workspace/thp/serve.js');
const APP = path.resolve(process.argv[2] || path.join(__dirname, '..')), PORT = +(process.env.PORT || 8966);
const FX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/courses-5weeks-sim.json'), 'utf8'));
const TOOLRE = /^\s*[-*]\s+[^:#\n]+:\s*#\/[a-z]/i, ROUTES = new Set(['#/academy/map', '#/academy/challenges', '#/academy/timeline', '#/academy/triggers', '#/academy/shock', '#/academy/story', '#/academy/daily', '#/a/habits', '#/a/todo', '#/a/notes']);
let n = 0, fail = []; const ok = (c, m) => { n++; if (!c) fail.push(m); };
(async () => {
  const srv = start(APP, PORT, '/'), b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }), errs = [];
  const page = async (role, as) => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
    await ctx.route(/vendor\/supabase-[\d.]+\.js/, r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(__dirname, 'fake-supabase.js'), 'utf8') }));
    await ctx.addInitScript(([fx, role, as]) => { window.FAKE_COURSE_DB = fx; window.FAKE_AS = as; if (role) window.FAKE_ROLE = role; }, [FX, role, as]);
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(`http://127.0.0.1:${PORT}/index.html#/home`); await p.waitForSelector('#app h1, #app .thp-grid', { timeout: 15000 });
    return { p, ctx, go: async h => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(650); } };
  };
  const C = Object.fromEntries(FX.courses.map(c => [c.slug, c])), pw = C['the-pulse-within'];
  const live = FX.course_lessons.filter(l => l.published), arch = FX.course_lessons.filter(l => !l.published);
  ok(arch.length === 3 && arch.every(l => /^Archief/.test(l.module)), 'fixture: 3 Archief-lessen uit de draft-SQL');
  try {
    // lid m1: deed oude week 1, 3, 5 en 7 (3, 5 en 7 zijn nu Archief)
    let { p, ctx, go } = await page(null, 'm1');
    await go('#/academy/courses');
    const rows = await p.$$eval('#app .li.crs', a => a.map(x => x.textContent));
    ok(rows.length === 2 && /Intro Protocol.*0 van 3 lessen/.test(rows[0]) && /The Pulse Within.*1 van 5 lessen/.test(rows[1]), 'lid: Intro 0 van 3, The Pulse Within 1 van 5 (' + rows.join(' | ') + ')');
    await go('#/academy/courses/the-pulse-within');
    ok(await p.$$eval('.mod-h .sec', a => a.map(x => x.textContent).join('|')) === 'Week 1|Week 2|Week 3|Week 4|Week 5', 'lid: vijf weken');
    ok(!/Archief|8 weken|acht weken/i.test(await p.textContent('#app')) && /5 weken/.test(await p.textContent('#app .lead')), 'lid: geen Archief, omschrijving 5 weken');
    ok(/1 van 5/.test(await p.textContent('.course-prog')) && /20%/.test(await p.textContent('.course-prog')), 'lid: voortgang 1 van 5 (20%)');
    for (const l of arch) { await go('#/academy/courses/the-pulse-within/' + l.id); ok(/Niet gevonden/.test(await p.textContent('#app')), 'lid: Archief-les ' + l.module + ' niet te openen'); }
    await go('#/voortgang');
    ok(await p.evaluate(() => [...document.querySelectorAll('.stat')].some(x => /Lessen klaar/.test(x.textContent) && x.querySelector('b').textContent === '1/8')), 'lid: Voortgang 1/8 lessen (oude week 3, 5, 7 tellen niet)');
    await go('#/academy'); await p.waitForFunction(() => /lessen klaar/.test((document.querySelector('[data-l=c]') || {}).textContent || ''));
    ok(/, 1 lessen klaar$/.test(await p.textContent('[data-l=c]')), 'lid: Academy 1 lessen klaar');
    await ctx.close();
    // admin m2 (alle 8 oude weken gedaan): ziet ook THP Experience (concept), geen Archief-lessen; elke les gecontroleerd
    ({ p, ctx, go } = await page('admin', 'm2'));
    await go('#/academy/courses');
    const ar = await p.$$eval('#app .li.crs', a => a.map(x => x.textContent));
    ok(ar.length === 3 && /Afgerond/.test(ar[1]) && /0 van 6 lessen/.test(ar[2]), 'admin: The Pulse Within afgerond (5 van 5), Experience 6 lessen (' + ar.join(' | ') + ')');
    await go('#/academy/courses/the-pulse-within');
    ok(!/Archief/.test(await p.textContent('#app')) && (await p.$$('#app .li.les')).length === 5, 'admin: Archief-lessen ook voor admin niet in de course');
    let links = 0, lines = 0;
    for (const l of live) {
      const c = FX.courses.find(x => x.id === l.course_id), want = String(l.body).split('\n').filter(x => TOOLRE.test(x));
      await go(`#/academy/courses/${c.slug}/${l.id}`);
      const R = await p.evaluate(() => ({ a: [...document.querySelectorAll('.lesson a.li.ws')].map(a => a.getAttribute('href')), raw: /#\//.test(document.querySelector('.lesson').innerText), pos: document.querySelector('.rd-meta').textContent }));
      lines += want.length; links += R.a.length;
      ok(R.a.length === want.length && R.a.every(h => ROUTES.has(h)) && !R.raw, `${c.title} ${l.module}: ${R.a.length}/${want.length} toolregels als link, geen ruwe #/-tekst`);
      ok(!/8 weken|acht weken/i.test(await p.textContent('.lesson')), `${c.title} ${l.module}: geen 8 weken`);
    }
    ok(lines >= 38 && links === lines, `alle ${lines} toolregels in ${live.length} lessen zijn links`);
    await go(`#/academy/courses/the-pulse-within/${live.find(l => l.course_id === pw.id && l.module === 'Week 5').id}`);
    ok(/Week 5/.test(await p.textContent('.rd-meta')) && /5\/5/.test(await p.textContent('.rd-meta')), 'lezer: Week 5 is 5/5');
    await go('#/voortgang');
    ok(await p.evaluate(() => [...document.querySelectorAll('.stat')].some(x => /Lessen klaar/.test(x.textContent) && x.querySelector('b').textContent === '5/14')), 'admin: Voortgang 5/14 (8 oude rijen, 5 tellen)');
    await ctx.close();
  } finally { await b.close(); srv.close && srv.close(); }
  if (errs.length) fail.push('console: ' + errs.join('; '));
  if (fail.length) { console.log('FAIL: ' + fail.join('; ')); process.exit(1); }
  console.log(`  ✓ courses 5 weken (draft-SQL gesimuleerd) ${n}/${n}`);
})().catch(e => { console.log('FAIL: ' + e.message); process.exit(1); });
