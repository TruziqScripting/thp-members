/* THP ui — in-app dialogen en toast (zelfde API als het admin Command Center; geen native confirm/alert/prompt).
   THPM.ui.confirm({ title, message, confirm, cancel, danger, eyebrow }) → Promise<boolean>
   THPM.ui.alert({ title, message, confirm })                            → Promise<true>
   THPM.ui.prompt({ title, message, value, placeholder, confirm, cancel, type }) → Promise<string|null>
   THPM.ui.toast(text)
   Een string als argument = message. Native <dialog>.showModal(): pagina inert, Tab blijft in de dialoog,
   Esc of tik op de achtergrond = annuleren, focus terug naar de knop die hem opende. Tekst via textContent (XSS-veilig). */
(function () {
  'use strict';
  function open(o, kind) {
    if (typeof o === 'string') o = { message: o };
    o = o || {};
    return new Promise(function (res) {
      var doc = document, last = doc.activeElement, d = doc.createElement('dialog'), done = false;
      d.className = 'thp-dialog'; d.setAttribute('aria-labelledby', 'thpDlgTitle'); d.setAttribute('aria-describedby', 'thpDlgBody');
      d.innerHTML = '<form class="thp-dialog__box" method="dialog">' + (o.eyebrow ? '<p class="thp-dialog__eyebrow"></p>' : '') +
        '<h2 class="thp-dialog__title" id="thpDlgTitle"></h2><p class="thp-dialog__body" id="thpDlgBody"></p>' +
        (kind === 'prompt' ? '<input class="thp-dialog__input" autocomplete="off">' : '') + '<div class="thp-dialog__acts">' +
        (kind === 'alert' ? '' : '<button type="button" class="thp-dialog__btn" data-dlg="cancel"></button>') +
        '<button type="submit" class="thp-dialog__btn thp-dialog__btn--' + (o.danger ? 'danger' : 'primary') + '" data-dlg="ok"></button></div></form>';
      var q = function (s) { return d.querySelector(s); }, inp = q('.thp-dialog__input');
      if (o.eyebrow) q('.thp-dialog__eyebrow').textContent = o.eyebrow;
      q('.thp-dialog__title').textContent = o.title || ''; if (!o.title) q('.thp-dialog__title').hidden = true;
      q('.thp-dialog__body').textContent = o.message || ''; if (!o.message) q('.thp-dialog__body').hidden = true;
      if (q('[data-dlg=cancel]')) q('[data-dlg=cancel]').textContent = o.cancel || 'Annuleren';
      q('[data-dlg=ok]').textContent = o.confirm || 'OK';
      if (inp) { inp.type = o.type || 'text'; inp.value = o.value || ''; inp.placeholder = o.placeholder || ''; inp.setAttribute('aria-label', o.title || o.message || ''); }
      var no = kind === 'prompt' ? null : kind === 'alert' ? true : false;
      function fin(v) { if (done) return; done = true; try { if (d.open) d.close(); } catch (e) {} d.remove(); if (last && last.focus) try { last.focus({ preventScroll: true }); } catch (e) {} res(v); }
      q('form').addEventListener('submit', function (e) { e.preventDefault(); fin(kind === 'prompt' ? inp.value : true); });
      d.addEventListener('cancel', function (e) { e.preventDefault(); fin(no); });
      d.addEventListener('click', function (e) { if (e.target === d) return fin(no); if (e.target.closest && e.target.closest('[data-dlg=cancel]')) fin(no); });
      d.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') { e.preventDefault(); return fin(no); }
        if (e.key !== 'Tab') return;
        var f = [].slice.call(d.querySelectorAll('button,input')), i = f.indexOf(doc.activeElement);
        if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); }
      });
      doc.body.appendChild(d);
      if (d.showModal) d.showModal(); else d.setAttribute('open', '');
      (inp || q('[data-dlg=cancel]') || q('[data-dlg=ok]')).focus();
    });
  }
  function toast(text) {
    var msg = typeof text === 'string' ? text : (text && (text.message || text.title)) || '';
    var t = document.getElementById('toast');
    if (t) { t.textContent = msg; t.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('show'); }, 2600); return; }
    t = document.createElement('div'); t.className = 'thp-toast'; t.setAttribute('role', 'status'); t.textContent = msg;
    document.body.appendChild(t); setTimeout(function () { t.classList.add('out'); setTimeout(function () { t.remove(); }, 250); }, 2200);
  }
  var ui = { confirm: function (o) { return open(o, 'confirm'); }, alert: function (o) { return open(o, 'alert'); }, prompt: function (o) { return open(o, 'prompt'); }, toast: toast };
  window.THPM = window.THPM || {}; window.THPM.ui = ui;
  window.THP = window.THP || {}; if (!window.THP.ui) window.THP.ui = ui;
})();
