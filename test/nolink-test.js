/* iOS long-press: geen linkvoorbeeld/tooltip. (1) nergens title= op interactieve elementen, (2) met de iOS-modus (testhook thp-nolink=1)
   geen a[href] meer in app, tabbalk en header, navigatie werkt via tik en Enter, tekstvelden blijven selecteerbaar. Nep-Supabase, SW geblokkeerd.
   NODE_PATH=/workspace/thp/node_modules node test/nolink-test.js [repo-map] */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { start } = require('/workspace/thp/serve.js');
const APP = path.resolve(process.argv[2] || path.join(__dirname, '..')), PORT = +(process.env.PORT || 8964);
const ROUTES = ['#/home', '#/academy', '#/academy/courses', '#/academy/courses/the-pulse-within', '#/academy/courses/the-pulse-within/l20', '#/academy/tools', '#/a/habits', '#/a/todo', '#/a/notes', '#/feed', '#/chat', '#/lifestyle', '#/profiel', '#/instellingen', '#/instellingen/meldingen', '#/a/widget', '#/voortgang', '#/werkwijze'];
let n = 0, fail = []; const ok = (c, m) => { n++; if (!c) fail.push(m); };
(async () => {
  const srv = start(APP, PORT, '/'), b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const mk = async nolink => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', hasTouch: true });
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
    await ctx.route(/vendor\/supabase-[\d.]+\.js/, r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(__dirname, 'fake-supabase.js'), 'utf8') }));
    await ctx.addInitScript(nl => { window.FAKE_COURSES = true; if (nl) localStorage.setItem('thp-nolink', '1'); }, nolink); return ctx; };
  const errs = [];
  try {
    for (const nolink of [false, true]) {
      const ctx = await mk(nolink), p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
      await p.goto(`http://127.0.0.1:${PORT}/index.html#/home`); await p.waitForSelector('[data-id=academy]');
      for (const h of ROUTES) {
        await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(700);
        const r = await p.evaluate(() => ({ t: [...document.querySelectorAll('a,button,label,summary,[role=button],[role=link],.thp-tile,.li,.hub-tile')].filter(e => e.hasAttribute('title')).map(e => e.tagName + '.' + e.className + '=' + e.getAttribute('title')),
          a: [...document.querySelectorAll('#app a[href], #tabbar a[href], #topbar a[href]')].filter(a => !a.hasAttribute('download') && !a.closest('[contenteditable]')).map(a => a.getAttribute('href')) }));
        ok(!r.t.length, `${h}: geen title= (${r.t.slice(0, 3)})`);
        if (nolink) ok(!r.a.length, `${h}: iOS-modus zonder a[href] (${r.a.slice(0, 3)})`);
      }
      if (nolink) {
        await p.evaluate(() => { location.hash = '#/home'; }); await p.waitForTimeout(700);
        await p.tap('[data-id=academy]'); await p.waitForTimeout(700); ok(await p.evaluate(() => location.hash) === '#/academy', 'iOS-modus: tik op Home-tegel navigeert');
        await p.tap('#tabbar [data-href="#/profiel"]'); await p.waitForTimeout(700); ok(await p.evaluate(() => location.hash) === '#/profiel', 'iOS-modus: tabbalk navigeert');
        const ext = await p.evaluate(() => { const a = document.querySelector('[data-href="https://www.instagram.com/projectthp/"]'); return a && a.getAttribute('role') === 'link' && a.tabIndex === 0; });
        ok(ext, 'iOS-modus: externe link als role=link met data-href');
        await p.focus('#app [data-href="#/instellingen"]'); await p.keyboard.press('Enter'); await p.waitForTimeout(700); ok(await p.evaluate(() => location.hash) === '#/instellingen', 'iOS-modus: Enter navigeert');
        await p.evaluate(() => { location.hash = '#/academy/courses/the-pulse-within/l20'; }); await p.waitForTimeout(800);
        await p.tap('.ls-task [data-href="#/academy/timeline"]'); await p.waitForTimeout(800); ok(await p.evaluate(() => location.hash) === '#/academy/timeline', 'iOS-modus: werkblad-rij navigeert');
        await p.evaluate(() => { location.hash = '#/profiel'; }); await p.waitForTimeout(700);
        const css = await p.evaluate(() => { const i = document.querySelector('#fP input[name=name]'), t = document.querySelector('[data-id], .li'); const s = e => getComputedStyle(e); return { inSel: s(i).webkitUserSelect || s(i).userSelect, liCall: s(document.querySelector('#app .li')).webkitTouchCallout || 'none' }; });
        ok(/text|auto/.test(css.inSel), 'tekstveld blijft selecteerbaar (' + css.inSel + ')');
        ok(css.liCall === 'none', 'rij zonder callout');
      }
      await ctx.close();
    }
  } finally { await b.close(); srv.close && srv.close(); }
  if (errs.length) fail.push('pagefouten: ' + errs.join('; '));
  if (fail.length) { console.log('FAIL: ' + fail.join('; ')); process.exit(1); }
  console.log(`  ✓ geen linkvoorbeeld/tooltip ${n}/${n}`);
})().catch(e => { console.log('FAIL: ' + e.message); process.exit(1); });
