// THP-Member — your personal THP member widget for iPhone (home & lock screen). THP · The Heart Pulse.
// For the free iOS app Scriptable. Live the Moment. Embrace the Shock. Feel the Pulse.
// Easiest: THP members app → Widget → choose your options → "Copy my script" (your key and options are filled in below).
// Setup: Scriptable → + → name it "THP-Member" → paste → run once. Then long-press your home screen → + → Scriptable
//   → pick a size → Edit widget → Script: THP-Member. Works on the lock screen too (circular, rectangular, inline).
// Widget types: "progress" (THP Tools progress, Courses when available, next event, Daily Pulse) · "today" (today's habits + open to-do's)
//   · "combo" (large: both; small/medium/lock screen show Today). Refreshes about every 30 min.
// Tick off a habit: tap it in the medium/large widget (Scriptable opens for a moment, ticks it and closes),
//   or run this script in Scriptable for a checklist. A small widget opens that checklist.
// Optional widget Parameter (Edit widget → Parameter) overrides the options below, words in any order:
//   type progress|today|combo · colour auto|dark|light · language en|nl · quote|noquote.
//   Examples: "today"  "nl dark"  "combo light"  "progress noquote"
// Privacy: the key below can only read your own progress, habits and to-do's, and tick today's habits on or off.
//   Nothing else. Revoke it in the app at any time and keep it private. No password or login is stored here.

const DEFAULT_KEY = "";       // your personal widget key — filled in by the THP members app
const DEFAULT_LANG = "en";    // "en" | "nl"
const DEFAULT_THEME = "auto"; // "auto" (follows iPhone light/dark) | "dark" | "light"
const DEFAULT_TYPE = "progress"; // "progress" | "today" (habits + to-do's) | "combo" (large: both)
const DEFAULT_QUOTE = true;   // show today's Daily Pulse quote (progress: large widget, and medium when there is no event)
const APP_URL = "";           // tapping the widget opens this (the THP members app)

const RPC = "https://jspsfhpuxuqzimhobhfv.supabase.co/rest/v1/rpc/"; // widget_progress · widget_today · widget_check_habit · daily_pulse_quote
const PUBLIC_KEY = "sb_publishable_JiKTqi1h-CSCGFnQT-OyeQ_WZn5I3C2"; // public client key, not a secret
const REFRESH_MIN = 30;
// Official THP monogram (white + black 3x PNG from the official SVG), see src/mark.js
const LOGO = {
  markW: "iVBORw0KGgoAAAANSUhEUgAAAH4AAAA8CAYAAACgsw7vAAAFFElEQVR4nOyda4hUZRjH/2fablgG3cSiLIoukGJaFtjFL0X3qOhLRBFp0A0K8UOBZlBG0ZeIvlWYQX0oTJQKUUq671ZWWlRb1kKlJdnFtLy0jr9nztlxHXfX3Zn3PXvOO+8P/j4zZ8bZc57/ed+Zc877vKejWq12STpX5WMD2ojWoeVoSZIkGxUZFgnGv0G8XOWnip5Dc9gB/lJkSCpovcIgQTPROnbm6xQZEjP+G4XFkWgx5s9TZFCsqz+Z+IPC5Fm6/VmK7EOFxPxI/EJhMpMd+0FF9qGSxScVLo9i/gxF9sJ+EInEWOxGpypMuujZzlOkTq3FkxQ7FLpT4TKNnftqRer0dfVm/krCfQqXWxSpkzQuoGXMJzyk8NjMzn2EIjUqjQtIznzCrQqPsezUFytSozLQQsxfRDgdLVFYnKZIjcpgL2B+N7JTn1PQY2itys8ERWokI3y//QY4iXAsOgWdpfTK3iXKB+uBPkVr0GaNnPW2QzcuZJts5x6bPT0BHaWRsx19rXzYijaZ2J6/1QQjNn4gSNyFhBflr0W9hW5nI3vkAdb/I0JZj/N/R0vRa2gFOdo+nP/kxHiD5B1O6ERnyi0L2Zjb5BHWfTXhbJWfX9Fs8vXS/t7ozHiDBE4mfCZ32MWjSWzIVnmE9bZL0+MVDqvQLPL2/WBvqMgh/KHPCU/JHXf5Nj3jEIXFDLR6qLOVTo3PWCw39GL6cuXDAQoP++pdivkPD/SiD+O75Ib/FHHBPMyf3bjQufG00m2E/9U6vYq44gnMv7T/Ah8t3qgqUiTM51cw/5j+CyLtgZ2geqDvSTS+vbibVj/OHhTZ+Ph14Z6D0P32oMjGOz25FKlzrf3TIT+4aK2xxfvhDLvQ5qvF71T7sTPxAJ97KDoffSJ3XFZk42NXr/S8COpEdvm7U26Y4Kurd2H8GLqkVcqHMSoHVhvoYkDMcb6M/1etY+sWx8j1g1b/JY3BBmA0M1CkP+N9dfWxTNkfB6p1Ony1+Hie3QO09nO0Z4hYK/zmy/iIYzDdagIWyg3ReIcknoozD0NT0T3oaLmhx8shEwmwkbBTFCkqJ8YW336s4ejgp2h8+1EbgRuNby/+QE/bg2h8e7GAbr52ci0a3z7YRJDP9D3xZbyLwZYRd/yDrsoGwtbwZXycWrQ47FJq+l7zGfoyfoNax/bOx5UPNgVMiLNlWEXxjZj+TuMLRTb+u2x2Du9wwsmGI01WWHyFriGHA05e6evqnIvRItuUH90KByuTfgRNHcx0w4vx/MFlSov3y8K7CgPL+0TyP3d/dfI+D+es4PF6lYMVKhdWV7gpk7VqmylkGWb/OdwP8Gn882rN+NxG2ZKwb/me/4WHx6t1rGj0XrSWzy1s4ae3cfVs9OuED9U8eQ+2XKTWWWlTp6KuIptueE0urWg64T01x8ckb5pyIpvK5We1NsJlXFKS26N4raQhCe8TXlBz5FpQwbra2a25ap7esphu5FFCdYeamwZsNMbV25WrD9Qcu1QivBtPK9hBsLlYtqjgJOks3jap47B/HZeVXIomSahdGboA9ajgZN31DQp8KpbcqmVJqN3+ZCJ6UwWHdX2bMEnh3aipTq5l0iR0C7qChzcpnYxvKEa1WjabI87GsQd525ZRqY8nqS8rnQt3gQpcdWNz7KE5Sm/Z8qoCGmdQiIpUjqEvIlyp9HeA1YXZvePs6tx0FYxszvubla6rTXjcV3C5g/U9WCVhNwAAAP//qRclgQAAAAZJREFUAwDRbToOqpQenwAAAABJRU5ErkJggg==",
  markB: "iVBORw0KGgoAAAANSUhEUgAAAH4AAAA8CAYAAACgsw7vAAAEt0lEQVR4nOydWYhcRRSG/5meRCUmEfeVMSgu4BKjUcEtIBJ3UcEH8UVUxA0E9cGHiIKIij4I+qaiERQXoigqOqIRxX0XUaOjo6Ixombf1//v6ml6kp7t3qqautXngy+9TBOm5/SturfqnNM9AD6hs1E9FtN/aD99g77UeGyMgS76Gj0H1WcrfYzeRpfBGJFu+hfyQB/iq+FGgIthjIgC/wPyYne6gN4BY1h0lMygvyBPHqXXwNiBGtx8qKFxX+THLLqRvgdjCLXG7Sp6CfLkTPouHYDRpKtxq7n+R3oo8kSXrCfBaNLduN1Cr0O+nEgvgNGk1nJfJ3ia789Gnkyiz8OoU9vu8cdww/8c5MeB9F4YdWptnltIf0V+iyA7wb2332A05/jtmU8Ph1v/zonDYNSpjfCz/+iz9GX6P92N7oNq8w19G0bzcm48HEz3pofQo+B29s5CHDQCfQ4XwBUYP9qXWNTmeS30TGvcP4jugfGznn6POKyGOzDlchSgSODbcRp9ivYiDDpKr0K4RZiPUN3r/H/hRuUXaR/cB3BUfAVeTIW7KjgSfnmCXomwfEGPQ/X5m95Cnx7thT4DL2bSL+EPrS0cAze0hURTwH7Ih4Vwm1M/D/eCbvjlK/oQ/HE9wgdd7Iy8mAM3ig27Wuk78GIB/LCZvok41JAfmno199/V7oe+h3qxC12D8mjHcCrioDPjaciXW+mDrU+EOOLX0k0oz2YYvrifzm19IkTgxVYYKaE4P0f3an3C6Aw0ld0++MAC31ncgEaKXcqBt+nCP5PpzbqTcuBDXHEYwEX6pwdh8HG02hEfhiPojFBH/EZ0HnrPXQHUusjJ9DP4Y27Kgbeh3rEObvNrduPWB72hhnofgZ8Ct9kQgymoBqoN/Bbl2T/UUTWAcHvzqaIP+2SER/vvRRJFWukLNdRbmXI4JqE8PaGGeltnD8MJ8LOZtCRU4A3/TIfLRvKBBd4joQpRdqXH0xvpnvDDQKiTO2XCzoKRKr12xHceSk3/3QLfedQzcC3wnYUqoh7WHQt8Z3EPGlnLFvjOQW3gHhl8ECrwPpItDX+spOfDbfjUCRV4ay2aDmpzo8KKIf0MQwV+McqjT+d9iIPSkaYjP1RRfBlc168hpBz4n+idiIPSkWYiL76De1/97X4YanfOR7bIOsRjEfJBZdJ3wy3z9g/3olCBfwVxih19kUvnS/3dj6bzMEqdfMjLOfWQr0q3zD5UC5WpDXbEUCm5OoUo6EvH+h+EDPzjKBf4mFm26ur5Jz0A5VEXzZvgUqTWIlFC5tW/Sj9EcWInW85Hed6Ca6mi4CcbdBH6j3sqis+fn8K1Io2FMlv+QLkMF3UFq8QaRuhKmvfpkyhG7IIKXfPOQ3GUblaZhasYJVTXolgbsInIq9fO1QcoxhZUiBiB12XFhXAdLlJHwdMJ6ZjPjqtKrKJJdV/SfD+A9FlCL0XiJ2dliVkt+zVc67LXkT7v0GOR3xc1NYldJq3twXPp5XDN+EZioqtltVegPPYHkCETVR//DFwvXGWEpFx1o2VnfYGhvrLlBWSUZ5BKRerp9Dy48wDVhem743TEnYL0OINeAfe7quHxYMHlBrie+JVgGwAAAP//AThPTwAAAAZJREFUAwAn6NFSMTC5dwAAAABJRU5ErkJggg=="
};
const LOGO_RATIO = 79.41 / 37.93; // width / height of the monogram
// light theme → black artwork, dark/auto → white; tintColor = FG keeps "auto" following iPhone light/dark
function markImage(theme) { return Image.fromData(Data.fromBase64String(theme === "light" ? LOGO.markB : LOGO.markW)); }
function addMark(stack, h, color, theme) {
  const m = stack.addImage(markImage(theme)); m.imageSize = new Size(Math.round(h * LOGO_RATIO), h); if (color) m.tintColor = color; return m;
}

