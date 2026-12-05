/* Brand Kit-kleuren (besluit Omar, 5 december 2026): in tools/*, academy/* (incl. academy.min.*) alleen #000000, #FFFFFF, #F2F2F2, #1C1C1C
   en alfa-varianten daarvan (rgba, #RRGGBBAA). Geen off-white, accent of extra UI-tinten (#0B0B0C, #131315, #C8C8CD, #8E8E93, #A1A1A6, #0B0B0B, ...).
   Statisch, zonder browser of netwerk. Waarden van de themavariabelen in styles.css zijn van THP OS & CC en vallen buiten deze test.
   node test/brandkit-colors-test.js [repo-map] */
const fs = require('fs'), path = require('path');
const APP = path.resolve(process.argv[2] || path.join(__dirname, '..'));
let n = 0; const ok = (c, m) => { n++; if (!c) throw new Error('FAIL: ' + m); console.log('  ✓ ' + m); };
const BRAND = ['000000', 'ffffff', 'f2f2f2', '1c1c1c'], RGB = ['0,0,0', '255,255,255', '242,242,242', '28,28,28'];
const NAMED = 'aliceblue|antiquewhite|aqua|aquamarine|azure|beige|bisque|blanchedalmond|blue|blueviolet|brown|burlywood|cadetblue|chartreuse|chocolate|coral|cornflowerblue|cornsilk|crimson|cyan|darkblue|darkcyan|darkgoldenrod|darkgray|darkgrey|darkgreen|darkkhaki|darkmagenta|darkolivegreen|darkorange|darkorchid|darkred|darksalmon|darkseagreen|darkslateblue|darkslategray|darkslategrey|darkturquoise|darkviolet|deeppink|deepskyblue|dimgray|dimgrey|dodgerblue|firebrick|floralwhite|forestgreen|fuchsia|gainsboro|ghostwhite|gold|goldenrod|gray|grey|green|greenyellow|honeydew|hotpink|indianred|indigo|ivory|khaki|lavender|lavenderblush|lawngreen|lemonchiffon|lightblue|lightcoral|lightcyan|lightgoldenrodyellow|lightgray|lightgrey|lightgreen|lightpink|lightsalmon|lightseagreen|lightskyblue|lightslategray|lightslategrey|lightsteelblue|lightyellow|lime|limegreen|linen|magenta|maroon|mediumaquamarine|mediumblue|mediumorchid|mediumpurple|mediumseagreen|mediumslateblue|mediumspringgreen|mediumturquoise|mediumvioletred|midnightblue|mintcream|mistyrose|moccasin|navajowhite|navy|oldlace|olive|olivedrab|orange|orangered|orchid|palegoldenrod|palegreen|paleturquoise|palevioletred|papayawhip|peachpuff|peru|pink|plum|powderblue|purple|rebeccapurple|red|rosybrown|royalblue|saddlebrown|salmon|sandybrown|seagreen|seashell|sienna|silver|skyblue|slateblue|slategray|slategrey|snow|springgreen|steelblue|tan|teal|thistle|tomato|turquoise|violet|wheat|whitesmoke|yellow|yellowgreen';
// kleur-eigenschappen in CSS (ook inline in JS-strings): de waarde mag geen benoemde kleur buiten black/white/transparent/currentColor zijn
const PROP = new RegExp('(?:^|[;{\\s"\'`])(?:color|background(?:-color)?|border(?:-(?:top|right|bottom|left))?(?:-color)?|outline(?:-color)?|fill|stroke|box-shadow|text-shadow|accent-color|caret-color|text-decoration-color|column-rule-color|--[a-z0-9-]+)\\s*:\\s*([^;{}"\'`]*)', 'gi');
const files = [];
const walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.(js|css|md|html|json)$/.test(e.name)) files.push(p); } };
['tools', 'academy'].forEach(d => walk(path.join(APP, d)));
ok(files.some(f => /academy\.min\.js$/.test(f)) && files.some(f => /academy\.min\.css$/.test(f)) && files.some(f => /tools\.css$/.test(f)), 'bestanden gevonden: ' + files.map(f => path.relative(APP, f)).join(', '));
const bad = [];
for (const f of files) {
  const rel = path.relative(APP, f), src = fs.readFileSync(f, 'utf8');
  // hex: #RGB, #RGBA, #RRGGBB, #RRGGBBAA; niet in routes (#/...), ids (#app, #pg ...) en entiteiten (&#123;)
  for (const m of src.matchAll(/(^|[^&\w#])#([0-9a-fA-F]{3,8})(?![\w-])/g)) {
    let h = m[2].toLowerCase(); if (![3, 4, 6, 8].includes(h.length)) continue;
    if (h.length <= 4) h = h.split('').map(c => c + c).join('');
    if (!BRAND.includes(h.slice(0, 6))) bad.push(rel + ': #' + m[2]);
  }
  for (const m of src.matchAll(/rgba?\(\s*([^)]*)\)/gi)) {
    const parts = m[1].split(/[\s,\/]+/).filter(Boolean);
    if (parts.length < 3 || parts.slice(0, 3).some(x => !/^\d+(\.\d+)?%?$/.test(x))) continue; // rgba(var(--x)) e.d.
    if (!RGB.includes(parts.slice(0, 3).map(Number).join(','))) bad.push(rel + ': ' + m[0]);
  }
  for (const m of src.matchAll(/hsla?\([^)]*\)|(?:oklch|oklab|lch|lab|hwb|color)\([^)]*\)/gi)) bad.push(rel + ': ' + m[0]);
  if (/\.(css|js)$/.test(f)) for (const m of src.matchAll(PROP)) { const v = m[1].toLowerCase(), w = v.match(new RegExp('(?:^|[\\s,(])(' + NAMED + ')(?=$|[\\s,)!])')); if (w) bad.push(rel + ': ' + m[0].trim().slice(0, 60)); }
}
ok(!bad.length, 'alleen Brand Kit-kleuren (#000000, #FFFFFF, #F2F2F2, #1C1C1C en alfa daarvan)' + (bad.length ? ':\n    ' + [...new Set(bad)].join('\n    ') : ''));
// zelftest van de detectie, zodat een lege scan niet stil slaagt
const probe = s => { const b = []; for (const m of s.matchAll(/(^|[^&\w#])#([0-9a-fA-F]{3,8})(?![\w-])/g)) { let h = m[2].toLowerCase(); if (h.length <= 4) h = h.split('').map(c => c + c).join(''); if (!BRAND.includes(h.slice(0, 6))) b.push(h); } return b; };
ok(probe('a{color:#0B0B0C;background:#131315}b{color:#C8C8CD}').length === 3 && !probe('a{color:#000;background:#1C1C1C;border-color:#FFFFFF80}').length && !probe('location.hash="#/academy/map"').length, 'detectie vangt UI-tinten en laat Brand Kit, alfa en routes door');
console.log(`brandkit-colors: ${n} checks OK`);
