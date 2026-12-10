/* Kaarten v2 (THP Academy › THP Tools + Persoonlijk) in de echte THP Members-app met de nep-Supabase-client (geen netwerk, geen DB, service worker geblokkeerd).
   Controleert op 390×844 licht en donker: gelijke hoogtes, 2 kolommen, geen overloop, losse laatste kaart over de volle breedte, geen chevron,
   nummers 01–07, één sub-regel per kaart (Persoonlijk uit THPM.toolsProgress), balkjes, alleen zwart-wit, hover/druk, reduced motion; en 3/4 kolommen op desktop.
   NODE_PATH=/workspace/thp/node_modules node test/cards-test.js [repo-map] */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { start } = require('/workspace/thp/serve.js');
const APP = path.resolve(process.argv[2] || path.join(__dirname, '..')), PORT = +(process.env.PORT || 8962);
let n = 0; const ok = (c, m) => { n++; if (!c) throw new Error('FAIL: ' + m); console.log('  ✓ ' + m); };
/* Gedeelde meting van de Academy-kaarten (.ac-hub > .ac-card), draait in de pagina. Geeft per raster: aantal, kolommen, hoogtes,
   overloop, volle breedte van een losse laatste kaart, chevrons, nummers, sub-regels, afgekapte titels, kleuren (alleen grijstinten). */
function cardsCheck() {
  const neutral = c => { const m = c.match(/[\d.]+/g); return !m || (m[0] === m[1] && m[1] === m[2]) || (m.length === 4 && +m[3] === 0); };
  const box = e => e.getBoundingClientRect();
  return [...document.querySelectorAll('#app .ac-hub')].map(g => {
    const c = [...g.children].filter(x => x.matches('.ac-card')), gb = box(g), last = c[c.length - 1];
    const cols = getComputedStyle(g).gridTemplateColumns.split(' ').length;
    const cs = c.map(x => getComputedStyle(x));
    return {
      n: c.length, cols, h: [...new Set(c.map(x => Math.round(box(x).height)))], w: [...new Set(c.map(x => Math.round(box(x).width)))],
      over: c.filter(x => { const p = box(x); return x.scrollWidth > x.clientWidth + 1 || x.scrollHeight > x.clientHeight + 1 || [...x.children].filter(k => k.getClientRects().length).some(k => { const r = box(k); return r.right > p.right + .5 || r.bottom > p.bottom + .5 || r.left < p.left - .5 || r.top < p.top - .5; }); }).map(x => x.getAttribute('href')),
      clipped: c.filter(x => { const l = x.querySelector('.thp-tile__label'); return !l || l.scrollHeight > l.clientHeight + 1; }).map(x => x.getAttribute('href')),
      lastFull: last ? (c.length % cols === 1 ? Math.abs(box(last).width - gb.width) < 1 : true) : null,
      chev: g.querySelectorAll('.ht-go, .ic-chev').length,
      nr: c.map(x => { const n = x.querySelector('.ac-nr'); return n && n.offsetParent !== null ? n.textContent : ''; }),
      sub: c.map(x => ((x.querySelector('.thp-tile__sub') || {}).textContent || '').trim()),
      bars: c.map(x => { const b = x.querySelector('.ac-prog'); return b && !b.classList.contains('is-off') ? (b.firstElementChild.style.width || '') : null; }),
      small: c.filter(x => box(x).height < 44 || box(x).width < 44).length,
      panel: (() => { const d = document.createElement('div'); d.style.background = 'var(--panel)'; g.append(d); const v = getComputedStyle(d).backgroundColor; d.remove(); return v; })(),
      bg: [...new Set(cs.map(s => s.backgroundColor))], fg: [...new Set(cs.map(s => s.color))],
      grey: c.every(x => [x, ...x.querySelectorAll('*')].every(e => { const s = getComputedStyle(e); return neutral(s.color) && neutral(s.backgroundColor) && neutral(s.borderTopColor); })),
      tr: cs[0] && cs[0].transitionProperty, dur: cs[0] && cs[0].transitionDuration
    };
  });
}

