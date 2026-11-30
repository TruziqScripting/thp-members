/* THP Members add-on: iPhone-widget (Profiel-slot). Lazy loaded by app.js via addons.js → { id: 'widget', src: 'widget/member-widget.addon.js' }.
   Registers immediately; the component files load in the background and mount() waits for them. */
(function () {
  'use strict';
  var V = '18', base = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '') || 'widget/';
  function css(href) { return new Promise(function (ok) { var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; l.onload = l.onerror = ok; document.head.appendChild(l); }); }
  function js(src) { return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }
  var ready = null;
  function load() {
    if (!ready) ready = Promise.all([css(base + 'member-widget.css?v=' + V), js(base + 'scriptable-sim.js?v=' + V), js(base + 'member-widget-script.js?v=' + V)])
      .then(function () { return js(base + 'member-widget.js?v=' + V); })
      .catch(function (e) { ready = null; throw e; });
    return ready;
  }
  load();
  window.THPM.register({
    id: 'widget',
    mount: function (el, ctx) {
      el.innerHTML = '<p class="li-meta">Laden…</p>';
      return load().then(function () {
        el.innerHTML = '';
        var name = String((ctx.profile && ctx.profile.display_name) || (ctx.user && ctx.user.user_metadata && ctx.user.user_metadata.display_name) || '').trim().split(/\s+/)[0];
        window.THPMemberWidget.mount(el, { supabase: ctx.sb, lang: 'nl', appTheme: true, hideTitle: true, memberName: name || undefined,
          appUrl: location.origin + location.pathname + '#/home' });
      }, function () {
        el.innerHTML = '<p class="li-meta">Het widgetblok kon niet laden. Controleer je verbinding en probeer opnieuw.</p>';
      });
    }
  });
})();