// Daily Pulse: PROJECT THP — 50 Official Quotes v1.0. Live from daily_pulse_quote(p_lang, p_date) (table daily_pulse_quotes),
// with this embedded copy as offline fallback: [chapter, English, Nederlands]. Same quote on the same day as THP-Quote and the RPC:
// index = (days since 2026-12-03 of the local date) mod 50 (chronological 1..50, then wraps to 1).
const QUOTES = [
  ["The Pulse","The moment ends. The Pulse never does.","Het moment eindigt. De Pulse nooit."],
  ["The Pulse","You are not here to exist. You are here to feel alive.","Je bent hier niet om te bestaan. Je bent hier om je levend te voelen."],
  ["The Pulse","Every heartbeat is proof that your story is still unfolding.","Elke hartslag bewijst dat je verhaal nog wordt geschreven."],
  ["The Pulse","Life is not measured in time, but in moments that move you.","Het leven meet je niet in tijd, maar in momenten die je raken."],
  ["The Pulse","Find your rhythm. Follow your pulse. Become your own movement.","Vind je ritme. Volg je pulse. Word je eigen beweging."],
  ["The Pulse","You don't need permission to feel alive.","Je hebt geen toestemming nodig om je levend te voelen."],
  ["The Pulse","The heart knows when life demands more.","Het hart weet wanneer het leven meer van je vraagt."],
  ["The Pulse","Be present. Be aware. Be alive.","Wees aanwezig. Wees bewust. Wees levend."],
  ["The Pulse","Your existence is temporary. Your impact doesn't have to be.","Je bestaan is tijdelijk. Je impact hoeft dat niet te zijn."],
  ["The Pulse","Feel everything. Fear nothing. Live deliberately.","Voel alles. Vrees niets. Leef bewust."],
  ["The Shock","Growth begins where comfort ends.","Groei begint waar comfort eindigt."],
  ["The Shock","Sometimes the shock is exactly what you need to wake up.","Soms is de shock precies wat je nodig hebt om wakker te worden."],
  ["The Shock","What breaks your routine can rebuild your perspective.","Wat je routine breekt, kan je perspectief opnieuw opbouwen."],
  ["The Shock","Comfort keeps you familiar. Discomfort makes you discover.","Comfort houdt je bij het bekende. Ongemak laat je ontdekken."],
  ["The Shock","The truth doesn't always arrive gently.","De waarheid komt niet altijd zachtjes binnen."],
  ["The Shock","A moment of discomfort can change a lifetime of direction.","Eén moment van ongemak kan de richting van een heel leven veranderen."],
  ["The Shock","Stop protecting the person you have outgrown.","Stop met het beschermen van wie je bent ontgroeid."],
  ["The Shock","Not every disruption is destruction. Sometimes it's direction.","Niet elke verstoring is verwoesting. Soms is het richting."],
  ["The Shock","The hardest wake-up call is the one you give yourself.","De hardste wake-upcall is die je jezelf geeft."],
  ["The Shock","Embrace the shock. Discover what lies beyond it.","Omarm de shock. Ontdek wat erachter ligt."],
  ["The Movement","Movement creates what waiting never will.","Beweging creëert wat wachten nooit zal doen."],
  ["The Movement","Your direction matters more than your speed.","Je richting telt meer dan je snelheid."],
  ["The Movement","Discipline is choosing your future over your excuses.","Discipline is kiezen voor je toekomst, niet voor je excuses."],
  ["The Movement","Don't wait for the moment. Become the moment.","Wacht niet op het moment. Word het moment."],
  ["The Movement","Every step forward is a statement against standing still.","Elke stap vooruit is een statement tegen stilstand."],
  ["The Movement","Dreams don't move. People do.","Dromen bewegen niet. Mensen wel."],
  ["The Movement","Consistency turns intention into identity.","Consistentie maakt van intentie identiteit."],
  ["The Movement","Progress doesn't need an audience.","Vooruitgang heeft geen publiek nodig."],
  ["The Movement","Build in silence. Let your actions create the noise.","Bouw in stilte. Laat je daden het lawaai maken."],
  ["The Movement","The movement starts within you.","De beweging begint in jou."],
  ["The Inner War","The greatest battle is between who you are and who you could become.","De grootste strijd is die tussen wie je bent en wie je kunt worden."],
  ["The Inner War","The real war is within. Consciousness against unconsciousness.","De echte oorlog woedt vanbinnen. Bewustzijn tegen onbewustzijn."],
  ["The Inner War","Master your thoughts before they master your direction.","Beheers je gedachten voordat zij jouw richting beheersen."],
  ["The Inner War","You cannot escape yourself. You can only understand yourself.","Je kunt niet aan jezelf ontsnappen. Je kunt jezelf alleen begrijpen."],
  ["The Inner War","Silence reveals what distraction keeps hidden.","Stilte onthult wat afleiding verborgen houdt."],
  ["The Inner War","Your mind can become your prison or your greatest instrument.","Je geest kan je gevangenis worden of je sterkste instrument."],
  ["The Inner War","Self-awareness is the beginning of freedom.","Zelfbewustzijn is het begin van vrijheid."],
  ["The Inner War","Not every thought deserves your belief.","Niet elke gedachte verdient jouw geloof."],
  ["The Inner War","The strongest person is not the one without fear, but the one who understands it.","De sterkste mens is niet wie geen angst kent, maar wie zijn angst begrijpt."],
  ["The Inner War","Win the battle within before seeking victories outside.","Win de strijd vanbinnen voordat je buiten overwinningen zoekt."],
  ["The Evolution","Become someone your past could never have imagined.","Word iemand die je verleden zich nooit had kunnen voorstellen."],
  ["The Evolution","Evolution requires the courage to leave yourself behind.","Evolutie vraagt de moed om jezelf achter te laten."],
  ["The Evolution","You are allowed to outgrow every version of yourself.","Je mag elke versie van jezelf ontgroeien."],
  ["The Evolution","Your past explains you. It does not define you.","Je verleden verklaart je. Het definieert je niet."],
  ["The Evolution","Transformation is not becoming someone else. It is discovering who you are.","Transformatie is niet iemand anders worden. Het is ontdekken wie je bent."],
  ["The Evolution","Never confuse where you started with where you belong.","Verwar nooit waar je begon met waar je thuishoort."],
  ["The Evolution","The person you become is built by the choices nobody sees.","Wie je wordt, bouw je met de keuzes die niemand ziet."],
  ["The Evolution","Leave something behind that continues to move others.","Laat iets achter dat anderen blijft bewegen."],
  ["The Evolution","Your journey is yours. Your impact belongs to the world.","Je reis is van jou. Je impact is van de wereld."],
  ["The Evolution","Live with purpose. Move with intention. Leave a pulse.","Leef met een doel. Beweeg met intentie. Laat een pulse achter."]
];
const EPOCH = Date.UTC(2026, 11, 3) / 864e5; // 2026-12-03 = quote 1
const THEME_NL = { "The Pulse": "De Pulse", "The Shock": "De Shock", "The Movement": "De Beweging", "The Inner War": "De Innerlijke Strijd", "The Evolution": "De Evolutie" };
const TOOLS = ["map", "challenge", "moment", "trigger", "story", "daily"];

