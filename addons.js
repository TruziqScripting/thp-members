/* THP Members add-on registry (zelfde idee als admin apps.js).
   Een add-on toevoegen = één entry, of later vanuit een eigen script: THPM.register({...}).
   Velden:
     id        unieke id
     name      tegelnaam
     icon      sleutel uit ICONS in app.js
     route     hash-route (bijv. '#/academy'); add-ons zonder eigen view openen '#/a/<id>'
     placement 'home' (tegel op Home), 'academy' (tool binnen Academy), 'profile' (blok in Profiel)
     wide      true = brede tegel bovenaan Home
     line(ctx) optionele live regel op de tegel (mag een Promise teruggeven)
     src       optioneel script dat pas geladen wordt als de add-on geopend wordt (lazy);
               dat script roept THPM.register({ id, mount }) aan
     mount(el, ctx)  render de add-on in el. ctx = { sb, user, profile, route, esc, toast, go }
   Zonder mount (en zonder src) toont de app een lege 'Binnenkort'-slot. */
'use strict';
window.THPM_ADDONS = [
  { id: 'academy', name: 'Academy', icon: 'academy', route: '#/academy', placement: 'home', wide: true, src: 'academy/thpm-academy.js?v=5' }, // THP Academy-module (lazy)
  { id: 'pulse', name: 'Daily Pulse', icon: 'pulse', route: '#/pulse', placement: 'home', core: true },
  { id: 'content', name: 'Content', icon: 'content', route: '#/content', placement: 'home', core: true },
  { id: 'events', name: 'Events', icon: 'events', route: '#/events', placement: 'home', core: true },
  { id: 'progress', name: 'Voortgang', icon: 'progress', route: '#/voortgang', placement: 'home', core: true },
  { id: 'profile', name: 'Profiel', icon: 'user', route: '#/profiel', placement: 'home', core: true },

  /* Academy-slots: THP Tools levert hier de echte module (per lid in Supabase: member_academy_entries). */
  { id: 'academy-map', tool: 'map', name: 'Pulse Mapping', icon: 'map', placement: 'academy' },
  { id: 'academy-challenges', tool: 'challenge', name: 'Challenges', icon: 'flag', placement: 'academy' },
  { id: 'academy-timeline', tool: 'moment', name: 'Moment Timeline', icon: 'timeline', placement: 'academy' },
  { id: 'academy-triggers', tool: 'trigger', name: 'Trigger Journal', icon: 'bolt', placement: 'academy' },
  { id: 'academy-story', tool: 'story', name: 'Story Reflection', icon: 'book', placement: 'academy' },
  { id: 'academy-daily', tool: 'daily', name: 'Daily Reflection', icon: 'sun', placement: 'academy' },

  /* Profiel-slot: leden-widgetblok van THP Widget (sleutel maken/intrekken, opties met live voorbeeld, script kopiëren). Code in widget/. */
  { id: 'widget', name: 'iPhone-widget', icon: 'phone', placement: 'profile', src: 'widget/member-widget.addon.js?v=5' }
];
window.THPM = window.THPM || {};
window.THPM.register = function (a) {
  if (!a || !a.id) return;
  var list = window.THPM_ADDONS, i = list.findIndex(function (x) { return x.id === a.id; });
  if (i >= 0) list[i] = Object.assign({}, list[i], a); else list.push(a);
  if (window.THPM.onRegister) window.THPM.onRegister(a);
};
