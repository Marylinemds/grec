/*
  Indices : trois aides de plus en plus précises. La réponse reste à écrire en entier.
  Fonctions pures (testées dans tests/run.js).

  Mot : [son], lettres pièges, mot à trous (« sound » ou « hint », et « tip » dans la leçon).
  Phrase : première lettre de chaque mot, première moitié, puis tout sauf le mot le plus long.
*/
(function (root) {
  'use strict';

  var PAIR = /μπ|ντ|γκ|ο[υύ]|α[ιί]|ε[ιί]|ο[ιί]|ε[υύ]|α[υύ]|\p{L}/giu;

  // γκαρσόνι → γκ _ ρ _ ό _ ι : une lettre (ou un groupe qui fait un seul son) sur deux ; un trait par lettre cachée.
  function gaps(word) {
    return word.match(PAIR).map(function (u, i) {
      return i % 2 ? Array.from(u).map(function () { return '_'; }).join(' ') : u;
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
      return [spec.sound ? { kind: 'sound', text: '[' + spec.sound + ']' } : null,
              spec.tip ? { kind: 'tip', text: spec.tip } : null,
              { kind: 'greek', text: gaps(spec.el) }].filter(Boolean);
    }
    return [firstLetters, halves, oneMissing].map(function (f) { return { kind: 'greek', text: f(spec.audio) }; });
  }

  // Défi « dire » : seulement le premier son. Mot : en lettres françaises ; phrase : la première lettre grecque.
  function first(spec) {
    if (spec.kind === 'word') {
      return [{ kind: 'sound', text: 'Commence par [' + /^(?:ks|ps|th|gh|kh|dh|ch|ou|.)/i.exec(spec.sound)[0].toLowerCase() + '…]' }];
    }
    return [{ kind: 'greek', text: spec.audio.match(PAIR)[0] + '…' }];
  }

  var api = { gaps: gaps, firstLetters: firstLetters, halves: halves, oneMissing: oneMissing, list: list, first: first };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Hints = api;
})(this);
