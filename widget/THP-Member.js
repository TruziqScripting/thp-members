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
//   type progress|today|combo · colour auto|dark|light|offwhite · language en|nl · quote|noquote.
//   Examples: "today"  "nl dark"  "combo offwhite"  "progress noquote"
// Privacy: the key below can only read your own progress, habits and to-do's, and tick today's habits on or off.
//   Nothing else. Revoke it in the app at any time and keep it private. No password or login is stored here.

const DEFAULT_KEY = "";       // your personal widget key — filled in by the THP members app
const DEFAULT_LANG = "en";    // "en" | "nl"
const DEFAULT_THEME = "auto"; // "auto" (follows iPhone light/dark) | "dark" | "light" | "offwhite"
const DEFAULT_TYPE = "progress"; // "progress" | "today" (habits + to-do's) | "combo" (large: both)
const DEFAULT_QUOTE = true;   // show today's Daily Pulse quote (progress: large widget, and medium when there is no event)
const APP_URL = "";           // tapping the widget opens this (the THP members app)

const RPC = "https://jspsfhpuxuqzimhobhfv.supabase.co/rest/v1/rpc/"; // widget_progress · widget_today · widget_check_habit
const PUBLIC_KEY = "sb_publishable_JiKTqi1h-CSCGFnQT-OyeQ_WZn5I3C2"; // public client key, not a secret
const REFRESH_MIN = 30;
const MARK = "iVBORw0KGgoAAAANSUhEUgAAAKgAAABWCAYAAABb093dAAAF20lEQVR42u2da4hWRRjHf38TEszKW6Sp3czIkiJEMksQMekiWYgVhUWfQj9EGRFUdtEitZKIEiuJCqQblmReQkEtUwnRMsxWMzUvlbGpaVayPn14p2XXXc3V9+zMOef5gV/Ou87LPPN7n5k5M2cOOI7jOI7jOI7jOPXoyAtmdjnwUgnqvg/4HagFNgLvSqp1JdIX9FLg25LG41PgDUkfuxrpCtoF2F3yuHwPPAPMklTnmiQkaJDUPDQAbAJulbTOQxGHNke5/o2HBoDewHIzu95DkZagn3ho6ukAzDOzezwU6XTxA4BVHp5G1AGDJHlcYgsaJN0G9PQQNWI3cKWk7R6KuF08wOMeniZ0BWZ5GNLIoAK+Ay72MDVhpKQ5HoaIggZJhwMLPExNqJHkP9zIXTySFgKPeJia0MfMbvMwRBY0SDrZx13NcrOHIHIX36CrbwO8DdzpIatnL9BJ0mEPRcQMGrLoYUl3ARM8ZPWcAVztYUhA0AaiTgRGhNm9A5d5CBISNEg6V1JfYDSwuuTxO88VSkzQBqJ+IKl/aKT7gYVA2VZYerlCCUySWkrY9Hw+lZv8A4HrqGy6iM1aKvd1NwA/ASc7wamV5Du/8iZoM8K2A+4FJgEdI9TzI+AxSetb6wvN7ApgTQkc+gX4HPgCWCLp69wJ2qDRegNLge6t+LVPSnqqtVutRIIeyU5gJjBD0o5oY9ATHLduAgZTeVitNZgUQ86S053KRqPtZva8mZ2ZG0GDpD8AY1rhqxZI8h1ZcRkPbDKz+3IjaJB0bujqs+SBBDKJA52B6Wa2wMw65ULQwFsZlr1V0obIDdPW3WzEcGBtuMOTC0E/y7DsGvchSXoCK8MEMm1Bwwwvq40W+9yFZDkNmGNmp6eeQQH+zlm5TnXoBcwOu+SSFtQpL0OB58oqqLz9c8GDZtavjIL60T354BRgmmdQJ+muPhz56RnUSZZxnkGdlLndzNr6LN5JlQ5hVt+E2MtxWR0OW/QufhqtuxjRDbiDbDedD6HyVEYpBC06L7b2AWZm9jSwmOyOQhqYYhd/yDNoPsbYYWl6KPBrRl/RJ8Uu/s+Myh1mZksi161zlgktyq9C2mFmTwDTMyj+bDNrL+lAGQQ9K/zzDFp9styF1o3KewGS6eL9vUR5+2VImzMsvmtqY1DfdZQzzKxHhsX/k5qgTv4YmWHZ+11Q52SyZ28qZxtkxTYX1DlROe8GvqJyql8WbJF08MiL/mBXPnnfzFpz/N63uQlMlVne3EUXNJ9cVcA6LW7uonfxTgoconJ+lgvqJMl8SXtcUCdVXj7aBy6oE5s1kha5oE6qjD3Why6oE5MZklamLKg/3FZeVkj632MZYwt60NuplNQANx3PH8YWdL+3Ven4ERgi6bi2WsZeSdqVUbnrgNmR69aFYzzvXVI2A9dK2nm8/yG2oBszKvcdSVOjDq7NznVBG7EIGC2pRe8niN3Fry3w5GuPOwlUXpgxTtKwlsqZgqCrgAMZlBv9ZBFJe30SyFTgAkmvnmgBbSI3Yh0wv6AZ9L+xcNnYDkwEzpH08NHW2PMyBiVMZkYVLYMGFgMDCi7kLipvmVsGLCvcqyHNrIOZHbDq8lAidRto2fKhmQ0qsv3Rlzol/QFMKWIGlbQi3FrJgkcljZK03AXNnheo7pEqKS2hvpJBmYskPVuGAW0SgkraD0woaIxfo/rvJp1CSUhmN5OkGWGgXSjCj298lYutcUHjcAuwpYCSvkl1b6fVuaBxGrIWuJFsbt7HZgzV23sgFzSepOuB0QXMor8BI3DyLWhozHnADQWUdHWo11+uXo4FDY05H+gPbC2YpPOpnFR8Mt29d/EJZZx+VDYdFEnSL4FLgNdPsIjDOGlhZr3MbGaeljqPs16DzWxDC5c4e7gR6TbohWY22cx+LoKgDeo11syWuqAFGsuEN+VeE7rLnkDH8NF0Se/ltE7twxh1MJWdUD2BdsCpDYZkF0na7enKcRzHcRzHcRynZPwLKODJ2Ht4RA0AAAAASUVORK5CYII=";

