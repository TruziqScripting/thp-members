/* Feed (aankondigingen leader) + Chat (lid ↔ leader). Nep-Supabase + fake-community (doel-RLS), SW geblokkeerd, geen netwerk.
   NODE_PATH=/workspace/thp/node_modules node test/feed-test.js [repo-map] [screenshot-map] */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { start } = require('/workspace/thp/serve.js');
const APP = path.resolve(process.argv[2] || path.join(__dirname, '..')), OUT = process.argv[3] || '', PORT = +(process.env.PORT || 8987);
const FAKE = fs.readFileSync(path.join(__dirname, 'fake-supabase.js'), 'utf8') + '\n' + fs.readFileSync(path.join(__dirname, 'fake-community.js'), 'utf8');
let fails = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) fails++; };
(async () => {
  const srv = start(APP, PORT, '/'), b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const open = async (role, theme = 'light') => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, serviceWorkers: 'block' });
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
    await ctx.route(/vendor\/supabase-[\d.]+\.js/, r => r.fulfill({ contentType: 'text/javascript', body: FAKE }));
    await ctx.addInitScript(([r, t]) => { window.FAKE_ROLE = r; localStorage.setItem('thpm-theme', t); }, [role, theme]);
    const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(`http://127.0.0.1:${PORT}/index.html#/feed`); await p.waitForSelector('.fd-list .fd-row');
    return { ctx, p, errs };
  };
  const shot = (p, n) => OUT ? p.screenshot({ path: path.join(OUT, n) }) : null;
  const go = async (p, h, sel) => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForSelector(sel); await p.waitForTimeout(250); };
  try {
    console.log('· lid');
    let { ctx, p, errs } = await open('lid');
    let s = await p.evaluate(() => ({ rows: [...document.querySelectorAll('.fd-list .fd-row')].map(r => r.dataset.id || 'c'), first: document.querySelector('.fd-row b').textContent,
      comp: !!document.querySelector('#fdNew, .compose, #cp'), txt: document.body.innerText }));
    ok(s.rows[0] === 'p1' && s.first === 'Welkom bij THP', 'vastgezette aankondiging bovenaan, titel uit eerste regel');
    ok(s.rows.indexOf('p3') < s.rows.indexOf('p2'), 'daarna nieuwste eerst');
    ok(!s.rows.includes('p4') && !/Verborgen test/.test(s.txt), 'verborgen post niet zichtbaar voor lid');
    ok(!s.comp, 'geen plaats-/composer-knop voor leden');
    await shot(p, 'feed-member-list.png');
    await p.click('.fd-row[data-id="p2"] [data-act="like"]'); await p.waitForTimeout(200);
    ok(await p.evaluate(() => FAKE_CLOG.some(x => x.t === 'feed_likes' && x.op === 'insert' && x.v.post_id === 'p2')), 'lid kan liken');
    await go(p, '#/feed/p1', '.fd-post');
    s = await p.evaluate(() => ({ h: (document.querySelector('.fd-h') || {}).textContent, link: (document.querySelector('.fd-link') || {}).getAttribute && document.querySelector('.fd-link').getAttribute('href'), body: document.querySelector('.fd-body').innerText }));
    ok(s.h === 'Welkom bij THP' && s.link === '#/academy' && !/#\/academy/.test(s.body), 'detail: titel, tekst en deeplink-rij (#/academy)');
    await p.fill('#cf input', 'Mooi!'); await p.click('#cf button'); await p.waitForTimeout(250);
    ok(await p.evaluate(() => FAKE_COMM.feed_comments.some(c => c.body === 'Mooi!' && c.member_id === 'u-omar')) && /Mooi!/.test(await p.textContent('#cm')), 'lid kan reageren');
    await shot(p, 'feed-member-post.png');
    const ins = await p.evaluate(async () => (await FAKE_CLIENT.from('feed_posts').insert({ member_id: 'u-omar', body: 'x' })).error);
    ok(!!ins, 'lid-post wordt door (nep-)RLS geweigerd');
    console.log('· lid · chat');
    await go(p, '#/chat', '.msgs .msg');
    s = await p.evaluate(() => ({ title: document.querySelector('.chat-title').textContent, txt: document.body.innerText, back: !!document.querySelector('.page .app-back') }));
    ok(s.title === 'Leader' && /Laat hier weten/.test(s.txt), 'Chat = één gesprek met de leader');
    ok(!/GEHEIM|Algemeen|Sara/.test(s.txt), 'geen groepskanalen of andere leden zichtbaar');
    await p.fill('#cmp input', 'Hoi leader'); await p.click('#cmp button'); await p.waitForTimeout(250);
    ok(await p.evaluate(() => FAKE_COMM.chat_messages.some(m => m.body === 'Hoi leader' && m.channel_id === 'dm-omar')), 'bericht gaat naar het eigen dm-kanaal');
    await shot(p, 'feed-chat-member.png');
    ok(!errs.length, 'geen JS-fouten (lid)' + (errs.length ? ': ' + errs.join('; ') : '')); await ctx.close();

    console.log('· lid · donker');
    ({ ctx, p, errs } = await open('lid', 'dark')); await shot(p, 'feed-member-list-dark.png');
    ok(await p.evaluate(() => getComputedStyle(document.body).backgroundColor === 'rgb(0, 0, 0)'), 'donker thema zwart'); await ctx.close();

    console.log('· admin');
    ({ ctx, p, errs } = await open('admin'));
    ok(await p.$('#fdNew') !== null, 'admin ziet "Nieuw"');
    await p.click('#fdNew'); await p.waitForSelector('.fd-sheet');
    await p.fill('.fd-sheet [name=t]', 'Event zaterdag'); await p.fill('.fd-sheet [name=b]', 'Samen trainen om 10:00.'); await p.fill('.fd-sheet [name=l]', '#/events');
    await p.check('.fd-sheet [name=a]', { force: true }); await p.waitForTimeout(450); await shot(p, 'feed-admin-compose.png');
    await p.click('.fd-sheet [type=submit]'); await p.waitForTimeout(800);
    const np = await p.evaluate(() => FAKE_COMM.feed_posts.find(x => /^Event zaterdag/.test(x.body)));
    ok(np && np.body === 'Event zaterdag\n\nSamen trainen om 10:00.\n\n#/events' && np.announcement === true, 'admin plaatst update (titel, tekst, link, aankondiging = push)');
    await go(p, '#/chat', '.list .li');
    s = await p.evaluate(() => [...document.querySelectorAll('.list .li b')].map(x => x.textContent));
    ok(s.length === 2 && s.includes('Sara') && !s.includes('Algemeen'), 'admin: lijst met gesprekken per lid, geen groepen');
    await shot(p, 'feed-chat-admin.png');
    await go(p, '#/chats/dm-sara', '.msgs .msg');
    ok(await p.evaluate(() => location.hash === '#/chat/dm-sara' && document.querySelector('.chat-title').textContent === 'Sara' && /bericht van Sara/.test(document.querySelector('.msgs').innerText)), 'oude link #/chats/<id> → #/chat/<id> opent het gesprek');
    ok(!errs.length, 'geen JS-fouten (admin)' + (errs.length ? ': ' + errs.join('; ') : '')); await ctx.close();
  } finally { await b.close(); srv.close && srv.close(); }
  console.log(fails ? `FAIL (${fails})` : 'OK feed + chat'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL: ' + e.stack); process.exit(1); });
