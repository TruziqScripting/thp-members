/* Compacte THP Tools (leden v16): lijstrijen, tikvlakken, overflow en CRUD van alle 7 Academy-tools + Persoonlijk, in de echte app.
   Nep-Supabase (test/fake-supabase.js), service worker geblokkeerd, al het externe verkeer afgebroken: niets bereikt live Supabase.
   NODE_PATH=/workspace/thp/node_modules node test/compact-test.js [repo-map] */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { start } = require('/workspace/thp/serve.js');
const APP = path.resolve(process.argv[2] || path.join(__dirname, '..')), PORT = +(process.env.PORT || 8967);
let n = 0; const ok = (c, m) => { n++; if (!c) throw new Error('FAIL: ' + m); console.log('  ✓ ' + m); };
const net = [];
(async () => {
  const srv = start(APP, PORT, '/'), b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const open = async theme => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', timezoneId: 'Europe/Amsterdam', hasTouch: false });
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => { net.push(r.request().url()); r.abort(); });
    await ctx.route(/vendor\/supabase-[\d.]+\.js/, r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(__dirname, 'fake-supabase.js'), 'utf8') }));
    await ctx.addInitScript(t => { try { localStorage.setItem('thpm-theme', t); } catch (e) {} }, theme);
    const p = await ctx.newPage(), errs = [];
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/nep-fout|Failed to load resource|Academy sync|Tools/.test(m.text())) errs.push(m.text()); });
    p.on('dialog', d => { errs.push('native dialog: ' + d.type()); d.dismiss(); });
    await p.goto(`http://127.0.0.1:${PORT}/index.html#/home`); await p.waitForSelector('.thp-tile[data-id=academy]');
    return { ctx, p, errs };
  };
  const seed = p => p.evaluate(async () => {
    const s = FAKE_CLIENT, T = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam' }).format(new Date());
    const hs = (await s.from('habits').insert([{ title: 'Water drinken met een hele lange naam die niet past op een iPhone', sort: 1, pillar: 'Lifestyle' }, { title: 'Lezen', sort: 2 }]).select('id')).data;
    await s.from('habit_logs').insert({ habit_id: hs[0].id, done_on: T });
    await s.from('todos').insert([{ title: 'Een taak met een hele lange titel die zeker niet op één regel past', due_date: T, pillar: 'Movement', priority: 3, sort: 1 }, { title: 'Kort', sort: 2 }]);
    await s.from('todo_lists').insert({ title: 'Werk', sort: 1 });
    await s.from('notes').insert([{ title: 'Note', body: 'tekst', tags: ['a'], pinned: true }, { title: '', body: '' + 'x'.repeat(200) }]);
    const L = 'Een titel die veel te lang is voor één regel op de telefoon en dus netjes moet worden afgekapt';
    for (const [tool, id, data] of [['map', 'p1', { id: 'p1', title: L, date: T, nodes: [{ id: 'n1', type: 'gedachte', text: L, intensity: 3, x: 300, y: 200 }, { id: 'n2', type: 'patroon', text: 'Patroon', intensity: 4, x: 600, y: 400 }], links: [['n1', 'n2']] }],
      ['moment', 'm1', { id: 'm1', title: L, date: T, type: 'Shock', impact: -4, lesson: L }], ['moment', 'm2', { id: 'm2', title: 'Kort', date: '2025-01-02', type: 'Moment', impact: 5 }],
      ['trigger', 'r1', { id: 'r1', date: T, time: '09:00', situation: L, emotions: ['Onrust', 'Angst'], intensity: 10 }], ['shock', 'k1', { id: 'k1', title: L, date: T, status: 'Concept', steps: { zin: L } }],
      ['story', 's1', { id: 's1', title: L, date: T, status: 'Afgerond', steps: { les: L } }], ['daily', T, { i: 0, a: [L, '', ''], fav: true, ts: 1 }], ['challenge', 'c01', { st: { s: 'Bezig', started: T } }]])
      await s.from('member_academy_entries').upsert({ id: tool + ':' + id, member_id: 'u-omar', tool, entry_id: id, data, deleted: false });
  });
  const go = async (p, h, sel) => { await p.evaluate(x => { location.hash = x; }, h); if (sel) await p.waitForSelector(sel); await p.waitForTimeout(250); };
  // meting: lijstrijen even hoog (58px), geen overflow, tikvlakken ≥44px, achtergrond puur zwart/wit
  const measure = p => p.evaluate(() => {
    const vis = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && !e.closest('[hidden],dialog:not([open]),.tl-more'); };
    const lists = [...document.querySelectorAll('#app .ac-rows, #app .tl .list')].filter(vis).map(l => [...new Set([...l.children].filter(vis).map(r => Math.round(r.getBoundingClientRect().height)))]);
    const vw = document.documentElement.clientWidth, over = [...document.querySelectorAll('#app *')].filter(vis).filter(e => !e.closest('.chips.scroll,.ac-chiprow,.tabs,.pm-svg,.ac-mt,.tl-mt')).filter(e => Math.round(e.getBoundingClientRect().right) > vw + 0.5).map(e => e.className.baseVal ?? e.className);
    const textOver = [...document.querySelectorAll('#app .ac-rt b, #app .ac-rt small, #app .tl .list .li-tx b, #app .tl .list .li-tx small')].filter(vis).filter(e => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).textOverflow !== 'ellipsis').length;
    const small = [...document.querySelectorAll('#app :is(.acm,.tl) :is(a,button,select,input:not([type=checkbox]):not([type=range]):not([type=hidden]))')].filter(vis).filter(e => !e.closest('.pm-svg') && !e.matches('.tl-tagin,.tl-nt,.tl-ln'))
      .filter(e => { const r = e.getBoundingClientRect(); return r.height < 43.5 || (e.matches('a,button') && r.width < 43.5); }).map(e => (e.className || e.tagName) + ':' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height));
    return { lists, over, textOver, small, sw: document.scrollingElement.scrollWidth, vw, bg: getComputedStyle(document.body).backgroundColor };
  });
  try {
    for (const theme of ['light', 'dark']) {
      const { ctx, p, errs } = await open(theme); await seed(p);
      const PAGES = [['#/academy/tools', 'a[href="#/a/notes"]'], ['#/academy/map', '.ac-row'], ['#/academy/map/p1', '[data-ac=pm-node]'], ['#/academy/challenges', '.ac-ck2'], ['#/academy/timeline', '[data-ac=tl-edit]'],
        ['#/academy/triggers', '[data-ac=tr-edit]'], ['#/academy/shock', '.ac-row'], ['#/academy/story', '.ac-row'], ['#/academy/daily', '.dly-arch'], ['#/a/habits', '.tl-hab'], ['#/a/todo', '.tl-todo'], ['#/a/todo/lists', '.tl-lrow'], ['#/a/notes', '.tl .list .li']];
      for (const [h, sel] of PAGES) {
        await go(p, h, sel); const m = await measure(p);
        if (h !== '#/academy/tools') ok(m.lists.length && m.lists.every(l => l.length === 1 && l[0] >= 56 && l[0] <= 60), `${theme} ${h}: lijstrijen even hoog ${JSON.stringify(m.lists)}`);
        ok(m.sw <= m.vw && !m.over.length && !m.textOver, `${theme} ${h}: geen overflow op 390px${m.over.length ? ' ' + JSON.stringify(m.over.slice(0, 4)) : ''}`);
        ok(!m.small.length, `${theme} ${h}: tikvlakken ≥44px${m.small.length ? ' ' + JSON.stringify(m.small.slice(0, 6)) : ''}`);
        /* strakker (v19): terugknop op één plek (zelfde als Persoonlijk), geen scheidingstekens in beeld (Persoonlijk-kaarten komen van de host) */
        if (h !== '#/academy/tools' && h !== '#/a/todo/lists') ok(await p.evaluate(() => { const b = document.querySelector('#app .app-back'), t = document.querySelector('#app h1'); return !!b && !!t && Math.round(b.getBoundingClientRect().top) === 62 && Math.round(t.getBoundingClientRect().top) === 110; }), `${theme} ${h}: terugknop en titel op dezelfde plek (62/110)`);
        ok(await p.evaluate(() => { const c = document.querySelector('#app').cloneNode(true); c.querySelectorAll('a[href^="#/a/"],.thp-tile__sub[data-line]:not([data-app^=ac-])').forEach(e => e.remove()); return !/[·–—…→•]/.test(c.textContent); }), `${theme} ${h}: geen middots, streepjes, pijlen of beletseltekens in beeld`);
      }
      if (theme === 'light') {   // to do: de extra invoerrij (deadline, prioriteit, pijler) past op 390px
        await go(p, '#/a/todo', '.tl-todo'); await p.fill('.tl-add2 input[name=title]', 'Nieuwe test'); await p.waitForTimeout(150);
        ok(await p.evaluate(() => { const vw = document.documentElement.clientWidth; return [...document.querySelectorAll('.tl-more > *')].every(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.left >= 0 && r.right <= vw && r.height >= 43.5; }) && document.scrollingElement.scrollWidth <= vw; }), `${theme} to do: deadline, prioriteit en pijler passen op 390px en zijn >=44px`);
        await p.fill('.tl-add2 input[name=title]', '');
      }
      const bg = (await measure(p)).bg; ok(bg === (theme === 'dark' ? 'rgb(0, 0, 0)' : 'rgb(255, 255, 255)'), `${theme}: achtergrond puur ${theme === 'dark' ? 'zwart' : 'wit'} (${bg})`);
      ok(await p.evaluate(() => { const t = document.querySelector('#app').innerText; return !/[…→]|\bv\d+(\.\d+)?\b|V\d\.\d|Master Overview/.test(t); }), `${theme}: geen versienummers, pijlen of beletseltekens in beeld`);
      ok(!errs.length, `${theme}: geen fouten ${errs.join(' | ')}`);
      if (theme === 'dark') { await ctx.close(); break; }

      /* ── Werkblad-routes uit de lessen (#/academy/<tool>) openen het juiste toolscherm ── */
      for (const [h, name, sel] of [['#/academy/map', 'Pulse Mapping', '[data-ac=pm-new]'], ['#/academy/challenges', 'Challenges', '[data-ac=ch-new]'], ['#/academy/timeline', 'Moment Timeline', '[data-ac=tl-new]'],
        ['#/academy/triggers', 'Pulse Trigger Journal', '[data-ac=tr-new]'], ['#/academy/shock', 'Shock Breakdown Template', '[data-ac=sb-new]'], ['#/academy/story', 'Story Reflection Page', '[data-ac=st-new]'], ['#/academy/daily', 'Daily Reflection', '[data-dly]'], ['#/a/notes', 'Notes', '[data-f=nq]'], ['#/a/todo', 'To do', '[data-f=todo]'], ['#/a/habits', 'Habit tracker', '[data-f=habit]']]) {
        await go(p, '#/academy/tools', 'a[href="#/a/notes"]'); await go(p, h, sel);
        ok((await p.textContent('#app h1')).trim() === name && (h.startsWith('#/a/') || (await p.textContent('.acm .app-back')).includes('THP Tools')), `werkblad-route ${h} opent ${name}`);
      }
      /* ── CRUD van de 7 Academy-tools (licht) ── */
      const row = (tool, id) => p.evaluate(([t, i]) => FAKE_DB.member_academy_entries.find(r => r.member_id === 'u-omar' && r.tool === t && (!i || r.entry_id === i) && !r.deleted), [tool, id]);
      const rowsOf = tool => p.evaluate(t => FAKE_DB.member_academy_entries.filter(r => r.member_id === 'u-omar' && r.tool === t), tool);
      const sync = () => p.waitForTimeout(1100);   // adapter debounce 0,8 s
      const form = async (vals, submit = true) => { await p.waitForSelector('dialog.ac-dlg[open]'); for (const [k, v] of Object.entries(vals)) await p.fill(`#modalForm [name=${k}]`, v); if (submit) { await p.click('#modalForm button[type=submit]'); await p.waitForTimeout(200); } };
      const confirm = async (yes = true) => { const D = 'dialog.thp-dialog[open], .thp-dlg.open'; await p.waitForSelector(D); await p.click(yes ? 'dialog.thp-dialog [data-dlg=ok], .thp-dlg .ok' : 'dialog.thp-dialog [data-dlg=cancel], .thp-dlg .no'); await p.waitForTimeout(250); };
      const delVia = async (sel, yes = true) => { await p.click(sel); await p.click('#acDel'); await confirm(yes); if (!yes) { ok(await p.isVisible('dialog.ac-dlg[open]'), 'annuleren opent het formulier weer'); await p.click('#acCancel'); await p.waitForTimeout(150); } };
      // 01 Pulse Mapping
      await go(p, '#/academy/map', '[data-ac=pm-new]'); await p.click('[data-ac=pm-new]'); await form({ title: 'Relaties' }); await p.waitForSelector('[data-ac=pm-add]');
      await p.click('[data-ac=pm-add][data-t=gevoel]'); await form({ text: 'Onzeker' }); await sync();
      let mp = (await rowsOf('map')).find(r => r.data.title === 'Relaties' && !r.deleted);
      ok(mp && mp.data.nodes.length === 1 && mp.data.nodes[0].type === 'gevoel', 'Pulse Mapping: map + punt aanmaken (gesynct)');
      await p.click('.ac-row[data-ac=pm-node]'); await form({ text: 'Zeker' }); await sync();
      ok((await row('map', mp.entry_id)).data.nodes[0].text === 'Zeker', 'Pulse Mapping: punt bewerken via de lijstrij');
      await delVia('.ac-row[data-ac=pm-node]', false); ok(await p.locator('.ac-row[data-ac=pm-node]').count() === 1, 'Pulse Mapping: verwijderen annuleren laat het punt staan');
      await delVia('.ac-row[data-ac=pm-node]'); await sync(); ok((await row('map', mp.entry_id)).data.nodes.length === 0, 'Pulse Mapping: punt verwijderen na in-app bevestiging');
      await p.click('[data-ac=pm-edit]'); await p.click('#acDel'); await confirm(); await sync();
      ok(!(await row('map', mp.entry_id)) && (await rowsOf('map')).some(r => r.entry_id === mp.entry_id && r.deleted), 'Pulse Mapping: map verwijderen = deleted:true');
      // 02 Challenges
      await go(p, '#/academy/challenges', '.ac-ck2');
      const firstNew = await p.getAttribute('.ac-ck2.ck-nieuw >> nth=0', 'data-id'); await p.click(`.ac-ck2[data-id=${firstNew}]`); await sync();
      ok((await row('challenge', firstNew)).data.st.s === 'Bezig' && await p.locator(`.ac-ck2.ck-bezig[data-id=${firstNew}]`).count() === 1, 'Challenges: starten met de statusknop');
      await p.click(`.ac-ck2[data-id=${firstNew}]`); await form({ note: 'Gelukt' }); await sync();
      ok((await row('challenge', firstNew)).data.st.s === 'Voltooid' && (await row('challenge', firstNew)).data.st.note === 'Gelukt', 'Challenges: voltooien met reflectie');
      await p.click('[data-ac=ch-new]'); await form({ title: 'Eigen ding', text: 'Doe iets nieuws' }); await sync();
      let cu = (await rowsOf('challenge')).find(r => r.data.def && r.data.def.title === 'Eigen ding' && !r.deleted); ok(!!cu, 'Challenges: eigen challenge aanmaken');
      await p.click(`.ac-rm[data-id="${cu.entry_id}"]`); await form({ title: 'Eigen ding 2' }); await sync();
      ok((await row('challenge', cu.entry_id)).data.def.title === 'Eigen ding 2', 'Challenges: eigen challenge bewerken via de rij');
      await delVia(`.ac-rm[data-id="${cu.entry_id}"]`); await sync(); ok(!(await row('challenge', cu.entry_id)), 'Challenges: eigen challenge verwijderen (in-app bevestiging)');
      // 03 Moment Timeline (+ Reflecteer vanuit het formulier)
      await go(p, '#/academy/timeline', '[data-ac=tl-new]'); await p.click('[data-ac=tl-new]'); await form({ title: 'Nieuw moment', date: '2026-02-03' }); await sync();
      let mo = (await rowsOf('moment')).find(r => r.data.title === 'Nieuw moment'); ok(!!mo, 'Moment Timeline: moment aanmaken');
      await p.click(`.ac-row[data-id="${mo.entry_id}"]`); await form({ title: 'Moment B' }); await sync(); ok((await row('moment', mo.entry_id)).data.title === 'Moment B', 'Moment Timeline: bewerken via de rij');
      await p.click(`.ac-row[data-id="${mo.entry_id}"]`); await p.click('dialog.ac-dlg [data-ac=tl-story]'); await p.waitForSelector('[data-st=step]'); await sync();
      ok(!(await p.evaluate(() => !!document.querySelector('dialog.ac-dlg[open]'))) && (await rowsOf('story')).some(r => r.data.momentId === mo.entry_id), 'Moment Timeline: Reflecteer in het formulier maakt een gekoppelde Story Reflection');
      await go(p, '#/academy/timeline', '[data-ac=tl-new]'); await delVia(`.ac-row[data-id="${mo.entry_id}"]`); await sync(); ok(!(await row('moment', mo.entry_id)), 'Moment Timeline: verwijderen');
      // 04 Pulse Trigger Journal
      await go(p, '#/academy/triggers', '[data-ac=tr-new]'); await p.click('[data-ac=tr-new]'); await form({ situation: 'Drukte' }); await sync();
      let tr = (await rowsOf('trigger')).find(r => r.data.situation === 'Drukte'); ok(!!tr && (await p.textContent('.ac-kpis')).includes('2'), 'Trigger Journal: vastleggen + kerncijfers');
      await p.fill('#acTrQ', 'drukte'); await p.waitForTimeout(150); ok(await p.locator('#acTrList .ac-row').count() === 1, 'Trigger Journal: zoeken filtert de lijst'); await p.fill('#acTrQ', '');
      await p.click(`.ac-row[data-id="${tr.entry_id}"]`); await form({ situation: 'Spits' }); await sync(); ok((await row('trigger', tr.entry_id)).data.situation === 'Spits', 'Trigger Journal: bewerken');
      await delVia(`.ac-row[data-id="${tr.entry_id}"]`); await sync(); ok(!(await row('trigger', tr.entry_id)), 'Trigger Journal: verwijderen');
      // 05 Shock Breakdown + 06 Story Reflection
      for (const [k, nw, f, st, del, name] of [['shock', 'sb-new', '[data-sb=step][data-k=moment]', 'sb-status', 'sb-del', 'Shock Breakdown'], ['story', 'st-new', '[data-st=step][data-k=ervaring]', 'st-status', 'st-del', 'Story Reflection']]) {
        await go(p, '#/academy/' + k, `[data-ac=${nw}]`); await p.click(`[data-ac=${nw}]`); await p.waitForSelector(f); await p.fill(f, 'Iets gebeurde'); await sync();
        const id = await p.evaluate(() => location.hash.split('/')[3]); ok(Object.values((await row(k, id)).data.steps).includes('Iets gebeurde'), `${name}: aanmaken + autosave`);
        await p.click(`[data-ac=${st}]`); await sync(); ok((await row(k, id)).data.status === 'Afgerond', `${name}: afronden`);
        await go(p, '#/academy/' + k, '.ac-row'); ok(await p.locator(`.ac-row[href$="/${id}"]`).count() === 1, `${name}: in de lijst als rij`);
        await go(p, `#/academy/${k}/${id}`, `[data-ac=${del}]`); await p.click(`[data-ac=${del}]`); await confirm(); await sync(); ok(!(await row(k, id)), `${name}: verwijderen (in-app bevestiging)`);
      }
      // 07 Daily Reflection
      await go(p, '#/academy/daily', '[data-dly]'); const T = await p.evaluate(() => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam' }).format(new Date()));
      await p.fill('[data-dly][data-i="1"]', 'Tweede antwoord'); await sync(); ok((await row('daily', T)).data.a[1] === 'Tweede antwoord', 'Daily Reflection: antwoord opgeslagen');
      const Y = await p.evaluate(t => ACADEMY.shift(t, -1), T); await go(p, '#/academy/daily/' + Y, '[data-dly]'); await p.fill('[data-dly][data-i="0"]', 'Gisteren'); await sync();
      await go(p, '#/academy/daily', '.dly-arch'); ok((await p.textContent('.ac-kpis')).includes('2') && await p.locator('.dly-arch').count() === 2, 'Daily Reflection: reeks 2 dagen + archief als rijen');
      await p.click('[data-ac=dly-fav]'); await sync(); ok(!(await row('daily', T)).data.fav, 'Daily Reflection: favoriet uitzetten');
      // voortgang op de kaarten (THP Tools-hub, Persoonlijk via THPM.toolsProgress)
      await go(p, '#/academy/tools', 'a[href="#/a/habits"] [data-line]'); await p.waitForFunction(() => /vandaag/.test(document.querySelector('a[href="#/a/habits"] [data-line]').textContent));
      ok(/1\/2 vandaag/.test(await p.textContent('a[href="#/a/habits"] [data-line]')) && /2 open/.test(await p.textContent('a[href="#/a/todo"] [data-line]')) && /Vandaag gedaan/.test(await p.textContent('[data-app=ac-daily]')), 'voortgang op de kaarten (habits, to do, daily)');
      ok(await p.evaluate(() => document.querySelectorAll('script[src*="academy.min.js"]').length) === 1, 'academy-bundel precies één keer geladen (geen dubbele klik-handlers)');
      // offline/adapter: schrijven mislukt → blijft in de app, volgende wijziging synct alles
      await p.evaluate(() => { window.FAKE_FAIL = t => t === 'member_academy_entries'; });
      await go(p, '#/academy/timeline', '[data-ac=tl-new]'); await p.click('[data-ac=tl-new]'); await form({ title: 'Offline moment' }); await sync();
      ok(!(await rowsOf('moment')).some(r => r.data.title === 'Offline moment') && (await p.textContent('.acm')).includes('Offline moment'), 'adapter: schrijffout → item blijft zichtbaar in de app');
      await p.evaluate(() => { window.FAKE_FAIL = null; }); await p.click('[data-ac=tl-new]'); await form({ title: 'Online moment' }); await sync();
      ok((await rowsOf('moment')).filter(r => /line moment/.test(r.data.title)).length === 2, 'adapter: na herstel worden beide momenten gesynct');
      // Persoonlijk: habit-blad met dagknoppen, to do invoerregel compact
      await go(p, '#/a/todo', '[data-f=todo]'); ok(!(await p.isVisible('.tl-more')), 'To do: extra velden verborgen tot je typt');
      await p.fill('[data-f=todo] [name=title]', 'x'); ok(await p.isVisible('.tl-more [name=due_date]'), 'To do: deadline/prioriteit/pijler zichtbaar zodra je typt');
      ok(!errs.length, 'geen fouten in de CRUD-ronde ' + errs.join(' | '));
      await ctx.close();
    }
    ok(!net.length, 'niets naar live Supabase of andere externe hosts' + (net.length ? ': ' + net.slice(0, 3).join(', ') : ''));
    console.log(`\nCOMPACT OK ${n}/${n}`);
  } catch (e) { console.error(e.message); process.exitCode = 1; }
  await b.close(); srv.close();
})();