// ---------- options ----------
function parseOptions(raw) {
  const t = String(DEFAULT_THEME).toLowerCase();
  const y = String(DEFAULT_TYPE).toLowerCase();
  const o = { theme: ["dark", "light"].includes(t) ? t : ["offwhite", "off-white", "off"].includes(t) ? "light" : "auto", // off-white retired → white
              lang: String(DEFAULT_LANG).toLowerCase() === "nl" ? "nl" : "en", quote: DEFAULT_QUOTE !== false,
              type: ["today", "combo"].includes(y) ? y : "progress" };
  String(raw || "").toLowerCase().split(/[\s,;\/|]+/).forEach(w => {
    if (["auto", "system", "dark", "light"].includes(w)) o.theme = w === "system" ? "auto" : w;
    else if (["offwhite", "off-white", "off"].includes(w)) o.theme = "light"; // old Parameter words keep working
    else if (["nl", "nederlands", "dutch"].includes(w)) o.lang = "nl";
    else if (["en", "english", "engels"].includes(w)) o.lang = "en";
    else if (["quote", "quotes", "pulse"].includes(w)) o.quote = true;
    else if (["noquote", "no-quote", "geenquote"].includes(w)) o.quote = false;
    else if (["progress", "voortgang"].includes(w)) o.type = "progress";
    else if (["today", "vandaag", "habits", "todo", "todos"].includes(w)) o.type = "today";
    else if (["combo", "both", "beide", "combi"].includes(w)) o.type = "combo";
  });
  return o;
}
const OPT = parseOptions(typeof args !== "undefined" && args ? args.widgetParameter : "");

function palette(theme) {
  const fixed = (bg, fg, chip) => ({ BG: new Color(bg), FG: new Color(fg), SEC: new Color(fg, 0.62), MUTE: new Color(fg, 0.42), TRACK: new Color(fg, fg === "#FFFFFF" ? 0.18 : 0.1), CHIP: new Color(chip) });
  if (theme === "dark") return fixed("#000000", "#FFFFFF", "#1C1C1C");
  if (theme === "light") return fixed("#FFFFFF", "#000000", "#F2F2F2");
  const d = (l, k, a, b) => Color.dynamic(new Color(l, a), new Color(k, b));
  return { BG: d("#FFFFFF", "#000000"), FG: d("#000000", "#FFFFFF"), SEC: d("#000000", "#FFFFFF", 0.6, 0.62), MUTE: d("#000000", "#FFFFFF", 0.4, 0.42),
           TRACK: d("#000000", "#FFFFFF", 0.1, 0.18), CHIP: d("#F2F2F2", "#1C1C1C") };
}
const { BG, FG, SEC, MUTE, TRACK, CHIP } = palette(OPT.theme);

