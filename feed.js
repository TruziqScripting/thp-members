/* THP Members · Feed: aankondigingskanaal van de leader. Alleen admin plaatst (RLS: leader/admin; aankondiging/vastzetten alleen admin).
   Leden lezen, liken en reageren. Nieuwste eerst, vastgezet/aankondiging bovenaan, realtime via supabase_realtime (feed_posts/likes/comments).
   Post-opmaak (zolang feed_posts geen title/link-kolommen heeft): eerste regel + lege regel = titel, laatste losse regel met een URL of #/-deeplink = link. */
'use strict';
window.THPM_FEED = ctx => {
const { sb, S, $, q, esc, ic, empty, backBtn, sheet, toast, go, names, nm, isAdmin, timeAgo, hhmm, text, live, debounce, fmtDate, initials, bodyText, CLEAN } = ctx;
const mt = parts => parts.filter(Boolean).map(x => `<span>${esc(x)}</span>`).join('');   // metaregel zonder scheidingstekens (CSS .mt)
const PILL = ['Academy', 'Lifestyle', 'Movement', 'Apparel'];
const pinnedOf = p => !!(p.announcement || p.is_announcement || p.pinned);
const FD_LINK = /^(https:\/\/\S+|\.?\/?#\/[\w\/-]*)$/;
function fdParse(body) {
  const parts = String(body || '').replace(/\r/g, '').trim().split(/\n{2,}/);
  let title = '', link = '';
  if (parts.length > 1 && FD_LINK.test(parts[parts.length - 1].trim())) link = parts.pop().trim();
  if (parts.length > 1 && parts[0].length <= 90 && !parts[0].includes('\n')) title = parts.shift();
  return { title, text: parts.join('\n\n'), link };
}
const fdHref = l => /^https:\/\//.test(l) ? l : '#/' + l.replace(/^\.?\/?#\//, '');
const fdLinkHtml = l => l ? `<a class="fd-link" href="${esc(fdHref(l))}"${/^https:/.test(l) ? ' target="_blank" rel="noopener"' : ''}>${ic('link')}<span>${esc(/^https:/.test(l) ? l.replace(/^https:\/\/(www\.)?/, '').slice(0, 48) : 'Openen')}</span>${ic('chev')}</a>` : '';
async function feedItems(pillar) {
  let pq = sb.from('feed_posts').select('*').order('created_at', { ascending: false }).limit(50);
  let cq = sb.from('content').select('id,kind,title,body,pillar,published_at').order('published_at', { ascending: false }).limit(30);
  if (pillar) { pq = pq.eq('pillar', pillar); cq = cq.eq('pillar', pillar); }
  const [pr, cr] = await Promise.all([q(pq), q(cq)]);
  const posts = pr.data || [], ids = posts.map(p => p.id);
  const likes = {}, mine = new Set(), comm = {};
  if (ids.length) {
    const [lr, kr] = await Promise.all([q(sb.from('feed_likes').select('post_id,member_id').in('post_id', ids)), q(sb.from('feed_comments').select('post_id,hidden').in('post_id', ids))]);
    (lr.data || []).forEach(l => { likes[l.post_id] = (likes[l.post_id] || 0) + 1; if (l.member_id === S.user.id) mine.add(l.post_id); });
    (kr.data || []).filter(c => !c.hidden).forEach(c => { comm[c.post_id] = (comm[c.post_id] || 0) + 1; });
    await names(posts.map(p => p.member_id));
  }
  const items = posts.map(p => ({ t: 'post', at: p.created_at, pin: pinnedOf(p), p, likes: likes[p.id] || 0, liked: mine.has(p.id), comments: comm[p.id] || 0 }))
    .concat((cr.data || []).map(c => ({ t: 'content', at: c.published_at, pin: false, c })));
  return items.sort((a, b) => (b.pin - a.pin) || (new Date(b.at) - new Date(a.at)));
}
function postHtml(it, detail) {
  if (it.t === 'content') {
    const c = it.c, b = c.body || {};
    return `<a class="fd-row" href="#/content/${c.id}"><span class="fd-ic">${ic('content')}</span><span class="fd-tx"><b>${esc(c.title)}</b>${bodyText(b) ? `<span class="fd-snip">${esc(bodyText(b).slice(0, 140))}</span>` : ''}<small class="mt">${mt([c.kind, c.pillar, c.published_at && timeAgo(c.published_at)])}</small></span>${ic('chev')}</a>`;
  }
  const p = it.p, mod = isAdmin() || p.member_id === S.user.id, d = fdParse(p.body);
  const meta = mt([nm(p.member_id), timeAgo(p.created_at), p.pillar]);
  const foot = `<span class="fd-foot"><button type="button" data-act="like" class="${it.liked ? 'on' : ''}" aria-label="Like">${ic('heart')}<span>${it.likes || ''}</span></button>${detail ? '' : `<a href="#/feed/${p.id}" aria-label="Reacties">${ic('comment')}<span>${it.comments || ''}</span></a>`}${mod ? `<button class="fd-more" type="button" data-act="pmenu" aria-label="Meer">${ic('more')}</button>` : ''}</span>`;
  if (detail) return `<article class="fd-post${it.pin ? ' pinned' : ''}${p.hidden ? ' hid' : ''}" data-id="${p.id}"><small class="fd-meta mt">${it.pin ? `${ic('pin')} ` : ''}${meta}${p.hidden ? '<span>Verborgen</span>' : ''}</small>
    ${d.title ? `<h1 class="h1 fd-h">${esc(d.title)}</h1>` : ''}<div class="fd-body allow-select">${text(d.text)}</div>
    ${p.image_url && /^https:\/\//.test(p.image_url) ? `<img class="post-img" src="${esc(p.image_url)}" alt="" loading="lazy">` : ''}${fdLinkHtml(d.link)}${foot}</article>`;
  return `<div class="fd-row${it.pin ? ' pinned' : ''}${p.hidden ? ' hid' : ''}" data-id="${p.id}"><a class="fd-hit" href="#/feed/${p.id}" aria-label="Openen"></a><span class="fd-ic">${ic(it.pin ? 'pin' : 'feed')}</span>
    <span class="fd-tx"><b>${esc(d.title || d.text.split('\n')[0].slice(0, 90))}</b>${d.title || d.text.includes('\n') || d.text.length > 90 ? `<span class="fd-snip">${esc((d.title ? d.text : d.text.slice(d.text.split('\n')[0].length)).trim().slice(0, 160))}</span>` : ''}<small class="mt">${meta}${d.link ? '<span>' + ic('link', 'ic fd-li') + '</span>' : ''}${p.hidden ? '<span>Verborgen</span>' : ''}</small>${foot}</span></div>`;
}
function bindPosts(root, items, reload) {
  root.onclick = async e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const card = b.closest('[data-id]'), it = items.find(x => x.t === 'post' && x.p.id === card.dataset.id); if (!it) return;
    e.preventDefault();
    if (b.dataset.act === 'like') {
      const on = !it.liked; it.liked = on; it.likes += on ? 1 : -1; b.classList.toggle('on', on); b.querySelector('span').textContent = it.likes || '';
      const r = on ? await q(sb.from('feed_likes').insert({ post_id: it.p.id, member_id: S.user.id })) : await q(sb.from('feed_likes').delete().eq('post_id', it.p.id).eq('member_id', S.user.id));
      if (r.error) { toast('Mislukt'); reload(); }
    } else if (b.dataset.act === 'pmenu') {
      const p = it.p, opts = [];
      if (isAdmin()) { opts.push(p.pinned ? ['unpin', 'Losmaken'] : ['pin', 'Vastzetten']); opts.push(p.hidden ? ['unhide', 'Zichtbaar maken'] : ['hide', 'Verbergen']); }
      opts.push(['del', 'Verwijderen']);
      const v = await sheet(opts.map(o => `<button class="btn ${o[0] === 'del' ? 'btn-danger' : 'btn-outline'} btn-block" data-v="${o[0]}">${o[1]}</button>`).join('') + `<button class="btn btn-ghost btn-block" data-v="">Annuleren</button>`);
      if (!v) return;
      const r = v === 'del' ? await q(sb.from('feed_posts').delete().eq('id', p.id)) : v === 'pin' || v === 'unpin' ? await q(sb.from('feed_posts').update({ pinned: v === 'pin' }).eq('id', p.id)) : await q(sb.from('feed_posts').update({ hidden: v === 'hide' }).eq('id', p.id));
      toast(r.error ? 'Mislukt' : v === 'del' ? 'Verwijderd' : 'Bijgewerkt'); if (v === 'del' && /^#\/feed\/./.test(location.hash)) go('#/feed'); else reload();
    }
  };
}
async function viewFeed(el, m) {
  const id = m && m[1] ? m[1].slice(1) : '';
  if (id) return viewPost(el, id);
  const pill = sessionStorage.getItem('thpm-pill') || '';
  el.classList.add('fd-page');
  el.innerHTML = `<div class="fd-top"><h1 class="h1">Feed</h1>${isAdmin() ? `<button class="btn btn-primary btn-sm" type="button" id="fdNew">${ic('plus')}Nieuw</button>` : ''}</div>
    <div class="chips scroll" id="pf">${[''].concat(PILL).map(p => `<button type="button" class="chip${p === pill ? ' on' : ''}" data-p="${p}">${p || 'Alles'}</button>`).join('')}</div>
    <div id="fl"><div class="skel"></div></div>
    <div class="list fd-more-l"><a class="li" href="#/pulse"><span class="li-ic">${ic('pulse')}</span><span class="li-tx"><b>Daily Pulse</b></span>${ic('chev')}</a><a class="li" href="#/events"><span class="li-ic">${ic('events')}</span><span class="li-tx"><b>Events</b></span>${ic('chev')}</a></div>`;
  const fl = $('#fl', el); let items = [];
  const load = async () => { items = await feedItems(pill); if (!fl.isConnected) return; fl.innerHTML = items.length ? `<div class="list fd-list">${items.map(it => postHtml(it)).join('')}</div>` : empty('feed', 'Nog geen updates'); };
  const reload = debounce(() => load().then(() => bindPosts(fl, items, reload)), 400);
  await load(); bindPosts(fl, items, reload);
  $('#pf', el).onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; sessionStorage.setItem('thpm-pill', b.dataset.p); viewFeed(el); };
  const nb = $('#fdNew', el); if (nb) nb.onclick = () => fdCompose(reload);
  live('feed', [{ table: 'feed_posts' }, { table: 'feed_likes' }, { table: 'feed_comments' }], reload);
}
/* alleen admin: snelle post vanuit de ledenapp (het volledige paneel staat in het CC) */
async function fdCompose(done) {
  if (!isAdmin()) return;
  const v = await new Promise(res => {
    const d = document.createElement('div'); d.className = 'sheet-wrap';
    d.innerHTML = `<form class="sheet fd-sheet" role="dialog" aria-modal="true" aria-label="Nieuwe update"><input class="fd-in" name="t" maxlength="90" placeholder="Titel"><textarea class="fd-in" name="b" rows="4" maxlength="4000" placeholder="Bericht" required></textarea><input class="fd-in" name="l" maxlength="300" placeholder="Link (optioneel)" inputmode="url">
      <label class="fd-sw"><span>Aankondiging + push</span><span class="switch"><input type="checkbox" name="a"><i></i></span></label><label class="fd-sw"><span>Vastzetten</span><span class="switch"><input type="checkbox" name="p"><i></i></span></label>
      <button class="btn btn-primary btn-block" type="submit">Plaatsen</button><button class="btn btn-ghost btn-block" type="button" data-x>Annuleren</button></form>`;
    document.body.appendChild(d); requestAnimationFrame(() => d.classList.add('open'));
    const f = d.querySelector('form'), close = x => { d.classList.remove('open'); setTimeout(() => d.remove(), 200); res(x); };
    d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-x]')) close(null); });
    f.onsubmit = e => { e.preventDefault(); close({ t: f.t.value.trim(), b: f.b.value.trim(), l: f.l.value.trim(), a: f.a.checked, p: f.p.checked }); };
  });
  if (!v || !v.b) return;
  if (v.l && !FD_LINK.test(v.l)) { toast('Link moet met https:// of #/ beginnen'); return; }
  const body = [v.t, v.b, v.l].filter(Boolean).join('\n\n');
  const r = await q(sb.from('feed_posts').insert({ member_id: S.user.id, body, announcement: v.a, pinned: v.p }));
  toast(r.error ? 'Plaatsen mislukt' : 'Geplaatst'); if (!r.error) done();
}
async function viewPost(el, id) {
  el.innerHTML = backBtn('#/feed', 'Feed') + `<div id="pp"><div class="skel"></div></div><div class="sec">Reacties</div><div id="cm"></div>
    <form class="composer inline" id="cf"><input name="m" maxlength="2000" autocomplete="off" placeholder="Reageer"><button class="btn btn-primary send" type="submit" aria-label="Versturen">${ic('send')}</button></form>`;
  const pp = $('#pp', el), cm = $('#cm', el);
  let items = [];
  const loadPost = async () => {
    const r = await q(sb.from('feed_posts').select('*').eq('id', id).maybeSingle());
    if (!r.data) { pp.innerHTML = empty('feed', 'Niet gevonden'); $('#cf', el).hidden = true; return; }
    const lr = await q(sb.from('feed_likes').select('member_id').eq('post_id', id));
    await names([r.data.member_id]);
    items = [{ t: 'post', p: r.data, pin: pinnedOf(r.data), likes: (lr.data || []).length, liked: (lr.data || []).some(l => l.member_id === S.user.id) }];
    pp.innerHTML = postHtml(items[0], true); bindPosts(pp, items, () => loadPost());
  };
  const loadComments = async () => {
    const r = await q(sb.from('feed_comments').select('*').eq('post_id', id).order('created_at'));
    const rows = r.data || []; await names(rows.map(c => c.member_id));
    if (!cm.isConnected) return;
    cm.innerHTML = rows.length ? `<div class="list">${rows.map(c => `<div class="li cmt${c.hidden ? ' hid' : ''}" data-cid="${c.id}"><span class="avatar sm">${esc(initials(nm(c.member_id)))}</span><span class="li-tx wrap"><b>${esc(nm(c.member_id))} <small class="mute mt"><span>${esc(timeAgo(c.created_at))}</span>${c.hidden ? '<span>Verborgen</span>' : ''}</small></b><span class="allow-select">${text(c.body)}</span></span>${isAdmin() || c.member_id === S.user.id ? `<button class="icon-btn" type="button" data-cm="${c.id}" aria-label="Meer">${ic('more')}</button>` : ''}</div>`).join('')}</div>` : empty('comment', 'Nog geen reacties');
    cm.onclick = async e => {
      const b = e.target.closest('[data-cm]'); if (!b) return; const c = rows.find(x => x.id === b.dataset.cm); if (!c) return;
      const opts = []; if (isAdmin()) opts.push(c.hidden ? ['unhide', 'Zichtbaar maken'] : ['hide', 'Verbergen']); opts.push(['del', 'Verwijderen']);
      const v = await sheet(opts.map(o => `<button class="btn ${o[0] === 'del' ? 'btn-danger' : 'btn-outline'} btn-block" data-v="${o[0]}">${o[1]}</button>`).join('') + `<button class="btn btn-ghost btn-block" data-v="">Annuleren</button>`);
      if (!v) return;
      const x = v === 'del' ? await q(sb.from('feed_comments').delete().eq('id', c.id)) : await q(sb.from('feed_comments').update({ hidden: v === 'hide' }).eq('id', c.id));
      toast(x.error ? 'Mislukt' : 'Bijgewerkt'); loadComments();
    };
  };
  await Promise.all([loadPost(), loadComments()]);
  const cf = $('#cf', el);
  cf.onsubmit = async e => {
    e.preventDefault(); const body = cf.m.value.trim(); if (!body) return;
    const r = await q(sb.from('feed_comments').insert({ post_id: id, member_id: S.user.id, body }));
    if (r.error) { toast('Reageren mislukt'); return; } cf.m.value = ''; loadComments();
  };
  live('post', [{ table: 'feed_comments', filter: 'post_id=eq.' + id }], debounce(loadComments, 300));
  live('postl', [{ table: 'feed_likes', filter: 'post_id=eq.' + id }], debounce(loadPost, 300));
}
return { viewFeed, viewPost, feedItems, postHtml, bindPosts, fdParse };
};
