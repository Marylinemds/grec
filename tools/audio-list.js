/*
  Liste de tous les textes grecs que l'application fait entendre, lue dans les leçons.
  Utilisée par tools/make-audio.py (pour générer) et tests/run.js (pour vérifier que rien ne manque).
*/
'use strict';
var fs = require('fs'), path = require('path'), vm = require('vm');
var C = require('../js/compare.js'), W = require('../js/words.js');
var root = path.join(__dirname, '..');

function load() {
  var box = { window: {} };
  vm.createContext(box);
  vm.runInContext(fs.readFileSync(path.join(root, 'content/index.js'), 'utf8'), box);
  box.GREC = box.window.GREC;
  box.GREC.files.forEach(function (f) { vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), box); });
  return box.GREC;
}

function texts(G) {
  var out = [];
  function put(t) { if (t && out.indexOf(t) === -1) out.push(t); }
  Object.keys(G.lessons).forEach(function (id) {
    var l = G.lessons[id];
    (l.letters || []).forEach(function (x) { put(x.example); });
    (l.words || []).forEach(function (w) { put(w.el); });
    (l.lines || []).concat(l.transforms || []).forEach(function (x) { put(C.reference(x)); });
  });
  Object.keys(G.words || {}).forEach(function (id) { G.words[id].forEach(function (w) { put(w.el); put(w.seen); }); });
  if (G.finalTest) G.finalTest.reading.concat(G.finalTest.dictation).forEach(function (w) { put(w.el); });
  // Chaque mot qu'on peut toucher dans une réplique, sous sa forme exacte (« είμαι », et pas seulement « είναι »).
  var X = W.build(G), have = {};
  out.forEach(function (t) { have[C.basic(t)] = true; });
  Object.keys(G.lessons).forEach(function (id) {
    (G.lessons[id].lines || []).forEach(function (x) {
      W.readText(X, C.reference(x), {}, G.names).forEach(function (u) {
        if (have[C.basic(u.word)]) return;
        have[C.basic(u.word)] = true;
        put(W.sayForm(u.word, u.name));
      });
    });
  });
  return out;
}

module.exports = { load: load, texts: texts };
if (require.main === module) process.stdout.write(JSON.stringify(texts(load())));