// ---------- texts ----------
const TEXT = {
  en: { hi: "Hi", there: "there", member: "MEMBER", roles: { lid: "MEMBER", leader: "LEADER", admin: "ADMIN" }, academy: "THP TOOLS", academyW: "THP Tools", used: "used",
        courses: "COURSES", coursesW: "Courses", lessons: "lessons",
        tools: "tools", entries: "entries", entry: "entry", streak: "day streak", next: "NEXT EVENT", noEvent: "No events planned",
        pulse: "DAILY PULSE", toolNames: { map: "Mapping", challenge: "Challenges", moment: "Timeline", trigger: "Triggers", story: "Story", daily: "Daily" },
        days: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
        today: "Today", tomorrow: "Tomorrow", at: "", no: "No. ",
        noKey: "Set up your widget", noKeyLong: "Open the THP members app → Widget and tap Copy my script.",
        revoked: "Widget key revoked", revokedLong: "This key no longer works. Create a new one in the THP members app → Widget.",
        offline: "Offline · cached ", offlineNo: "Offline", offlineNoLong: "No connection yet. The widget fills in once your iPhone is online.",
        now: "just now", min: " min ago", h: " h ago", d: " d ago", setUpShort: "THP · set up widget",
        todayH: "TODAY", habits: "HABITS", habitsW: "habits", todos: "TO-DO", todosW: "to-do's", allDone: "All done ✓", noHabits: "No habits yet — add them in the app.",
        noTodos: "No open to-do's", more: " more", overdue: "overdue", checkTitle: "Today", checkTap: "Tap a habit to tick it on or off.",
        checked: "Ticked off ✓", unchecked: "Unticked", checkFail: "Couldn't update this habit. Is your key still active?", close: "Close", openApp: "Open THP app",
        preview: "Preview widget", offlineCheck: "No connection — try again when you're online." },
  nl: { hi: "Hoi", there: "", member: "LID", roles: { lid: "LID", leader: "LEADER", admin: "ADMIN" }, academy: "THP TOOLS", academyW: "THP Tools", used: "gebruikt",
        courses: "COURSES", coursesW: "Courses", lessons: "lessen",
        tools: "tools", entries: "items", entry: "item", streak: "dagen op rij", next: "VOLGEND EVENT", noEvent: "Geen events gepland",
        pulse: "DAILY PULSE", toolNames: { map: "Mapping", challenge: "Challenges", moment: "Tijdlijn", trigger: "Triggers", story: "Story", daily: "Dagelijks" },
        days: ["zo", "ma", "di", "wo", "do", "vr", "za"], months: ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"],
        today: "Vandaag", tomorrow: "Morgen", at: "", no: "Nr. ",
        noKey: "Stel je widget in", noKeyLong: "Open de THP-ledenapp → Widget en tik op Kopieer mijn script.",
        revoked: "Widget-sleutel ingetrokken", revokedLong: "Deze sleutel werkt niet meer. Maak een nieuwe in de THP-ledenapp → Widget.",
        offline: "Offline · opgeslagen ", offlineNo: "Offline", offlineNoLong: "Nog geen verbinding. De widget vult zich zodra je iPhone online is.",
        now: "zojuist", min: " min geleden", h: " u geleden", d: " d geleden", setUpShort: "THP · widget instellen",
        todayH: "VANDAAG", habits: "HABITS", habitsW: "habits", todos: "TO-DO", todosW: "to-do's", allDone: "Alles gedaan ✓", noHabits: "Nog geen habits — voeg ze toe in de app.",
        noTodos: "Geen open to-do's", more: " meer", overdue: "te laat", checkTitle: "Vandaag", checkTap: "Tik op een habit om hem aan of uit te vinken.",
        checked: "Afgevinkt ✓", unchecked: "Uitgevinkt", checkFail: "Deze habit kon niet worden bijgewerkt. Is je sleutel nog actief?", close: "Sluiten", openApp: "Open THP-app",
        preview: "Voorbeeld widget", offlineCheck: "Geen verbinding — probeer het opnieuw als je online bent." }
};
const T = TEXT[OPT.lang];

// ---------- data: read-only calls, cached for offline ----------
// widget_progress(p_key) → { name, role, streak, counts: { tool: n }, next_event: { title, starts_at, location } | null } | null
// widget_today(p_key)    → { date, habits: [{ id, title, pillar, sort, done }], todos: [{ id, title, due_date, pillar, sort }] } | null
// widget_check_habit(p_key, p_habit_id, p_done) → true | false   (only today's tick of one of your own habits)
// null = the key is unknown or revoked.
const KEY = String(DEFAULT_KEY || "").trim();
function cacheFile() { const fm = FileManager.local(); return fm.joinPath(fm.documentsDirectory(), "thp-member-cache.json"); }
function readCacheAll() {
  try { const fm = FileManager.local(), p = cacheFile(); if (!fm.fileExists(p)) return {}; const c = JSON.parse(fm.readString(p)); return c && c.k === keyTag() ? c : {}; } catch (e) { return {}; }
}
function readCache(fn) { const c = readCacheAll(); return c[fn] || null; }
function writeCache(fn, data) { try { const c = readCacheAll(); c.k = keyTag(); c[fn] = { at: Date.now(), data }; FileManager.local().writeString(cacheFile(), JSON.stringify(c)); } catch (e) {} }
function dropCache() { try { const fm = FileManager.local(), p = cacheFile(); if (fm.fileExists(p)) fm.remove(p); } catch (e) {} }
function keyTag() { return KEY.slice(-6); } // so a new key never shows someone else's cached data
const pad2 = n => String(n).padStart(2, "0");
function todayStr() { const n = new Date(); return n.getFullYear() + "-" + pad2(n.getMonth() + 1) + "-" + pad2(n.getDate()); }

async function rpc(fn, body) {
  const req = new Request(RPC + fn);
  req.method = "POST"; req.timeoutInterval = 10;
  req.headers = { apikey: PUBLIC_KEY, "Content-Type": "application/json", Accept: "application/json" };
  req.body = JSON.stringify(Object.assign({ p_key: KEY }, body || {}));
  const raw = await req.loadString(), code = req.response && req.response.statusCode;
  if (code !== 200) throw new Error("HTTP " + code);
  return JSON.parse(raw);
}
async function load(fn) {
  try {
    const data = await rpc(fn);
    if (data === null) return { state: "revoked" };
    if (typeof data !== "object") throw new Error("bad response");
    writeCache(fn, data);
    return { state: "ok", data, at: Date.now() };
  } catch (e) {
    const c = readCache(fn);
    return c ? { state: "ok", data: c.data, at: c.at, offline: true } : { state: "offline" };
  }
}
async function loadData(type) {
  if (!/^[0-9a-f]{64}$/i.test(KEY)) return { state: "nokey" };
  const want = type === "progress" ? ["widget_progress"] : type === "today" ? ["widget_today"] : ["widget_progress", "widget_today"];
  const rs = await Promise.all(want.map(load));
  if (rs.some(r => r.state === "revoked")) { dropCache(); return { state: "revoked" }; }
  if (rs.every(r => r.state === "offline")) return { state: "offline" };
  const out = { state: "ok", offline: rs.some(r => r.offline || r.state === "offline"), at: Math.min(...rs.map(r => r.at || Date.now())) };
  want.forEach((fn, i) => { if (rs[i].state === "ok") out[fn === "widget_progress" ? "data" : "today"] = rs[i].data; });
  if (out.today && out.today.date && out.today.date !== todayStr()) // cached from an earlier day: nothing ticked yet today
    out.today = Object.assign({}, out.today, { habits: (out.today.habits || []).map(h => Object.assign({}, h, { done: false })), stale: true });
  return out;
}
// Tick today's habit on/off; updates the cache so the widget shows it straight away.
async function checkHabit(id, done) {
  const ok = await rpc("widget_check_habit", { p_habit_id: id, p_done: !!done });
  if (ok === true) {
    const c = readCache("widget_today");
    if (c && c.data && Array.isArray(c.data.habits)) { c.data.habits.forEach(h => { if (h.id === id) h.done = !!done; }); writeCache("widget_today", c.data); }
  }
  return ok === true;
}

// Daily Pulse live: daily_pulse_quote(p_lang, p_date) → { no, total, theme, text } (public, read-only; no widget key sent).
// Fetched at most once per day and language (cached in thp-daily-pulse.json); anything invalid or offline → embedded QUOTES.
function validQuote(q) {
  return !!q && typeof q === "object" && Number.isInteger(q.no) && q.no >= 1 && q.no <= 50 && typeof q.text === "string" && q.text.trim().length > 0 && q.text.length <= 300
    && typeof q.theme === "string" && q.theme.trim().length > 0 && q.theme.length <= 40;
}
function quoteFile() { const fm = FileManager.local(); return fm.joinPath(fm.documentsDirectory(), "thp-daily-pulse.json"); }
async function loadQuote() {
  const date = todayStr(), lang = OPT.lang;
  try { const fm = FileManager.local(), p = quoteFile(); if (fm.fileExists(p)) { const c = JSON.parse(fm.readString(p)); if (c && c.date === date && c.lang === lang && validQuote(c)) { LIVE_QUOTE = c; return; } } } catch (e) {}
  try {
    const req = new Request(RPC + "daily_pulse_quote");
    req.method = "POST"; req.timeoutInterval = 8;
    req.headers = { apikey: PUBLIC_KEY, "Content-Type": "application/json", Accept: "application/json" };
    req.body = JSON.stringify({ p_lang: lang, p_date: date });
    const raw = await req.loadString(), code = req.response && req.response.statusCode;
    if (code !== 200) return;
    const q = JSON.parse(raw);
    if (!validQuote(q)) return;
    LIVE_QUOTE = { date, lang, no: q.no, total: Number.isInteger(q.total) && q.total >= q.no ? q.total : QUOTES.length, theme: q.theme.trim(), text: q.text.trim() };
    try { FileManager.local().writeString(quoteFile(), JSON.stringify(LIVE_QUOTE)); } catch (e) {}
  } catch (e) {}
}
// Only widgets that actually show the quote ask for it: progress type, quote on, medium/large/rectangular lock screen.
function needsQuote(family, res) {
  return OPT.quote && OPT.type === "progress" && res && res.state === "ok" && ["medium", "large", "extraLarge", "accessoryRectangular"].includes(family);
}