// 60 Daily Pulse quotes (same quote on the same day as THP-Quote): [theme, English, Nederlands]
const QUOTES = [
  ["Moment","You were not made to watch your life. You were made to live it.","Je bent niet gemaakt om naar je leven te kijken. Je bent gemaakt om het te leven."],
  ["Moment","Today is not practice. This is the moment.","Vandaag is geen oefening. Dit is het moment."],
  ["Moment","Put the phone down. The moment is looking at you.","Leg je telefoon weg. Het moment kijkt naar jou."],
  ["Moment","Most people wait for a better day. Live this one.","De meeste mensen wachten op een betere dag. Leef deze."],
  ["Moment","A memory is just a moment you were fully present for.","Een herinnering is een moment waarin je echt aanwezig was."],
  ["Moment","Now is the only place life ever happens.","Het leven gebeurt alleen nu."],
  ["Moment","Don't scroll past your own life.","Scroll niet voorbij aan je eigen leven."],
  ["Moment","Slow down long enough to feel it.","Vertraag. Lang genoeg om het te voelen."],
  ["Moment","The best moments don't ask for permission. They ask for presence.","De beste momenten vragen geen toestemming. Ze vragen aanwezigheid."],
  ["Moment","One fully lived hour beats a year on autopilot.","Eén uur echt leven wint van een jaar op de automatische piloot."],
  ["Shock","Comfort is quiet. Growth is loud.","Comfort is stil. Groei maakt lawaai."],
  ["Shock","The shock is the start, not the end.","De shock is het begin, niet het einde."],
  ["Shock","If it scares you a little, it's probably the right door.","Maakt het je een beetje bang? Dan is het waarschijnlijk de juiste deur."],
  ["Shock","Your comfort zone has no view.","Vanuit je comfortzone heb je geen uitzicht."],
  ["Shock","Step out. Feel the cold. Come back stronger.","Stap eruit. Voel de kou. Kom sterker terug."],
  ["Shock","The moment you hesitate is the moment that matters.","Het moment dat je twijfelt, is het moment dat telt."],
  ["Shock","Nothing changes until something shakes.","Niets verandert tot er iets schudt."],
  ["Shock","Choose the uncomfortable truth over the comfortable story.","Kies de ongemakkelijke waarheid boven het comfortabele verhaal."],
  ["Shock","Every boundary you push becomes your new ground.","Elke grens die je verlegt, wordt je nieuwe basis."],
  ["Shock","Be afraid. Do it anyway. Feel the pulse.","Wees bang. Doe het toch. Voel de pulse."],
  ["Pulse","Find what moves you. Then move.","Vind wat je raakt. En kom dan in beweging."],
  ["Pulse","Your heartbeat is proof you're not finished.","Je hartslag is het bewijs dat je nog niet klaar bent."],
  ["Pulse","Listen inward. The pulse never lies.","Luister naar binnen. De pulse liegt nooit."],
  ["Pulse","What makes your heart race is pointing somewhere.","Waar je hart sneller van gaat kloppen, wijst ergens naartoe."],
  ["Pulse","Live by the pulse within, not the noise around you.","Leef naar de pulse in jezelf, niet naar het lawaai om je heen."],
  ["Pulse","Feel first. Then decide.","Eerst voelen. Dan beslissen."],
  ["Pulse","A life without pulse is just a schedule.","Een leven zonder pulse is gewoon een agenda."],
  ["Pulse","When you feel it, follow it.","Voel je het? Volg het."],
  ["Pulse","The pulse is quiet. That's why you have to listen.","De pulse is stil. Daarom moet je luisteren."],
  ["Pulse","Energy doesn't lie. Notice where yours goes.","Energie liegt niet. Let op waar die van jou naartoe gaat."],
  ["Awareness","Awareness is the first step. Action is the second. Growth is the reward.","Bewustzijn is stap één. Actie is stap twee. Groei is de beloning."],
  ["Awareness","You can't change what you refuse to see.","Je kunt niet veranderen wat je weigert te zien."],
  ["Awareness","Notice the pattern. Break the pattern.","Zie het patroon. Doorbreek het patroon."],
  ["Awareness","Wake up before life wakes you up.","Word wakker voordat het leven je wakker schudt."],
  ["Awareness","The illusion is that you have time. The truth is you have now.","De illusie is dat je tijd hebt. De waarheid is dat je nu hebt."],
  ["Awareness","See clearly. Then choose boldly.","Kijk helder. Kies dan gedurfd."],
  ["Growth","Growth is never comfortable. It's always worth it.","Groei is nooit comfortabel. Het is het altijd waard."],
  ["Growth","Become who you'd follow.","Word iemand die jij zelf zou volgen."],
  ["Growth","Small steps. Every day. No excuses.","Kleine stappen. Elke dag. Geen excuses."],
  ["Growth","Goals set the direction. Habits do the walking.","Doelen geven de richting. Gewoontes zetten de stappen."],
  ["Growth","The person you become is built in the moments nobody sees.","Wie je wordt, bouw je in de momenten die niemand ziet."],
  ["Growth","Learn. Live. Grow. Repeat.","Leer. Leef. Groei. Herhaal."],
  ["Discipline","Discipline turns a wish into a date.","Discipline maakt van een wens een afspraak."],
  ["Discipline","Feelings come and go. The work stays.","Gevoelens komen en gaan. Het werk blijft."],
  ["Discipline","Show up on the days you don't feel it. Those days count double.","Kom opdagen op de dagen dat je het niet voelt. Die dagen tellen dubbel."],
  ["Discipline","Your future is built quietly. Keep building.","Je toekomst wordt in stilte gebouwd. Blijf bouwen."],
  ["Authenticity","Show up as you are. That's the whole point.","Kom zoals je bent. Daar draait het om."],
  ["Authenticity","Be real. It's rarer than perfect.","Wees echt. Dat is zeldzamer dan perfect."],
  ["Authenticity","Less decoration. More meaning.","Minder decoratie. Meer betekenis."],
  ["Authenticity","Wear who you are.","Draag wie je bent."],
  ["Authenticity","Stop performing your life. Start living it.","Stop met je leven opvoeren. Begin het te leven."],
  ["Connection","Some moments only exist when you share them.","Sommige momenten bestaan alleen als je ze deelt."],
  ["Connection","Find your people. Feel the pulse together.","Vind je mensen. Voel samen de pulse."],
  ["Connection","Alone you move. Together you become a movement.","Alleen kom je in beweging. Samen word je een beweging."],
  ["Connection","The right people make every moment louder.","De juiste mensen maken elk moment luider."],
  ["Connection","Give more than you take. That's how movements grow.","Geef meer dan je neemt. Zo groeit een beweging."],
  ["Legacy","Build something your future self will thank you for.","Bouw iets waar je toekomstige zelf je dankbaar voor is."],
  ["Legacy","Legacy isn't what you leave behind. It's how you live today.","Nalatenschap is niet wat je achterlaat. Het is hoe je vandaag leeft."],
  ["Legacy","Live in a way that leaves a pulse behind.","Leef zo dat je een pulse achterlaat."],
  ["Legacy","Don't just exist. Leave a mark.","Besta niet alleen. Laat een spoor achter."]
];
const STEP = 37;
const TOOLS = ["map", "challenge", "moment", "trigger", "story", "daily"];

