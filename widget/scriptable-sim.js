/* THP Scriptable simulator — runs a Scriptable widget script in the browser and renders the widget as HTML.
   Used by the configurator's live preview and by the tests. Not a full Scriptable: only the APIs the THP widgets use.
   THPSim.run(src, { family, param, dark, fetch(req) → {status, body}, files }) → Promise<{ el, widget, requests }> */
(function (root) {
  'use strict';
  var SIZES = { small: [170, 170], medium: [364, 170], large: [364, 382], extraLarge: [780, 382],
    accessoryCircular: [76, 76], accessoryRectangular: [172, 76], accessoryInline: [257, 26] };
  function hex(h, a) { h = String(h).replace('#', ''); var n = parseInt(h.length === 3 ? h.replace(/./g, '$&$&') : h.slice(0, 6), 16);
    return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + (a == null ? 1 : a) + ')'; }
  function make(ctx) {
    function Color(h, a) { this.hex = h; this.alpha = a == null ? 1 : a; }
    Color.prototype.css = function () { return hex(this.hex, this.alpha); };
    Color.dynamic = function (l, d) { var c = Object.create(Color.prototype); c.css = function () { return (ctx.dark ? d : l).css(); }; return c; };
    Color.white = function () { return new Color('#FFFFFF'); }; Color.gray = function () { return new Color('#FFFFFF', 0.55); }; Color.black = function () { return new Color('#000000'); };
    function Font(name, size) { this.name = name; this.size = size; }
    var W = { Bold: 700, DemiBold: 600, Medium: 500, Regular: 400 };
    Font.prototype.weight = function () { var m = /-(\w+)$/.exec(this.name || ''); return (m && W[m[1]]) || this._w || 400; };
    ['bold', 'semibold', 'medium', 'regular', ''].forEach(function (k) {
      Font[(k || 'system') + (k ? 'SystemFont' : 'Font')] = function (s) { var f = new Font('system', s); f._w = { bold: 700, semibold: 600, medium: 500 }[k] || 400; f.sys = true; return f; };
    });
    function Size(w, h) { this.width = w; this.height = h; }
    function Data(b64) { this.b64 = b64; } Data.fromBase64String = function (s) { return new Data(s); }; Data.fromString = function (s) { return new Data(btoa(s)); };
    function Img(d) { this.src = 'data:image/png;base64,' + d.b64; } var Image = { fromData: function (d) { return new Img(d); } };
    function Node(kind) { this.kind = kind; this.children = []; this.dir = 'h'; this.pad = null; this.align = 'top'; this.spacing = 0; }
    Node.prototype.addStack = function () { var s = new Node('stack'); this.children.push(s); return s; };
    Node.prototype.addText = function (t) { var x = { kind: 'text', text: String(t), lineLimit: 0, minimumScaleFactor: 1, textOpacity: 1, align: 'left' };
      x.leftAlignText = function () { x.align = 'left'; }; x.centerAlignText = function () { x.align = 'center'; }; x.rightAlignText = function () { x.align = 'right'; };
      this.children.push(x); return x; };
    Node.prototype.addImage = function (img) { var x = { kind: 'image', img: img }; this.children.push(x); return x; };
    Node.prototype.addSpacer = function (n) { var x = { kind: 'spacer', n: n == null ? null : n }; this.children.push(x); return x; };
    Node.prototype.layoutVertically = function () { this.dir = 'v'; }; Node.prototype.layoutHorizontally = function () { this.dir = 'h'; };
    Node.prototype.setPadding = function (t, l, b, r) { this.pad = [t, l, b, r]; };
    Node.prototype.useDefaultPadding = function () { this.pad = null; };
    Node.prototype.centerAlignContent = function () { this.align = 'center'; }; Node.prototype.topAlignContent = function () { this.align = 'top'; };
    Node.prototype.bottomAlignContent = function () { this.align = 'bottom'; };
    function ListWidget() { Node.call(this, 'widget'); this.dir = 'v'; this.pad = [16, 16, 16, 16]; this.align = 'center'; }
    ListWidget.prototype = Object.create(Node.prototype);
    ['Small', 'Medium', 'Large', 'ExtraLarge', 'AccessoryCircular', 'AccessoryRectangular', 'AccessoryInline'].forEach(function (k) { ListWidget.prototype['present' + k] = function () { ctx.presented = this; return Promise.resolve(); }; });
    function Request(url) { this.url = url; this.method = 'GET'; this.headers = {}; this.body = null; this.response = null; }
    Request.prototype._go = function () { var self = this; ctx.requests.push({ url: self.url, method: self.method, headers: self.headers, body: self.body });
      return Promise.resolve(ctx.fetch ? ctx.fetch(self) : { status: 0, error: 'offline' }).then(function (r) {
        if (!r || r.error) throw new Error(r && r.error || 'The Internet connection appears to be offline.');
        self.response = { statusCode: r.status }; return r.body; }); };
    Request.prototype.loadString = function () { return this._go(); };
    Request.prototype.loadJSON = function () { return this._go().then(JSON.parse); };
    var files = ctx.files;
    var FM = { documentsDirectory: function () { return '/docs'; }, joinPath: function (a, b) { return a + '/' + b; },
      fileExists: function (p) { return Object.prototype.hasOwnProperty.call(files, p); }, readString: function (p) { return files[p]; },
      writeString: function (p, s) { files[p] = s; }, remove: function (p) { delete files[p]; } };
    var FileManager = { local: function () { return FM; }, iCloud: function () { return FM; } };
    function Alert() { this.actions = []; } Alert.prototype.addAction = function (a) { this.actions.push(a); }; Alert.prototype.addCancelAction = function () {};
    Alert.prototype.presentSheet = Alert.prototype.presentAlert = function () { ctx.alerts.push({ title: this.title, message: this.message }); return Promise.resolve(ctx.alertPick == null ? -1 : ctx.alertPick); };
    var Script = { setWidget: function (w) { ctx.widget = w; }, complete: function () { ctx.done = true; }, name: function () { return ctx.scriptName || 'THP-Member'; } };
    var App = { close: function () { ctx.closed = true; } }, Safari = { open: function (u) { ctx.opened = u; } };
    function UITableRow() { this.cells = []; this.height = 44; this.isHeader = false; this.dismissOnSelect = true; this.onSelect = null; }
    UITableRow.prototype.addText = function (t, st) { var c = { title: t, subtitle: st }; this.cells.push(c); return c; };
    function UITable() { this.rows = []; this.showSeparators = false; ctx.tables.push(this); }
    UITable.prototype.addRow = function (r) { this.rows.push(r); }; UITable.prototype.removeAllRows = function () { this.rows = []; };
    UITable.prototype.reload = function () { this.reloads = (this.reloads || 0) + 1; };
    UITable.prototype.present = function () { var t = this; return Promise.resolve(ctx.onTable ? ctx.onTable(t) : null); };
    var fam = ctx.family, acc = /^accessory/.test(fam);
    var config = ctx.inApp ? { runsInWidget: false, runsInAccessoryWidget: false, runsInApp: true, widgetFamily: null } : { runsInWidget: !acc, runsInAccessoryWidget: acc, widgetFamily: fam };
    return { Color: Color, Font: Font, Size: Size, Data: Data, Image: Image, ListWidget: ListWidget, Request: Request, FileManager: FileManager,
      Alert: Alert, Script: Script, App: App, Safari: Safari, UITable: UITable, UITableRow: UITableRow, config: config,
      args: { widgetParameter: ctx.param || null, queryParameters: ctx.query || {} }, console: root.console };
  }

  /* ---------- renderer ---------- */
  function px(n) { return n + 'px'; }
  function el(tag, css) { var e = document.createElement(tag); if (css) e.style.cssText = css; return e; }
  function fontCss(f, accessory) {
    var w = f ? f.weight() : 400, s = f ? f.size : 13;
    var fam = accessory || (f && f.sys) ? '-apple-system,"SF Pro Text",Inter,system-ui,sans-serif' : '"Avenir Next",Urbanist,sans-serif' /* Avenir Next on iPhone; Urbanist is the closest stand-in */;
    return 'font:' + w + ' ' + s + 'px/' + 1.18 + ' ' + fam + ';';
  }
  function renderNode(n, ctx, accessory, parentDir) {
    if (n.kind === 'spacer') {
      var sp = el('div', n.n == null ? 'flex:1 1 0;min-width:0;min-height:0' : 'flex:0 0 ' + px(n.n));
      return sp;
    }
    if (n.kind === 'text') {
      var t = el('div'), col = n.textColor ? n.textColor.css() : (accessory ? '#fff' : (ctx.dark ? '#fff' : '#000'));
      t.textContent = n.text; t.className = 'sim-text';
      t.dataset.size = n.font ? n.font.size : 13; t.dataset.min = n.minimumScaleFactor || 1; t.dataset.lines = n.lineLimit || 0;
      t.style.cssText = fontCss(n.font, accessory) + 'color:' + col + ';opacity:' + n.textOpacity + ';text-align:' + n.align + ';white-space:' + (n.lineLimit === 1 ? 'nowrap' : 'normal') + ';overflow:hidden;text-overflow:ellipsis;min-width:0;flex:0 1 auto;' +
        (n.lineLimit > 1 ? 'display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:' + n.lineLimit + ';' : '') + (parentDir === 'v' ? 'max-width:100%;' : '');
      return t;
    }
    if (n.kind === 'image') {
      var sz = n.imageSize || { width: 24, height: 24 }, im = el('div', 'flex:0 0 auto;width:' + px(sz.width) + ';height:' + px(sz.height) + ';');
      var tint = n.tintColor ? n.tintColor.css() : null;
      if (tint) im.style.cssText += 'background:' + tint + ';-webkit-mask:url(' + n.img.src + ') center/contain no-repeat;mask:url(' + n.img.src + ') center/contain no-repeat;';
      else im.style.cssText += 'background:url(' + n.img.src + ') center/contain no-repeat;';
      return im;
    }
    var box = el('div'), v = n.dir === 'v';
    var css = 'display:flex;flex-direction:' + (v ? 'column' : 'row') + ';box-sizing:border-box;min-width:0;min-height:0;position:relative;';
    css += 'align-items:' + (v ? (n.align === 'center' ? 'center' : 'flex-start') : ({ top: 'flex-start', center: 'center', bottom: 'flex-end' })[n.align]) + ';';
    /* a stack holding a flexible spacer grows to fill its parent along that axis (like Scriptable) */
    var flexMain = n.children.some(function (c) { return c.kind === 'spacer' && c.n == null; });
    if (flexMain && n.kind === 'stack' && !n.size) css += v ? (parentDir === 'v' ? 'flex:1 1 auto;' : 'align-self:stretch;') : (parentDir === 'v' ? 'align-self:stretch;' : 'flex:1 1 auto;');
    if (n.kind === 'widget') css += 'align-items:stretch;';
    if (n.spacing) css += 'gap:' + px(n.spacing) + ';';
    if (n.pad) css += 'padding:' + n.pad.map(px).join(' ').replace(/(\S+) (\S+) (\S+) (\S+)/, '$1 $4 $3 $2') + ';';
    if (n.backgroundColor) css += 'background:' + n.backgroundColor.css() + ';';
    if (n.borderWidth) css += 'border:' + px(n.borderWidth) + ' solid ' + (n.borderColor ? n.borderColor.css() : '#000') + ';';
    if (n.url) box.dataset.url = n.url;
    if (n.cornerRadius) css += 'border-radius:' + px(n.cornerRadius) + ';overflow:hidden;';
    if (n.size) { css += 'justify-content:center;' + (v ? '' : 'align-items:center;'); css += (n.size.width ? 'width:' + px(n.size.width) + ';flex:0 0 auto;' : '') + (n.size.height ? 'height:' + px(n.size.height) + ';' : ''); }
    else if (!flexMain) css += 'flex:0 1 auto;';
    if (parentDir === 'v' && !(n.size && n.size.width)) css += 'max-width:100%;'; /* like Scriptable: a stack never grows past its parent */
    box.style.cssText = css;
    if (n.kind === 'widget' && !n.pad) box.style.padding = '16px';
    n.children.forEach(function (c) { var e = renderNode(c, ctx, accessory, n.dir); if (n.kind === 'widget' && c.kind !== 'spacer' && !(c.size && c.size.width)) e.style.alignSelf = 'stretch'; box.appendChild(e); });
    return box;
  }
  function fit(root) { /* minimumScaleFactor: shrink text until it fits its box */
    [].forEach.call(root.querySelectorAll('.sim-text'), function (t) {
      var base = +t.dataset.size, min = +t.dataset.min, s = base;
      var over = function () { return t.scrollWidth > t.clientWidth + 0.5 || t.scrollHeight > t.clientHeight + 0.5; };
      while (min < 1 && over() && s > base * min) { s = Math.max(base * min, s - 0.5); t.style.fontSize = s + 'px'; }
    });
    return root;
  }
  function render(widget, ctx) {
    var fam = ctx.family, sz = SIZES[fam] || SIZES.medium, acc = /^accessory/.test(fam);
    var frame = el('div', 'width:' + px(sz[0]) + ';height:' + px(sz[1]) + ';overflow:hidden;display:flex;flex:0 0 auto;box-sizing:border-box;' +
      (acc ? (fam === 'accessoryCircular' ? 'border-radius:50%;background:rgba(255,255,255,.16);' : fam === 'accessoryRectangular' ? 'border-radius:12px;background:rgba(255,255,255,.12);' : 'background:transparent;') : 'border-radius:22px;box-shadow:0 1px 0 rgba(255,255,255,.06) inset, 0 8px 24px rgba(0,0,0,.18);'));
    frame.className = 'sim-frame sim-' + fam;
    var w = renderNode(widget, ctx, acc, 'v'); w.style.flex = '1 1 auto'; w.style.width = '100%';
    if (acc) { w.style.padding = fam === 'accessoryInline' ? '0 4px' : '6px 8px'; w.style.justifyContent = 'center'; if (fam === 'accessoryCircular') { w.style.alignItems = 'center'; w.style.padding = '4px'; } }
    if (!widget.backgroundColor && !acc) w.style.background = ctx.dark ? '#1C1C1C' : '#fff';
    frame.appendChild(w); return frame;
  }
  function run(src, opts) {
    var ctx = { family: opts.family || 'medium', param: opts.param, dark: !!opts.dark, fetch: opts.fetch, files: opts.files || {}, requests: [], alertPick: opts.alertPick,
      inApp: !!opts.inApp, query: opts.query, onTable: opts.onTable, scriptName: opts.scriptName, tables: [], alerts: [] };
    var api = make(ctx), names = Object.keys(api);
    var AsyncFn = Object.getPrototypeOf(async function () {}).constructor;
    var fn = new AsyncFn(names.join(','), src);
    return fn.apply(null, names.map(function (k) { return api[k]; })).then(function () {
      var w = ctx.widget || ctx.presented; if (!w && !ctx.inApp) throw new Error('script did not produce a widget');
      return { widget: w, requests: ctx.requests, files: ctx.files, ctx: ctx, mount: function (host) { var f = render(w, ctx); host.appendChild(f); fit(f); return f; } };
    });
  }
  root.THPSim = { run: run, render: render, fit: fit, SIZES: SIZES };
})(typeof window !== 'undefined' ? window : globalThis);