// ---------- helpers ----------
function font(w, s) {
  const names = { 700: "AvenirNext-Bold", 600: "AvenirNext-DemiBold", 500: "AvenirNext-Medium" };
  return new Font(names[w] || "AvenirNext-Medium", s);
}
// Embedded fallback (works offline): today's official quote from QUOTES.
function quoteFallback() {
  const n = new Date(), day = Math.floor(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) / 864e5);
  const i = ((day - EPOCH) % QUOTES.length + QUOTES.length) % QUOTES.length, q = QUOTES[i], nl = OPT.lang === "nl";
  return { no: i + 1, total: QUOTES.length, theme: (nl && THEME_NL[q[0]]) || q[0], text: nl ? q[2] : q[1], live: false };
}
let LIVE_QUOTE = null; // { date, lang, no, total, theme, text } from daily_pulse_quote, today only
function quoteToday() {
  const L = LIVE_QUOTE;
  return L && L.date === todayStr() && L.lang === OPT.lang ? { no: L.no, total: L.total, theme: L.theme, text: L.text, live: true } : quoteFallback();
}
function firstName(n) { const s = String(n || "").trim().split(/\s+/)[0]; return s ? s.slice(0, 16) : ""; }
function progressOf(d) {
  const c = (d && d.counts) || {}, used = TOOLS.filter(t => (+c[t] || 0) > 0).length, total = TOOLS.reduce((s, t) => s + (+c[t] || 0), 0);
  const pct = typeof d.progress === "number" ? Math.max(0, Math.min(100, Math.round(d.progress))) : Math.round(used / TOOLS.length * 100);
  return { c, used, total, pct };
}
// THP Academy → Courses. Expected (not live yet) in widget_progress: courses: { done, total, lessons_done?, lessons_total? }.
// Shown only when present and valid; nothing is made up.
function coursesOf(d) {
  const c = d && d.courses, n = v => (typeof v === "number" && isFinite(v) && v >= 0 ? Math.floor(v) : null);
  if (!c || typeof c !== "object") return null;
  const total = n(c.total), done = n(c.done), lt = n(c.lessons_total), ld = n(c.lessons_done);
  if (!total || done === null) return null;
  const lessons = lt && ld !== null ? { done: Math.min(ld, lt), total: lt } : null;
  const pct = Math.round((lessons ? lessons.done / lessons.total : Math.min(done, total) / total) * 100);
  return { done: Math.min(done, total), total, lessons, pct };
}
function coursesLine(c, long) {
  return T.coursesW + " " + c.done + "/" + c.total + (c.lessons && long ? " · " + c.lessons.done + "/" + c.lessons.total + " " + T.lessons : " · " + c.pct + "%");
}
function eventWhen(iso, short) {
  const e = new Date(iso); if (isNaN(e)) return "";
  const n = new Date(), d0 = new Date(n.getFullYear(), n.getMonth(), n.getDate()), d1 = new Date(e.getFullYear(), e.getMonth(), e.getDate());
  const diff = Math.round((d1 - d0) / 864e5), hm = String(e.getHours()).padStart(2, "0") + ":" + String(e.getMinutes()).padStart(2, "0");
  const day = diff === 0 ? T.today : diff === 1 ? T.tomorrow : (short ? "" : T.days[e.getDay()] + " ") + e.getDate() + " " + T.months[e.getMonth()];
  return day + " · " + hm;
}
function ago(ms) {
  const m = Math.round((Date.now() - ms) / 6e4);
  return m < 2 ? T.now : m < 60 ? m + T.min : m < 1440 ? Math.round(m / 60) + T.h : Math.round(m / 1440) + T.d;
}
function txt(stack, s, w, size, color, lines) {
  const t = stack.addText(String(s)); t.font = font(w, size); t.textColor = color || FG; if (lines) t.lineLimit = lines; t.minimumScaleFactor = 0.7; return t;
}
function bar(stack, width, pct, h) {
  const b = stack.addStack(); b.size = new Size(width, h || 5); b.backgroundColor = TRACK; b.cornerRadius = (h || 5) / 2;
  const f = Math.round(width * pct / 100);
  if (f > 0) { const i = b.addStack(); i.size = new Size(f, h || 5); i.backgroundColor = FG; i.cornerRadius = (h || 5) / 2; }
  b.addSpacer(); return b;
}
function chip(stack, s, inverted) {
  const c = stack.addStack(); c.backgroundColor = inverted ? FG : CHIP; c.cornerRadius = 8; c.setPadding(2, 7, 2, 7);
  const t = c.addText(String(s)); t.font = font(600, 9); t.textColor = inverted ? BG : FG; t.lineLimit = 1; return c;
}
function header(w, small, label) {
  const h = w.addStack(); h.centerAlignContent();
  addMark(h, 13, FG, OPT.theme); // official THP monogram
  if (label) { h.addSpacer(7); txt(h, label, 600, 10, MUTE, 1); }
  h.addSpacer();
  const n = new Date(); txt(h, (small ? "" : T.days[n.getDay()] + " ") + n.getDate() + " " + T.months[n.getMonth()], 600, 10, MUTE, 1);
}
function footerNote(w, s) { w.addSpacer(4); txt(w, s, 500, 9, MUTE, 1); }
const SCRIPT_NAME = (typeof Script !== "undefined" && Script.name && Script.name()) || "THP-Member";
const runUrl = q => "scriptable:///run/" + encodeURIComponent(SCRIPT_NAME) + (q ? "?" + q : "");
function dueLabel(d) {
  if (!d) return "";
  const days = Math.round((new Date(d + "T00:00:00") - new Date(todayStr() + "T00:00:00")) / 864e5), [, m, dd] = d.split("-");
  return days < 0 ? T.overdue : days === 0 ? T.today : days === 1 ? T.tomorrow : (+dd) + " " + T.months[+m - 1];
}
function todayStats(td) { const h = (td && td.habits) || [], t = (td && td.todos) || []; const done = h.filter(x => x.done).length; return { h, t, done, total: h.length, pct: h.length ? Math.round(done / h.length * 100) : 0 }; }
// one habit row; in medium/large the row itself is a tap target that ticks it on/off
function habitRow(parent, h, size, tappable) {
  const r = parent.addStack(); r.centerAlignContent();
  if (tappable) r.url = runUrl("check=" + encodeURIComponent(h.id) + "&done=" + (h.done ? 0 : 1));
  const box = r.addStack(); box.size = new Size(size, size); box.cornerRadius = size / 2; box.centerAlignContent();
  if (h.done) { box.backgroundColor = FG; const ck = box.addText("✓"); ck.font = Font.boldSystemFont(size * 0.62); ck.textColor = BG; }
  else { box.borderWidth = 1.5; box.borderColor = MUTE; }
  r.addSpacer(7);
  const t = txt(r, h.title || "—", h.done ? 500 : 600, size + 3, h.done ? MUTE : FG, 1);
  r.addSpacer();
  return r;
}
function todoRow(parent, t, fs) {
  const r = parent.addStack(); r.centerAlignContent();
  const dot = r.addStack(); dot.size = new Size(5, 5); dot.cornerRadius = 1; dot.backgroundColor = SEC;
  r.addSpacer(7); txt(r, t.title || "—", 600, fs, FG, 1); r.addSpacer(6);
  const dl = dueLabel(t.due_date); if (dl) txt(r, dl, 600, fs - 2, dl === T.overdue || dl === T.today ? FG : MUTE, 1);
  return r;
}
function section(parent, label, right) {
  const h = parent.addStack(); h.centerAlignContent(); txt(h, label, 600, 9, MUTE, 1); h.addSpacer(); if (right) txt(h, right, 600, 9, MUTE, 1); return h;
}
function habitList(parent, td, max, size, tappable) {
  const s = todayStats(td);
  if (!s.total) { txt(parent, T.noHabits, 500, 11, SEC, 2); return; }
  if (s.total > max) max = Math.max(1, max - 1);             // room for the "+N more" line
  const open = s.h.filter(x => !x.done), shown = s.h.slice(0, max);
  // keep open habits visible when the list is cut
  const list = s.total > max ? open.slice(0, max).concat(s.h.filter(x => x.done)).slice(0, max) : shown;
  list.forEach((h, i) => { if (i) parent.addSpacer(4); habitRow(parent, h, size, tappable); });
  if (s.total > max) { parent.addSpacer(3); txt(parent, "+" + (s.total - max) + T.more, 600, 9, MUTE, 1); }
}
function todoList(parent, td, max, fs) {
  const s = todayStats(td);
  if (!s.t.length) { txt(parent, T.noTodos, 500, 11, SEC, 1); return; }
  s.t.slice(0, max).forEach((t, i) => { if (i) parent.addSpacer(4); todoRow(parent, t, fs); });
  if (s.t.length > max) { parent.addSpacer(3); txt(parent, "+" + (s.t.length - max) + T.more, 600, 9, MUTE, 1); }
}

