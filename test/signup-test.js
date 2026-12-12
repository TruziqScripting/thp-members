/* Sign-up gate: de server (trigger enforce_approved_signup op auth.users) weigert een nieuw account zonder aanvraag met status 'goedgekeurd': HTTP 500, P0001.
   Paden: wachtwoord-signup toegestaan en geweigerd (P0001 en de GoTrue-variant 'Database error saving new user'); inloglink nieuw geweigerd, nieuw toegestaan en bestaand lid; bestaand lid logt in met wachtwoord. Geen controle vooraf.
   Eigen nep-client zonder sessie; niets gaat naar productie. NODE_PATH=/workspace/thp/node_modules node test/signup-test.js [repo-map] */
const { chromium } = require('playwright'), path = require('path'), { start } = require('/workspace/thp/serve.js');
const APP = path.resolve(process.argv[2] || path.join(__dirname, '..')), PORT = +(process.env.PORT || 8971), SHOT = process.env.SHOT || '';
const FAKE = `(() => { const L = window.SLOG = []; const ACC = ['nieuw.lid@test.nl'], EXIST = { 'bestaand@test.nl': 'GoedWachtwoord123' };
  const U = e => ({ id: 'u-' + e, email: e, user_metadata: {}, created_at: '2026-11-01T10:00:00Z' }); let session = null; const subs = [];
  const GATE = e => /^generiek/.test(e) ? { message: 'Database error saving new user', status: 500, code: 'unexpected_failure' } : { message: 'Account aanmaken kan alleen na een goedgekeurde aanvraag.', status: 500, code: 'P0001' };
  const thenable = () => { const p = new Proxy(function () {}, { get: (t, k) => k === 'then' ? (a, b) => Promise.resolve({ data: [], error: null, count: 0 }).then(a, b) : () => p, apply: () => p }); return p; };
  const client = { from: () => thenable(), channel: () => { const c = { on: () => c, subscribe: () => c, unsubscribe: () => Promise.resolve('ok') }; return c; }, removeChannel: () => Promise.resolve('ok'),
    storage: { from: () => ({ createSignedUrl: async () => ({ data: null, error: { message: 'x' } }) }) },
    rpc: async (fn, a) => { L.push({ k: 'rpc', fn, a }); if (fn === 'can_register') return window.RPC_MISSING ? { data: null, error: { message: 'function public.can_register(text) does not exist', code: '42883' } } : { data: ACC.includes(a.p_email), error: null }; return { data: null, error: { message: 'no', code: '42883' } }; },
    auth: { getSession: async () => ({ data: { session }, error: null }), getUser: async () => ({ data: { user: session && session.user }, error: null }),
      onAuthStateChange: cb => { subs.push(cb); return { data: { subscription: { unsubscribe() {} } } }; }, signOut: async () => ({ error: null }), updateUser: async () => ({ data: {}, error: null }), verifyOtp: async () => ({ data: {}, error: null }),
      signInWithOtp: async ({ email, options }) => { L.push({ k: 'otp', email, create: options.shouldCreateUser }); if (EXIST[email]) return { data: {}, error: null }; if (!options.shouldCreateUser) return { data: {}, error: { message: 'Signups not allowed for otp', status: 422 } }; return ACC.includes(email) ? { data: {}, error: null } : { data: {}, error: GATE(email) }; },
      signUp: async ({ email }) => { L.push({ k: 'signup', email }); return ACC.includes(email) ? { data: { user: U(email), session: null }, error: null } : { data: {}, error: GATE(email) }; },
      signInWithPassword: async ({ email, password }) => { L.push({ k: 'pw', email }); if (EXIST[email] !== password) return { data: {}, error: { message: 'Invalid login credentials', status: 400 } }; session = { user: U(email), access_token: 'x' }; subs.forEach(f => f('SIGNED_IN', session)); return { data: { user: session.user, session }, error: null }; } } };
  window.supabase = { createClient: () => client }; })();`;
