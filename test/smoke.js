/* Release-gate smoke test: laadt de app (lokaal of live), controleert dat de service worker registreert,
   alle hoofdroutes renderen en er GEEN console-fouten, paginafouten, CSP-schendingen of Supabase 4xx/5xx zijn.
   NODE_PATH=/workspace/thp/node_modules node test/smoke.js [base-url]
   Sessie: THPM_STATE (Playwright storageState-bestand met een ingelogde sessie); niet in de repo. */
const { chromium } = require('playwright'), fs = require('fs');
const BASE = process.argv[2] || 'http://localhost:8811/', STATE = process.env.THPM_STATE || '/workspace/members-test/state.json';
const ANON = process.env.SMOKE_ANON === '1';
const ROUTES = ANON ? ['#/login', '#/werkwijze'] : ['#/home', '#/feed', '#/chat', '#/academy', '#/academy/courses', '#/academy/tools', '#/a/habits', '#/a/todo', '#/a/notes', '#/academy/map',
  '#/lifestyle', '#/lifestyle/daily', '#/lifestyle/quotes', '#/lifestyle/insights', '#/lifestyle/THP-D-999', '#/pijler/lifestyle', '#/pijler/movement', '#/voortgang', '#/a/widget', '#/profiel', '#/instellingen', '#/instellingen/meldingen', '#/wachtwoord', '#/werkwijze'];
(async () => {
  const st = ANON ? { origins: [] } : JSON.parse(fs.readFileSync(STATE, 'utf8')), ls = (st.origins.find(o => o.origin.includes('github.io')) || { localStorage: [] }).localStorage;
  const b = await chromium.launch(), live = BASE.includes('github.io');
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, storageState: live && !ANON ? STATE : undefined });
  if (!live) await c.addInitScript(ls => { if (!localStorage.getItem('thpm-auth')) ls.forEach(x => localStorage.setItem(x.name, x.value)); }, ls);
  await c.addInitScript(() => document.addEventListener('securitypolicyviolation', e => console.error('CSP ' + e.violatedDirective + ' ' + e.blockedURI)));
  const p = await c.newPage(), errs = []; let n = 0, fail = 0;
  p.on('pageerror', e => errs.push('pageerror ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push('console ' + m.text()); });
  p.on('response', r => { if (r.url().includes('supabase.co') && r.status() >= 400) errs.push('HTTP ' + r.status() + ' ' + r.url()); });
  const ok = (c, m) => { n++; if (!c) fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m); };
  await p.goto(BASE + (ANON ? '#/login' : '#/home'), { waitUntil: 'networkidle' }); await p.waitForTimeout(2500);
  ok(await p.evaluate(() => !!document.querySelector('meta[http-equiv="Content-Security-Policy"]')), 'CSP-meta aanwezig');
  ok(await p.evaluate(async () => { if (!navigator.serviceWorker) return false; const r = await Promise.race([navigator.serviceWorker.ready, new Promise(x => setTimeout(() => x(null), 8000))]); return !!(r && r.active); }), 'service worker geregistreerd en actief');
  ok(await p.evaluate(() => !document.querySelector('script:not([src])') && !document.querySelector('[onclick],[onload],[onerror],[oninput]')), 'geen inline scripts of handlers in de shell');
  for (const h of ROUTES) {
    await p.evaluate(h => { location.hash = h; }, h); await p.waitForTimeout(h === '#/feed' ? 3000 : 1800);
    const r = await p.evaluate(anon => ({ h1: (document.querySelector('#app .h1') || (anon && document.querySelector('#app .login-seg')) || {}).textContent || '', boot: !!document.querySelector('#app .boot') || (!anon && !!document.querySelector('#app .login-seg')) }), ANON);
    ok(r.h1 && !r.boot, `${h} rendert (${r.h1.trim()})`);
  }
  ok(errs.length === 0, 'geen console-fouten, paginafouten, CSP-schendingen of Supabase-fouten' + (errs.length ? ': ' + JSON.stringify(errs) : ''));
  console.log(`\nSMOKE ${fail ? 'FAIL' : 'OK'} ${n - fail}/${n}`); await b.close(); process.exit(fail ? 1 : 0);
})();