// ---------- states without data ----------
function messageWidget(w, family, title, long) {
  if (family === "accessoryInline") { w.addText(title === T.noKey ? T.setUpShort : "THP · " + title); return w; }
  if (family === "accessoryCircular") { const s = w.addStack(); s.layoutVertically(); s.centerAlignContent(); const r = s.addStack(); r.addSpacer(); addMark(r, 12, Color.white(), "dark"); r.addSpacer(); const b = s.addText("—"); b.font = Font.boldSystemFont(11); b.centerAlignText(); return w; }
  if (family === "accessoryRectangular") { const hs = w.addStack(); hs.centerAlignContent(); addMark(hs, 9, Color.white(), "dark"); hs.addSpacer(5); const a = hs.addText(title); a.font = Font.boldSystemFont(12); const b = w.addText(long); b.font = Font.systemFont(11); b.lineLimit = 2; b.minimumScaleFactor = 0.7; return w; }
  w.backgroundColor = BG; w.setPadding(15, 16, 14, 16);
  header(w, family === "small", family === "small" ? "" : T.member);
  w.addSpacer();
  txt(w, title, 700, family === "small" ? 15 : 18, FG, 2);
  w.addSpacer(5);
  txt(w, long, 500, family === "small" ? 11 : 12, SEC, family === "small" ? 5 : 3);
  w.addSpacer();
  return w;
}

