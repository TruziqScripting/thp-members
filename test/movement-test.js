/* THP Movement: hub (#/movement, alias #/pijler/movement), events (aankomend, geweest, detail), community, challenges, Home-tegel, Voortgang per pijler,
   echte opslag met pijler Movement voor habit, to do, note en feed (nep-Supabase met live CHECK-constraints en RLS). SW geblokkeerd, geen netwerk.
   NODE_PATH=/workspace/thp/node_modules node test/movement-test.js [repo-map] */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { start } = require('/workspace/thp/serve.js');
const APP = path.resolve(process.argv[2] || path.join(__dirname, '..')), PORT = +(process.env.PORT || 8965);
const KB = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/kb-kader.json'), 'utf8')).docs;
const FAKE = fs.readFileSync(path.join(__dirname, 'fake-supabase.js'), 'utf8') + '\n' + fs.readFileSync(path.join(__dirname, 'fake-community.js'), 'utf8');
let n = 0; const fail = []; const ok = (c, m) => { n++; if (!c) fail.push(m); };
(async () => {
  const srv = start(APP, PORT, '/'), b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }), errs = [], net = [];
  const mk = async role => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', timezoneId: 'Europe/Amsterdam' });
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => { net.push(r.request().url()); r.abort(); });
    await ctx.route(/vendor\/supabase-[\d.]+\.js/, r => r.fulfill({ contentType: 'text/javascript', body: FAKE }));
    await ctx.addInitScript(([kb, role]) => { window.FAKE_KB = kb; window.FAKE_ROLE = role; window.FAKE_RPC = true; }, [KB, role]);
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => { errs.push('native dialog'); d.dismiss(); });
    await p.goto(`http://127.0.0.1:${PORT}/index.html#/home`); await p.waitForSelector('.thp-tile[data-id=academy]'); return p;
  };
  try {
    const p = await mk('lid');
    const go = async (h, sel) => { await p.evaluate(x => { location.hash = x; }, h); if (sel) await p.waitForSelector(sel); await p.waitForTimeout(450); };
    const T = () => p.evaluate(() => ({ h: location.hash, h1: ((document.querySelector('#app h1') || {}).textContent || '').trim(), txt: document.querySelector('#app').innerText }));
    const tile = () => p.$eval('.thp-tile[data-id=movement]', t => ({ href: t.getAttribute('href'), line: t.querySelector('[data-line]').textContent.trim() }));
    /* leeg: echte lege toestanden, geen fout */
    await p.waitForTimeout(500);
    let t = await tile(); ok(t.href === '#/movement', 'Home-tegel Movement opent #/movement: ' + t.href); ok(t.line === 'Events en community', 'Home-tegel zonder events: ' + t.line);
    for (const h of ['#/movement', '#/pijler/movement']) {
      await go(h, '#ph .empty'); const r = await T();
      ok(r.h1 === 'Movement' && /social and experiential side/.test(r.txt), `${h}: hub met intro uit kb_docs`);
      ok(await p.$$eval('#app .ls-hub a.li:not([hidden])', a => a.map(x => x.getAttribute('href')).join(' ')) === '#/movement/events #/movement/community #/academy/challenges', `${h}: Events, Community, Challenges`);
      ok(/Nog geen habits/.test(r.txt) && /Niets te doen/.test(r.txt) && !/Niet gevonden|Er ging iets mis/.test(r.txt), `${h}: lege habits en to do`);
    }
    await go('#/movement/events', '#ev .empty'); ok(/Nog geen events/.test((await T()).txt), 'events leeg: Nog geen events');
    await go('#/movement/community', '#pf .empty'); ok(/Nog geen berichten/.test((await T()).txt), 'community leeg: Nog geen berichten');
    await go('#/academy/challenges'); ok(/Challenges/.test((await T()).txt), 'Challenges opent');
    /* gevuld: events (published), niet-Movement, concept; community; cursus */
    await p.evaluate(() => { const D = FAKE_DB, d = n => new Date(Date.now() + n * 864e5).toISOString();
      D.events.push({ id: 'e1', title: 'Cold plunge sessie', starts_at: d(6), location: 'Scheveningen', details: { pillar: 'Movement', text: 'Samen de kou in.\nNeem een handdoek mee.', url: 'https://example.com/aanmelden' }, published: true },
        { id: 'e2', title: 'Ochtendrun', starts_at: d(13), ends_at: new Date(Date.now() + 13 * 864e5 + 2 * 36e5).toISOString(), location: 'Vondelpark', pillar: 'Movement', details: null, published: true },
        { id: 'e7', title: 'Verplaatst naar Academy', starts_at: d(8), location: 'Utrecht', pillar: 'Academy', details: { pillar: 'Movement' }, published: true },
        { id: 'e3', title: 'Breathwork avond', starts_at: d(-9), location: 'Amsterdam', details: { pillar: 'Movement' }, published: true },
        { id: 'e4', title: 'Academy meetup', starts_at: d(3), location: 'Online', details: { pillar: 'Academy' }, published: true },
        { id: 'e5', title: 'Zonder pijler', starts_at: d(4), location: null, details: null, published: true },
        { id: 'e6', title: 'Concept event', starts_at: d(5), location: 'Geheim', details: { pillar: 'Movement' }, published: false });
      FAKE_COMM.feed_posts.push({ id: 'pm1', member_id: 'u-lead', body: 'Zondag run\n\nWe lopen 8 km rustig.', pillar: 'Movement', image_url: null, hidden: false, created_at: d(-1), announcement: false, pinned: false });
      D.courses = [{ id: 'c1', slug: 'x', title: 'Movement basis', pillar: 'Movement', published: true }]; });
    await go('#/home'); await p.waitForTimeout(600); t = await tile(); ok(/Cold plunge sessie/.test(t.line), 'Home-tegel toont het volgende Movement-event: ' + t.line);
    await go('#/movement', '.c-today'); let r = await T();
    ok(/Cold plunge sessie/.test(await p.$eval('#mn', e => e.innerText)), 'hub: kaart met volgend event');
    ok(await p.$$eval('#app .ls-hub a.li:not([hidden])', a => a.length) === 4, 'hub: Cursussen verschijnt zodra er een Movement-cursus is');
    ok(/Volgende: /.test(await p.$eval('[data-id=events]', e => e.innerText)) && (await p.$eval('[data-id=events] [data-n]', e => e.textContent)) === '2' && (await p.$eval('[data-id=community] [data-n]', e => e.textContent)) === '1', 'hub: tellers Events 2 (alleen Movement, gepubliceerd) en Community 1');
    await go('#/movement/events', '#ev .list'); r = await T();
    ok(/Aankomend/.test(r.txt) && /Geweest/.test(r.txt) && /Cold plunge sessie[\s\S]*Ochtendrun[\s\S]*Geweest[\s\S]*Breathwork avond/.test(r.txt), 'events: aankomend op datum, daarna geweest');
    ok(!/Academy meetup|Zonder pijler|Concept event|Geheim|Verplaatst naar Academy/.test(r.txt), 'events: geen andere pijler (kolom pillar gaat voor details.pillar), geen concept (RLS)');
    ok(/Ochtendrun\s*\n?\s*\d\d:\d\d tot \d\d:\d\d/.test(r.txt), 'events: kolom pillar telt mee en eindtijd staat erbij');
    await p.click('#ev a.li[href$="/e1"]'); await p.waitForSelector('.prose'); r = await T();
    ok(r.h === '#/movement/events/e1' && r.h1 === 'Cold plunge sessie' && /Scheveningen/.test(r.txt) && /handdoek/.test(r.txt), 'event-detail met plek en tekst');
    ok(await p.$eval('a.btn-primary', a => a.getAttribute('href') === 'https://example.com/aanmelden' && a.target === '_blank' && /noopener/.test(a.rel)), 'event-link alleen https, nieuw tabblad');
    ok(await p.$eval('.app-back', a => a.getAttribute('href')) === '#/movement/events', 'event-detail: terug naar Movement events');
    await go('#/movement/events/e6'); ok(/Niet gevonden/.test((await T()).txt), 'concept-event is voor leden niet te openen');
    await go('#/events', '#el .list'); ok(/Academy meetup/.test((await T()).txt), 'algemene Events toont alle gepubliceerde events');
    await go('#/movement/community', '.fd-row'); r = await T(); ok(/Zondag run/.test(r.txt) && !/Welkom bij THP|Nieuwe kaarten/.test(r.txt), 'community: alleen Movement-berichten');
    /* echte opslag met pijler Movement */
    await go('#/a/habits', '[data-f=habit]'); await p.fill('[data-f=habit] input[name=title]', 'Dagelijks bewegen'); await p.click('[data-f=habit] button'); await p.waitForTimeout(500);
    await p.click('.tl-hab [data-a=hedit]'); await p.waitForSelector('.tl-sheet.open'); await p.selectOption('.tl-sheet select[name=pillar]', 'Movement'); await p.click('.tl-sheet .btn-primary'); await p.waitForTimeout(500);
    ok(await p.evaluate(() => (FAKE_DB.habits.find(h => h.title === 'Dagelijks bewegen') || {}).pillar) === 'Movement', 'habit opslaan met pijler Movement');
    await go('#/a/todo', '[data-f=todo]'); await p.fill('[data-f=todo] input[name=title]', 'Sportschema maken'); await p.selectOption('[data-f=todo] select[name=pillar]', 'Movement'); await p.click('[data-f=todo] button.btn-primary'); await p.waitForTimeout(500);
    ok(await p.evaluate(() => (FAKE_DB.todos.find(x => x.title === 'Sportschema maken') || {}).pillar) === 'Movement', 'to do opslaan met pijler Movement');
    await go('#/a/notes/new', '[data-f=nt]'); await p.fill('[data-f=nt]', 'Run notities'); await p.selectOption('[data-f=npil]', 'Movement'); await p.fill('[data-f=nb]', '5 km in 28 min'); await p.waitForTimeout(1800);
    ok(await p.evaluate(() => (FAKE_DB.notes.find(x => x.title === 'Run notities') || {}).pillar) === 'Movement', 'note opslaan met pijler Movement');
    const fl = await p.evaluate(async () => (await FAKE_CLIENT.from('feed_posts').insert({ body: 'Lid post', pillar: 'Movement' }).select('id').single()).error);
    ok(fl && fl.code === '42501', 'lid kan geen feedbericht plaatsen (alleen leader of admin), ook niet met Movement');
    await go('#/movement', '#ph .list'); r = await T();
    ok(/Dagelijks bewegen/.test(r.txt) && /Sportschema maken/.test(r.txt), 'hub toont de Movement-habit en -to do');
    await go('#/voortgang', '#pgp .stat'); const ps = await p.$$eval('#pgp .stat', s => s.map(x => x.innerText.replace(/\s+/g, ' ').trim()).join('|'));
    ok(ps === '0 Academy|0 Lifestyle|3 Movement', 'Voortgang: aantal per pijler (habits, open to do\'s, notes): ' + ps);
    /* admin: feedbericht met Movement */
    const a = await mk('admin');
    const fa = await a.evaluate(async () => { const r = await FAKE_CLIENT.from('feed_posts').insert({ body: 'Movement update\n\nNieuw event volgt.', pillar: 'Movement' }).select('id,pillar').single(); return { e: r.error, p: r.data && r.data.pillar }; });
    ok(!fa.e && fa.p === 'Movement', 'admin: feedbericht met pijler Movement opslaan');
    await a.evaluate(() => { location.hash = '#/movement/community'; }); await a.waitForSelector('.fd-row'); ok(/Movement update/.test(await a.$eval('#app', e => e.innerText)), 'admin-bericht staat in de Movement-community');
  } finally { await b.close(); srv.close && srv.close(); }
  ok(!errs.length, 'geen JS-fouten: ' + errs.join(' | ')); ok(net.every(u => !/supabase\.co/.test(u)), 'niets naar live Supabase');
  if (fail.length) { console.log('FAIL: ' + fail.join('; ')); process.exit(1); }
  console.log(`  ✓ movement ${n}/${n}`);
})().catch(e => { console.log('FAIL: ' + e.message); process.exit(1); });
