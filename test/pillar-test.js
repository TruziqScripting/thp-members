/* Pijlers in THP Tools (Habits, To do, Notes): Apparel is mode/merch, geen ontwikkelpijler. Nieuwe items bieden alleen Academy, Lifestyle, Movement;
   een bestaand item met pijler Apparel houdt die waarde (staat als huidige optie, opslaan wist hem niet) en Apparel verschijnt niet als filter.
   Echte app + nep-Supabase, service worker geblokkeerd, geen netwerk. NODE_PATH=/workspace/thp/node_modules node test/pillar-test.js [repo-map] */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { start } = require('/workspace/thp/serve.js');
const APP = path.resolve(process.argv[2] || path.join(__dirname, '..')), PORT = +(process.env.PORT || 8967);
let n = 0; const ok = (c, m) => { n++; if (!c) throw new Error('FAIL: ' + m); console.log('  ✓ ' + m); };
const NEW = 'Academy|Lifestyle|Movement';
(async () => {
  const srv = start(APP, PORT, '/'), b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }), errs = [], net = [];
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', timezoneId: 'Europe/Amsterdam' });
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => { net.push(r.request().url()); r.abort(); });
  await ctx.route(/vendor\/supabase-[\d.]+\.js/, r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(__dirname, 'fake-supabase.js'), 'utf8') }));
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => { errs.push('native dialog'); d.dismiss(); });
  const go = async (h, sel) => { await p.evaluate(x => { location.hash = x; }, h); if (sel) await p.waitForSelector(sel); await p.waitForTimeout(300); };
  const opts = sel => p.$$eval(sel + ' option', o => o.map(x => x.value).filter(Boolean).join('|'));
  const row = (t, title) => p.evaluate(([t, title]) => FAKE_DB[t].find(r => r.title === title), [t, title]);
  const chips = () => p.$$eval('#app .chip, #app .tl-seg button', c => c.map(x => x.textContent.trim()));
  try {
    await p.goto(`http://127.0.0.1:${PORT}/index.html#/home`); await p.waitForSelector('.thp-tile[data-id=academy]');
    await p.evaluate(async () => { const s = FAKE_CLIENT;
      await s.from('habits').insert([{ title: 'Nieuw', sort: 1 }, { title: 'Oud merch', pillar: 'Apparel', sort: 2 }]);
      await s.from('todos').insert([{ title: 'Taak', pillar: 'Lifestyle', sort: 1 }, { title: 'Oude drop', pillar: 'Apparel', sort: 2 }]);
      await s.from('notes').insert([{ title: 'Gewoon', body: 'x', pillar: 'Movement' }, { title: 'Collectie', body: 'y', pillar: 'Apparel' }]); });
    /* Habits */
    await go('#/a/habits', '.tl-hab');
    const hid = t => p.evaluate(t => FAKE_DB.habits.find(h => h.title === t).id, t);
    await p.click(`.tl-hab[data-id="${await hid('Nieuw')}"] [data-a=hedit]`); await p.waitForSelector('.tl-sheet.open');
    ok(await opts('.tl-sheet select[name=pillar]') === NEW, 'habit zonder pijler: keuze alleen Academy, Lifestyle, Movement');
    await p.click('.tl-sheet [data-x]'); await p.waitForTimeout(300);
    await p.click(`.tl-hab[data-id="${await hid('Oud merch')}"] [data-a=hedit]`); await p.waitForSelector('.tl-sheet.open');
    ok(await opts('.tl-sheet select[name=pillar]') === NEW + '|Apparel' && await p.$eval('.tl-sheet select[name=pillar]', s => s.value) === 'Apparel', 'bestaande Apparel-habit: huidige waarde blijft zichtbaar en gekozen');
    await p.fill('.tl-sheet input[name=title]', 'Oud merch 2'); await p.click('.tl-sheet .btn-primary'); await p.waitForTimeout(400);
    ok((await row('habits', 'Oud merch 2') || {}).pillar === 'Apparel', 'opslaan wist de bestaande pijler Apparel niet');
    /* To do */
    await go('#/a/todo', '[data-f=todo]');
    ok(await opts('[data-f=todo] select[name=pillar]') === NEW, 'nieuwe taak: pijlerkeuze zonder Apparel');
    ok(!(await chips()).some(c => /Apparel/.test(c)), 'To do: geen filter Apparel (ook niet met een oude Apparel-taak)');
    const tid = await p.evaluate(() => FAKE_DB.todos.find(t => t.title === 'Oude drop').id);
    await p.click(`[data-id="${tid}"] [data-a=tedit]`); await p.waitForSelector('.tl-sheet.open');
    ok(await opts('.tl-sheet select[name=pillar]') === NEW + '|Apparel' && await p.$eval('.tl-sheet select[name=pillar]', s => s.value) === 'Apparel', 'bestaande Apparel-taak: huidige waarde blijft');
    await p.click('.tl-sheet .btn-primary'); await p.waitForTimeout(400);
    ok((await row('todos', 'Oude drop')).pillar === 'Apparel', 'taak opslaan houdt Apparel');
    /* Notes */
    await go('#/a/notes', '[data-f=nq]');
    ok(!(await chips()).some(c => /Apparel/.test(c)), 'Notes: geen filter Apparel');
    await go('#/a/notes/new', '[data-f=npil]');
    ok(await opts('[data-f=npil]') === NEW, 'nieuwe note: pijlerkeuze zonder Apparel');
    const nid = await p.evaluate(() => FAKE_DB.notes.find(x => x.title === 'Collectie').id);
    await go('#/a/notes/' + nid, '[data-f=npil]');
    ok(await opts('[data-f=npil]') === NEW + '|Apparel' && await p.$eval('[data-f=npil]', s => s.value) === 'Apparel', 'bestaande Apparel-note: huidige waarde blijft');
    ok(!errs.length, 'geen JS-fouten ' + errs.join(' | '));
    ok(net.every(u => !/supabase\.co/.test(u)), 'niets naar live Supabase');
    console.log(`PILLAR OK ${n}/${n}`);
    /* courses onder Academy (courses.pillar = 'Academy' sinds 12-12) */
    await p.evaluate(() => { FAKE_DB.courses = ['intro-protocol', 'the-pulse-within', 'thp-experience'].map((slug, i) => ({ id: 'c' + i, slug, title: slug, pillar: 'Academy', published: true, sort: i + 1 })).concat([{ id: 'm1', slug: 'mv', title: 'Mv', pillar: 'Movement', published: true, sort: 9 }]); });
    await go('#/pijler/academy', '#app h1'); await p.waitForTimeout(500);
    ok(await p.$eval('#pco', e => !e.hidden) && await p.textContent('#pcn') === '3' && await p.$eval('#pco a', a => a.getAttribute('href')) === '#/academy/courses', 'pijler Academy: rij Cursussen met de 3 courses');
    await go('#/pijler/lifestyle', '#app h1'); await p.waitForTimeout(500);
    ok(await p.$eval('#pco', e => e.hidden), 'pijler Lifestyle: geen courses meer');
  } catch (e) { console.error(e.message); process.exitCode = 1; } finally { await b.close(); srv.close(); }
})();