// ---------- widget ----------
function build(family, res) {
  const w = new ListWidget();
  if (APP_URL) w.url = APP_URL;
  w.refreshAfterDate = new Date(Date.now() + (OPT.type === "progress" ? REFRESH_MIN : 10) * 6e4); // habits: refresh sooner
  if (res.state === "nokey") return messageWidget(w, family, T.noKey, T.noKeyLong);
  if (res.state === "revoked") return messageWidget(w, family, T.revoked, T.revokedLong);
  if (res.state === "offline") return messageWidget(w, family, T.offlineNo, T.offlineNoLong);

  const type = OPT.type === "combo" && !(family === "large" || family === "extraLarge") ? "today" : OPT.type;
  if (type === "today") return buildToday(w, family, res);

  const d = res.data || {}, p = progressOf(d), name = firstName(d.name), ev = d.next_event && d.next_event.title ? d.next_event : null;
  const hello = T.hi + (name ? ", " + name : T.there ? " " + T.there : "");
  const role = (T.roles[d.role] || (d.role ? String(d.role).toUpperCase() : T.member));
  const streak = typeof d.streak === "number" && d.streak > 0 ? d.streak : 0;
  const status = res.offline ? T.offline + ago(res.at) : "";
  const q = quoteToday(), cr = coursesOf(d);

  // ----- lock screen -----
  if (family === "accessoryInline") { w.addText("THP · " + p.pct + "%" + (ev ? " · " + eventWhen(ev.starts_at, true) : streak ? " · " + streak + "d" : "")); return w; }
  if (family === "accessoryCircular") {
    const s = w.addStack(); s.layoutVertically(); s.centerAlignContent();
    const a = s.addText(p.pct + "%"); a.font = Font.boldSystemFont(16); a.centerAlignText(); a.minimumScaleFactor = 0.6;
    s.addSpacer(2); const r = s.addStack(); r.addSpacer(); addMark(r, 8, Color.white(), "dark"); r.addSpacer();
    return w;
  }
  if (family === "accessoryRectangular") {
    const hs = w.addStack(); hs.centerAlignContent(); addMark(hs, 9, Color.white(), "dark"); hs.addSpacer(5);
    const a = hs.addText(hello); a.font = Font.boldSystemFont(12); a.lineLimit = 1;
    const b = w.addText(T.academyW + " " + p.pct + "%" + (cr ? " · " + T.coursesW + " " + cr.done + "/" + cr.total : " · " + p.used + "/6 " + T.used)); b.font = Font.systemFont(11); b.lineLimit = 1; b.minimumScaleFactor = 0.8;
    const c = w.addText(ev ? eventWhen(ev.starts_at, true) + " " + ev.title : q.text); c.font = Font.systemFont(11); c.lineLimit = ev ? 1 : 2; c.minimumScaleFactor = 0.7;
    return w;
  }

  // ----- home screen -----
  const small = family === "small", large = family === "large" || family === "extraLarge";
  w.backgroundColor = BG;
  w.setPadding(small ? 14 : 15, small ? 15 : 16, small ? 13 : 14, small ? 15 : 16);

  if (small) {
    header(w, true, "");
    w.addSpacer();
    txt(w, hello, 700, 15, FG, 1);
    w.addSpacer(2);
    const r = w.addStack(); r.bottomAlignContent();
    txt(r, p.pct + "%", 700, 30, FG, 1); r.addSpacer(5);
    const rl = r.addStack(); rl.layoutVertically(); txt(rl, T.academy, 600, 9, MUTE, 1); txt(rl, p.used + "/6 " + T.used, 600, 9, MUTE, 1); rl.addSpacer(4);
    w.addSpacer(5);
    bar(w, 140, p.pct, 5);
    w.addSpacer();
    if (status) txt(w, status, 500, 9, MUTE, 1);
    else if (ev) txt(w, eventWhen(ev.starts_at, true) + " · " + ev.title, 600, 10, SEC, 1);
    else if (cr) txt(w, coursesLine(cr), 600, 10, SEC, 1);
    else txt(w, streak ? streak + " " + T.streak : p.total + " " + (p.total === 1 ? T.entry : T.entries), 600, 10, SEC, 1);
    return w;
  }

  header(w, false, role);
  w.addSpacer(large ? 12 : 8);

  if (!large) {
    const row = w.addStack(); row.layoutHorizontally();
    const L = row.addStack(); L.layoutVertically(); L.size = new Size(140, 0);
    txt(L, hello, 700, 15, FG, 1);
    const pr = L.addStack(); pr.bottomAlignContent();
    txt(pr, p.pct + "%", 700, 30, FG, 1); pr.addSpacer(5);
    const pl = pr.addStack(); pl.layoutVertically(); txt(pl, T.academy, 600, 9, MUTE, 1); txt(pl, p.used + "/6 " + T.used, 600, 9, MUTE, 1); pl.addSpacer(5);
    L.addSpacer(4); bar(L, 136, p.pct, 5);
    L.addSpacer(5);
    if (cr) txt(L, coursesLine(cr), 600, 10, SEC, 1); else txt(L, streak ? streak + " " + T.streak : p.total + " " + (p.total === 1 ? T.entry : T.entries), 600, 10, SEC, 1);
    row.addSpacer(12);
    const R = row.addStack(); R.layoutVertically(); R.backgroundColor = CHIP; R.cornerRadius = 12; R.setPadding(8, 10, 8, 10); R.size = new Size(180, 92);
    if (ev) {
      txt(R, T.next, 600, 9, MUTE, 1); R.addSpacer(3);
      txt(R, ev.title, 700, 13, FG, 2); R.addSpacer();
      txt(R, eventWhen(ev.starts_at), 600, 10, FG, 1);
      if (ev.location) txt(R, ev.location, 500, 10, SEC, 1);
    } else if (OPT.quote) {
      txt(R, T.pulse + " · " + q.theme.toUpperCase(), 600, 9, MUTE, 1); R.addSpacer(3);
      const qt = txt(R, q.text, 700, 12, FG, 4); qt.minimumScaleFactor = 0.6; R.addSpacer();
    } else {
      txt(R, T.next, 600, 9, MUTE, 1); R.addSpacer(3); txt(R, T.noEvent, 600, 12, SEC, 2); R.addSpacer();
    }
    w.addSpacer();
    if (status) footerNote(w, status);
    return w;
  }

  // large
  if (type === "combo") return buildCombo(w, res, d, p, hello, streak, ev, status);
  const g = w.addStack(); g.centerAlignContent();
  txt(g, hello, 700, 24, FG, 1); g.addSpacer();
  if (streak) chip(g, streak + " " + T.streak.toUpperCase(), true);
  w.addSpacer(4);
  const pulse = w.addText("────────────╱╲╱‾──────────"); pulse.font = Font.systemFont(9); pulse.textColor = FG; pulse.lineLimit = 1; pulse.minimumScaleFactor = 0.5;
  w.addSpacer(10);
  const ar = w.addStack(); ar.bottomAlignContent();
  txt(ar, p.pct + "%", 700, 34, FG, 1); ar.addSpacer(7);
  const al = ar.addStack(); al.layoutVertically(); txt(al, T.academy, 600, 10, MUTE, 1);
  txt(al, p.used + "/6 " + T.used + " · " + p.total + " " + (p.total === 1 ? T.entry : T.entries), 600, 10, MUTE, 1); al.addSpacer(6);
  w.addSpacer(5);
  bar(w, 330, p.pct, 6);
  w.addSpacer(8);
  const grid = w.addStack(); grid.layoutHorizontally();
  [TOOLS.slice(0, 3), TOOLS.slice(3)].forEach((col, ci) => {
    const c = grid.addStack(); c.layoutVertically(); c.size = new Size(157, 0); c.spacing = 3;
    col.forEach(t => {
      const r = c.addStack(); r.centerAlignContent();
      const n = +p.c[t] || 0, dot = r.addStack(); dot.size = new Size(7, 7); dot.cornerRadius = 3.5; dot.backgroundColor = n ? FG : TRACK;
      r.addSpacer(6); txt(r, T.toolNames[t], 600, 11, n ? FG : MUTE, 1); r.addSpacer(); txt(r, String(n), 600, 11, n ? FG : MUTE, 1);
    });
    if (ci === 0) grid.addSpacer(16);
  });
  if (cr) {
    w.addSpacer(9);
    const cl = w.addStack(); cl.centerAlignContent(); txt(cl, T.courses, 600, 9, MUTE, 1); cl.addSpacer(8);
    bar(cl, 150, cr.pct, 4); cl.addSpacer(); txt(cl, cr.done + "/" + cr.total + (cr.lessons ? " · " + cr.lessons.done + "/" + cr.lessons.total + " " + T.lessons : ""), 600, 10, FG, 1);
  }
  w.addSpacer(10);
  const E = w.addStack(); E.layoutVertically(); E.backgroundColor = CHIP; E.cornerRadius = 12; E.setPadding(8, 11, 8, 11); E.size = new Size(332, 0);
  const eh = E.addStack(); txt(eh, T.next, 600, 9, MUTE, 1); eh.addSpacer();
  if (ev) {
    E.addSpacer(2); txt(E, ev.title, 700, 14, FG, 1); E.addSpacer(1);
    txt(E, eventWhen(ev.starts_at) + (ev.location ? " · " + ev.location : ""), 600, 10, SEC, 1);
  } else { E.addSpacer(2); txt(E, T.noEvent, 600, 12, SEC, 1); }
  w.addSpacer();
  if (OPT.quote) {
    const qh = w.addStack(); qh.centerAlignContent(); chip(qh, q.theme.toUpperCase(), true); qh.addSpacer(6); txt(qh, T.pulse, 600, 9, MUTE, 1);
    qh.addSpacer(); txt(qh, T.no + pad2(q.no) + " / " + q.total, 600, 9, MUTE, 1);
    w.addSpacer(4);
    const qt = txt(w, q.text, 700, 15, FG, 3); qt.minimumScaleFactor = 0.65;
  }
  if (status) footerNote(w, status);
  return w;
}

function buildToday(w, family, res) {
  const td = res.today || { habits: [], todos: [] }, s = todayStats(td), status = res.offline ? T.offline + ago(res.at) : "";
  const nextOpen = s.h.find(x => !x.done);
  w.url = runUrl("");  // small + lock screen: open the checklist
  if (family === "accessoryInline") { w.addText("THP · " + s.done + "/" + s.total + " " + T.habitsW + (s.t.length ? " · " + s.t.length + " " + T.todosW : "")); return w; }
  if (family === "accessoryCircular") {
    const c = w.addStack(); c.layoutVertically(); c.centerAlignContent();
    const r = c.addStack(); r.addSpacer(); addMark(r, 8, Color.white(), "dark"); r.addSpacer(); c.addSpacer(1);
    const a = c.addText(s.done + "/" + s.total); a.font = Font.boldSystemFont(16); a.centerAlignText(); a.minimumScaleFactor = 0.6;
    const b = c.addText(T.habits.slice(0, 6)); b.font = Font.semiboldSystemFont(8); b.centerAlignText(); return w;
  }
  if (family === "accessoryRectangular") {
    const hs = w.addStack(); hs.centerAlignContent(); addMark(hs, 9, Color.white(), "dark"); hs.addSpacer(5);
    const a = hs.addText(T.habits[0] + T.habits.slice(1).toLowerCase() + " " + s.done + "/" + s.total); a.font = Font.boldSystemFont(12); a.lineLimit = 1;
    const b = w.addText(nextOpen ? "○ " + nextOpen.title : s.total ? T.allDone : T.noHabits); b.font = Font.systemFont(11); b.lineLimit = 1;
    const c = w.addText(s.t.length ? "• " + s.t[0].title : T.noTodos); c.font = Font.systemFont(11); c.lineLimit = 1; return w;
  }
  const small = family === "small", large = family === "large" || family === "extraLarge";
  w.backgroundColor = BG; w.setPadding(small ? 14 : 15, small ? 15 : 16, small ? 13 : 14, small ? 15 : 16);
  header(w, small, small ? "" : T.todayH);
  if (small) {
    w.addSpacer();
    const r = w.addStack(); r.bottomAlignContent();
    txt(r, s.done + "/" + s.total, 700, 30, FG, 1); r.addSpacer(5);
    const rl = r.addStack(); rl.layoutVertically(); txt(rl, T.habits, 600, 9, MUTE, 1); txt(rl, s.t.length + " " + T.todosW, 600, 9, MUTE, 1); rl.addSpacer(4);
    w.addSpacer(5); bar(w, 140, s.pct, 5); w.addSpacer(6);
    txt(w, status || (nextOpen ? "○ " + nextOpen.title : s.total ? T.allDone : T.noHabits), 600, 10, status ? MUTE : SEC, 2);
    w.addSpacer();
    return w;
  }
  w.addSpacer(large ? 10 : 7);
  if (!large) {
    const row = w.addStack(); row.layoutHorizontally();
    const L = row.addStack(); L.layoutVertically(); L.size = new Size(178, 0);
    section(L, T.habits, s.done + "/" + s.total); L.addSpacer(5);
    habitList(L, td, 4, 13, true);
    row.addSpacer(12);
    const R = row.addStack(); R.layoutVertically(); R.size = new Size(142, 0);
    section(R, T.todos, s.t.length ? String(s.t.length) : ""); R.addSpacer(5);
    todoList(R, td, 4, 11);
    w.addSpacer();
    if (status) footerNote(w, status);
    return w;
  }
  const top = w.addStack(); top.bottomAlignContent();
  txt(top, s.done + "/" + s.total, 700, 30, FG, 1); top.addSpacer(7);
  const tl = top.addStack(); tl.layoutVertically(); txt(tl, T.habits, 600, 10, MUTE, 1); txt(tl, s.total && s.done === s.total ? T.allDone : s.pct + "%", 600, 10, MUTE, 1); tl.addSpacer(5);
  w.addSpacer(5); bar(w, 330, s.pct, 6); w.addSpacer(10);
  habitList(w, td, 6, 15, true);
  w.addSpacer(12);
  section(w, T.todos, s.t.length ? String(s.t.length) : ""); w.addSpacer(5);
  todoList(w, td, 4, 12);
  w.addSpacer();
  if (status) footerNote(w, status);
  return w;
}

