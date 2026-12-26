/*
  Fonctionnement hors ligne. À la première visite, toute l'application est gardée sur l'appareil.
  La liste vient de content/index.js et content/audio.js : une nouvelle leçon est prise en compte toute seule.
  - audio et polices : l'appareil d'abord (un fichier modifié change de nom) ;
  - le reste : le réseau d'abord, pour avoir les mises à jour, sinon la copie de l'appareil.
  La progression n'est pas ici : elle reste dans le stockage du navigateur (js/storage.js).
*/
'use strict';
self.window = self;
importScripts('content/index.js', 'content/audio.js');

var CACHE = 'grec-hors-ligne';
var CORE = ['./', 'css/style.css', 'fonts/gfsdidot-greek.woff2', 'fonts/gfsdidot-latin.woff2',
  'js/srs.js', 'js/compare.js', 'js/rounds.js', 'js/words.js', 'js/hints.js', 'js/keyboard.js', 'js/storage.js', 'js/speech.js', 'js/app.js',
  'content/index.js', 'content/audio.js'].concat(GREC.files);
var AUDIO = [];
Object.keys(GREC.audio).forEach(function (t) {
  AUDIO.push('audio/' + GREC.audio[t] + '-n.mp3', 'audio/' + GREC.audio[t] + '-l.mp3');
});

function abs(u) { return new URL(u, self.registration.scope).href; }

// L'audio par paquets : si le réseau coupe, ce qui est déjà gardé reste, et la visite suivante reprend à la suite.
// Un paquet raté, ou bloqué plus de 45 s, est redemandé trois fois, après 2, 4 puis 6 secondes.
// « no-store » : sinon un son touché pendant son téléchargement ici attendrait la fin de celui-ci.
function inBatches(c, urls, tries) {
  if (!urls.length) return Promise.resolve();
  tries = tries || 0;
  var stop = new AbortController(), timer = setTimeout(function () { stop.abort(); }, 45000);
  return c.addAll(urls.slice(0, 20).map(function (u) {
    return new Request(u, { cache: 'no-store', signal: stop.signal });
  })).then(function () { clearTimeout(timer); return inBatches(c, urls.slice(20)); }, function (e) {
    clearTimeout(timer);
    if (tries === 3) throw e;
    return new Promise(function (ok) { setTimeout(ok, 2000 * (tries + 1)); }).then(function () { return inBatches(c, urls, tries + 1); });
  });
}

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(CORE.map(function (u) { return new Request(abs(u), { cache: 'reload' }); }))
      .then(function () { return c.keys(); })
      .then(function (have) {
        var urls = have.map(function (r) { return r.url; });
        return inBatches(c, AUDIO.map(abs).filter(function (u) { return urls.indexOf(u) === -1; }));
      });
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  var keep = CORE.concat(AUDIO).map(abs);
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.keys().then(function (reqs) {
      return Promise.all(reqs.filter(function (r) { return keep.indexOf(r.url) === -1; }).map(function (r) { return c.delete(r); }));
    });
  }).then(function () { return self.clients.claim(); }));
});

// L'iPhone demande l'audio par morceaux (Range) : il faut lui répondre par morceaux.
function partial(req, res) {
  var m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range') || '');
  if (!m || res.status !== 200) return res;
  return res.arrayBuffer().then(function (buf) {
    var size = buf.byteLength;
    var start = m[1] ? +m[1] : Math.max(0, size - +m[2]);
    var end = m[1] && m[2] ? Math.min(+m[2], size - 1) : size - 1;
    if (start > end) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + size } });
    return new Response(buf.slice(start, end + 1), { status: 206, headers: {
      'Content-Type': 'audio/mpeg', 'Accept-Ranges': 'bytes', 'Content-Length': String(end - start + 1),
      'Content-Range': 'bytes ' + start + '-' + end + '/' + size } });
  });
}

function network(req, key, c) {
  return fetch(req, { cache: 'no-cache' }).then(function (res) {
    if (res.ok) c.put(key, res.clone());
    return res;
  });
}

self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url), scope = self.registration.scope;
  if (req.method !== 'GET' || url.href.indexOf(scope) !== 0) return;
  var key = req.mode === 'navigate' ? scope : url.origin + url.pathname;
  var path = key.slice(scope.length);
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(key).then(function (saved) {
      if (/^audio\//.test(path)) return saved ? partial(req, saved) : fetch(req);
      if (saved && /^fonts\//.test(path)) return saved;
      if (!saved) return fetch(req);
      // Réseau lent ou absent : la copie de l'appareil au bout de 3 s.
      var fresh = network(req.mode === 'navigate' ? key : req, key, c);
      var late = new Promise(function (ok) { setTimeout(function () { ok(saved); }, 3000); });
      return Promise.race([fresh.then(function (res) { return res.ok ? res : saved; }), late]).catch(function () { return saved; });
    });
  }));
});
