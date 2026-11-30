/* Push deep links (THP Database scheduled push): routes exist, SW notificationclick resolves them under the app scope,
   message fallback navigates, language choice in Meldingen. Fake Supabase, no network. */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { start } = require('/workspace/thp/serve.js');
const APP = path.resolve(process.argv[2] || path.join(__dirname, '..')), PORT = +(process.env.PORT || 8962);
let n = 0; const ok = (c, m) => { n++; if (!c) throw new Error('FAIL: ' + m); console.log('  ✓ ' + m); };
const LINKS = ['#/a/habits', '#/a/todo', '#/academy/daily', '#/lifestyle'];
(async () => {
  // 1. SW URL resolution (same code as sw.js notificationclick)
  const sw = fs.readFileSync(path.join(APP, 'sw.js'), 'utf8'), body = sw.slice(sw.indexOf('const raw ='), sw.indexOf('e.waitUntil', sw.indexOf('const raw =')));
  const resolve = (url, scope = 'https://truziqscripting.github.io/thp-members/') => new Function('e', 'self', 'location', body + '; return target.href;')({ notification: { data: { url } } }, { registration: { scope } }, { origin: new URL(scope).origin });
  for (const l of LINKS) for (const raw of [l, '/' + l, './' + l, 'https://truziqscripting.github.io/thp-members/' + l])
    ok(resolve(raw) === 'https://truziqscripting.github.io/thp-members/' + l, `SW: ${raw} → /thp-members/${l}`);
  ok(resolve('https://evil.example/#/a/todo') === 'https://truziqscripting.github.io/thp-members/', 'SW: andere origin → app-scope');
  ok(/postMessage\(\{ type: 'thpm-nav'/.test(sw) && /c\.focus\(\)\.then\(\(\) => c\.navigate/.test(sw), 'SW: focus + navigate, anders postMessage');
  // 2. app: routes + message fallback + language
  const srv = start(APP, PORT, '/'), b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', timezoneId: 'Europe/Amsterdam' });
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  await ctx.route(/vendor\/supabase-[\d.]+\.js/, r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(__dirname, 'fake-supabase.js'), 'utf8') }));
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/nep-fout|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  try {
    await p.goto(`http://127.0.0.1:${PORT}/index.html#/home`); await p.waitForSelector('.thp-tile[data-id=academy]');
    for (const l of LINKS) { await p.goto(`http://127.0.0.1:${PORT}/index.html${l}`); await p.waitForTimeout(1200);
      const r = await p.evaluate(() => ({ h: location.hash, t: document.querySelector('#app .page') ? document.querySelector('#app .page').innerText.trim().length : 0, err: /Er ging iets mis|Niet gevonden/.test(document.body.innerText) }));
      ok(r.h === l && r.t > 20 && !r.err, `route ${l} rendert (koude start)`); }
    await p.goto(`http://127.0.0.1:${PORT}/index.html#/home`); await p.waitForTimeout(600);
    for (const l of LINKS) { await p.evaluate(u => navigator.serviceWorker.dispatchEvent(new MessageEvent('message', { data: { type: 'thpm-nav', url: u } })), `http://127.0.0.1:${PORT}/index.html${l}`); await p.waitForTimeout(700);
      ok(await p.evaluate(() => location.hash) === l, `open app → ${l} via SW-bericht`); }
    await p.evaluate(() => navigator.serviceWorker.dispatchEvent(new MessageEvent('message', { data: { type: 'thpm-nav', url: 'https://evil.example/#/a/todo' } }))); await p.waitForTimeout(300);
    ok(await p.evaluate(() => location.hash) === '#/lifestyle', 'SW-bericht van andere origin genegeerd');
    await p.evaluate(() => { location.hash = '#/instellingen/meldingen'; }); await p.waitForSelector('#plangRow');
    const lg = await p.evaluate(() => ({ sec: [...document.querySelectorAll('.sec')].map(x => x.textContent), row: document.querySelector('#plangRow').innerText, on: document.querySelector('#plang .on') && document.querySelector('#plang .on').dataset.l }));
    ok(lg.sec.includes('Taal') && /Meldingen & Daily Pulse/.test(lg.row) && /Nederlands/.test(lg.row) && /English/.test(lg.row) && lg.on === 'nl', 'Meldingen: aparte sectie Taal (Nederlands/English) voor meldingen & Daily Pulse');
    await p.click('#plang [data-l=en]'); await p.waitForTimeout(500);
    const saved = await p.evaluate(() => (FAKE_DB.notification_settings || []).find(r => r.member_id === 'u-omar'));
    ok(saved && saved.pulse_lang === 'en' && await p.getAttribute('#plang [data-l=en]', 'aria-checked') === 'true', 'taalkeuze EN opgeslagen in notification_settings');
    await p.screenshot({ path: '/tmp/notif-lang.png', fullPage: true });
    ok(!errs.length, 'geen JS-fouten' + (errs.length ? ': ' + errs.join(' | ') : ''));
    console.log(`\nNOTIF OK ${n}/${n}`);
  } catch (e) { console.error(e.message); process.exitCode = 1; await p.screenshot({ path: '/tmp/notif-fail.png', fullPage: true }).catch(() => {}); }
  await b.close(); srv.close();
})();
