/*
  Tours de correction, communs à tous les exercices. Fonctions pures, sérialisables
  (l'état est sauvegardé pour reprendre une séance interrompue).

  - Tour 1 : tous les éléments. Seule cette première réponse compte (calendrier, 80 %, progrès).
  - Tours suivants : seulement les éléments ratés, réponse cachée, jusqu'à ce que tout soit juste.
  - S'il ne reste qu'un élément, une courte « pause » (autre chose à regarder) passe avant lui.

  État : { items, round, queue, pos, missed, first: { id: bool }, paused, log: [{ id, ok, r, a, h }] }
    log : toutes les réponses, pour les relire sans pouvoir les changer. r : tour ; a : réponse tapée ; h : avec indice.
*/
(function (root) {
  'use strict';

  function create(ids) {
    return { items: ids.slice(), round: 1, queue: ids.slice(), pos: 0, missed: [], first: {}, paused: false, log: [] };
  }

  function copy(s) {
    var first = {};
    Object.keys(s.first).forEach(function (k) { first[k] = s.first[k]; });
    return { items: s.items.slice(), round: s.round, queue: s.queue.slice(), pos: s.pos,
             missed: s.missed.slice(), first: first, paused: s.paused, log: (s.log || []).slice() };
  }

  function isDone(s) { return s.queue.length === 0; }

  /*
    Ce qu'il faut montrer maintenant :
      null                               → exercice terminé
      { type: 'pause', id }              → pause avant de redemander id
      { type: 'item', id, retry, left }  → poser la question (retry : tour 2 ou plus)
  */
  function current(s) {
    if (isDone(s)) return null;
    var id = s.queue[s.pos];
    if (s.round > 1 && s.queue.length === 1 && !s.paused) return { type: 'pause', id: id };
    return { type: 'item', id: id, retry: s.round > 1, left: s.queue.length - s.pos };
  }

  function pauseDone(s) {
    var n = copy(s);
    n.paused = true;
    return n;
  }

  // Réponse à l'élément courant. Seul le premier tour est noté dans « first ».
  // detail (facultatif) : { answer, hint }, gardé pour la relecture.
  function answer(s, ok, detail) {
    var n = copy(s);
    var id = n.queue[n.pos];
    if (n.round === 1) n.first[id] = !!ok;
    if (!ok) n.missed.push(id);
    var entry = { id: id, ok: !!ok, r: n.round };
    if (detail && detail.answer !== undefined) entry.a = detail.answer;
    if (detail && detail.hint) entry.h = true;
    n.log.push(entry);
    n.pos++;
    n.paused = false;
    if (n.pos >= n.queue.length) {
      n.queue = n.missed;
      n.missed = [];
      n.pos = 0;
      n.round++;
    }
    return n;
  }

  // Score du premier tour.
  function firstScore(s) {
    var ids = Object.keys(s.first);
    return { tested: ids.length, correct: ids.filter(function (k) { return s.first[k]; }).length };
  }

  // Élément à montrer pendant la pause : un autre élément de l'exercice, de préférence déjà réussi.
  function pauseCandidate(s, id) {
    var others = s.items.filter(function (x) { return x !== id; });
    var good = others.filter(function (x) { return s.first[x] === true || s.queue.indexOf(x) === -1; });
    var list = good.length ? good : others;
    return list.length ? list[(s.round + list.length) % list.length] : null;
  }

  var api = { create: create, current: current, answer: answer, pauseDone: pauseDone,
              isDone: isDone, firstScore: firstScore, pauseCandidate: pauseCandidate };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Rounds = api;
})(this);