// ---------- options ----------
function parseOptions(raw) {
  const t = String(DEFAULT_THEME).toLowerCase();
  const y = String(DEFAULT_TYPE).toLowerCase();
  const o = { theme: ["dark", "light", "offwhite"].includes(t) ? t : "auto", lang: String(DEFAULT_LANG).toLowerCase() === "nl" ? "nl" : "en", quote: DEFAULT_QUOTE !== false,
              type: ["today", "combo"].includes(y) ? y : "progress" };
  String(raw || "").toLowerCase().split(/[\s,;\/|]+/).forEach(w => {
    if (["auto", "system", "dark", "light", "offwhite"].includes(w)) o.theme = w === "system" ? "auto" : w;
    else if (["off-white", "off"].includes(w)) o.theme = "offwhite";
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
  if (theme === "offwhite") return fixed("#F5F3EE", "#000000", "#E9E6DF");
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
        today: "Today", tomorrow: "Tomorrow", at: "", themes: {},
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
        today: "Vandaag", tomorrow: "Morgen", at: "", themes: { Awareness: "Bewustzijn", Growth: "Groei", Authenticity: "Echtheid", Connection: "Verbinding", Legacy: "Nalatenschap" },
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

// ---------- helpers ----------
function font(w, s) {
  const names = { 700: "AvenirNext-Bold", 600: "AvenirNext-DemiBold", 500: "AvenirNext-Medium" };
  return new Font(names[w] || "AvenirNext-Medium", s);
}
function markImage() { return Image.fromData(Data.fromBase64String(MARK)); }
function quoteToday() {
  const n = new Date(), day = Math.floor(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) / 864e5);
  const q = QUOTES[((day * STEP) % QUOTES.length + QUOTES.length) % QUOTES.length];
  return { theme: T.themes[q[0]] || q[0], text: OPT.lang === "nl" ? q[2] : q[1] };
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
  const m = h.addImage(markImage()); m.imageSize = new Size(26, 13); m.tintColor = FG;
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
  if (family === "accessoryCircular") { const s = w.addStack(); s.layoutVertically(); const a = s.addText("THP"); a.font = Font.boldSystemFont(13); const b = s.addText("—"); b.font = Font.boldSystemFont(11); return w; }
  if (family === "accessoryRectangular") { const a = w.addText("THP · " + title); a.font = Font.boldSystemFont(12); const b = w.addText(long); b.font = Font.systemFont(11); b.lineLimit = 2; b.minimumScaleFactor = 0.7; return w; }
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
    const b = s.addText("THP"); b.font = Font.semiboldSystemFont(9); b.centerAlignText();
    return w;
  }
  if (family === "accessoryRectangular") {
    const a = w.addText("THP · " + hello); a.font = Font.boldSystemFont(12); a.lineLimit = 1;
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
    const a = c.addText(s.done + "/" + s.total); a.font = Font.boldSystemFont(16); a.centerAlignText(); a.minimumScaleFactor = 0.6;
    const b = c.addText(T.habits.slice(0, 6)); b.font = Font.semiboldSystemFont(8); b.centerAlignText(); return w;
  }
  if (family === "accessoryRectangular") {
    const a = w.addText("THP · " + T.habits[0] + T.habits.slice(1).toLowerCase() + " " + s.done + "/" + s.total); a.font = Font.boldSystemFont(12); a.lineLimit = 1;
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
    if (r >= 0) { const sz = ["small", "medium", "large"][r], fresh = await loadData(OPT.type), wd = build(sz, fresh); await wd["present" + sz[0].toUpperCase() + sz.slice(1)](); }
  }
}

const QP = (typeof args !== "undefined" && args && args.queryParameters) || {};
const res = QP.check && !config.runsInWidget && !config.runsInAccessoryWidget ? { state: "check" } : await loadData(OPT.type);
if (config.runsInWidget || config.runsInAccessoryWidget) {
  Script.setWidget(build(config.widgetFamily, res));
} else {
  await inApp(res);
}
Script.complete();
// GENERATED by src/build.js from src/THP-Member.template.js — edit the source, not this file.
