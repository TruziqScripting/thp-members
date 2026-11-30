/* boot-fallback + harde herlaadknop (los bestand i.v.m. CSP) */
function thpHardReload(){var d=function(){location.reload()};try{Promise.all([navigator.serviceWorker?navigator.serviceWorker.getRegistrations().then(function(r){return Promise.all(r.map(function(x){return x.unregister()}))}):0,window.caches?caches.keys().then(function(k){return Promise.all(k.map(function(x){return caches.delete(x)}))}):0]).then(d,d)}catch(e){d()}}
window.addEventListener('error',function(e){var a=document.getElementById('app');if(a&&a.querySelector('.boot')){a.innerHTML='<div class="boot"><b>App kon niet starten</b><button type="button" class="btn" data-hard-reload>↻ Vernieuwen</button></div>'}});

document.addEventListener('click',function(e){var b=e.target&&e.target.closest&&e.target.closest('[data-hard-reload]');if(b)thpHardReload()});
