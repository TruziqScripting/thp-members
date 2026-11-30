/* thema vóór de eerste paint (los bestand i.v.m. CSP script-src 'self'); staat bovenaan <head>, vóór de CSS.
   - data-theme=dark | (licht)  · html.standalone in de beginscherm-app; statusbalk-zone volgt het thema (zoals de CC)
   - theme-color per thema (#000000 donker / #FFFFFF licht), ook bij wisselen via thpmTheme(dark) */
(function () {
  var d = document.documentElement;
  function setTheme(dark) {
    if (dark) d.dataset.theme = 'dark'; else delete d.dataset.theme;
    var c = dark ? '#000000' : '#FFFFFF', ms = document.querySelectorAll('meta[name="theme-color"]');
    for (var i = 0; i < ms.length; i++) ms[i].setAttribute('content', c);
    d.style.backgroundColor = c; if (document.body) document.body.style.backgroundColor = c;   // safe area achter de statusbalk = pagina
  }
  try { setTheme(localStorage.getItem('thpm-theme') === 'dark'); } catch (e) { setTheme(false); }
  try { if (window.navigator.standalone === true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches)) d.classList.add('standalone'); } catch (e) {}
  window.thpmTheme = setTheme;
})();
