/* Courses v17: verder, voortgang per module, één-tik afvinken, lezer (quote, inklapbare secties, Jouw opdracht), escaping. Nep-Supabase met FAKE_COURSES, SW geblokkeerd, geen netwerk.
   NODE_PATH=/workspace/thp/node_modules node test/course-test.js [repo-map] */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { start } = require('/workspace/thp/serve.js');
const APP = path.resolve(process.argv[2] || path.join(__dirname, '..')), PORT = +(process.env.PORT || 8963);
let n = 0, fail = []; const ok = (c, m) => { n++; if (!c) fail.push(m); };
(async () => {
  const srv = start(APP, PORT, '/'), b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  await ctx.route(/vendor\/supabase-[\d.]+\.js/, r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(__dirname, 'fake-supabase.js'), 'utf8') }));
  await ctx.addInitScript(() => { window.FAKE_COURSES = true; });
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const go = async h => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(600); };
  try {
    await p.goto(`http://127.0.0.1:${PORT}/index.html#/home`); await p.waitForSelector('#hc .cont');
    ok(/De THP-mentaliteit/.test(await p.textContent('#hc .cont')), 'home: Verder naar volgende open les');
    await go('#/academy/courses');
    ok(await p.$$eval('#app .li.crs', a => a.length) === 2, 'courses: 2 rijen');
    ok(/1 van 3 lessen/.test(await p.textContent('#app .list')), 'courses: voortgang per course');
    ok(/0 van 5 lessen/.test(await p.textContent('#app .list')), 'courses: The Pulse Within 5 weken, afgeronde Archief-les telt niet mee');
    ok(/De THP-mentaliteit/.test(await p.textContent('#app .cont')), 'courses: Verder-kaart');
    await go('#/academy/courses/the-pulse-within');
    ok(await p.$$eval('.mod-h', a => a.map(x => x.textContent).join('|')) === 'Week 10/1|Week 20/1|Week 30/1|Week 40/1|Week 50/1', 'course: vijf weken met teller');
    ok(!/Archief|Oude week/.test(await p.textContent('#app')) && (await p.$$('#app .li.les')).length === 5 && /0 van 5/.test(await p.textContent('.course-prog')), 'course: geen Archief-lessen, 0 van 5');
    await p.click('[data-ck="l21"]'); await p.waitForSelector('[data-ck="l21"].on');
    ok(await p.evaluate(() => document.querySelectorAll('.mod-h .mod-n')[1].textContent) === '1/1' && /1 van 5/.test(await p.textContent('.course-prog')) && /20%/.test(await p.textContent('.course-prog')), 'course: één tik vinkt af, 1 van 5 (20%)');
    ok(await p.evaluate(() => document.querySelectorAll('.mod-bar i')[1].style.width) === '100%', 'course: modulebalk week 2 100%');
    ok(await p.evaluate(() => window.FAKE_DB.course_progress.some(r => r.lesson_id === 'l21')), 'course: voortgang opgeslagen');
    await p.click('[data-ck="l21"]'); await p.waitForSelector('[data-ck="l21"]:not(.on)');
    ok(!(await p.evaluate(() => window.FAKE_DB.course_progress.some(r => r.lesson_id === 'l21'))), 'course: nogmaals tikken maakt ongedaan');
    const tgt = await p.evaluate(() => { const r = document.querySelector('[data-ck="l20"]').getBoundingClientRect(); return [r.width, r.height]; });
    ok(tgt[0] >= 44 && tgt[1] >= 44, 'course: vinkje 44px');
    await p.click('a.les-a[href$="/l20"]'); await p.waitForSelector('.reader');
    const R = await p.evaluate(() => ({ q: (document.querySelector('.lq') || {}).textContent, d: [...document.querySelectorAll('.ls')].map(d => d.querySelector('h2.ls-h').textContent + '+'), qs: document.querySelectorAll('.ls-task .lq-qs li').length, raw: /(^|\n)\s*(##|>)/.test(document.querySelector('.lesson').innerText), w: getComputedStyle(document.querySelector('.reader')).maxWidth }));
    ok(R.q === 'Jij bent het beginpunt.', 'lezer: quote');
    ok(R.d.join('|') === 'Het thema+|Wat je ontvangt+|Zo werk je deze week+|In één zin+|Jouw opdracht+', 'lezer: alle kopjes zichtbaar (' + R.d.join('|') + ')');
    const W = await p.evaluate(() => [...document.querySelectorAll('.ls-task .lq-qs + .ws-list a.li.ws')].map(a => [a.getAttribute('href'), a.querySelector('b').textContent, (a.querySelector('small') || {}).textContent || ''].join('|')));
    ok(W.join(';') === '#/academy/timeline|Moment Timeline|Vraag 2;#/a/notes|Notes|', 'lezer: werkbladen als rijen direct onder de vragen (' + W.join(';') + ')');
    ok(!/werkblad/i.test(await p.evaluate(() => [...document.querySelectorAll('.lesson h2')].map(h => h.textContent).join('|'))), 'lezer: geen kopje Werkbladen');
    await p.evaluate(() => { const l = window.FAKE_DB.course_lessons.find(x => x.id === 'l21'); l.body = '> q\n\nIntro\n\n## Jouw opdracht\n\n1. Vraag een\n2. Vraag twee\n\n- Pulse Mapping: #/academy/map, voor vraag 1'; });
    await go('#/academy/courses/the-pulse-within/l21');
    ok(await p.evaluate(() => [...document.querySelectorAll('.ls-task .lq-qs + .ws-list a.li.ws')].map(a => a.getAttribute('href')).join()) === '#/academy/map' && !/werkblad/i.test(await p.evaluate(() => document.querySelector('.lesson').innerText)), 'lezer: zonder kopje Werkbladen ook rijen onder de vragen');
    await p.evaluate(() => { const l = window.FAKE_DB.course_lessons.find(x => x.id === 'l24'); l.body = '> q\n\n## Jouw opdracht\n\n1. Een\n2. Twee\n3. Drie\n\n- Notes: #/a/notes, voor vraag 1, 2 en 3\n- Story Reflection Page: #/academy/story, voor vragen 1 en 2\n- To do: #/a/todo, om je actie te plannen\n- Daily Reflection: #/academy/daily, voor de dagelijkse vragen\n- Habit tracker: #/a/habits.\n- Extern: https://x.nl, voor vragen 1'; });
    await go('#/academy/courses/the-pulse-within/l24');
    const W2 = await p.evaluate(() => [...document.querySelectorAll('.ls-task .ws-list a.li.ws')].map(a => [a.getAttribute('href'), a.querySelector('b').textContent, (a.querySelector('small') || {}).textContent || ''].join('|')));
    ok(W2.join(';') === '#/a/notes|Notes|Vraag 1, 2 en 3;#/academy/story|Story Reflection Page|Vragen 1 en 2;#/a/todo|To do|Om je actie te plannen;#/academy/daily|Daily Reflection|Voor de dagelijkse vragen;#/a/habits|Habit tracker|', 'lezer: alle toolregels uit de vernieuwde lessen worden links (' + W2.join(';') + ')');
    ok(!/#\//.test(await p.evaluate(() => document.querySelector('.lesson').innerText)), 'lezer: geen ruwe #/-tekst in vernieuwde les');
    ok(/5\/5/.test(await p.textContent('.rd-meta')), 'lezer: les 5 van 5, Archief telt niet');
    // tekst-Academy: interne links in de lestekst, geen video
    await p.evaluate(() => { const l = window.FAKE_DB.course_lessons.find(x => x.id === 'l24'); l.video_url = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'; l.file_path = null;
      l.body = '> Zie [de Daily Pulse](#/lifestyle/quotes)\n\nLees [Week 2](#/academy/courses/the-pulse-within/l21) en [Intro](#/academy/courses/intro-protocol), [Movement](#/pijler/movement), [site](https://truziqscripting.github.io/thp-website/).\nFout: [x](javascript:alert(1)) [y](http://x.nl) [<b>z</b>](#/home) [q](#/a/notes"onclick="alert(1))\n\n## Jouw opdracht\n\n1. Open [Notes](#/a/notes)\n\n- Habits: [Habit tracker](#/a/habits)\n- Notes: #/a/notes, voor vraag 1'; });
    await go('#/academy/courses'); await go('#/academy/courses/the-pulse-within/l24');
    const LK = await p.evaluate(() => ({ a: [...document.querySelectorAll('.lesson a.ln')].map(a => a.getAttribute('href') + '|' + a.textContent + '|' + (a.target || '')), ws: [...document.querySelectorAll('.lesson a.li.ws')].map(a => a.getAttribute('href')), b: !!document.querySelector('.lesson b:not(.li-tx b)'), txt: document.querySelector('.lesson').innerText,
      vid: !!document.querySelector('#app iframe, #app video, #app .vid, #app .vidf'), html: document.querySelector('#app').innerHTML, noAttr: ![...document.querySelectorAll('.lesson *')].some(e => [...e.attributes].some(a => /^on/i.test(a.name) || /javascript:/i.test(a.value))) && ![...document.querySelectorAll('.lesson a')].some(a => /^(?!#\/|https:\/\/)/.test(a.getAttribute('href') || '')) && !document.querySelector('.lesson .ln b') }));
    ok(LK.a.join(';') === '#/lifestyle/quotes|de Daily Pulse|;#/academy/courses/the-pulse-within/l21|Week 2|;#/academy/courses/intro-protocol|Intro|;#/pijler/movement|Movement|;https://truziqscripting.github.io/thp-website/|site|_blank;#/home|<b>z</b>|;#/a/notes|Notes|;#/a/habits|Habit tracker|', 'lezer: [label](#/route) en https als links (' + LK.a.join(';') + ')');
    ok(/\[x\]\(javascript:alert\(1\)\)/.test(LK.txt) && /\[y\]\(http:\/\/x\.nl\)/.test(LK.txt) && /<b>z<\/b>/.test(LK.txt) && LK.noAttr, 'lezer: javascript:, http en HTML blijven letterlijke tekst');
    ok(LK.ws.join() === '#/a/notes', 'lezer: Naam: #/route blijft een toolrij naast inline links');
    ok(!LK.vid && !/youtube|vimeo/i.test(LK.html), 'lezer: geen videospeler of embed, ook met video_url');
    await p.click('.lesson a.ln[href="#/academy/courses/the-pulse-within/l21"]'); await p.waitForTimeout(700);
    ok(await p.evaluate(() => location.hash) === '#/academy/courses/the-pulse-within/l21' && /The Moment/.test(await p.textContent('#app h1')), 'lezer: link naar een andere les opent die les');
    for (const h of ['#/lifestyle/quotes', '#/academy/courses/intro-protocol', '#/pijler/movement']) { await go('#/academy/courses/the-pulse-within/l24'); await p.click(`.lesson a.ln[href="${h}"]`); await p.waitForTimeout(800); ok(await p.evaluate(() => location.hash) === h && !/Niet gevonden|Er ging iets mis/.test(await p.textContent('#app')), 'link ' + h + ' opent een scherm'); }
    await go('#/academy/courses/the-pulse-within/l26');
    ok(/Niet gevonden/.test(await p.textContent('#app')), 'lid: Archief-les via directe link niet zichtbaar');
    await go('#/academy/courses/the-pulse-within/l20');
    ok(!/#\/academy\/timeline|#\/a\/notes/.test(await p.evaluate(() => document.querySelector('.lesson').innerText)), 'lezer: geen ruwe route-tekst');
    ok(R.qs === 3, 'lezer: 3 vragen');
    ok(!R.raw, 'lezer: geen ruwe markdown-tekens');
    ok(/ch|px/.test(R.w) && R.w !== 'none', 'lezer: leesbare regellengte');
    ok(await p.evaluate(() => [...document.querySelectorAll('.ls')].every(s => s.querySelector('h2.ls-h') && !s.querySelector('summary'))), 'lezer: kopjes zijn echte h2, geen klapblokken');
    await p.click('#md'); await p.waitForFunction(() => /Gedaan/.test(document.querySelector('#md').textContent));
    ok(await p.evaluate(() => window.FAKE_DB.course_progress.some(r => r.lesson_id === 'l20')), 'lezer: markeer als gedaan');
    ok(await p.$('#nx') !== null, 'lezer: volgende les');
    await p.evaluate(() => { const l = window.FAKE_DB.course_lessons.find(x => x.id === 'l23'); l.title = '<img src=x onerror="window.__x=1">'; l.body = '> <b>q</b>\n\n## <i>h</i>\n\n- <script>window.__x=1</script>'; });
    await go('#/academy/courses/the-pulse-within/l23'); await p.waitForTimeout(300);
    ok(!(await p.evaluate(() => window.__x)) && !(await p.$('.lesson b, .lesson i, .lesson script, h1 img')), 'lezer: inhoud ge-escaped');
    await p.evaluate(() => { const l = window.FAKE_DB.course_lessons.find(x => x.id === 'l22'); l.body = '## Werkbladen\n\n- Slecht: javascript:alert(1)\n- Extern: https://x.nl, voor vraag 1\n- Goed: #/a/todo, voor vraag 3'; });
    await go('#/academy/courses/the-pulse-within/l22');
    ok(await p.evaluate(() => [...document.querySelectorAll('.lesson a')].map(a => a.getAttribute('href')).join(',')) === '#/a/todo', 'lezer: alleen in-app #/-routes worden links');
    await p.click('.lesson a.li.ws'); await p.waitForTimeout(500);
    ok(await p.evaluate(() => location.hash) === '#/a/todo', 'lezer: werkblad-link navigeert');
    await go('#/academy/courses/the-pulse-within/l20');
    await p.click('.ls-task a.li.ws[href="#/academy/timeline"]'); await p.waitForTimeout(500);
    ok(await p.evaluate(() => location.hash) === '#/academy/timeline', 'lezer: werkblad-rij navigeert');
    // werkblad-doelen uit de THP Database-drafts openen echt een scherm (niet Home, geen foutmelding)
    for (const h of ['#/academy/map', '#/academy/challenges', '#/academy/timeline', '#/academy/triggers', '#/academy/shock', '#/academy/story', '#/academy/daily', '#/a/habits', '#/a/todo', '#/a/notes']) {
      await p.evaluate(x => { const l = window.FAKE_DB.course_lessons.find(y => y.id === 'l22'); l.body = '## Werkbladen\n\n- Doel: ' + x + ', voor vraag 1'; }, h);
      await go('#/academy/courses/the-pulse-within/l22'); await p.click('.lesson a.li.ws'); await p.waitForTimeout(900);
      const r = await p.evaluate(() => ({ h: location.hash, h1: ((document.querySelector('#app h1') || {}).textContent || '').trim(), err: /Er ging iets mis|Binnenkort|niet laden/.test(document.querySelector('#app').innerText) }));
      ok(r.h === h && r.h1 && !r.err, `werkblad-route ${h} opent (${r.h1})`);
    }
    await go('#/voortgang'); await p.waitForTimeout(600);
    ok(await p.evaluate(() => [...document.querySelectorAll('.stat')].some(x => /Lessen klaar/.test(x.textContent) && x.querySelector('b').textContent === '2/8')), 'voortgang: 2/8 lessen, Archief-voortgang telt niet');
    await go('#/academy'); await p.waitForFunction(() => /lessen klaar/.test((document.querySelector('[data-l=c]') || {}).textContent || ''));
    ok(/, 2 lessen klaar$/.test(await p.textContent('[data-l=c]')), 'academy: 2 lessen klaar (' + await p.textContent('[data-l=c]') + ')');
    await go('#/home'); await p.waitForFunction(() => /cursus/.test((document.querySelector('[data-id=academy] [data-line]') || {}).textContent || ''));
    ok(/^2 cursussen en THP Tools$/.test(await p.textContent('[data-id=academy] [data-line]')), 'home: Nederlandse telling cursussen');
    await p.evaluate(() => { window.FAKE_DB.courses[1].published = false; });
    await go('#/academy/courses'); ok(await p.$$eval('#app .li.crs', a => a.length) === 1 && !/Concept/.test(await p.textContent('#app')), 'lid: concept-cursus niet zichtbaar');
    ok((await p.textContent('#app h1')).trim() === 'Cursussen', 'kop Cursussen');
    await p.evaluate(() => { window.FAKE_DB.courses[1].published = true; });
    await go('#/profiel');
    ok(await p.$('a[href="https://www.instagram.com/projectthp/"][rel=noopener]') && await p.$('a[href="https://truziqscripting.github.io/thp-website/"]'), 'profiel: website + Instagram');
    // admin ziet concepten met telling (RLS geeft admins ook published = false)
    const actx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    await actx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
    await actx.route(/vendor\/supabase-[\d.]+\.js/, r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(__dirname, 'fake-supabase.js'), 'utf8').replace("DB.courses = [{ id: 'c1'", "DB.courses = [{ published: false, id: 'c1'") }));
    await actx.addInitScript(() => { window.FAKE_COURSES = true; window.FAKE_ROLE = 'admin'; });
    const ap = await actx.newPage(); ap.on('pageerror', e => errs.push(e.message));
    await ap.goto(`http://127.0.0.1:${PORT}/index.html#/home`); await ap.waitForFunction(() => /cursus/.test((document.querySelector('[data-id=academy] [data-line]') || {}).textContent || ''));
    ok((await ap.textContent('[data-id=academy] [data-line]')) === '2 cursussen, 1 concept en THP Tools', 'admin: telling met concepten (' + await ap.textContent('[data-id=academy] [data-line]') + ')');
    await ap.evaluate(() => { location.hash = '#/academy/courses'; }); await ap.waitForTimeout(700);
    ok(await ap.$$eval('#app .li.crs', a => a.length) === 2 && /Concept/.test(await ap.textContent('#app .li.crs')), 'admin: concept-cursus zichtbaar met label Concept');
    await ap.evaluate(() => { location.hash = '#/academy/courses/the-pulse-within'; }); await ap.waitForTimeout(700);
    ok(!/Archief|Oude week/.test(await ap.textContent('#app')) && (await ap.$$('#app .li.les')).length === 5, 'admin: Archief-lessen (published = false) niet in de course');
    ok(await ap.evaluate(() => window.FAKE_DB.course_lessons.filter(l => l.published === false).length) === 3, 'admin: nep-RLS geeft Archief-lessen wel terug (filter zit in de app)');
    await ap.evaluate(() => { location.hash = '#/academy/courses'; }); await ap.waitForTimeout(700);
    ok(/0 van 5 lessen/.test(await ap.textContent('#app .list')), 'admin: The Pulse Within telt 5 lessen');
    await actx.close();
  } finally { await b.close(); srv.close && srv.close(); }
  if (errs.length) fail.push('console: ' + errs.join('; '));
  if (fail.length) { console.log('FAIL: ' + fail.join('; ')); process.exit(1); }
  console.log(`  ✓ courses ${n}/${n}`);
})().catch(e => { console.log('FAIL: ' + e.message); process.exit(1); });
