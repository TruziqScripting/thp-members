/* THP Members · Chat = één privégesprek per lid met de leader (Omar 30-11 22:01: "Chats is voor leden naar leader. Niet naar elkaar").
   Schema (THP Database, live): chat_channels.kind = 'dm' + chat_channels.member_id (één dm-kanaal per lid), RPC my_leader_chat() maakt/geeft het eigen kanaal (live sinds 30-11),
   RLS: lid ziet alleen het eigen dm-kanaal en de berichten daarin; admin ziet alles. Groepskanalen worden hier nooit getoond (ook niet als RLS ze nog doorlaat).
   Admin ziet in de ledenapp de lijst met gesprekken; de inbox staat in het CC (#/chat). */
'use strict';
window.THPM_CHAT = ctx => {
const { sb, S, $, q, esc, ic, empty, backBtn, sheet, toast, go, names, nm, isAdmin, timeAgo, hhmm, text, live, debounce, fmtDate, initials, bodyText, CLEAN, feedItems } = ctx;
const isLead = () => ['leader', 'admin'].includes((S.profile && S.profile.role) || '');
const CH_SEL = 'id,slug,name,kind,member_id,created_at';
async function chMyThread() {
  const r = await q(sb.rpc('my_leader_chat'));
  const id = typeof r.data === 'string' ? r.data : '';
  if (id) return { id, name: 'Leader', member_id: S.user.id };
  const x = await q(sb.from('chat_channels').select(CH_SEL).eq('kind', 'dm').eq('member_id', S.user.id).limit(1));
  return x.data && x.data[0] ? { ...x.data[0], name: 'Leader' } : null;
}
async function chThreads() {
  const r = await q(sb.from('chat_channels').select(CH_SEL).eq('kind', 'dm').order('created_at', { ascending: false }).limit(500));
  const rows = (r.data || []).filter(c => c.member_id);
  await names(rows.map(c => c.member_id));
  return rows;
}
async function viewChat(el, m) {
  if (/^#\/chats(\/|$)/.test(location.hash)) { location.replace(location.hash.replace(/^#\/chats/, '#/chat')); return; }   // oude push-links
  const id = m && m[1] ? m[1].slice(1) : '';
  if (isLead() && !id) {
    const rows = await chThreads();
    el.innerHTML = `<h1 class="h1">Chats</h1>` + (rows.length ? `<div class="list">${rows.map(c => `<a class="li" href="#/chat/${esc(c.id)}"><span class="avatar sm">${esc(initials(nm(c.member_id)))}</span><span class="li-tx"><b>${esc(nm(c.member_id))}</b><small data-last="${esc(c.id)}"></small></span>${ic('chev')}</a>`).join('')}</div>` : empty('chat', 'Nog geen gesprekken'));
    rows.forEach(async c => {
      const x = await q(sb.from('chat_messages').select('member_id,body,created_at').eq('channel_id', c.id).eq('deleted', false).order('created_at', { ascending: false }).limit(1));
      const s = el.querySelector(`[data-last="${c.id}"]`), l = x.data && x.data[0]; if (s && l) s.textContent = (l.member_id === S.user.id ? 'Jij: ' : '') + l.body.slice(0, 60);
    });
    return;
  }
  let c = null;
  if (isLead()) { const r = await q(sb.from('chat_channels').select(CH_SEL).eq('id', id).eq('kind', 'dm').maybeSingle()); c = r.data; if (c) { await names([c.member_id]); c.name = nm(c.member_id); } }
  else c = await chMyThread();
  if (!c) { el.innerHTML = (isLead() ? backBtn('#/chat', 'Chats') : '') + `<h1 class="h1">Leader</h1>` + empty('chat', 'Nog geen gesprek'); return; }
  el.className = 'page chat';
  el.innerHTML = `${isLead() ? backBtn('#/chat', 'Chats') : ''}<div class="ch-head"><span class="avatar sm">${esc(initials(c.name))}</span><h1 class="h1 chat-title">${esc(c.name)}</h1></div><div class="msgs" id="msgs"><div class="skel"></div></div>
    <form class="composer" id="cmp"><input name="m" maxlength="2000" autocomplete="off" enterkeyhint="send" placeholder="Bericht"><button class="btn btn-primary send" type="submit" aria-label="Versturen">${ic('send')}</button></form>`;
  const fc = $('#cmp', el); fc.classList.add('fixed'); document.body.appendChild(fc);
  document.body.classList.add('has-composer'); CLEAN.push(() => { document.body.classList.remove('has-composer'); fc.remove(); });
  const box = $('#msgs', el), msgs = new Map();
  const draw = (stick) => {
    const list = [...msgs.values()].filter(x => !x.deleted).sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
    let day = '';
    box.innerHTML = list.length ? list.map(x => {
      const d = new Date(x.created_at).toDateString(), own = x.member_id === S.user.id, sep = d !== day; day = d;
      return `${sep ? `<div class="day">${esc(fmtDate(x.created_at, { weekday: 'short', day: 'numeric', month: 'short' }))}</div>` : ''}<div class="msg${own ? ' own' : ''}" data-mid="${x.id}"><div class="bubble allow-select">${text(x.body)}</div><small>${esc(hhmm(x.created_at))}</small></div>`;
    }).join('') : empty('chat', 'Stuur de leader een bericht');
    const near = stick || (window.innerHeight + window.scrollY >= document.body.scrollHeight - 160);
    if (near) requestAnimationFrame(() => window.scrollTo(0, document.body.scrollHeight));
  };
  const r2 = await q(sb.from('chat_messages').select('id,member_id,body,deleted,created_at').eq('channel_id', c.id).eq('deleted', false).order('created_at', { ascending: false }).limit(200));
  (r2.data || []).forEach(x => msgs.set(x.id, x)); draw(true);
  live('chat', [{ table: 'chat_messages', filter: 'channel_id=eq.' + c.id }], pl => {
    if (pl.eventType === 'DELETE') msgs.delete(pl.old.id); else msgs.set(pl.new.id, pl.new);
    if (box.isConnected) draw(pl.new && pl.new.member_id === S.user.id);
  });
  box.onclick = async e => {
    const mEl = e.target.closest('[data-mid]'); if (!mEl) return; const x = msgs.get(mEl.dataset.mid); if (!x) return;
    if (!(isAdmin() || x.member_id === S.user.id)) return;
    const v = await sheet(`<button class="btn btn-danger btn-block" data-v="del">Verwijderen</button><button class="btn btn-ghost btn-block" data-v="">Annuleren</button>`);
    if (v !== 'del') return;
    const rr = await q(sb.from('chat_messages').update({ deleted: true }).eq('id', x.id));
    if (rr.error) toast('Mislukt'); else { x.deleted = true; draw(); }
  };
  fc.onsubmit = async e => {
    e.preventDefault(); const body = fc.m.value.trim(); if (!body) return;
    fc.m.value = ''; const rr = await q(sb.from('chat_messages').insert({ channel_id: c.id, member_id: S.user.id, body }).select('id,member_id,body,deleted,created_at').single());
    if (rr.error) { toast('Versturen mislukt'); fc.m.value = body; return; }
    msgs.set(rr.data.id, rr.data); draw(true); fc.m.focus();
  };
}
return { viewChat };
};
