/* Daily Pulse chronologisch (THP Lifestyle > THP Quotes) + Daily Reflection chronologisch (#/academy/daily).
   Dag N = quote N, na de laatste weer quote 1 (geen hash/stapgetal 37); archief op `no`; Reflection: opeenvolgende dagen = opeenvolgende teksten, archief nieuwste eerst.
   Nep-Supabase (test/fake-supabase.js), service worker geblokkeerd, extern verkeer afgebroken.  NODE_PATH=/workspace/thp/node_modules node test/pulse-test.js [repo-map] */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { start } = require('/workspace/thp/serve.js');
const APP = path.resolve(process.argv[2] || path.join(__dirname, '..')), PORT = +(process.env.PORT || 8969);
let n = 0; const ok = (c, m) => { n++; if (!c) throw new Error('FAIL: ' + m); console.log('  ✓ ' + m); };
const dayNr = iso => { const [y, m, d] = iso.split('-').map(Number); return Math.floor(Date.UTC(y, m - 1, d) / 864e5); };
const addDays = (iso, k) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + k); return d.toISOString().slice(0, 10); };
const expNo = iso => ((dayNr(iso) - dayNr('2026-12-03')) % 50 + 50) % 50 + 1;   // zoals de DB: 2026-12-03 = quote 1, ((dagen sinds) mod 50) + 1
(async () => {
  const srv = start(APP, PORT, '/'), b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }), net = [];
  const open = async iso => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', timezoneId: 'Europe/Amsterdam' });
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => { net.push(r.request().url()); r.abort(); });
    await ctx.route(/vendor\/supabase-[\d.]+\.js/, r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(__dirname, 'fake-supabase.js'), 'utf8') }));
    const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.clock.setFixedTime(new Date(iso + 'T10:00:00+01:00'));            // Amsterdam-middag/ochtend van die dag
    await p.goto(`http://127.0.0.1:${PORT}/index.html#/home`); await p.waitForSelector('.thp-tile[data-id=academy]');
    // 50 quotes, bewust in willekeurige volgorde ingevoegd: de app moet zelf op `no` ordenen
    await p.evaluate(() => { const rows = Array.from({ length: 50 }, (_, i) => ({ no: i + 1, theme_en: 'The Pulse', theme_nl: 'De Pulse', text_en: 'Q' + (i + 1), text_nl: 'Q' + (i + 1) }));
      FAKE_DB.daily_pulse_quotes = rows.map((r, i) => rows[(i * 17) % 50]); FAKE_DB.content_items = []; FAKE_DB.kb_docs = []; });
    await p.evaluate(async () => { for (const d of ['2026-11-28', '2026-12-01', '2026-11-30']) await FAKE_CLIENT.from('member_academy_entries').upsert({ id: 'daily:' + d, member_id: 'u-omar', tool: 'daily', entry_id: d, data: { i: 0, a: ['x', '', ''], ts: 1 }, deleted: false }); });
    return { ctx, p, errs };
  };
  const hero = async p => { await p.evaluate(() => { location.hash = '#/lifestyle/quotes'; }); await p.waitForSelector('#cls .c-quote--hero blockquote'); return p.textContent('#cls .c-quote--hero blockquote'); };
  try {
    // 1) opeenvolgende dagen geven opeenvolgende quotes; na 50 weer 1; het archief staat op volgorde
    ok(expNo('2026-12-03') === 1 && expNo('2026-12-04') === 2 && expNo('2026-12-02') === 50, 'anker: 2026-12-03 is quote 1, de dag ervoor quote 50');
    const start0 = '2026-12-03', days = [start0, addDays(start0, 1), addDays(start0, 2)];
    const wrap = (() => { let d = start0; while (expNo(d) !== 50) d = addDays(d, 1); return d; })();
    for (const iso of [...days, wrap, addDays(wrap, 1)]) {
      const { ctx, p, errs } = await open(iso); const t = await hero(p);
      ok(t === 'Q' + expNo(iso), `Daily Pulse ${iso}: quote ${expNo(iso)} (kreeg ${t})`);
      if (iso === start0) {
        const list = await p.$$eval('#cls .c-qli b', e => e.map(x => x.textContent));
        ok(list.length === 50 && list.every((x, i) => x === 'Q' + (i + 1)), 'archief: 50 quotes op volgorde 1 tot 50');
        await p.evaluate(() => { location.hash = '#/lifestyle'; }); await p.waitForSelector('#ltd .c-quote blockquote');
        ok((await p.textContent('#ltd .c-quote blockquote')) === 'Q' + expNo(iso), 'THP Lifestyle: kaart van vandaag = dezelfde quote');
      }
      ok(!errs.length, 'geen JS-fouten ' + errs.join(' | ')); await ctx.close();
    }
    ok(expNo(addDays(wrap, 1)) === 1 && expNo(wrap) === 50, `cyclus: ${wrap} is quote 50, de dag erna weer quote 1`);
    ok(days.map(expNo).every((x, i, a) => !i || x === a[i - 1] + 1), 'drie opeenvolgende dagen = opeenvolgende nummers (geen stapgetal)');
    // 2) Daily Reflection: opeenvolgende dagen = opeenvolgende teksten (n/32), na de laatste weer 1; archief nieuwste eerst
    const { ctx, p, errs } = await open('2026-12-03');
    const nr = async iso => { await p.evaluate(h => { location.hash = h; }, '#/academy/daily/' + iso); await p.waitForSelector('.dly-card'); return +(await p.textContent('.dly-card .ch-top .hint')).split('/')[0]; };
    await nr('2026-12-02'); const tot = +(await p.textContent('.dly-card .ch-top .hint')).split('/')[1], seq = [];
    for (const k of [5, 4, 3, 2, 1]) seq.push(await nr(addDays('2026-12-03', -k)));
    ok(seq.every((x, i) => !i || x === seq[i - 1] % tot + 1), `Daily Reflection: opeenvolgende dagen geven opeenvolgende teksten ${seq.join(',')} van ${tot}`);
    let w = '2026-11-01'; while ((dayNr(w) % tot) !== tot - 1) w = addDays(w, 1);
    ok((await nr(w)) === tot && (await nr(addDays(w, 1))) === 1, 'Daily Reflection: na de laatste tekst weer de eerste');
    await p.evaluate(() => { location.hash = '#/academy/daily'; }); await p.waitForSelector('.dly-arch');
    const arch = await p.$$eval('.dly-arch', e => e.map(x => x.getAttribute('href').split('/').pop()));
    ok(arch.length === 3 && arch.join() === [...arch].sort().reverse().join(), `Daily Reflection archief nieuwste eerst ${arch.join(' ')}`);
    ok(!errs.length, 'geen JS-fouten Reflection ' + errs.join(' | ')); await ctx.close();
    ok(!net.length, 'niets naar live Supabase of externe hosts');
  } finally { await b.close(); srv.close(); }
  console.log(`\nPULSE OK ${n}/${n}`);
})().catch(e => { console.error(e.message || e); process.exit(1); });
