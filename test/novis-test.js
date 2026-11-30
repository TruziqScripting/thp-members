/* Geen zichtbare versielabels (Omar 30-11 21:42: versies alleen in git/Notion). Nep-Supabase, SW geblokkeerd, geen netwerk.
   NODE_PATH=/workspace/thp/node_modules node test/novis-test.js [repo-map] */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { start } = require('/workspace/thp/serve.js');
const APP = path.resolve(process.argv[2] || path.join(__dirname, '..')), PORT = +(process.env.PORT || 8962);
const BAD = /Versie v|THP Members v\d|\bV3\b|\bV1\.0\b|\bv\d{1,3} live\b/;
(async () => {
  const srv = start(APP, PORT, '/'), b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  await ctx.route(/vendor\/supabase-[\d.]+\.js/, r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(__dirname, 'fake-supabase.js'), 'utf8') }));
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  let bad = [];
  try {
    await p.goto(`http://127.0.0.1:${PORT}/index.html#/home`); await p.waitForSelector('.thp-tile');
    for (const h of ['#/home', '#/profiel', '#/instellingen', '#/werkwijze', '#/academy', '#/academy/tools', '#/lifestyle']) {
      await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(700);
      const t = await p.evaluate(() => { document.querySelectorAll('details').forEach(d => { d.open = true; }); return document.body.innerText; });
      const m = t.match(BAD); if (m) bad.push(h + ': ' + m[0]);
    }
  } finally { await b.close(); srv.close && srv.close(); }
  if (bad.length || errs.length) { console.log('FAIL: ' + bad.concat(errs).join('; ')); process.exit(1); }
  console.log('  ✓ geen zichtbare versielabels (7 routes)');
})().catch(e => { console.log('FAIL: ' + e.message); process.exit(1); });
