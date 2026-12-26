/*
  Collection « Mes mots » : mots débloqués, exactitude, maîtrise, choix des cartes rapides.
  Fonctions pures (testées dans tests/run.js). Rien ici ne touche au calendrier de révision (srs.js).

  Suivi d'un mot : { n, k, w, f, h: [{ d, ok, m }] }
    n : réponses ; k : justes ; w : déjà réussi par écrit ; f : jour de la première réponse ;
    h : les dernières réponses. m : 'e' écrit, 'h' écrit avec un indice, 'o' à voix haute, 'c' carte rapide,
        'a' test à froid d'avant la collection (écrit ou à voix haute : on ne le sait pas).
*/
(function (root) {
  'use strict';
  var Compare = typeof require === 'function' ? require('./compare.js') : root.Compare;

  var KEEP = 20, RECENT = 10, MIN = 3, RATE = 0.8;

  /*
    Tous les mots du cours, dans l'ordre des leçons :
    { id, el, article, fr, ask, say (question et réponse de la carte rapide), note, base, quick, lesson (débloqué), learn (appris, ou null si seulement lu), forms }
  */
  function build(G) {
    var list = [], byId = {}, single = {}, phrases = [];
    function put(w) { byId[w.id] = w; list.push(w); }
    function form(w, f) {
      f = Compare.basic(f);
      if (w.forms.indexOf(f) === -1) w.forms.push(f);
      if (f.indexOf(' ') === -1) single[f] = w.id;
      else phrases.push({ t: f.split(' '), id: w.id });
    }
    G.course.forEach(function (lid) {
      (G.lessons[lid].words || []).forEach(function (x) {
        var w = { id: x.id, el: x.el, article: x.article, fr: x.fr, ask: x.prompt || x.fr, say: x.el, note: x.note || null,
                  base: false, quick: true, lesson: lid, learn: x.keep ? lid : null, forms: [] };
        put(w); form(w, x.el);
        (x.alts || []).forEach(function (a) { form(w, a); });   // μπίρα compte pour μπύρα
      });
      ((G.words || {})[lid] || []).forEach(function (x) {
        var w = byId[x.id];
        if (!w) {
          w = { id: x.id, el: x.el, article: x.article, fr: x.fr, ask: x.ask || x.fr, say: x.seen || x.el, note: x.note || null,
                base: !!x.base, quick: x.quick !== false, lesson: lid, learn: lid, forms: [] };
          put(w); form(w, x.el);
        }
        if (!w.learn) w.learn = lid;
        (x.forms || []).forEach(function (f) { form(w, f); });
      });
    });
    phrases.sort(function (a, b) { return b.t.length - a.t.length; });
    return { list: list, byId: byId, single: single, phrases: phrases };
  }

  // Mots reconnus dans une réponse. tokens : [{ k, ok }] → [{ id, ok, from, to }] (id null si inconnu).
  function spot(index, tokens) {
    var out = [], i = 0;
    while (i < tokens.length) {
      var hit = index.phrases.filter(function (p) {
        return p.t.every(function (t, j) { return tokens[i + j] && tokens[i + j].k === t; });
      })[0];
      var len = hit ? hit.t.length : 1;
      out.push({ id: hit ? hit.id : index.single[tokens[i].k] || null, from: i, to: i + len,
                 ok: tokens.slice(i, i + len).every(function (t) { return t.ok; }) });
      i += len;
    }
    return out;
  }

  // Résultat par mot : { id: juste ? }. Un mot présent deux fois doit être juste les deux fois.
  function credit(index, tokens) {
    var out = {};
    spot(index, tokens).forEach(function (x) { if (x.id) out[x.id] = out[x.id] !== false && x.ok; });
    return out;
  }

  /*
    Texte à lire, découpé en morceaux à toucher : [{ before, word, after, id, name }].
    Mis bout à bout avec une espace, ils redonnent le texte. id : mot de la collection ou null ; name : prénom.
  */
  function readText(index, text, near, names) {
    var raw = text.split(' ');
    var isName = {};
    names.forEach(function (n) { isName[Compare.basic(n)] = true; });
    return spot(index, raw.map(function (t) { return { k: Compare.basic(t), ok: true }; })).map(function (s) {
      var m = /^([^\p{L}]*)(.*?)([^\p{L}]*)$/u.exec(raw.slice(s.from, s.to).join(' '));
      var k = Compare.basic(m[2]);
      return { before: m[1], word: m[2], after: m[3], id: s.id || near[k] || null, name: !!isName[k] };
    });
  }

  function record(rec, ok, day, how) {
    rec = rec || { n: 0, k: 0, w: false, f: day, h: [] };
    return { n: rec.n + 1, k: rec.k + (ok ? 1 : 0), w: rec.w || !!(ok && how === 'e'), f: rec.f,
             h: rec.h.concat([{ d: day, ok: !!ok, m: how }]).slice(-KEEP) };
  }

  function recentRate(rec) {
    var h = rec.h.slice(-RECENT);
    return h.filter(function (x) { return x.ok; }).length / h.length;
  }

  /*
    Maîtrisé : au moins 3 réponses, sur 2 jours différents, 80 % de justes sur les 10 dernières,
    et au moins une réussite par écrit.
  */
  function mastered(rec) {
    if (!rec || rec.n < MIN || !rec.w) return false;
    var last = rec.h[rec.h.length - 1].d;
    return last !== rec.f && recentRate(rec) >= RATE;
  }

  function percent(rec) { return rec && rec.n ? Math.round(100 * rec.k / rec.n) : null; }

  function unlocked(w, lessonsDone) { return !!lessonsDone[w.lesson]; }
  function learned(w, lessonsDone) { return !!(w.learn && lessonsDone[w.learn]); }

  // 'locked' (pas débloqué), 'read' (seulement lu), 'mastered', 'learning'
  function status(w, rec, lessonsDone) {
    if (!unlocked(w, lessonsDone)) return 'locked';
    if (mastered(rec)) return 'mastered';
    return learned(w, lessonsDone) ? 'learning' : 'read';
  }

  // Cartes rapides : seulement des mots appris, les moins maîtrisés d'abord, dans le désordre.
  function pickCards(index, recs, lessonsDone, max, random) {
    function weight(w) {
      var r = recs[w.id];
      return !r ? 0 : (mastered(r) ? 10 : 0) + recentRate(r);
    }
    function shuffled(l) {
      return l.map(function (x) { return { x: x, r: random() }; })
        .sort(function (a, b) { return a.r - b.r; }).map(function (y) { return y.x; });
    }
    var pool = shuffled(index.list.filter(function (w) { return w.quick && learned(w, lessonsDone); }));
    pool.sort(function (a, b) { return weight(a) - weight(b); });
    return shuffled(pool.slice(0, max)).map(function (w) { return w.id; });
  }

  // Première ouverture : reprendre les tests à froid déjà faits sur les mots de l'alphabet.
  function fromHistory(index, items) {
    var out = {};
    Object.keys(items).forEach(function (id) {
      if (!index.byId[id]) return;
      items[id].history.forEach(function (x) { out[id] = record(out[id], x.ok, x.d, 'a'); });
    });
    return out;
  }

  var api = { build: build, spot: spot, credit: credit, readText: readText, record: record, mastered: mastered, percent: percent,
              unlocked: unlocked, learned: learned, status: status, pickCards: pickCards, fromHistory: fromHistory };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Words = api;
})(this);
