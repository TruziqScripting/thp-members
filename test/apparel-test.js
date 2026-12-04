/* Apparel is mode en merchandise, geen leerpijler: Home heeft een compacte Apparel-tegel die alleen de websiteshowcase opent; profiel en feed kennen
   alleen Academy, Lifestyle en Movement; een bestaande profielwaarde Apparel blijft leesbaar en bewaard.  NODE_PATH=/workspace/thp/node_modules node test/apparel-test.js [repo-map] */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { start } = require('/workspace/thp/serve.js');
const APP = path.resolve(process.argv[2] || path.join(__dirname, '..')), PORT = +(process.env.PORT || 8971);
let n = 0; const ok = (c, m) => { n++; if (!c) throw new Error('FAIL: ' + m); console.log('  ✓ ' + m); };
(async () => {
  const srv = start(APP, PORT, '/'), b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const open = async legacy => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
    await ctx.route(/vendor\/supabase-[\d.]+\.js/, r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(__dirname, 'fake-supabase.js'), 'utf8') + (legacy ? "\n;FAKE_DB.profiles[0].pillars = ['Movement', 'Apparel'];" : '') }));
    await ctx.addInitScript(() => { window.FAKE_RPC = true; });
    const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(`http://127.0.0.1:${PORT}/index.html#/home`); await p.waitForSelector('.thp-tile[data-id=academy]');
    return { ctx, p, errs };
  };
  try {
    const { ctx, p, errs } = await open(false);
    const t = await p.evaluate(() => { const a = document.querySelector('.thp-tile[data-id=apparel]'); return a && { href: a.getAttribute('href'), target: a.target, label: a.querySelector('.thp-tile__label').textContent, sub: a.querySelector('.thp-tile__sub').textContent, h: Math.round(a.getBoundingClientRect().height), hs: [...document.querySelectorAll('.thp-tile:not(.thp-tile--wide)')].map(x => Math.round(x.getBoundingClientRect().height)) }; });
    ok(t && t.href === 'https://truziqscripting.github.io/thp-website/apparel.html' && t.target === '_blank', 'Home: Apparel-tegel opent alleen de website in een nieuw tabblad');
    ok(t.label === 'Apparel' && t.sub === '', 'Home: tegel heet Apparel, zonder uitlegtekst');
    ok(new Set(t.hs).size === 1, 'Home: alle tegels even hoog ' + t.hs);
    ok(!/Apparel/.test(await p.evaluate(() => THPM_ADDONS.filter(a => a.placement === 'academy' || a.id === 'thp-tools').map(a => a.name).join())), 'Apparel staat niet bij Academy of Tools');
    await p.evaluate(() => { location.hash = '#/profiel'; }); await p.waitForTimeout(500);
    const body = await p.evaluate(() => document.body.innerText);
    ok(!/Apparel/.test(body), 'Profiel: geen Apparel zonder bestaande waarde');
    await p.evaluate(() => { location.hash = '#/feed'; }); await p.waitForSelector('#pf');
    ok((await p.evaluate(() => [...document.querySelectorAll('#pf .chip')].map(c => c.textContent.trim()))).join() === 'Alles,Academy,Lifestyle,Movement', 'Feed: filter Alles, Academy, Lifestyle, Movement');
    ok(errs.length === 0, 'geen JS-fouten ' + errs); await ctx.close();
    const L = await open(true);
    await L.p.evaluate(() => { location.hash = '#/profiel'; }); await L.p.waitForTimeout(600);
    ok(/Apparel/.test(await L.p.evaluate(() => document.body.innerText)), 'Profiel: bestaande waarde Apparel blijft leesbaar');
    ok(L.errs.length === 0, 'geen JS-fouten (bestaande waarde) ' + L.errs); await L.ctx.close();
    console.log(`APPAREL OK (${n})`);
  } catch (e) { console.error(e.message); process.exitCode = 1; } finally { await b.close(); srv.close && srv.close(); }
})();