function buildCombo(w, res, d, p, hello, streak, ev, status) {
  const td = res.today || { habits: [], todos: [] }, s = todayStats(td);
  const g = w.addStack(); g.centerAlignContent();
  txt(g, hello, 700, 20, FG, 1); g.addSpacer();
  if (streak) chip(g, streak + " " + T.streak.toUpperCase(), true);
  w.addSpacer(6);
  const ar = w.addStack(); ar.bottomAlignContent();
  txt(ar, p.pct + "%", 700, 24, FG, 1); ar.addSpacer(6);
  const cr = coursesOf(d), al = ar.addStack(); al.layoutVertically(); txt(al, T.academy, 600, 9, MUTE, 1); txt(al, p.used + "/6 " + T.used, 600, 9, MUTE, 1);
  if (cr) txt(al, T.coursesW + " " + cr.done + "/" + cr.total, 600, 9, FG, 1);
  al.addSpacer(4);
  ar.addSpacer();
  if (ev) { const er = ar.addStack(); er.layoutVertically(); txt(er, T.next, 600, 8, MUTE, 1); txt(er, eventWhen(ev.starts_at, true), 600, 10, FG, 1); txt(er, ev.title, 500, 9, SEC, 1); er.size = new Size(150, 0); er.addSpacer(2); }
  w.addSpacer(4); bar(w, 330, p.pct, 4);
  w.addSpacer(10);
  section(w, T.todayH + " · " + T.habits, s.done + "/" + s.total); w.addSpacer(6);
  habitList(w, td, 5, 14, true);
  w.addSpacer(10);
  section(w, T.todos, s.t.length ? String(s.t.length) : ""); w.addSpacer(5);
  todoList(w, td, 3, 12);
  w.addSpacer();
  if (status) footerNote(w, status);
  return w;
}

// ---------- in-app: tick a habit from a widget tap, or show the checklist ----------
async function inApp(res) {
  const qp = (typeof args !== "undefined" && args && args.queryParameters) || {};
  if (qp.check) {
    let ok = false, offline = false;
    try { ok = await checkHabit(qp.check, qp.done !== "0"); } catch (e) { offline = true; }
    if (ok) { App.close(); return; }
    const a = new Alert(); a.title = "THP"; a.message = offline ? T.offlineCheck : T.checkFail; a.addCancelAction(T.close); await a.presentAlert(); App.close(); return;
  }
  if (res.state !== "ok") {
    const a = new Alert(); a.title = "THP · " + (res.state === "nokey" ? T.noKey : res.state === "revoked" ? T.revoked : T.offlineNo);
    a.message = res.state === "nokey" ? T.noKeyLong : res.state === "revoked" ? T.revokedLong : T.offlineNoLong; a.addCancelAction(T.close); await a.presentAlert(); return;
  }
  if (!res.today) { const t = await load("widget_today"); if (t.state === "ok") res.today = t.data; }
  const table = new UITable(); table.showSeparators = true;
  const draw = () => {
    table.removeAllRows();
    const s = todayStats(res.today), head = new UITableRow(); head.isHeader = true; head.height = 64;
    head.addText(T.checkTitle + " · " + s.done + "/" + s.total, s.total ? T.checkTap : T.noHabits); table.addRow(head);
    s.h.forEach(h => {
      const r = new UITableRow(); r.height = 52; r.dismissOnSelect = false;
      const c = r.addText((h.done ? "✓  " : "○  ") + h.title); c.titleFont = h.done ? Font.systemFont(16) : Font.semiboldSystemFont(16); if (h.done) c.titleColor = Color.gray();
      r.onSelect = async () => {
        let ok = false; try { ok = await checkHabit(h.id, !h.done); } catch (e) {}
        if (ok) h.done = !h.done; else { const a = new Alert(); a.title = "THP"; a.message = T.checkFail; a.addCancelAction(T.close); await a.presentAlert(); }
        draw(); table.reload();
      };
      table.addRow(r);
    });
    if (s.t.length) {
      const th = new UITableRow(); th.isHeader = true; th.addText(T.todos + " · " + s.t.length); table.addRow(th);
      s.t.slice(0, 10).forEach(t => { const r = new UITableRow(); r.addText(t.title, dueLabel(t.due_date) || null); table.addRow(r); });
    }
    const pv = new UITableRow(); pv.dismissOnSelect = true; pv.addText(T.preview + " →"); pv.onSelect = () => { table._preview = true; }; table.addRow(pv);
    if (APP_URL) { const op = new UITableRow(); op.dismissOnSelect = true; op.addText(T.openApp + " →"); op.onSelect = () => Safari.open(APP_URL); table.addRow(op); }
  };
  draw();
  await table.present(false);
  if (table._preview) {
    const pick = new Alert(); pick.title = "THP · " + T.preview; ["small", "medium", "large"].forEach(x => pick.addAction(x)); pick.addCancelAction(T.close);
    const r = await pick.presentSheet();
    if (r >= 0) { const sz = ["small", "medium", "large"][r], fresh = await loadData(OPT.type); if (needsQuote(sz, fresh)) await loadQuote(); const wd = build(sz, fresh); await wd["present" + sz[0].toUpperCase() + sz.slice(1)](); }
  }
}

const QP = (typeof args !== "undefined" && args && args.queryParameters) || {};
const res = QP.check && !config.runsInWidget && !config.runsInAccessoryWidget ? { state: "check" } : await loadData(OPT.type);
if (config.runsInWidget || config.runsInAccessoryWidget) {
  if (needsQuote(config.widgetFamily, res)) await loadQuote();
  Script.setWidget(build(config.widgetFamily, res));
} else {
  await inApp(res);
}
Script.complete();
// GENERATED by src/build.js from src/THP-Member.template.js — edit the source, not this file.