(async () => {
  const srv = start(APP, PORT, '/'), b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }), errs = [], net = [];
  const open = async (theme, width = 390) => {
    const ctx = await b.newContext({ viewport: { width, height: 844 }, serviceWorkers: 'block', timezoneId: 'Europe/Amsterdam' });
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => { net.push(r.request().url()); r.abort(); });
    await ctx.route(/vendor\/supabase-[\d.]+\.js/, r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(__dirname, 'fake-supabase.js'), 'utf8') }));
    await ctx.addInitScript(t => { try { localStorage.setItem('thpm-theme', t); } catch (e) {} }, theme);
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
    await p.goto(`http://127.0.0.1:${PORT}/index.html#/home`); await p.waitForSelector('.thp-tile[data-id=academy]');
    await p.evaluate(async () => { const s = FAKE_CLIENT, T = THPM.toolsDate ? THPM.toolsDate.today() : new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam' }).format(new Date());
      const { data: h } = await s.from('habits').insert([{ title: 'Water' }, { title: 'Lopen' }]).select(); await s.from('habit_logs').insert({ habit_id: h[0].id, done_on: T });
      await s.from('todos').insert([{ title: 'a' }, { title: 'b', due_date: '2020-01-01' }]); await s.from('notes').insert({ title: 'n', body: 'x' });
      for (const [tool, entry_id, data] of [['challenge', 'c01', { st: { s: 'Voltooid' } }], ['story', 's1', { id: 's1', title: 'x', date: T, status: 'Afgerond', steps: {} }], ['shock', 'k1', { id: 'k1', title: 'x', date: T, status: 'Bezig', steps: {} }]])
        await s.from('member_academy_entries').upsert({ id: tool + ':' + entry_id, member_id: 'u-omar', tool, entry_id, data, deleted: false }); });
    await p.evaluate(() => { location.hash = '#/academy/tools'; }); await p.waitForSelector('a.ac-card[href="#/a/notes"]');
    await p.waitForFunction(() => /vandaag/.test(document.querySelector('.ac-card[data-id=habits] [data-line]').textContent)); await p.waitForTimeout(300);
    return { ctx, p };
  };
  try {
    for (const theme of ['light', 'dark']) {
      console.log(`· 390×844 ${theme}`);
      const { ctx, p } = await open(theme), [tools, pers] = await p.evaluate(cardsCheck), all = [tools, pers];
      ok(tools.n === 7 && pers.n === 3, 'THP Tools: 7 Academy-kaarten + 3 Persoonlijk');
      ok(all.every(g => g.cols === 2), '2 kolommen op 390px');
      ok(tools.h.length === 1 && pers.h.length === 1 && tools.h[0] === pers.h[0] && tools.h[0] <= 120, 'alle kaarten even hoog en compact: ' + tools.h + ' / ' + pers.h);
      ok(all.every(g => !g.over.length && !g.clipped.length), 'geen overloop, titels passen in 2 regels');
      ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'geen horizontale scroll');
      ok(tools.lastFull && pers.lastFull, 'losse laatste kaart (Daily Reflection, Notes) over de volle breedte');
      ok(all.every(g => !g.chev), 'geen losse chevron');
      ok(tools.nr.every(x => !x) && pers.nr.every(x => !x), 'geen zichtbare nummering op de kaarten (v18, zoals CC v47)');
      ok(all.every(g => g.sub.every(Boolean)), 'elke kaart heeft één sub-regel: ' + tools.sub.join(' | '));
      ok(/^1\/25 voltooid$/.test(tools.sub[1]) && tools.bars[1] === '4%' && tools.sub[4] === '0/1 afgerond' && tools.sub[5] === '1/1 afgerond' && tools.bars[5] === '100%', 'Challenges 1/25 (balk 4%) en Shock/Story x/y afgerond, met balkje');
      ok(pers.sub.join('|') === '1/2 vandaag, 1 d reeks|2 open, 1 te laat|1 note' && pers.bars[0] === '50%' && pers.bars[1] === null, 'Persoonlijk uit THPM.toolsProgress (zelfde teksten als de Tools-hub), balkje bij Habit tracker: ' + pers.sub.join(' | '));
      ok(all.every(g => !g.small), 'tikdoelen ≥ 44px');
      ok(all.every(g => g.grey) && tools.bg.every(c => c === tools.panel), 'alleen zwart-wit/grijs, kaart volgt --panel van THP OS & CC (kaart ' + tools.bg + ', --panel ' + tools.panel + ')');
      ok(/transform/.test(tools.tr), 'transitie op transform');
      const sel = '.ac-card[href="#/academy/map"]', tf = () => p.$eval(sel, e => getComputedStyle(e).transform);
      await p.hover(sel); await p.waitForTimeout(250); const hv = await tf();
      await p.mouse.down(); await p.waitForTimeout(250); const pr = await tf(); await p.mouse.move(2, 2); await p.mouse.up();   // weg van de kaart loslaten = geen klik
      ok(/matrix\(1, 0, 0, 1, 0, -2\)/.test(hv) && /matrix\(0\.98, 0, 0, 0\.98/.test(pr), `hover tilt 2px, druk scale(.98) (${hv} · ${pr})`);
      await p.emulateMedia({ reducedMotion: 'reduce' }); await p.hover(sel); await p.waitForTimeout(200);
      ok(await tf() === 'none' && await p.$eval(sel, e => getComputedStyle(e).transitionProperty) === 'none', 'reduced motion: geen beweging');
      await p.evaluate(() => { location.hash = '#/academy'; }); await p.waitForSelector('a.thp-tile--wide[href="#/academy/tools"]'); await p.waitForTimeout(300);
      const wide = await p.evaluate(() => [...document.querySelectorAll('#app .thp-tile--wide')].map(a => { const l = a.querySelector('.thp-tile__label').getBoundingClientRect(), s = a.querySelector('.thp-tile__sub').getBoundingClientRect(); return { h: Math.round(a.getBoundingClientRect().height), dx: Math.round(s.left - l.left), below: s.top >= l.bottom - 1 }; }));
      ok(wide.length === 3 && wide.every(w => w.dx === 0 && w.below && w.h === wide[0].h), 'THP Academy: Courses, THP Tools en Fundament even hoog, sub-regel onder de titel ' + JSON.stringify(wide));
      await ctx.close();
    }
    for (const [w, cols] of [[700, 3], [1024, 4]]) {
      const { ctx, p } = await open('light', w), g = await p.evaluate(cardsCheck);
      ok(g.every(x => x.cols === cols && !x.over.length && x.h.length === 1 && x.lastFull), `${w}px: ${cols} kolommen, even hoog, geen overloop (${g.map(x => x.n + '×' + x.h).join(' / ')})`);
      await ctx.close();
    }
    ok(!errs.length, 'geen console-/paginafouten ' + JSON.stringify(errs));
    ok(net.every(u => !/supabase\.co/.test(u)), 'niets naar live Supabase (service worker geblokkeerd, extern verkeer afgebroken)');
    console.log(`${n}/${n} geslaagd`);
  } catch (e) { console.error(e.message); process.exitCode = 1; } finally { await b.close(); srv.close(); }
})();
