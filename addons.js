/* THP Members add-on registry (zelfde idee als admin apps.js).
   Een add-on toevoegen = één entry, of later vanuit een eigen script: THPM.register({...}).
   Velden:
     id        unieke id
     name      tegelnaam
     icon      sleutel uit ICONS in app.js
     route     hash-route (bijv. '#/academy'); add-ons zonder eigen view openen '#/a/<id>'
     placement 'home' (tegel op Home), 'academy' (tool binnen Academy), 'profile' (blok in Profiel); home: true = ook als tegel op Home
     wide      true = brede tegel bovenaan Home
     line(ctx) optionele live regel op de tegel (mag een Promise teruggeven)
     src       optioneel script dat pas geladen wordt als de add-on geopend wordt (lazy);
               dat script roept THPM.register({ id, mount }) aan
     mount(el, ctx)  render de add-on in el. ctx = { sb, user, profile, role, route, esc, toast, go, ic, onLeave(fn) }
   Zonder mount (en zonder src) toont de app een lege 'Binnenkort'-slot. */
'use strict';
window.THPM_ADDONS = [
  { id: 'academy', name: 'THP Academy', icon: 'academy', route: '#/academy', placement: 'home', wide: true, src: 'academy/thpm-academy.js?v=25' }, // THP Academy: Courses (app) + THP Tools (module van THP Tools, lazy)
  { id: 'feed', name: 'Feed', icon: 'feed', route: '#/feed', placement: 'home', core: true },
  { id: 'chat', name: 'Chat', icon: 'chat', route: '#/chat', placement: 'home', core: true },
  /* Slots voor THP Tools (THPM.register({ id, mount })). Tabellen: habits + habit_logs, todos, notes (zie docs/DATA-CONTRACT.md). */
  { id: 'habits', name: 'Habit tracker', icon: 'habit', route: '#/a/habits', placement: 'home' },
  { id: 'todo', name: 'To do', icon: 'check', route: '#/a/todo', placement: 'home' },
  { id: 'notes', name: 'Notes', icon: 'notes', route: '#/a/notes', placement: 'home' },
  { id: 'lifestyle', name: 'Lifestyle', icon: 'leaf', route: '#/lifestyle', placement: 'home', core: true },
  { id: 'movement', name: 'Movement', icon: 'run', route: '#/pijler/movement', placement: 'home', core: true },
  { id: 'apparel', name: 'Apparel', icon: 'apparel', route: 'https://truziqscripting.github.io/thp-website/apparel.html', ext: true, placement: 'home', core: true },   // mode en merchandise: opent alleen de showcase op de website
  { id: 'progress', name: 'Voortgang', icon: 'progress', route: '#/voortgang', placement: 'home', core: true },
  { id: 'profile', name: 'Profiel', icon: 'user', route: '#/profiel', placement: 'home', core: true },

  /* Academy-slots: THP Tools levert hier de echte module (per lid in Supabase: member_academy_entries). */
  { id: 'academy-map', tool: 'map', name: 'Pulse Mapping', icon: 'map', placement: 'academy' },
  { id: 'academy-challenges', tool: 'challenge', name: 'Challenges', icon: 'flag', placement: 'academy' },
  { id: 'academy-timeline', tool: 'moment', name: 'Moment Timeline', icon: 'timeline', placement: 'academy' },
  { id: 'academy-triggers', tool: 'trigger', name: 'Pulse Trigger Journal', icon: 'bolt', placement: 'academy' },
  { id: 'academy-story', tool: 'story', name: 'Story Reflection Page', icon: 'book', placement: 'academy' },
  { id: 'academy-daily', tool: 'daily', name: 'Daily Reflection', icon: 'sun', placement: 'academy' },

  /* Profiel-slot: leden-widgetblok van THP Widget (sleutel maken/intrekken, opties met live voorbeeld, script kopiëren). Code in widget/. */
  { id: 'widget', name: 'Widget', icon: 'phone', placement: 'profile', home: true, route: '#/a/widget', src: 'widget/member-widget.addon.js?v=25' }
];
window.THPM = window.THPM || {};
window.THPM.register = function (a) {
  if (!a || !a.id) return;
  var list = window.THPM_ADDONS, i = list.findIndex(function (x) { return x.id === a.id; });
  if (i >= 0) list[i] = Object.assign({}, list[i], a); else list.push(a);
  if (window.THPM.onRegister) window.THPM.onRegister(a);
};
/* THP Tools (tools/, lazy): Habit tracker, To do en Notes in de slots habits/todo/notes (#/a/<id>[/<sub>], ook via THP Academy › THP Tools).
   'thp-tools' = dezelfde module met eigen routes onder ctx.base (bijv. Command Center); progress = THPM.toolsProgress. */
['habits', 'todo', 'notes'].forEach(function (id) { window.THPM.register({ id: id, src: 'tools/thpm-tools.js?v=25' }); });
window.THPM.register({ id: 'tools', mount: function () { location.replace('#/academy/tools'); } });
/* 7e Academy-tool (Voortgang telt per tool): Shock Breakdown Template, na de Pulse Trigger Journal */
(function (L) { if (!L.some(function (a) { return a.id === 'academy-shock'; })) L.splice(L.findIndex(function (a) { return a.id === 'academy-triggers'; }) + 1, 0, { id: 'academy-shock', tool: 'shock', name: 'Shock Breakdown Template', icon: 'bolt', placement: 'academy' }); })(window.THPM_ADDONS);
window.THPM_ADDONS.push({ id: 'thp-tools', name: 'THP Tools', icon: 'tools', placement: 'tools', src: 'tools/thpm-tools.js?v=25', progress: 'tools/progress.js?v=25' });
