/*
  Indices : trois aides de plus en plus précises. La réponse reste à écrire en entier.
  Fonctions pures (testées dans tests/run.js).

  Mot : [son], lettres pièges, mot à trous (« sound » ou « hint », et « tip » dans la leçon ; sinon, générés).
  Phrase : première lettre de chaque mot, première moitié, puis tout sauf le mot le plus long.
*/
(function (root) {
  'use strict';

  var PAIR = /μπ|ντ|γκ|ο[υύ]|α[ιί]|ε[ιί]|ο[ιί]|ε[υύ]|α[υύ]|\p{L}/giu;

  // γκαρσόνι → γκ _ ρ _ ό _ ι : une lettre (ou un groupe qui fait un seul son) sur deux ; un trait par lettre cachée.
  function gaps(text) {
    return text.split(' ').map(function (word) {
      return (word.match(PAIR) || []).map(function (u, i) {
        return i % 2 ? Array.from(u).map(function () { return '_'; }).join(' ') : u;
      }).join(' ');
    }).join('   ');
  }

  /*
    Le son d'un mot en lettres françaises, syllabe accentuée en majuscules : γκαρσόνι → garSOni.
    Pour les mots sans indice écrit à la main. morceaux : { s: son, v: voyelle, a: accent, g: lettres grecques }
  */
  var CONS = { β: 'v', γ: 'gh', δ: 'dh', ζ: 'z', θ: 'th', κ: 'k', λ: 'l', μ: 'm', ν: 'n', ξ: 'ks', π: 'p', ρ: 'r', σ: 's', ς: 's', τ: 't', φ: 'f', χ: 'kh', ψ: 'ps' };
  var VOWEL = { α: 'a', ε: 'è', η: 'i', ι: 'i', ϊ: 'i', υ: 'i', ϋ: 'i', ο: 'o', ω: 'o' };
  var TWO = { ου: 'ou', αι: 'è', ει: 'i', οι: 'i', υι: 'i' };
  var TONOS = { ά: 'α', έ: 'ε', ή: 'η', ί: 'ι', ό: 'ο', ύ: 'υ', ώ: 'ω', ΐ: 'ϊ', ΰ: 'ϋ' };

  function pieces(word) {
    var l = Array.from(word.toLowerCase().normalize('NFC')), out = [];
    var plain = l.map(function (c) { return TONOS[c] || c; });
    function put(s, g, v, a) { out.push({ s: s, g: g, v: !!v, a: !!a }); }
    for (var i = 0; i < l.length; i++) {
      var two = plain[i] + (plain[i + 1] || ''), accent = !!TONOS[l[i + 1]], next = plain[i + 2] || '';
      if (!TONOS[l[i]] && TWO[two]) { put(TWO[two], two, true, accent); i++; }
      else if (!TONOS[l[i]] && (two === 'αυ' || two === 'ευ')) {
        put(two === 'αυ' ? 'a' : 'è', two, true, accent);
        put(!next || 'θκξπσςτφχψ'.indexOf(next) !== -1 ? 'f' : 'v', '');
        i++;
      } else if (two === 'γγ' && next === 'ν') { put('gh', two); i++;   // συγγνώμη
      } else if (two === 'μπ' || two === 'ντ' || two === 'γκ' || two === 'γγ') {
        if (i) put(two === 'μπ' ? 'm' : 'n', '');
        put(two === 'μπ' ? 'b' : two === 'ντ' ? 'd' : 'g', two);
        i++;
      } else if (VOWEL[plain[i]]) put(VOWEL[plain[i]], plain[i], true, !!TONOS[l[i]]);
      else if (plain[i] === plain[i + 1] && plain[i] !== 'σ') continue;   // consonne double : un seul son
      else if (plain[i] === 'σ' && 'βγδμ'.indexOf(plain[i + 1] || '-') !== -1) put('z', 'σ');
      else put(CONS[plain[i]] || plain[i], plain[i]);
    }
    // γ devant « è » ou « i » : y. « i » sans accent entre une consonne et une voyelle accentuée : y.
    var some = out.some(function (p) { return p.a; });
    for (var k = 0; k < out.length; k++) {
      var p = out[k], q = out[k + 1], r = out[k + 2];
      if (p.s === 'gh' && q && q.v && (q.s === 'i' || q.s === 'è')) {
        p.s = 'y';
        if (q.s === 'i' && !q.a && r && r.v) { p.g += q.g; out.splice(k + 1, 1); }
      } else if (p.v && p.s === 'i' && !p.a && k && !out[k - 1].v && q && q.v && (q.a || !some)) { p.s = 'y'; p.v = false; }
    }
    return out;
  }

  function sound(text) {
    return (text.match(/\p{L}+/gu) || []).map(function (word) {
      var p = pieces(word);
      var at = p.map(function (x) { return x.a; }).indexOf(true);
      if (at === -1 || p.filter(function (x) { return x.v; }).length < 2) return p.map(function (x) { return x.s; }).join('');
      var from = at;
      while (from && !p[from - 1].v) from--;
      if (from) {   // au milieu du mot : la dernière consonne, ou deux si elles se disent ensemble (tr, pl, ry…)
        var first = from, n = at;
        from = Math.max(first, at - 1);
        while (from > first && ((p[from].s === 'y') || (/^[rl]$/.test(p[from].s) && !/^([rlmnsz]|y)$/.test(p[from - 1].s))) && from > n - 3) from--;
      }
      return p.map(function (x, i) { return i >= from && i <= at ? x.s.toUpperCase() : x.s; }).join('');
    }).join(' ');
  }

  // Lettres pièges d'un mot, dans l'ordre où elles arrivent : 3 sons au plus.
  var TRICKY = ['b', 'd', 'g', 'ou', 'av', 'af', 'èv', 'èf', 'i', 'o', 'è', 'kh', 'ks', 'ps', 'th', 'dh', 'y', 'gh', 'v'];
  function tip(text) {
    var by = {};
    (text.match(/\p{L}+/gu) || []).forEach(function (word) {
      pieces(word).forEach(function (x, i, all) {
        if (!x.g) return;
        var name = x.g === 'αυ' || x.g === 'ευ' ? x.s + all[i + 1].s : x.s === 'y' && x.g.indexOf('γ') !== 0 ? 'i' : x.s;
        by[name] = by[name] || [];
        if (by[name].indexOf(x.g) === -1) by[name].push(x.g);
      });
    });
    return TRICKY.filter(function (t) { return by[t]; }).slice(0, 3).map(function (t) {
      return 'Le son « ' + t + ' » s’écrit ' + by[t].map(function (g) { return '**' + g + '**'; }).join(', puis ') + '.';
    }).join(' ');
  }

  // Remplace chaque mot d'une phrase, sans toucher à la ponctuation.
  function each(text, fn) {
    var i = 0;
    return text.replace(/\p{L}+/gu, function (w) { return fn(w, i++); });
  }

  function start(text, size) {
    return each(text, function (w) {
      var l = Array.from(w), n = size(l.length);
      return n >= l.length ? w : l.slice(0, n).join('') + '…';
    }).replace(/…[.…]/g, '…');
  }

  function firstLetters(text) { return start(text, function () { return 1; }); }
  function halves(text) { return start(text, function (n) { return n < 3 ? n : Math.ceil(n / 2); }); }

  function oneMissing(text) {
    var longest = -1, max = 0;
    each(text, function (w, i) { if (w.length > max) { max = w.length; longest = i; } return w; });
    return each(text, function (w, i) { return i === longest ? '____' : w; });
  }

  // Aides d'un élément de révision : [{ text, kind }], kind : 'sound', 'tip' ou 'greek'.
  function list(spec) {
    if (spec.kind === 'word') {
      var letters = spec.tip || tip(spec.el), holes = gaps(spec.el);
      return [{ kind: 'sound', text: '[' + (spec.sound || sound(spec.el)) + ']' },
              letters ? { kind: 'tip', text: letters } : null,
              holes.indexOf('_') !== -1 ? { kind: 'greek', text: holes } : null].filter(Boolean);
    }
    return [firstLetters, halves, oneMissing].map(function (f) { return { kind: 'greek', text: f(spec.audio) }; });
  }

  // Défi « dire » : seulement le premier son. Mot : en lettres françaises ; phrase : la première lettre grecque.
  function first(spec) {
    if (spec.kind === 'word') {
      return [{ kind: 'sound', text: 'Commence par [' + /^(?:ks|ps|th|gh|kh|dh|ch|ou|.)/i.exec(spec.sound || sound(spec.el))[0].toLowerCase() + '…]' }];
    }
    return [{ kind: 'greek', text: spec.audio.match(PAIR)[0] + '…' }];
  }

  var api = { sound: sound, tip: tip, gaps: gaps, firstLetters: firstLetters, halves: halves, oneMissing: oneMissing, list: list, first: first };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Hints = api;
})(this);
