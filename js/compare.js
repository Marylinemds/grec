/*
  Vérification des réponses tapées. Fonctions pures (testées dans tests/run.js).

  Règles :
  - majuscules, ponctuation et espaces en trop sont ignorés ;
  - réponse exacte (référence ou variante listée) → juste ;
  - σ tapé à la place de ς en fin de mot → juste, petite faute ;
  - accents manquants ou mal placés → juste, petite faute ;
  - sinon → raté, avec les différences et, si elle existe, l'explication de l'erreur fréquente.
*/
(function (root) {
  'use strict';

  var PUNCT = /[.,;:!?\u037E\u0387·…«»"“”'’()\[\]\-–—\/]/g;

  function basic(s) {
    return String(s || '').normalize('NFC').toLowerCase()
      .replace(PUNCT, ' ').replace(/\s+/g, ' ').trim();
  }

  function stripAccents(s) {
    return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC');
  }

  function fixFinalSigma(s) { return s.replace(/σ(?=\s|$)/g, 'ς'); }

  // Forme utilisée pour les pièges : sans accents, ς → σ.
  function loose(s) { return stripAccents(basic(s)).replace(/ς/g, 'σ'); }

  // Toutes les réponses acceptées. La première est la référence.
  function candidates(spec) {
    var list;
    if (spec.parts) {
      list = [''];
      spec.parts.forEach(function (opts) {
        var next = [];
        list.forEach(function (pre) {
          opts.forEach(function (o) { next.push(pre ? pre + ' ' + o : o); });
        });
        list = next;
      });
    } else {
      list = [spec.el].concat(spec.alts || []);
      if (spec.article) {
        list = list.concat(list.map(function (w) { return spec.article + ' ' + w; }));
      }
    }
    return list;
  }

  function reference(spec) {
    return spec.parts ? spec.parts.map(function (p) { return p[0]; }).join(' ') : spec.el;
  }

  // Plus longue sous-suite commune : renvoie les indices gardés de a et de b.
  function lcs(a, b) {
    var n = a.length, m = b.length, i, j, t = [];
    for (i = 0; i <= n; i++) { t.push(new Array(m + 1).fill(0)); }
    for (i = n - 1; i >= 0; i--) for (j = m - 1; j >= 0; j--) {
      t[i][j] = a[i] === b[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
    }
    var ka = {}, kb = {};
    i = 0; j = 0;
    while (i < n && j < m) {
      if (a[i] === b[j]) { ka[i] = true; kb[j] = true; i++; j++; }
      else if (t[i + 1][j] >= t[i][j + 1]) i++;
      else j++;
    }
    return { a: ka, b: kb };
  }

  function distance(a, b) {
    var keep = lcs(Array.from(a), Array.from(b));
    var common = Object.keys(keep.a).length;
    return (Array.from(a).length - common) + (Array.from(b).length - common);
  }

  // Découpe un texte d'origine en mots, en gardant pour chacun sa forme comparable.
  function tokens(text) {
    return String(text).split(/\s+/).filter(Boolean)
      .map(function (t) { return { t: t, k: basic(t) }; })
      .filter(function (x) { return x.k !== ''; });
  }

  // Marque des caractères d'un mot d'origine, d'après des positions dans sa forme comparable.
  function markChars(orig, marked, cls) {
    var out = [], pos = 0;
    Array.from(orig.normalize('NFC')).forEach(function (ch) {
      var isLetter = basic(ch) !== '';
      var on = isLetter && marked[pos];
      if (isLetter) pos++;
      var last = out[out.length - 1];
      var c = on ? cls : '';
      if (last && last.cls === c) last.t += ch; else out.push({ t: ch, cls: c });
    });
    return out;
  }

  function join(segsList) {
    var out = [];
    segsList.forEach(function (segs, i) {
      if (i > 0) out.push({ t: ' ', cls: '' });
      segs.forEach(function (s) { out.push(s); });
    });
    return out;
  }

  // Accent : on surligne dans la réponse attendue les lettres dont l'accent diffère.
  function accentMarks(userBasic, cand) {
    var ut = userBasic.split(' ');
    var ct = tokens(cand);
    return join(ct.map(function (tok, i) {
      var a = Array.from(tok.k), b = Array.from(ut[i] || '');
      var marked = a.map(function (ch, k) { return ch !== b[k]; });
      return markChars(tok.t, marked, 'acc');
    }));
  }

  // Raté : mots manquants dans l'attendu, mots en trop dans la réponse.
  function wrongMarks(answer, cand) {
    var at = tokens(answer), ct = tokens(cand);
    if (at.length === 1 && ct.length === 1) {
      var a = Array.from(stripAccents(at[0].k)), c = Array.from(stripAccents(ct[0].k));
      var k1 = lcs(c, a);
      return {
        expected: markChars(ct[0].t, c.map(function (_, i) { return !k1.a[i]; }), 'miss'),
        given: markChars(at[0].t, a.map(function (_, i) { return !k1.b[i]; }), 'bad')
      };
    }
    var keep = lcs(ct.map(function (x) { return stripAccents(x.k); }),
                   at.map(function (x) { return stripAccents(x.k); }));
    return {
      expected: join(ct.map(function (x, i) { return [{ t: x.t, cls: keep.a[i] ? '' : 'miss' }]; })),
      given: join(at.map(function (x, i) { return [{ t: x.t, cls: keep.b[i] ? '' : 'bad' }]; }))
    };
  }

  function traps(answer, spec) {
    var l = ' ' + loose(answer) + ' ';
    return (spec.traps || []).filter(function (tr) {
      if (tr.contains) return l.indexOf(tr.contains) !== -1;
      if (tr.notContains) return l.indexOf(' ' + tr.notContains + ' ') === -1;
      return false;
    }).map(function (tr) { return tr.message; });
  }

  // Mot par mot, sur la réponse acceptée la plus proche : [{ k, ok }] (accents et σ final tolérés).
  function wordResults(answer, cand) {
    function plain(t) { return stripAccents(fixFinalSigma(t.k)); }
    var ct = tokens(cand), keep = lcs(ct.map(plain), tokens(answer).map(plain));
    return ct.map(function (x, i) { return { k: x.k, ok: !!keep.a[i] }; });
  }

  /*
    Résultat :
      ok        : true si accepté
      level     : 'exact' | 'small' | 'wrong'
      variant   : accepté via une variante (et non la référence)
      accent, sigma : petites fautes relevées
      reference : la réponse de référence
      matched   : la réponse acceptée la plus proche
      expected  : segments [{t, cls}] à afficher pour la réponse attendue
      given     : segments pour la réponse donnée (si raté)
      messages  : explications des erreurs fréquentes
  */
  function check(answer, spec) {
    var ref = reference(spec);
    var cands = candidates(spec);
    var u = basic(answer);
    var res = { ok: false, level: 'wrong', variant: false, accent: false, sigma: false,
                reference: ref, matched: ref, expected: [{ t: ref, cls: '' }], given: [], messages: [] };
    if (!u) { res.given = []; return res; }

    var uSig = fixFinalSigma(u), i, cb;
    for (i = 0; i < cands.length; i++) {
      cb = basic(cands[i]);
      if (u === cb || uSig === cb) {
        res.ok = true; res.matched = cands[i];
        res.variant = cands[i] !== ref && cands[i] !== (spec.article ? spec.article + ' ' + ref : null);
        res.sigma = u !== cb;
        res.level = res.sigma ? 'small' : 'exact';
        res.expected = [{ t: cands[i], cls: '' }];
        return res;
      }
    }
    for (i = 0; i < cands.length; i++) {
      cb = basic(cands[i]);
      if (stripAccents(uSig) === stripAccents(fixFinalSigma(cb))) {   // cb peut contenir « σ’ » (σ’ ένα)
        res.ok = true; res.level = 'small'; res.accent = true; res.matched = cands[i];
        res.variant = cands[i] !== ref && cands[i] !== (spec.article ? spec.article + ' ' + ref : null);
        res.sigma = stripAccents(u) !== stripAccents(cb);
        res.expected = accentMarks(uSig, cands[i]);
        return res;
      }
    }

    // Raté : comparer avec la réponse acceptée la plus proche.
    var best = ref, bestD = Infinity, su = stripAccents(u);
    cands.forEach(function (c) {
      var d = distance(su, stripAccents(basic(c)));
      if (d < bestD) { bestD = d; best = c; }
    });
    res.matched = best;
    var m = wrongMarks(answer, best);
    res.expected = m.expected;
    res.given = m.given;
    res.messages = traps(answer, spec);
    return res;
  }

  var api = { basic: basic, stripAccents: stripAccents, loose: loose,
              candidates: candidates, reference: reference, check: check, wordResults: wordResults };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Compare = api;
})(this);
