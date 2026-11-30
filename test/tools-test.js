/* Test van THP Tools (Habit tracker, To do, Notes) in de echte THP Members-app met een nep-Supabase-client.
   NODE_PATH=/workspace/thp/node_modules node test/tools-test.js [repo-map]   (geen netwerk, geen DB) */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { start } = require('/workspace/thp/serve.js');
const APP = path.resolve(process.argv[2] || path.join(__dirname, '..')), PORT = +(process.env.PORT || 8961);
let n = 0; const ok = (c, m) => { n++; if (!c) throw new Error('FAIL: ' + m); console.log('  ✓ ' + m); };
(async () => {
  const srv = start(APP, PORT, '/'), b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', timezoneId: 'Europe/Amsterdam' });
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  await ctx.route(/vendor\/supabase-[\d.]+\.js/, r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(__dirname, 'fake-supabase.js'), 'utf8') }));
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/nep-fout|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  p.on('dialog', d => { errs.push('native dialog: ' + d.message()); d.accept(); });   // native dialogen zijn verboden (ui.js)
  await p.addInitScript(() => new MutationObserver(() => { const b = document.querySelector('dialog.thp-dialog[open] [data-dlg=ok]'); if (b && !b._auto) { b._auto = 1; setTimeout(() => b.click(), 30); } }).observe(document, { childList: true, subtree: true }));
  const go = async h => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(300); };
  const db = t => p.evaluate(t => FAKE_DB[t].filter(r => r.member_id === 'u-omar'), t);
  const txt = s => p.textContent(s);
  const today = await p.evaluate(() => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam' }).format(new Date())).catch(() => null);
  try {
    await p.goto(`http://127.0.0.1:${PORT}/index.html#/home`);
    await p.waitForSelector('.thp-tile[data-id=academy]');
    await p.waitForFunction(() => /9 tools/.test(document.querySelector('[data-id=academy] [data-line]').textContent));
    ok(await p.evaluate(() => !document.querySelector('script[src*="thpm-tools.js"],script[src*="progress.js"]')), 'Tools-code niet geladen op Home (lazy)');
    await p.click('.thp-tile[data-id=academy]'); await p.waitForSelector('.acm [data-x=notes]');
    ok(await p.locator('.acm .hub-tile, .acm .thp-tile').count() === 10 && /Courses[\s\S]*THP Tools[\s\S]*Pulse Mapping[\s\S]*Daily Reflection[\s\S]*Habit tracker[\s\S]*To do[\s\S]*Notes/.test(await txt('.acm')), 'Academy = Courses + THP Tools (6 Academy-tools + Habit tracker, To do, Notes)');
    await p.waitForFunction(() => /vandaag/.test(document.querySelector('[data-x=habits] [data-line]').textContent));
    ok((await txt('[data-x=habits]')).includes('0/0 vandaag') && (await txt('[data-x=todo]')).includes('0 open'), 'tool-regels in de Academy-hub (progress.js lazy)');
    await go('#/academy/courses'); ok((await txt('#app')).includes('Courses') && await p.locator('.app-back[href="#/academy"]').count() === 1, '#/academy/courses: Courses (members-app) met terug naar Academy');
    const T = await p.evaluate(() => THPM.toolsDate.today());

    for (const [a, b] of [['#/a/habits', '#/academy/habits'], ['#/a/todo', '#/academy/todo'], ['#/a/notes', '#/academy/notes'], ['#/a/tools', '#/academy']]) { await go(a); await p.waitForTimeout(200); ok(await p.evaluate(() => location.hash) === b, `v6-slot ${a} → ${b}`); }
    /* ── Habit tracker ── */
    await go('#/academy/habits'); await p.waitForSelector('[data-f=habit]');
    for (const t of ['Water drinken', 'Lopen', 'Tijdelijk']) { await p.fill('[data-f=habit] input', t); await p.press('[data-f=habit] input', 'Enter'); await p.waitForTimeout(150); }
    ok((await db('habits')).length === 3 && await p.locator('.tl-hab').count() === 3, 'gewoontes toevoegen (3 rijen, member_id = eigen uid)');
    const hid = async t => p.evaluate(t => FAKE_DB.habits.find(h => h.title === t).id, t);
    const W = await hid('Water drinken'), L = await hid('Lopen');
    await p.click(`.tl-hab[data-id="${W}"] .tl-ck`); await p.waitForTimeout(150);
    ok((await db('habit_logs')).some(l => l.habit_id === W && l.done_on === T), 'vandaag afvinken → habit_logs.done_on = vandaag (Amsterdam)');
    ok((await txt('.stats')).includes('1/3'), 'stat Vandaag 1/3');
    const dIdx = await p.evaluate(t => (new Date(t + 'T12:00:00Z').getUTCDay() + 6) % 7, T);
    ok(await p.locator(`.tl-hab[data-id="${W}"] .tl-d:disabled`).count() === 6 - dIdx, 'toekomstige dagen in de week niet aanklikbaar');
    const Y = await p.evaluate(t => THPM.toolsDate.add(t, -1), T);
    if (dIdx === 0) { await p.click('[data-a=wk][data-v="-1"]'); await p.click(`.tl-hab[data-id="${W}"] .tl-d >> nth=6`); await p.click('[data-a=wk][data-v="1"]'); }
    else await p.click(`.tl-hab[data-id="${W}"] .tl-d >> nth=${dIdx - 1}`);
    await p.waitForTimeout(150);
    ok((await db('habit_logs')).filter(l => l.habit_id === W).map(l => l.done_on).sort().join() === [Y, T].join(), 'eerdere dag afvinken via weekoverzicht' + (dIdx === 0 ? ' (vorige week)' : ''));
    ok((await txt(`.tl-hab[data-id="${W}"] small`)).trim().startsWith('2'), 'reeks = 2 dagen');
    await p.click(`.tl-hab[data-id="${W}"] .tl-ck`); await p.waitForTimeout(150);
    ok(!(await db('habit_logs')).some(l => l.habit_id === W && l.done_on === T) && (await txt(`.tl-hab[data-id="${W}"] small`)).trim().startsWith('1'), 'vinkje vandaag uit → reeks telt door vanaf gisteren (1)');
    await p.click(`.tl-hab[data-id="${W}"] .tl-ck`); await p.waitForTimeout(150);
    await p.evaluate(() => { window.FAKE_FAIL = (t, op) => t === 'habit_logs'; });
    await p.click(`.tl-hab[data-id="${L}"] .tl-ck`); await p.waitForTimeout(200);
    ok(!(await p.locator(`.tl-hab[data-id="${L}"] .tl-ck.on`).count()) && (await txt('#toast')).includes('Opslaan mislukt'), 'fout bij opslaan → vinkje teruggedraaid + melding');
    await p.evaluate(() => { window.FAKE_FAIL = null; });
    await p.click(`.tl-hab[data-id="${L}"] [data-a=hedit]`); await p.waitForSelector('.tl-sheet.open');
    await p.selectOption('.tl-sheet [name=pillar]', 'Movement'); await p.selectOption('.tl-sheet [name=target_per_week]', '3'); await p.fill('.tl-sheet [name=title]', 'Hardlopen');
    await p.click('.tl-sheet .btn-primary'); await p.waitForTimeout(300);
    let h = (await db('habits')).find(x => x.id === L);
    ok(h.title === 'Hardlopen' && h.pillar === 'Movement' && h.target_per_week === 3 && (await txt(`.tl-hab[data-id="${L}"]`)).includes('Movement') && (await txt(`.tl-hab[data-id="${L}"]`)).includes('0/3'), 'gewoonte wijzigen: naam, pijler, doel per week');
    const X = await hid('Tijdelijk');
    await p.click(`.tl-hab[data-id="${X}"] [data-a=hedit]`); await p.waitForSelector('.tl-sheet.open'); await p.check('.tl-sheet [name=archived]'); await p.click('.tl-sheet .btn-primary'); await p.waitForTimeout(300);
    ok((await db('habits')).find(x => x.id === X).archived === true && await p.locator('.tl-hab').count() === 2 && (await txt('.tl')).includes('Gearchiveerd'), 'archiveren → onder Gearchiveerd');
    await p.click(`.list [data-id="${X}"]`); await p.waitForSelector('.tl-sheet.open'); await p.click('.tl-sheet [data-del]'); await p.waitForTimeout(300);
    ok(!(await db('habits')).some(x => x.id === X), 'gewoonte verwijderen');
    await p.screenshot({ path: '/tmp/tools-habits.png', fullPage: true });

    /* ── To do ── */
    await go('#/academy/todo'); await p.waitForSelector('[data-f=todo]');
    const add = async (t, d, pl) => { await p.fill('[data-f=todo] [name=title]', t); await p.fill('[data-f=todo] [name=due_date]', d || ''); await p.selectOption('[data-f=todo] [name=pillar]', pl || ''); await p.click('[data-f=todo] .btn'); await p.waitForTimeout(150); };
    await add('Boodschappen', T, 'Lifestyle'); await add('Later doen'); await add('Oude taak', Y, 'Academy');
    let td = await db('todos');
    ok(td.length === 3 && td.find(x => x.title === 'Boodschappen').pillar === 'Lifestyle' && td.find(x => x.title === 'Boodschappen').due_date === T, 'taken toevoegen met deadline + pijler');
    ok((await txt('.tl .list .li >> nth=0')).includes('Oude taak') && await p.locator('.tl-todo.late').count() === 1 && (await txt('.tl-todo.late')).includes('Te laat'), 'sortering op deadline, te laat gemarkeerd');
    await p.click('[data-a=tf][data-v=today]');
    ok(await p.locator('.tl-todo').count() === 2, 'filter Vandaag (vandaag + te laat)');
    await p.click('[data-a=tf][data-v=open]'); await p.click('[data-a=tp][data-v=Lifestyle]');
    ok(await p.locator('.tl-todo').count() === 1, 'pijlerfilter');
    await p.click('[data-a=tp][data-v=""]');
    const B = td.find(x => x.title === 'Boodschappen').id;
    await p.click(`.tl-todo[data-id="${B}"] .tl-ck`); await p.waitForTimeout(150);
    let bt = (await db('todos')).find(x => x.id === B);
    ok(bt.done === true && !!bt.done_at && await p.locator('.tl-todo').count() === 2, 'afvinken → done = true + done_at gezet, weg uit Open');
    await p.click('[data-a=tf][data-v=done]'); await p.click(`.tl-todo[data-id="${B}"] .tl-ck`); await p.waitForTimeout(150);
    bt = (await db('todos')).find(x => x.id === B);
    ok(bt.done === false && bt.done_at === null, 'terugzetten → done = false, done_at = null');
    await p.click('[data-a=tf][data-v=open]');
    await p.click(`.tl-todo[data-id="${B}"] [data-a=tedit]`); await p.waitForSelector('.tl-sheet.open');
    await p.fill('.tl-sheet [name=title]', 'Boodschappen AH'); await p.fill('.tl-sheet [name=due_date]', ''); await p.click('.tl-sheet .btn-primary'); await p.waitForTimeout(300);
    bt = (await db('todos')).find(x => x.id === B);
    ok(bt.title === 'Boodschappen AH' && bt.due_date === null, 'taak wijzigen (titel, deadline wissen)');
    await p.click(`.tl-todo[data-id="${B}"] .tl-ck`); await p.waitForTimeout(150);
    await p.click('[data-a=tf][data-v=done]'); await p.click('[data-a=tclear]'); await p.waitForTimeout(250);
    ok(!(await db('todos')).some(x => x.done) && (await db('todos')).length === 2 && (await p.evaluate(() => FAKE_DB.todos.some(x => x.id === 't-other'))), 'voltooide wissen (alleen eigen rijen)');
    await p.click('[data-a=tf][data-v=open]');
    await p.screenshot({ path: '/tmp/tools-todo.png', fullPage: true });

    /* ── Notes ── */
    await go('#/academy/notes'); await p.waitForSelector('.tl-search');
    ok((await txt('.tl')).includes('Nog geen notes'), 'Notes leeg');
    await p.click('a[href="#/academy/notes/new"]'); await p.waitForSelector('.tl-nt');
    await p.waitForTimeout(200); ok((await db('notes')).length === 0, 'nieuwe note: nog geen rij zolang hij leeg is');
    await p.fill('.tl-nt', 'Ideeën'); await p.type('.tl-nb', 'Eerste regel\nmet #tag tekst'); await p.waitForTimeout(1000);
    let nt = await db('notes');
    ok(nt.length === 1 && nt[0].title === 'Ideeën' && nt[0].body.includes('Eerste regel') && (await txt('[data-st]')) === 'Opgeslagen', 'autosave: note aangemaakt');
    ok(await p.evaluate(id => location.hash === '#/academy/notes/' + id, nt[0].id), 'URL wordt #/academy/notes/<id> (zonder extra render)');
    await p.type('.tl-nb', ' extra'); await go('#/academy/notes'); await p.waitForTimeout(200);
    nt = await db('notes');
    ok(nt.length === 1 && nt[0].body.endsWith('extra'), 'wijziging opgeslagen bij weggaan (ook binnen de autosave-wachttijd)');
    ok((await txt('.tl .list')).includes('Ideeën'), 'note in de lijst');
    await p.click('a[href="#/academy/notes/new"]'); await p.waitForSelector('.tl-nt'); await p.fill('.tl-nb', 'Boodschappenlijst melk'); await p.waitForTimeout(900);
    await go('#/academy/notes'); await p.fill('.tl-search input', 'melk');
    ok(await p.locator('.tl .list .li').count() === 1 && (await txt('.tl .list')).includes('Boodschappenlijst melk'), 'zoeken in tekst (titel = eerste regel als titel leeg is)');
    await p.fill('.tl-search input', 'zzz'); ok((await txt('.tl')).includes('Niets gevonden'), 'zoeken zonder resultaat');
    await p.fill('.tl-search input', '');
    const N1 = nt[0].id; await go('#/academy/notes/' + N1); await p.click('[data-a=npin]'); await p.waitForTimeout(150);
    ok((await db('notes')).find(x => x.id === N1).pinned === true, 'note vastzetten');
    await go('#/academy/notes'); ok((await txt('.tl .list .li >> nth=0')).includes('Ideeën') && await p.locator('.tl .list .li >> nth=0 >> .tl-pin').count() === 1, 'vastgezette note bovenaan');
    const N2 = (await db('notes')).find(x => x.id !== N1).id;
    await go('#/academy/notes/' + N2); await p.fill('.tl-nb', ''); await p.fill('.tl-nt', ''); await go('#/academy/notes'); await p.waitForTimeout(250);
    ok(!(await db('notes')).some(x => x.id === N2), 'leeggemaakte note wordt opgeruimd');
    await go('#/academy/notes/' + N1); await p.click('[data-a=ndel]'); await p.waitForTimeout(300);
    ok(!(await db('notes')).length && await p.evaluate(() => location.hash) === '#/academy/notes', 'note verwijderen');
    await go('#/academy/notes/onbekend'); ok((await txt('.tl')).includes('Note niet gevonden'), 'onbekende note-id');
    await go('#/academy/notes/new'); await p.fill('.tl-nt', 'Bewaard'); await p.waitForTimeout(900); await p.screenshot({ path: '/tmp/tools-note.png', fullPage: true });

    /* ── isolatie, schema, voortgang ── */
    ok(!(await p.evaluate(() => document.body.innerText.includes('GEHEIM'))), 'rijen van een ander lid nooit zichtbaar');
    const cols = await p.evaluate(() => FAKE_LOG.filter(l => l.v).flatMap(l => [].concat(l.v).flatMap(Object.keys)));
    ok(cols.length && !cols.some(c => ['member_id', 'priority', 'tags', 'list_id'].includes(c)), 'schrijft alleen bestaande kolommen, nooit member_id (default auth.uid())');
    const pr = await p.evaluate(() => THPM.toolsProgress(FAKE_CLIENT));
    ok(pr.habits_total === 2 && pr.habits_done_today === 1 && pr.best_streak === 2 && pr.todos_open === 2 && pr.todos_overdue === 1 && pr.todos_done === 0 && pr.notes === 1 && pr.streaks[0].streak === 2 && pr.date === T, 'THPM.toolsProgress: ' + JSON.stringify({ ...pr, streaks: pr.streaks.map(s => s.streak) }));
    await go('#/academy'); await p.waitForFunction(() => /vandaag/.test(document.querySelector('[data-x=habits] [data-line]').textContent));
    ok((await txt('[data-x=habits]')).includes('1/2 vandaag') && (await txt('[data-x=todo]')).includes('2 open') && (await txt('[data-x=notes]')).includes('1 note'), 'Academy-hub-regels bijgewerkt uit toolsProgress');
    await p.screenshot({ path: '/tmp/tools-academy-hub.png', fullPage: true });
    ok(await p.locator('.tl .app-back').count() === 0, 'Academy-hub zelf niet door Tools-module getekend');
    await go('#/werkwijze'); ok(/THP Tools[\s\S]*Habit tracker[\s\S]*To do[\s\S]*Notes/.test(await txt('.acc')), 'Werkwijze-uitleg per tool');
    const hubCC = await p.evaluate(async () => { const d = document.createElement('div'); document.body.append(d); await THPM_ADDONS.find(a => a.id === 'thp-tools').mount(d, { sb: FAKE_CLIENT, user: { id: 'u-omar' }, esc: s => s, route: '', base: '#/cc/tools', home: '#/' }); const r = d.querySelectorAll('.hub-tile').length; d.remove(); return r; });
    ok(hubCC === 3, 'losse Tools-hub (3 tegels) voor andere hosts');
    const cc = await p.evaluate(async () => { const d = document.createElement('div'); document.body.append(d); await THPM_ADDONS.find(a => a.id === 'thp-tools').mount(d, { sb: FAKE_CLIENT, user: { id: 'u-omar' }, esc: s => s, route: 'notes', base: '#/cc/tools', home: '#/' }); const r = [...d.querySelectorAll('a')].map(a => a.getAttribute('href')); d.remove(); return r; });
    ok(cc.includes('#/cc/tools') && cc.includes('#/cc/tools/notes/new') && cc.some(h => /^#\/cc\/tools\/notes\/[\w-]+$/.test(h)), 'herbruikbaar in een andere host (ctx.base/home, bijv. Command Center)');
    await p.emulateMedia({ colorScheme: 'dark' }); await p.evaluate(() => { document.documentElement.dataset.theme = 'dark'; }); await go('#/academy/habits'); await p.waitForSelector('.tl-hab');
    await p.screenshot({ path: '/tmp/tools-habits-dark.png', fullPage: true });
    ok(!errs.length, 'geen JS-fouten' + (errs.length ? ': ' + errs.join(' | ') : ''));
    console.log(`\nTOOLS OK ${n}/${n}`);
  } catch (e) { console.error(e.message); process.exitCode = 1; await p.screenshot({ path: '/tmp/tools-fail.png', fullPage: true }).catch(() => {}); }
  await b.close(); srv.close();
})();
