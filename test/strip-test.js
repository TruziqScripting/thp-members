/* Geen witte rand bovenin (iOS beginscherm-app): thema vóór de CSS, kritieke achtergrond inline, theme-color per thema, statusbalk-zone in de paginakleur (zoals CC v43).
   Nep-Supabase, geen netwerk. */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { start } = require('/workspace/thp/serve.js');
const APP = path.resolve(process.argv[2] || path.join(__dirname, '..')), PORT = +(process.env.PORT || 8963);
let n = 0; const ok = (c, m) => { n++; if (!c) throw new Error('FAIL: ' + m); console.log('  ✓ ' + m); };
(async () => {
  const html = fs.readFileSync(path.join(APP, 'index.html'), 'utf8');
  ok(html.indexOf('theme.js') < html.indexOf('rel="stylesheet"') && /<style>html,body\{background:#FFFFFF;margin:0\}html\[data-theme=dark\],html\[data-theme=dark\] body\{background:#000000\}/.test(html) && !/html\.standalone\{background:#000/.test(html), 'thema-script + kritieke achtergrond vóór de CSS');
  ok(/viewport-fit=cover/.test(html) && /apple-mobile-web-app-status-bar-style" content="default"/.test(html) && /<div class="edge-strip" aria-hidden="true"><\/div>/.test(html) && /theme-color" content="#FFFFFF" media="\(prefers-color-scheme: light\)"/.test(html) && /theme-color" content="#000000" media="\(prefers-color-scheme: dark\)"/.test(html), 'viewport-fit, statusbalkstijl default + edge-strip, theme-color licht/donker');
  const man = JSON.parse(fs.readFileSync(path.join(APP, 'manifest.webmanifest'), 'utf8')); ok(man.background_color === '#000000' && man.theme_color === '#000000', 'manifest zwart (splash/statusbalk)');
  const srv = start(APP, PORT, '/'), b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const run = async (standalone, theme) => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
    await ctx.route(/vendor\/supabase-[\d.]+\.js/, r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(__dirname, 'fake-supabase.js'), 'utf8') }));
    await ctx.addInitScript(([s, t]) => { localStorage.setItem('thpm-theme', t); if (s) Object.defineProperty(navigator, 'standalone', { get: () => true }); }, [standalone, theme]);
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(`http://127.0.0.1:${PORT}/index.html#/home`); await p.waitForTimeout(1500);
    const r = await p.evaluate(() => ({ html: getComputedStyle(document.documentElement).backgroundColor, body: getComputedStyle(document.body).backgroundColor, metas: [...document.querySelectorAll('meta[name=theme-color]')].map(m => m.content), band: getComputedStyle(document.body, '::before').backgroundColor, pad: getComputedStyle(document.getElementById('topbar')).paddingTop, bar: getComputedStyle(document.getElementById('topbar')).backgroundColor }));
    return { r, p, ctx, errs }; };
  let x = await run(true, 'light'); ok(x.r.html === 'rgb(255, 255, 255)' && x.r.body === 'rgb(255, 255, 255)' && x.r.band === 'rgb(255, 255, 255)' && x.r.bar === 'rgb(255, 255, 255)' && x.r.metas.every(m => m === '#FFFFFF'), 'beginscherm-app licht: statusbalk-zone, header en pagina wit, theme-color #FFFFFF');
  await x.p.evaluate(() => { location.hash = '#/profiel'; }); await x.p.waitForSelector('#dk', { state: 'attached' });
  { await x.p.evaluate(() => { const c = document.getElementById('dk'); c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); }); await x.p.waitForTimeout(300); ok(await x.p.evaluate(() => document.documentElement.dataset.theme === 'dark' && [...document.querySelectorAll('meta[name=theme-color]')].every(m => m.content === '#000000')), 'wisselen naar donker zet theme-color #000000'); 
    const d = await x.p.evaluate(() => ({ html: getComputedStyle(document.documentElement).backgroundColor, body: getComputedStyle(document.body).backgroundColor, band: getComputedStyle(document.body, '::before').backgroundColor }));
    ok(d.html === 'rgb(0, 0, 0)' && d.body === 'rgb(0, 0, 0)' && d.band === 'rgb(0, 0, 0)', 'na wisselen: html, body en statusbalk-zone zwart (geen witte strook)'); }
  { const tb = () => x.p.evaluate(() => { const t = document.getElementById('topbar'); return { bw: getComputedStyle(t).borderBottomWidth, hl: getComputedStyle(t, '::after').opacity }; });
    await x.p.evaluate(() => { location.hash = '#/home'; window.scrollTo(0, 0); }); await x.p.waitForTimeout(300); const a = await tb();
    ok(a.bw === '0px' && a.hl === '0', 'header bovenaan: geen rand (' + JSON.stringify(a) + ')');
    await x.p.evaluate(() => { document.getElementById('app').style.minHeight = '3000px'; window.scrollTo(0, 400); }); await x.p.waitForTimeout(400); const c = await tb();
    ok(c.hl === '1', 'header bij scrollen: haarlijn (' + JSON.stringify(c) + ')'); await x.p.evaluate(() => window.scrollTo(0, 0)); }
  { const css = fs.readFileSync(path.join(APP, 'styles.css'), 'utf8'), m = /@supports \(-webkit-touch-callout:none\)\{@media \(display-mode:standalone\),\(display-mode:fullscreen\)\{(\.edge-strip\{[^}]*\})\}\}/.exec(css);
    ok(!!m, 'edge-strip-regel alleen voor iOS beginscherm-app');
    ok(await x.p.evaluate(() => getComputedStyle(document.querySelector('.edge-strip')).display === 'none'), 'edge-strip verborgen buiten de iOS-app');
    await x.p.addStyleTag({ content: m[1] });
    const e = await x.p.evaluate(() => { const c = getComputedStyle(document.querySelector('.edge-strip')); const r = document.querySelector('.edge-strip').getBoundingClientRect(); return { pos: c.position, pe: c.pointerEvents, clip: c.backgroundClip || c.webkitBackgroundClip, bg: c.backgroundColor, w: r.width, h: r.height, top: r.top, vw: innerWidth }; });
    ok(e.pos === 'fixed' && e.pe === 'none' && e.clip === 'text' && e.bg === 'rgb(0, 0, 0)' && e.w === e.vw && e.h > 10 && e.top === 0, 'edge-strip: fixed, volle breedte, hoger dan 10px, kleur van het thema (nu donker), tekent niets (' + JSON.stringify(e) + ')');
    const hit = await x.p.evaluate(() => document.elementFromPoint(195, 4).className); ok(!/edge-strip/.test(hit), 'edge-strip vangt geen aanrakingen'); }
  ok(!x.errs.length, 'geen fouten'); await x.ctx.close();
  x = await run(false, 'light'); ok(x.r.html === 'rgb(255, 255, 255)', 'browser licht: html wit (geen zwarte rand)'); await x.ctx.close();
  x = await run(false, 'dark'); ok(x.r.html === 'rgb(0, 0, 0)' && x.r.metas.every(m => m === '#000000'), 'browser donker: zwart + theme-color #000000'); await x.ctx.close();
  x = await run(true, 'dark'); ok(x.r.html === 'rgb(0, 0, 0)' && x.r.body === 'rgb(0, 0, 0)' && x.r.band === 'rgb(0, 0, 0)' && x.r.bar === 'rgb(0, 0, 0)', 'beginscherm-app donker: alles zwart'); await x.ctx.close();
  console.log(`\nSTRIP OK ${n}/${n}`); await b.close(); srv.close();
})().catch(e => { console.error(e.message); process.exit(1); });
