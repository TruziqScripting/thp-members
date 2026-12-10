/* Tekst-Academy: Kader (#/kader/...) uit kb_docs, pijlerpagina's met kb-intro, en alle linkroutes die THP Tools in lessen gebruikt.
   NODE_PATH=/workspace/thp/node_modules node test/kader-test.js [repo-map] */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { start } = require('/workspace/thp/serve.js');
const APP = path.resolve(process.argv[2] || path.join(__dirname, '..')), PORT = +(process.env.PORT || 8969);
const FX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/courses-5weeks-sim.json'), 'utf8')), KB = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/kb-kader.json'), 'utf8')).docs;
const SLUGS = { msp: 'moment shock pulse', fundamentals: 'self-awareness personal-responsibility continuous-growth courage-and-challenges authenticity human-connection life-experience', 'core-values': 'truth awareness courage discipline growth connection freedom experience', levels: 'awakening discovery transformation elevation influence' };
let n = 0, fail = []; const ok = (c, m) => { n++; if (!c) fail.push(m); };
(async () => {
  const srv = start(APP, PORT, '/'), b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', colorScheme: process.env.DARK ? 'dark' : 'light' });
  if (process.env.DARK) await ctx.addInitScript(() => { try { localStorage.setItem('thpm-theme', 'dark'); } catch (e) {} });
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  await ctx.route(/vendor\/supabase-[\d.]+\.js/, r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(__dirname, 'fake-supabase.js'), 'utf8') }));
  await ctx.addInitScript(([fx, kb]) => { window.FAKE_COURSE_DB = fx; window.FAKE_AS = 'm1'; window.FAKE_KB = kb; }, [FX, KB]);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const go = async h => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(650); };
  const T = () => p.evaluate(() => ({ h: location.hash, h1: ((document.querySelector('#app h1') || {}).textContent || '').trim(), txt: document.querySelector('#app').innerText }));
  try {
    await p.goto(`http://127.0.0.1:${PORT}/index.html#/academy`); await p.waitForSelector('#app h1');
    ok(await p.$eval('a.thp-tile[href="#/kader"] .thp-tile__label', e => e.textContent.trim()).catch(() => '') === 'Fundament', 'academy: tegel heet Fundament (route blijft #/kader)');
    await go('#/kader'); await p.waitForFunction(() => document.querySelectorAll('[data-kn]').length === 4 && [...document.querySelectorAll('[data-kn]')].every(x => x.textContent));
    ok((await p.$$eval('[data-kn]', a => a.map(x => x.textContent).join('|'))) === '3 onderdelen|7 onderdelen|8 onderdelen|5 onderdelen', 'kader: 4 onderdelen met tellers');
    ok((await T()).h1 === 'Fundament' && !/\bKader\b/.test((await T()).txt), 'Fundament: kop Fundament, nergens het woord Kader');
    if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT, fullPage: true });
    for (const [k, sl] of Object.entries(SLUGS)) {
      await go('#/kader/' + k);
      const hrefs = await p.$$eval('#app .list a.li', a => a.map(x => x.getAttribute('href')));
      ok(hrefs.join(' ') === sl.split(' ').map(s => `#/kader/${k}/${s}`).join(' '), `kader ${k}: slugs ${hrefs.map(h => h.split('/').pop()).join(',')}`);
      for (const s of sl.split(' ')) {
        await go(`#/kader/${k}/${s}`); const r = await T();
        ok(r.h1 && !/Niet gevonden/.test(r.txt) && (k === 'fundamentals' || r.txt.length > r.h1.length + 40), `kader ${k}/${s}: ${r.h1}`);
      }
    }
    await go('#/kader/core-values/truth'); ok(/Honesty towards yourself and others\./.test((await T()).txt) && await p.$('.lesson-nav a[href="#/kader/core-values/awareness"]'), 'core value Truth: kb-tekst en Volgende');
    await go('#/kader/msp/shock'); ok(/Embrace the Shock\./.test((await T()).txt) && /uncertainty, discomfort/.test((await T()).txt), 'Shock: regel en tekst uit brand-philosophy');
    await go('#/kader/levels/elevation'); ok(/^04 Elevation$/.test((await T()).h1) && /Mastery & development/.test((await T()).txt), 'Level 04 Elevation met focus');
    await go('#/kader/msp'); { const r = await T(); ok(r.h1 === 'Moment, Shock, Pulse' && /Fundament/.test(r.txt) && !/\bKader\b/.test(r.txt), 'oude link #/kader/msp werkt, terugknop Fundament'); }
    await go('#/kader/fundamentals'); ok(!/\bKader\b/.test((await T()).txt) && (await T()).h1 === 'Fundamentals', 'oude link #/kader/fundamentals werkt');
    await go('#/kader/levels/bestaat-niet'); ok(/Niet gevonden/.test((await T()).txt), 'onbekende slug: Niet gevonden');
    for (const [k, t] of [['academy', /education pillar of Project THP/], ['lifestyle', /translates the philosophy into everyday life/], ['movement', /social and experiential side/]]) {
      await go('#/pijler/' + k); await p.waitForTimeout(300); const r = await T();
      ok(r.h === '#/pijler/' + k && r.h1 === k[0].toUpperCase() + k.slice(1) && t.test(r.txt), `pijler ${k}: pagina met kb-intro`);
    }
    await p.evaluate(() => { window.FAKE_DB.kb_docs = window.FAKE_DB.kb_docs.filter(d => d.slug !== 'pillar-academy'); });
    await go('#/home'); await go('#/pijler/academy'); await p.waitForTimeout(300);
    ok((await T()).h1 === 'Academy' && await p.evaluate(() => document.querySelector('#pk').hidden), 'pijler academy zonder kb-doc: pagina zonder intro, geen fout');
    // alle routes die THP Tools in lessen gebruikt
    const les = FX.course_lessons.find(l => l.published && l.module === 'Week 2'), crs = FX.courses.find(c => c.id === les.course_id);
    const R = ['#/academy/map', '#/academy/challenges', '#/academy/timeline', '#/academy/triggers', '#/academy/shock', '#/academy/story', '#/academy/daily', '#/a/notes', '#/a/habits', '#/a/todo',
      `#/academy/courses/${crs.slug}/${les.id}`, `#/academy/courses/${crs.slug}`, '#/academy/courses', '#/academy', '#/academy/tools', '#/pijler/academy', '#/pijler/lifestyle', '#/pijler/movement', '#/lifestyle', '#/lifestyle/quotes', '#/lifestyle/daily', '#/lifestyle/insights', '#/chat', '#/voortgang', '#/feed', '#/events', '#/kader'];
    for (const h of R) { await go('#/home'); await go(h); await p.waitForTimeout(250); const r = await T(); ok(r.h === h && r.h1 && !/Niet gevonden|Er ging iets mis|Binnenkort/.test(r.txt), `route ${h} opent (${r.h1 || r.h})`); }
  } finally { await b.close(); srv.close && srv.close(); }
  if (errs.length) fail.push('console: ' + errs.join('; '));
  if (fail.length) { console.log('FAIL: ' + fail.join('; ')); process.exit(1); }
  console.log(`  ✓ kader en linkroutes ${n}/${n}`);
})().catch(e => { console.log('FAIL: ' + e.message); process.exit(1); });
