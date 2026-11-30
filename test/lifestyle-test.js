// Release-gate: THP Lifestyle content (v9) tegen een gemockte Supabase (geen sessie nodig), met XSS-payloads in de data.
// NODE_PATH=/workspace/thp/node_modules node test/lifestyle-test.js [base-url]
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'http://localhost:8811/', SHOTS = process.env.SHOTS;
const uid = '00000000-0000-4000-8000-000000000001';
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt = b64({ alg: 'HS256', typ: 'JWT' }) + '.' + b64({ sub: uid, role: 'authenticated', exp: 4102444800, aud: 'authenticated' }) + '.x';
const user = { id: uid, aud: 'authenticated', role: 'authenticated', email: 't@example.com', user_metadata: { display_name: 'Test Lid' }, created_at: '2026-01-01T00:00:00Z' };
const sess = { access_token: jwt, refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: 4102444800, user };
const X = '<img src=x onerror="window.__xss=1">';
const today = new Date().toISOString();
const items = [
  { id: 'a', code: 'THP-D-001', category: 'daily', theme: 'Mindset', title: 'Dag ' + X, format: 'Daily Reflections', publish_at: today, sections: { title: 'Vandaag ' + X, message: 'Bericht **vet** ' + X + '\n\nTweede alinea', reflection: 'Wat voel je?', action: 'Doe *dit*' }, media_path: 'daily/a.jpg', quote_no: null },
  { id: 'b', code: 'THP-D-000', category: 'daily', theme: 'Discipline', title: 'Gisteren', publish_at: '2026-11-29T08:00:00Z', sections: {}, media_path: null, quote_no: null },
  { id: 'c', code: 'THP-Q-001', category: 'quote', theme: 'The Pulse', title: 'Leef ' + X, publish_at: today, sections: {}, media_path: null, quote_no: null },
  { id: 'd', code: 'THP-I-001', category: 'insight', theme: 'Philosophy', title: 'Inzicht', format: 'THP Deep Dive', publish_at: today, sections: { introduction: 'Intro ' + X, understanding: 'U', analysis: 'A', application: 'Ap', reflection: 'R', conclusion: 'C' }, media_path: null, quote_no: null }];
