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

  var KEEP = 20, RECENT = 10, STREAK = 3, FRESH = 3;
  // Façon de répondre → moitié de la carte : d (dire) ou e (écrire).
  var SIDE = { o: 'd', i: 'd', c: 'd', e: 'e', h: 'e' };

  /*
    Tous les mots du cours, dans l'ordre des leçons :
    { id, el, article, fr, ask, say (question et réponse de la carte rapide), note, also (autres réponses justes), base, quick,
      lesson (débloqué), learn (appris, ou null : à découvrir à l'entraînement), forms }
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
        var w = { id: x.id, el: x.el, article: x.article, fr: x.fr, ask: x.prompt || x.fr, say: x.el, also: x.alts || [], note: x.note || null,
                  base: false, quick: true, lesson: lid, learn: x.keep ? lid : null, forms: [] };
        put(w); form(w, x.el);
        (x.alts || []).forEach(function (a) { form(w, a); });   // μπίρα compte pour μπύρα
      });
      var keep = G.lessons[lid].keep || [];   // dialogue : les 5 mots à apprendre
      ((G.words || {})[lid] || []).forEach(function (x) {
        var w = byId[x.id], learn = keep.indexOf(x.id) !== -1 ? lid : null;
        if (!w) {
          w = { id: x.id, el: x.el, article: x.article, fr: x.fr, ask: x.ask || x.fr, say: x.seen || x.el, also: x.also || [], note: x.note || null,
                base: !!x.base, quick: x.quick !== false, lesson: lid, learn: learn, forms: [] };
          put(w); form(w, x.el);
        }
        if (!w.learn) w.learn = learn;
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

  /*
    Phrases à trou. Une phrase est découpée en morceaux { before, word, after, id } (readText) ;
    un trou est le numéro d'un morceau.
  */
  function pieces(index, text, names) { return readText(index, text, {}, names); }

  /*
    Trous possibles d'une réplique, dans l'ordre où ils sont ajoutés. Seulement des mots appris dans cette leçon ou avant,
    sous la forme apprise (« είναι », pas « είσαι ») ; « gap » permet une autre forme, choisie à la main.
    D'abord « gap », puis les mots de la leçon, puis les mots peu demandés jusque-là (used : id → nombre).
  */
  function gapWords(index, units, lesson, course, gap, used) {
    var here = course.indexOf(lesson);
    function rank(i) {
      var u = units[i], w = index.byId[u.id];
      return (u.id === gap ? 0 : 100) + (w.learn === lesson ? 0 : 20) + Math.min((used && used[u.id]) || 0, 9) + i / 100;
    }
    var seen = {};
    return units.map(function (u, i) { return i; }).filter(function (i) {
      var w = units[i].id && index.byId[units[i].id];
      if (!w || !w.quick || !w.learn || course.indexOf(w.learn) > here || seen[w.id]) return false;
      if (w.id !== gap && Compare.basic(units[i].word) !== Compare.basic(w.say)) return false;
      return (seen[w.id] = true);
    }).sort(function (a, b) { return rank(a) - rank(b); });
  }

  // Phrase transformée : le trou est le mot changé, ou null si ce mot n'est pas de ceux qu'on apprend seuls (prénom, autre forme).
  function swapGap(index, units, word) {
    for (var i = 0; i < units.length; i++) {
      var u = units[i], w = u.id && index.byId[u.id];
      if ((' ' + Compare.basic(u.word) + ' ').indexOf(' ' + Compare.basic(word) + ' ') === -1) continue;
      return w && w.quick && Compare.basic(u.word) === Compare.basic(w.say) ? i : null;
    }
    return null;
  }

  // La phrase complète, avec les réponses à la place des trous.
  function fillGaps(units, gaps, answers) {
    return units.map(function (u, i) {
      var n = gaps.indexOf(i);
      return u.before + (n === -1 ? u.word : answers[n]) + u.after;
    }).join(' ');
  }

  /*
    Vérifie les mots manquants, écrits à la suite. La phrase remplie est comparée aux réponses acceptées de la réplique :
    ses variantes et ses explications d'erreurs servent aussi ici. La phrase entière écrite en toutes lettres est acceptée.
    Renvoie { r: résultat de Compare.check, answer: phrase remplie, words: [{ id, ok }] }
  */
  function checkGaps(units, gaps, answer, spec) {
    var left = answer.trim().split(/\s+/).filter(Boolean);
    var answers = gaps.map(function (g, n) {
      var size = units[g].word.split(' ').length;
      return (n === gaps.length - 1 ? left.splice(0) : left.splice(0, size)).join(' ');
    });
    var filled = fillGaps(units, gaps, answers), r = Compare.check(filled, spec);
    if (!r.ok) {
      var whole = Compare.check(answer, spec);
      if (whole.ok) { r = whole; filled = answer; }
    }
    function plain(s) { return Compare.stripAccents(Compare.basic(s)).replace(/ς/g, 'σ'); }
    return { r: r, answer: filled, words: gaps.map(function (g, n) {
      return { id: units[g].id, ok: r.ok || plain(answers[n]) === plain(units[g].word) };
    }) };
  }

  function add(rec, ok, day, how) {
    rec = rec || { n: 0, k: 0, h: [] };
    return { n: rec.n + 1, k: rec.k + (ok ? 1 : 0), h: rec.h.concat([{ d: day, ok: !!ok, m: how }]).slice(-KEEP) };
  }

  // Suivi d'un mot : { d: dire, e: écrire }. Une réponse ne compte que pour sa moitié.
  function record(word, ok, day, how) {
    var out = { d: (word && word.d) || null, e: (word && word.e) || null };
    out[SIDE[how]] = add(out[SIDE[how]], ok, day, how);
    return out;
  }

  function half(word, side) { return (word && word[side]) || null; }

  function recentRate(rec) {
    var h = rec.h.slice(-RECENT);
    return h.filter(function (x) { return x.ok; }).length / h.length;
  }

  /*
    Une moitié est maîtrisée quand les 3 dernières réponses sont justes, sans indice, sur 2 jours différents au moins.
    Plus précisément : la série de réponses justes en cours. Les anciens tests à froid (« a ») ne comptent pas :
    on ne sait pas s'ils étaient dits ou écrits.
    left : réponses justes qui manquent ; otherDay : il en faut une un autre jour.
  */
  function missing(rec) {
    var h = rec ? rec.h : [], n = 0, days = {};
    for (var i = h.length - 1; i >= 0 && h[i].ok && 'hia'.indexOf(h[i].m) === -1; i--) { n++; days[h[i].d] = true; }
    var otherDay = Object.keys(days).length < 2 && n >= STREAK - 1;
    return { left: Math.max(STREAK - n, otherDay ? 1 : 0), otherDay: otherDay };
  }

  function sideMastered(rec) { return missing(rec).left === 0; }
  function mastered(word) { return sideMastered(half(word, 'd')) && sideMastered(half(word, 'e')); }

  function percent(rec) { return rec && rec.n ? Math.round(100 * rec.k / rec.n) : null; }

  function unlocked(w, lessonsDone) { return !!lessonsDone[w.lesson]; }
  // Appris dans une leçon, ou découvert à l'entraînement (found : id → date). Sinon, il n'est jamais demandé.
  function learned(w, lessonsDone, found) {
    return !!(w.learn && lessonsDone[w.learn]) || !!(found && found[w.id] && unlocked(w, lessonsDone));
  }

  // 'locked' (pas débloqué), 'read' (seulement lu), 'mastered', 'learning'
  function status(w, rec, lessonsDone, found) {
    if (!unlocked(w, lessonsDone)) return 'locked';
    if (mastered(rec)) return 'mastered';
    return learned(w, lessonsDone, found) ? 'learning' : 'read';
  }

  // Mots de l'entraînement : débloqués, sauf les petits mots impossibles à deviner seuls.
  function trainable(w, lessonsDone) { return w.quick && unlocked(w, lessonsDone); }

  // Où en est la collection : { total, both, d, e (maîtrisés), leftD, leftE (à maîtriser à l'entraînement) }
  function counts(index, recs, lessonsDone) {
    var c = { total: 0, both: 0, d: 0, e: 0, leftD: 0, leftE: 0 };
    index.list.forEach(function (w) {
      if (!unlocked(w, lessonsDone)) return;
      var d = sideMastered(half(recs[w.id], 'd')), e = sideMastered(half(recs[w.id], 'e'));
      c.total++;
      if (d) c.d++;
      if (e) c.e++;
      if (d && e) c.both++;
      if (!d && trainable(w, lessonsDone)) c.leftD++;
      if (!e && trainable(w, lessonsDone)) c.leftE++;
    });
    return c;
  }

  /*
    Une série d'entraînement : { ids, fresh }. side : 'd' (dire) ou 'e' (écrire).
    Les moins maîtrisés d'abord ; un mot auquel il ne manque qu'une réponse un autre jour attend demain ;
    les mots maîtrisés en dernier. fresh : 3 mots jamais appris au plus, à découvrir avant d'être demandés,
    dans l'ordre des leçons ; ils arrivent à la fin de la série.
  */
  function pickSeries(index, recs, o, random) {
    function weight(w) {
      var r = half(recs[w.id], o.side), m = missing(r);
      if (!r) return 0;
      if (!m.left) return 10 + recentRate(r);
      return (m.otherDay && m.left === 1 && r.h[r.h.length - 1].d === o.today ? 5 : 0) + recentRate(r);
    }
    function shuffled(l) {
      return l.map(function (x) { return { x: x, r: random() }; })
        .sort(function (a, b) { return a.r - b.r; }).map(function (y) { return y.x; });
    }
    var all = index.list.filter(function (w) { return trainable(w, o.done); });
    var fresh = all.filter(function (w) { return !learned(w, o.done, o.found); }).slice(0, FRESH);
    var known = shuffled(all.filter(function (w) { return learned(w, o.done, o.found); }))
      .sort(function (a, b) { return weight(a) - weight(b); }).slice(0, o.max - fresh.length);
    function id(w) { return w.id; }
    return { ids: shuffled(known).concat(fresh).map(id), fresh: fresh.map(id) };
  }

  // Première ouverture : reprendre les tests à froid déjà faits sur les mots de l'alphabet.
  function fromHistory(index, items) {
    var out = {};
    Object.keys(items).forEach(function (id) {
      if (!index.byId[id]) return;
      items[id].history.forEach(function (x) {
        out[id] = out[id] || { d: null, e: null };
        ['d', 'e'].forEach(function (s) { out[id][s] = add(out[id][s], x.ok, x.d, 'a'); });
      });
    });
    return out;
  }

  /*
    Ancien suivi (un seul par mot) : chaque réponse va dans sa moitié. Les anciens tests à froid, dits ou écrits,
    vont dans les deux. Ce qui est déjà séparé ne change pas.
  */
  function split(recs) {
    var out = {};
    Object.keys(recs).forEach(function (id) {
      var r = recs[id];
      if (!Array.isArray(r.h)) { out[id] = r; return; }
      out[id] = { d: null, e: null };
      r.h.forEach(function (x) {
        (SIDE[x.m] ? [SIDE[x.m]] : ['d', 'e']).forEach(function (s) { out[id][s] = add(out[id][s], x.ok, x.d, x.m); });
      });
    });
    return out;
  }

  /*
    Mots mal prononcés, touchés dans une phrase. Suivi : { id (mot de la collection ou null), w (forme touchée), line (réplique), d (date), ok: [dates réussies] }
    Un mot sort de la liste après deux jours réussis sans échec entre les deux.
  */
  var DAYS = 2;
  function mark(id, form, line, day) { return { id: id || null, w: form, line: line, d: day, ok: [] }; }
  // Après un essai : le nouveau suivi, ou null si le mot est acquis.
  function said(m, ok, day) {
    var days = !ok ? [] : m.ok.indexOf(day) === -1 ? m.ok.concat(day) : m.ok;
    return days.length >= DAYS ? null : { id: m.id, w: m.w, line: m.line, d: m.d, ok: days };
  }
  // Les mots à travailler maintenant, les plus anciens d'abord. Déjà réussis aujourd'hui : seulement s'il ne reste qu'eux.
  function toSay(marks, day, max) {
    var keys = Object.keys(marks).sort(function (a, b) { return marks[a].d < marks[b].d ? -1 : marks[a].d > marks[b].d ? 1 : 0; });
    var left = keys.filter(function (k) { return marks[k].ok.indexOf(day) === -1; });
    return { left: left.length, keys: (left.length ? left : keys).slice(0, max) };
  }

  // Forme enregistrée d'un mot touché : sans la majuscule de début de phrase. name : prénom ou lieu.
  function sayForm(word, name) { return name ? word : word.toLowerCase(); }

  var api = { pieces: pieces, gapWords: gapWords, swapGap: swapGap, fillGaps: fillGaps, checkGaps: checkGaps, sayForm: sayForm, mark: mark, said: said, toSay: toSay, build: build, spot: spot, credit: credit, readText: readText, record: record, half: half, missing: missing, sideMastered: sideMastered, split: split, mastered: mastered, percent: percent,
              unlocked: unlocked, learned: learned, status: status, counts: counts, pickSeries: pickSeries, fromHistory: fromHistory };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Words = api;
})(this);
