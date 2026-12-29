/* FICHIER GÉNÉRÉ par outils/app-us.cjs à partir de app/sw.js : ne pas modifier ici. */
/* renokito — suivi de chantier hors connexion.
   La liste des fichiers est lue dans la page elle-même (scripts, styles, police, icônes) : rien à tenir à jour ici.
   Aucune donnée du chantier ne passe par ce fichier : elles restent dans IndexedDB. */
'use strict';
var CACHE = 'rk-us-app-1', PAGE = new URL('./', self.location).href;

function fichiers(html) {
  var l = [], r = /<(?:script|link)\b[^>]*?\b(?:src|href)="([^"]+)"[^>]*>/g, m;
  while ((m = r.exec(html))) {
    if (/^data:/.test(m[1]) || /rel="(?:canonical|alternate)"/.test(m[0])) continue;
    var u = new URL(m[1], PAGE);
    if (u.origin === self.location.origin && l.indexOf(u.href) < 0) l.push(u.href);
  }
  return l;
}
/* Garde la page seulement quand tous ses fichiers sont là : jamais de version à moitié mise à jour. */
function range(rep) {
  return Promise.all([rep.clone().text(), caches.open(CACHE)]).then(function (x) {
    var liste = fichiers(x[0]), cache = x[1];
    if (!/id="vue"/.test(x[0])) return;
    return Promise.all(liste.map(function (u) {
      return cache.match(u).then(function (deja) { return deja || cache.add(u); });
    })).then(function () { return cache.put(PAGE, rep); }).then(function () { return cache.keys(); }).then(function (cles) {
      return Promise.all(cles.map(function (k) {
        var vieux = k.url !== PAGE && liste.indexOf(k.url) < 0 && !/\.woff2$/.test(k.url);
        return vieux ? cache.delete(k) : null;
      }));
    });
  });
}
self.addEventListener('install', function (e) {
  e.waitUntil(fetch(PAGE, { cache: 'reload' }).then(function (r) { if (!r.ok) throw new Error('page'); return range(r); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (l) { return Promise.all(l.map(function (n) { return /^rk-us-app-/.test(n) && n !== CACHE ? caches.delete(n) : null; })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var q = e.request, u = new URL(q.url);
  if (q.method !== 'GET' || u.origin !== self.location.origin) return;
  if (q.mode === 'navigate') {
    if (u.origin + u.pathname !== PAGE) return;
    /* La page vient du réseau ; sans réponse en 4 secondes, on prend la copie de l'appareil. */
    var reseau = fetch(q).then(function (r) { if (r.ok) e.waitUntil(range(r.clone()).catch(function () {})); return r; });
    e.respondWith(caches.match(PAGE).then(function (copie) {
      if (!copie) return reseau;
      return Promise.race([
        reseau.then(function (r) { return r.ok ? r : copie; }, function () { return copie; }),
        new Promise(function (ok) { setTimeout(function () { ok(copie); }, 4000); })
      ]);
    }));
    return;
  }
  e.respondWith(caches.match(q).then(function (copie) {
    return copie || fetch(q).then(function (r) {
      if (r.ok && /\.woff2$/.test(u.pathname)) { var k = r.clone(); e.waitUntil(caches.open(CACHE).then(function (c) { return c.put(q, k); })); }
      return r;
    });
  }));
});