let n = 0; const fail = []; const ok = (c, m) => { n++; if (!c) fail.push(m); };
(async () => {
  const srv = start(APP, PORT, '/'), b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const page = async (extra = {}) => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, serviceWorkers: 'block' });
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort()); await ctx.route(/vendor\/supabase-[\d.]+\.js/, r => r.fulfill({ contentType: 'text/javascript', body: FAKE }));
    await ctx.addInitScript(([e, m]) => { localStorage.setItem('thpm-theme', 'dark'); localStorage.setItem('thpm-login', m); if (e.missing) window.RPC_MISSING = true; }, [extra, extra.mode || 'pw']);
    const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.goto(`http://127.0.0.1:${PORT}/index.html#/login`); await p.waitForSelector('#lf form'); return { ctx, p, errs }; };
  const log = p => p.evaluate(() => window.SLOG), vis = (p, s) => p.$eval(s, e => !e.hidden && e.offsetParent !== null).catch(() => false);
  const signup = async (p, email, pw = 'Een-lang-wachtwoord-77') => { await p.click('[data-a=mode]'); await p.waitForSelector('[name=pw2]'); await p.fill('[name=email]', email); await p.fill('[name=pw]', pw); await p.fill('[name=pw2]', pw); await p.click('#fPw [type=submit]'); await p.waitForTimeout(700); };
  try {
    /* 1 geweigerd (P0001) */
    let { ctx, p, errs } = await page(); await signup(p, 'Onbekend@Test.nl');
    let L = await log(p); ok(L.some(x => x.k === 'signup' && x.email === 'onbekend@test.nl'), 'signUp gaat naar de server (geen controle vooraf), e-mail genormaliseerd');
    ok(await vis(p, '#fPw .gate') && /Je kunt pas een account maken nadat je aanvraag is goedgekeurd\./.test(await p.textContent('#fPw .gate')) && await p.$eval('#fPw .gate a', a => a.href === 'https://truziqscripting.github.io/thp-website/' && a.target === '_blank' && /noopener/.test(a.rel) && /Apply Now/.test(a.textContent)), 'geweigerd (P0001): melding met Apply Now-link naar de website');
    ok(await p.$eval('#fPw .err', e => e.hidden), 'geweigerd: geen losse foutregel naast de melding');
    const col = await p.$eval('.gate-msg', e => [getComputedStyle(e).color, getComputedStyle(e).borderTopColor]); ok(col.every(c => { const m = c.match(/[\d.]+/g); return m[0] === m[1] && m[1] === m[2]; }), 'melding zonder kleur (geen rood) ' + col.join(' '));
    if (SHOT) await p.screenshot({ path: SHOT + '-denied-dark.png' });
    ok(!errs.length, 'geweigerd: geen JS-fouten ' + errs.join('|')); await ctx.close();
    /* 2 geweigerd, GoTrue-variant */
    ({ ctx, p } = await page()); await signup(p, 'generiek@test.nl'); ok(await vis(p, '#fPw .gate'), "geweigerd ('Database error saving new user'): dezelfde melding"); await ctx.close();
    /* 3 toegestaan */
    ({ ctx, p, errs } = await page()); await signup(p, 'nieuw.lid@test.nl'); L = await log(p);
    ok(L.some(x => x.k === 'signup' && x.email === 'nieuw.lid@test.nl') && /Bevestig je account/.test(await p.textContent('#lf')) && !(await p.$('.gate-msg')), 'toegestaan (goedgekeurd): signUp en bevestigmail');
    if (SHOT) await p.screenshot({ path: SHOT + '-allowed-dark.png' }); await ctx.close();
    /* 4 inloglink: nieuw en niet goedgekeurd */
    ({ ctx, p } = await page({ mode: 'link' })); await p.fill('#fEmail [name=email]', 'vreemd@test.nl'); await p.click('#fEmail [type=submit]'); await p.waitForTimeout(700); L = await log(p);
    ok(L.some(x => x.k === 'otp' && x.create === true) && await vis(p, '#fEmail .gate') && !(await p.$('#fCode')), 'inloglink nieuw adres: server weigert, melding met Apply Now');
    if (SHOT) await p.screenshot({ path: SHOT + '-link-denied-dark.png' }); await ctx.close();
    /* 5 inloglink: bestaand lid */
    ({ ctx, p } = await page({ mode: 'link' })); await p.fill('#fEmail [name=email]', 'bestaand@test.nl'); await p.click('#fEmail [type=submit]'); await p.waitForTimeout(700);
    ok(await p.$('#fCode') && !(await p.$('.gate-msg')), 'inloglink bestaand lid: link verstuurd'); await ctx.close();
    /* 6 inloglink: goedgekeurd en nieuw */
    ({ ctx, p } = await page({ mode: 'link' })); await p.fill('#fEmail [name=email]', 'nieuw.lid@test.nl'); await p.click('#fEmail [type=submit]'); await p.waitForTimeout(700);
    ok(await p.$('#fCode'), 'inloglink goedgekeurd nieuw adres: link verstuurd'); await ctx.close();
    /* 7 bestaand lid logt in met wachtwoord */
    ({ ctx, p, errs } = await page()); await p.fill('[name=email]', 'bestaand@test.nl'); await p.fill('[name=pw]', 'GoedWachtwoord123'); await p.click('#fPw [type=submit]');
    await p.waitForFunction(() => location.hash === '#/home', null, { timeout: 8000 }).catch(() => {}); await p.waitForSelector('#fPw', { state: 'detached', timeout: 6000 }).catch(() => {}); L = await log(p);
    const hh = await p.evaluate(() => location.hash); ok(hh !== '#/login' && !(await p.$('#fPw')) && L.some(x => x.k === 'pw'), 'bestaand lid: inloggen met wachtwoord werkt (' + hh + ')');
    ok(!L.some(x => x.k === 'rpc'), 'geen RPC-aanroepen');
    ok(!errs.length, 'inloggen: geen JS-fouten ' + errs.join('|')); await ctx.close();
  } finally { await b.close(); srv.close && srv.close(); }
  if (fail.length) { console.log('FAIL (' + fail.length + '): ' + fail.join('; ')); process.exit(1); }
  console.log(`  ✓ sign-up gate ${n}/${n}`);
})().catch(e => { console.log('FAIL: ' + e.message); process.exit(1); });