(async () => {
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await c.addInitScript(s => { localStorage.setItem('thpm-auth', s); }, JSON.stringify(sess));
  await c.addInitScript(() => document.addEventListener('securitypolicyviolation', e => console.error('CSP ' + e.violatedDirective + ' ' + e.blockedURI)));
  let pushUpd = null;
  await c.route('https://jspsfhpuxuqzimhobhfv.supabase.co/**', async r => {
    const u = new URL(r.request().url()), p = u.pathname, j = (d, h) => r.fulfill({ status: 200, contentType: 'application/json', headers: h || {}, body: JSON.stringify(d) });
    const single = (r.request().headers()['accept'] || '').includes('vnd.pgrst.object');
    if (p.startsWith('/auth/v1/user')) return j(user);
    if (p.startsWith('/storage/v1/object/sign/')) return j({ signedURL: '/storage/v1/object/sign/content-media/daily/a.jpg?token=t' });
    if (p.startsWith('/storage/v1/object/')) return r.fulfill({ status: 200, contentType: 'image/png', body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64') });
    if (p === '/rest/v1/rpc/daily_pulse_quote') return j({ no: 20, total: 50, theme: 'De Shock ' + X, text: 'Omarm de shock ' + X });
    if (p === '/rest/v1/profiles') return j(single ? { id: uid, display_name: 'Test Lid', role: 'lid', pillars: ['Lifestyle'], membership: 'free', created_at: '2026-01-01T00:00:00Z' } : [{ id: uid, display_name: 'Test Lid', role: 'lid', pillars: ['Lifestyle'] }]);
    if (p === '/rest/v1/kb_docs') { const d = { body: '\n**Purpose:** Daily inspiration ' + X + '\n\nmore' }; return j(single ? d : [d]); }
    if (p === '/rest/v1/daily_pulse_quotes') { const all = [{ no: 1, theme_en: 'The Pulse', theme_nl: 'De Pulse', text_en: 'Alive', text_nl: 'Levend ' + X }, { no: 2, theme_en: 'The Shock', theme_nl: 'De Shock', text_en: 'S', text_nl: 'Schok' }]; const t = u.searchParams.get('theme_en'); return j(t ? all.filter(x => 'eq.' + x.theme_en === t) : all); }
    if (p === '/rest/v1/content_items') {
      let rows = items.slice(); const cat = u.searchParams.get('category'), code = u.searchParams.get('code'), th = u.searchParams.get('theme');
      if (cat) rows = rows.filter(x => 'eq.' + x.category === cat); if (code) rows = rows.filter(x => 'eq.' + x.code === code); if (th) rows = rows.filter(x => 'eq.' + x.theme === th);
      if (r.request().method() === 'HEAD') return r.fulfill({ status: 200, headers: { 'content-range': `0-0/${rows.length}`, 'access-control-allow-origin': '*', 'access-control-expose-headers': 'content-range' }, body: '' });
      return j(single ? (rows[0] || null) : rows, { 'content-range': `0-${rows.length}/${rows.length}` });
    }
    if (p === '/rest/v1/push_subscriptions' && r.request().method() === 'PATCH') { pushUpd = r.request().postDataJSON(); return j([]); }
    if (r.request().method() === 'HEAD') return r.fulfill({ status: 200, headers: { 'content-range': '*/0' }, body: '' });
    return j(single ? null : []);
  });
  const p = await c.newPage(), errs = []; let n = 0, fail = 0;
  p.on('pageerror', e => errs.push('pageerror ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console ' + m.text()); });
  const ok = (v, m) => { n++; if (!v) fail++; console.log((v ? '  ✓ ' : '  ✗ ') + m); };
  const at = async h => { await p.evaluate(h => { location.hash = h; }, h); await p.waitForTimeout(900); };
  await p.goto(BASE + '#/home', { waitUntil: 'networkidle' }); await p.waitForTimeout(1500);
  ok(await p.$eval('[data-id=lifestyle]', e => e.getAttribute('href')) === '#/lifestyle', 'Home-tegel Lifestyle → #/lifestyle');
  ok(/Vandaag/.test(await p.$eval('[data-id=lifestyle] [data-line]', e => e.textContent)), 'Home-regel toont titel van THP Daily');
  await at('#/lifestyle');
  ok((await p.$$('#app .ls-hub > a.li')).length === 4 && (await p.evaluate(() => [...document.querySelectorAll('#app .ls-hub > a.li')].every(a => a.getBoundingClientRect().height >= 44))), 'hub: 4 lijstrijen van 44px+ (Daily/Quotes/Insights/Habits & to do)');
  ok(await p.$('#app .c-today') && await p.$('#app .c-quote'), 'hub: vandaag (Daily + Daily Pulse)');
  await p.waitForTimeout(800);
  ok(/1 items|2 items/.test(await p.$eval('[data-id=daily] [data-line]', e => e.textContent)), 'hub: tellers');
  await at('#/lifestyle/daily');
  ok(/Daily inspiration/.test(await p.$eval('#cin', e => e.textContent)), 'kb_docs-intro als tekst');
  ok((await p.$$('#cth .chip')).length === 11, 'Daily: Alles + 10 thema-chips');
  ok(await p.$('#cls .c-today') && (await p.$$('#cls .list .li')).length === 1, 'Daily: vandaag + archief');
  await p.click('#cth [data-t="Discipline"]'); await p.waitForTimeout(700);
  ok((await p.$$('#cls .li')).length === 1 && /Gisteren/.test(await p.textContent('#cls')), 'Daily: filter op thema');
  await at('#/lifestyle/quotes');
  ok((await p.$$('#cth .chip')).length === 6, 'Quotes: 5 thema-chips + Alles');
  ok(await p.$('#cls .c-quote--hero') && (await p.$$('#cls .c-qli')).length === 2, 'Quotes: Daily Pulse van vandaag + lijst');
  await p.click('#cth [data-t="The Shock"]'); await p.waitForTimeout(700);
  ok((await p.$$('#cls .c-qli')).length === 1 && !(await p.$('#cls .c-quote--hero')), 'Quotes: filter op thema');
  await at('#/lifestyle/insights');
  ok((await p.$$('#cth .chip')).length === 9 && (await p.$$('#cls .li')).length === 1, 'Insights: 8 thema-chips + lijst');
  await at('#/lifestyle/THP-I-001');
  ok((await p.$$('#app .sec')).length === 6, 'Insight-detail: 6 secties + titel (7-delig)');
  await at('#/lifestyle/THP-D-001'); await p.waitForTimeout(600);
  ok(/Bericht/.test(await p.textContent('#app')) && await p.$('#app .prose b') && await p.$('#app .prose i'), 'Daily-detail: secties + veilige markdown (vet/cursief)');
  ok(await p.$('#cmd img.hero'), 'media via content-media signed URL');
  if (SHOTS) await p.screenshot({ path: SHOTS + '/v9-lifestyle-daily.png' });
  await at('#/lifestyle/THP-Q-001');
  ok(await p.$('#app .c-quote--hero'), 'Quote-detail');
  await at('#/lifestyle/THP-D-999');
  ok(/Niet gevonden/.test(await p.textContent('#app')), 'onbekende code: niet gevonden');
  await at('#/lifestyle/onzin');
  ok(p.url().endsWith('#/lifestyle'), 'onbekende sectie → #/lifestyle');
  await at('#/lifestyle/quotes'); if (SHOTS) await p.screenshot({ path: SHOTS + '/v9-lifestyle-quotes.png' });
  await at('#/instellingen/meldingen');
  ok(await p.$('#t-content') && /THP Content/.test(await p.textContent('#ptop')), 'Meldingen: aparte schakelaar THP Content');
  ok(await p.evaluate(() => !window.__xss) && !(await p.$('#app img[src=x]')), 'geen XSS uit content/quotes/kb');
  ok(errs.length === 0, 'geen console-/paginafouten/CSP' + (errs.length ? ': ' + JSON.stringify(errs) : ''));
  console.log(`${n - fail}/${n} geslaagd`); await b.close(); process.exit(fail ? 1 : 0);
})();
