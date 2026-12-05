/* Alle 14 gepubliceerde lessen (echte teksten uit de database, 5 dec 2026) in de lezer: tekst-only (geen foto of afbeelding), echte koppen, linkregels als nette rijen,
   geen zichtbare '#', '#/', '](', '**' of '- ' in de tekst. NODE_PATH=/workspace/thp/node_modules node test/lessons-live-test.js [repo-map] */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { start } = require('/workspace/thp/serve.js');
const APP = path.resolve(process.argv[2] || path.join(__dirname, '..')), PORT = +(process.env.PORT || 8962), SHOT = process.env.SHOT || '';
const FX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/live-lessons-14.json'), 'utf8')), KB = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/kb-kader.json'), 'utf8')).docs;
const FAKE = fs.readFileSync(path.join(__dirname, 'fake-supabase.js'), 'utf8');
let n = 0; const fail = []; const ok = (c, m) => { n++; if (!c) fail.push(m); };
(async () => {
  const srv = start(APP, PORT, '/'), b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, serviceWorkers: 'block' });
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  await ctx.route(/vendor\/supabase-[\d.]+\.js/, r => r.fulfill({ contentType: 'text/javascript', body: FAKE }));
  await ctx.addInitScript(([fx, kb]) => { window.FAKE_COURSE_DB = fx; window.FAKE_AS = 'm1'; window.FAKE_KB = kb; localStorage.setItem('thpm-theme', 'dark'); }, [FX, KB]);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(`http://127.0.0.1:${PORT}/index.html#/academy/courses`); await p.waitForSelector('#app h1');
  const slug = id => FX.courses.find(c => c.id === id).slug;
  let k = 0;
  for (const l of FX.course_lessons) {
    k++; await p.evaluate(h => { location.hash = h; }, '#/academy/courses'); await p.waitForTimeout(150);
    await p.evaluate(h => { location.hash = h; }, `#/academy/courses/${slug(l.course_id)}/${l.id}`); await p.waitForSelector('.reader .lesson'); await p.waitForTimeout(250);
    const r = await p.evaluate(() => { const rd = document.querySelector('.reader'), ls = document.querySelector('.reader .lesson');
      return { txt: rd.innerText, imgs: rd.querySelectorAll('img, picture, video, iframe, svg.li-cover, .li-cover').length, h: [...ls.querySelectorAll('h2,h3,h4')].map(x => x.tagName + ':' + x.textContent.trim()), rows: ls.querySelectorAll('a.li.ws').length,
        hrefs: [...ls.querySelectorAll('a')].map(a => a.getAttribute('href')), rowTxt: [...ls.querySelectorAll('a.li.ws')].map(a => a.innerText.replace(/\s+/g, ' ').trim()), all: document.querySelector('#app').innerText }; });
    const t = `${l.module} ${l.title}`, body = l.body, hs = (body.match(/^#{2,4}\s+\S/gm) || []).length, links = (body.match(/^[-*]\s+[^:#\n]+:\s*#\//gm) || []).length;
    ok(r.imgs === 0, `${t}: geen foto of afbeelding (${r.imgs})`);
    ok(!/#/.test(r.txt), `${t}: geen zichtbare # (${(r.txt.match(/.{0,20}#.{0,20}/) || [''])[0].replace(/\n/g, ' ')})`);
    ok(!/\]\(|\*\*|\[[^\]\n]+\]|^\s*[-*] /m.test(r.txt), `${t}: geen markdown-resten (${(r.txt.match(/.{0,20}(\]\(|\*\*).{0,20}/) || [''])[0]})`);
    ok(r.h.length === hs && hs > 0, `${t}: ${hs} koppen als echte koppen (${r.h.length})`);
    ok(r.rows >= links, `${t}: ${links} linkregels als rij (${r.rows})`);
    ok(r.rowTxt.every(x => !/#\/|\//.test(x)), `${t}: geen route in linkrijen`);
    ok(r.hrefs.every(h => /^#\/[a-z0-9\/_-]+$/i.test(h) || /^https:\/\//.test(h)), `${t}: alle hrefs in-app of https`);
    if (SHOT && (k === 2 || k === 8)) await p.screenshot({ path: `${SHOT}-${k}-dark.png`, fullPage: true });
  }
  await b.close(); srv.close && srv.close();
  ok(!errs.length, 'geen JS-fouten ' + errs.join('|'));
  if (fail.length) { console.log('FAIL (' + fail.length + '): ' + fail.slice(0, 14).join('; ')); process.exit(1); }
  console.log(`  ✓ 14 live lessen ${n}/${n}`);
})().catch(e => { console.log('FAIL: ' + e.message); process.exit(1); });
