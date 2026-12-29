/*
  Calendrier de révision et règles de progression. Fonctions pures, sans interface :
  utilisées par l'application et par les tests (tests/run.js).

  Dates : chaînes « AAAA-MM-JJ » (jour local).
  Élément : { stage, due, learned, history: [{ d, ok, h }] }   (h : juste avec un indice)
*/
(function (root) {
  'use strict';

  var INTERVALS = [1, 3, 7, 21, 60];
  var PASS_NUM = 4, PASS_DEN = 5;   // 80 %
  var SOLID_GAP = 7;                // jours entre deux réussites pour « acquis »

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function localDate(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function toUTC(s) {
    var p = s.split('-');
    return Date.UTC(+p[0], +p[1] - 1, +p[2]);
  }

  function addDays(s, n) {
    var d = new Date(toUTC(s) + n * 86400000);
    return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
  }

  function daysBetween(a, b) {
    return Math.round((toUTC(b) - toUTC(a)) / 86400000);
  }

  // Un élément appris aujourd'hui revient demain.
  function newItem(today) {
    return { stage: 0, due: addDays(today, 1), learned: today, history: [] };
  }

  function lastReview(item) {
    return item.history.length ? item.history[item.history.length - 1] : null;
  }

  /*
    Résultat d'un test à froid. Réussi : intervalle suivant. Raté : retour à demain, au premier intervalle.
    Réussi avec un indice : retour à demain, un cran plus bas ; réussi seul ensuite, l'élément retrouve son intervalle.
  */
  function review(item, ok, today, hint) {
    var helped = !!(ok && hint);
    var stage = !ok ? 0 : helped ? Math.max(item.stage - 1, 0) : Math.min(item.stage + 1, INTERVALS.length - 1);
    var entry = { d: today, ok: !!ok };
    if (helped) entry.h = true;
    return {
      stage: stage,
      due: addDays(today, helped ? 1 : INTERVALS[stage]),
      learned: item.learned,
      history: item.history.concat([entry])
    };
  }

  function isDue(item, today) {
    var last = lastReview(item);
    return item.due <= today && !(last && last.d === today);
  }

  /*
    Dire et écrire : deux défis, deux calendriers. « id » est l'élément à écrire, « id:dire » le même à dire.
  */
  var SAY = ':dire';
  function isSay(key) { return key.slice(-SAY.length) === SAY; }
  function base(key) { return isSay(key) ? key.slice(0, -SAY.length) : key; }
  function sayKey(id) { return base(id) + SAY; }
  function other(key) { return isSay(key) ? base(key) : sayKey(key); }

  function sayFirst(a, b) { return (isSay(a) ? 0 : 1) - (isSay(b) ? 0 : 1); }

  /*
    Ce qu'il faut revoir aujourd'hui : d'abord à dire, puis à écrire, les plus en retard d'abord.
    Jamais les deux défis d'un même élément le même jour (l'un donnerait la réponse de l'autre) :
    le plus en retard passe, « dire » à égalité ; l'autre attend le lendemain.
  */
  function dueIds(items, today) {
    function waits(key) {
      var o = items[other(key)];
      if (!o) return false;
      var last = lastReview(o);
      if (last && last.d === today && !isDue(o, today)) return true;
      if (!isDue(o, today)) return false;
      return o.due !== items[key].due ? o.due < items[key].due : !isSay(key);
    }
    return Object.keys(items)
      .filter(function (id) { return isDue(items[id], today) && !waits(id); })
      .sort(function (a, b) {
        if (sayFirst(a, b)) return sayFirst(a, b);
        if (items[a].due !== items[b].due) return items[a].due < items[b].due ? -1 : 1;
        return a < b ? -1 : a > b ? 1 : 0;
      });
  }

  // Règle des 80 % : au moins 80 % de réussite (ou rien à tester).
  function decision(tested, correct) {
    return {
      tested: tested,
      correct: correct,
      percent: tested ? Math.round(100 * correct / tested) : null,
      newAllowed: tested === 0 || correct * PASS_DEN >= tested * PASS_NUM
    };
  }

  // Acquis : deux réussites à au moins 7 jours d'écart, sans raté après elles. Une réussite avec indice ne compte pas.
  function isSolid(item) {
    if (!item) return false;
    var h = item.history, start = 0;
    for (var i = 0; i < h.length; i++) if (!h[i].ok) start = i + 1;
    var wins = h.slice(start).filter(function (x) { return !x.h; });
    if (wins.length < 2) return false;
    return daysBetween(wins[0].d, wins[wins.length - 1].d) >= SOLID_GAP;
  }

  // Su seul : le dernier rappel à froid était juste, sans indice.
  function isProducible(item) {
    var last = item && lastReview(item);
    return !!(last && last.ok && !last.h);
  }

  // Un élément est acquis quand on sait le dire et l'écrire.
  function canDoStatus(ids, items) {
    var solid = ids.filter(function (id) { return isSolid(items[id]) && isSolid(items[sayKey(id)]); }).length;
    return { solid: solid, total: ids.length, green: ids.length > 0 && solid === ids.length };
  }

  // Prochaine leçon du parcours, ou null si tout est fait.
  function nextLesson(course, lessonsDone) {
    for (var i = 0; i < course.length; i++) if (!lessonsDone[course[i]]) return course[i];
    return null;
  }

  // Dernière leçon finie (la plus récente ; le même jour, la plus avancée du parcours), ou null.
  function lastLesson(course, lessonsDone) {
    return course.reduce(function (best, id) {
      if (!lessonsDone[id]) return best;
      return best === null || lessonsDone[id] >= lessonsDone[best] ? id : best;
    }, null);
  }

  // Les révisions du jour contenaient toute la leçon, avec au moins 80 % de réussite.
  function reviewsCover(state, ids, today) {
    var day = (state.days || {})[today];
    if (!day || !ids.length || !decision(day.tested, day.correct).newAllowed) return false;
    return ids.every(function (id) {
      return [id, sayKey(id)].some(function (k) {
        var last = (state.items || {})[k] && lastReview(state.items[k]);
        return !!last && last.d === today;
      });
    });
  }

  /*
    Ancienne progression (un seul calendrier par élément) : les deux défis partent du même niveau.
    Une séance ou un test rapide en cours continue : ce qui n'a pas encore été demandé est réparti.
    Modifie l'état. Renvoie true si quelque chose a changé ; sans effet la fois suivante.
  */
  function split(state) {
    var changed = false;
    Object.keys(state.items).forEach(function (id) {
      if (isSay(id) || state.items[sayKey(id)]) return;
      state.items[sayKey(id)] = JSON.parse(JSON.stringify(state.items[id]));
      changed = true;
    });
    if (!changed) return false;
    function remap(ex, says) {
      if (!ex || ex.round !== 1) return;
      ex.queue = ex.queue.map(function (id, i) { return i >= ex.pos && says(i) ? sayKey(id) : id; });
      ex.items = ex.queue.slice();
    }
    if (state.session) remap(state.session.test, function () { return true; });
    if (state.quiz) remap(state.quiz.ex, function (i) { return i % 2 === 0; });
    return true;
  }

  /*
    Ce qui vient après les révisions du jour. Aucune limite de leçons par jour.
      'lesson'   → la leçon « lesson » est ouverte : première du parcours, déjà commencée,
                   test rapide réussi, ou révisions du jour contenant toute la dernière leçon (80 %) ;
      'quiz'     → d'abord le test rapide sur « last », la dernière leçon finie ;
      'finished' → plus de leçon disponible.
    lessonIds(id) : éléments de révision d'une leçon.
  */
  function nextUp(state, course, lessonIds, today) {
    var done = state.lessonsDone || {};
    var next = nextLesson(course, done), last = lastLesson(course, done);
    if (!next) return { mode: 'finished', lesson: null, last: last };
    var open = !last ||
      !!(state.lessonProgress && state.lessonProgress.id === next) ||
      !!(state.quiz && state.quiz.after === last && state.quiz.passed) ||
      reviewsCover(state, lessonIds(last), today);
    return { mode: open ? 'lesson' : 'quiz', lesson: next, last: last };
  }

  var QUIZ_SIZE = 10;

  /*
    Éléments du test rapide, dans le désordre : toute la dernière leçon, complétée jusqu'à 10
    par des éléments plus anciens. D'abord ceux qui ont été ratés (au test rapide précédent
    ou à la dernière révision), puis les moins avancés dans le calendrier.
    Une moitié est à dire, l'autre à écrire. Un défi raté revient sous la même forme, et un élément
    déjà vu aujourd'hui garde la forme du jour.
    Le test rapide ne modifie jamais les éléments : le calendrier et « acquis » l'ignorent.
  */
  function quizItems(ids, items, missed, random, today) {
    function halves(id) { return [sayKey(id), id]; }
    function wasMissed(k) { return missed.indexOf(k) !== -1; }
    function weight(id) {
      return Math.min.apply(null, halves(id).filter(function (k) { return items[k]; }).map(function (k) {
        var last = lastReview(items[k]);
        return wasMissed(k) || (last && (!last.ok || last.h)) ? -1 : items[k].stage;
      }));
    }
    function shuffled(list) {
      return list.map(function (id) { return { id: id, r: random() }; })
        .sort(function (a, b) { return a.r - b.r; }).map(function (x) { return x.id; });
    }
    var older = shuffled(Object.keys(items).filter(function (id) { return !isSay(id) && ids.indexOf(id) === -1; }))
      .sort(function (a, b) { return weight(a) - weight(b); });
    var says = 0, writes = 0, free = [], out = [];
    function put(key) { if (isSay(key)) says++; else writes++; out.push(key); }
    shuffled(ids.concat(older.slice(0, Math.max(0, QUIZ_SIZE - ids.length)))).forEach(function (id) {
      var forced = halves(id).filter(wasMissed)[0] || halves(id).filter(function (k) {
        var last = items[k] && lastReview(items[k]);
        return last && last.d === today;
      })[0];
      if (forced) put(forced); else free.push(id);
    });
    free.forEach(function (id) { put(says <= writes ? sayKey(id) : id); });
    return out.sort(sayFirst);
  }

  /*
    Le test à froid passe-t-il avant la leçon « next » ? Oui avant la première leçon du jour. Non pendant une leçon,
    ni entre deux leçons à la suite : une leçon finie aujourd'hui, ou il y a moins de 3 h (même si minuit est passé).
    now : heure en ms, ou null pour l'ignorer.
  */
  var IN_A_ROW = 3 * 3600 * 1000;
  function reviewFirst(state, next, today, now) {
    if (state.lessonProgress && state.lessonProgress.id === next) return false;
    if (lessonsOn(state.lessonsDone, today)) return false;
    return !(now && state.lastLesson && Math.abs(now - state.lastLesson) < IN_A_ROW);
  }

  function lessonsOn(lessonsDone, day) {
    return Object.keys(lessonsDone).filter(function (id) { return lessonsDone[id] === day; }).length;
  }

  /*
    « Je transforme une phrase » : quoi proposer aujourd'hui.
    Seulement si la réplique de départ et le nouveau mot ont été retrouvés de mémoire
    au dernier test à froid. Réussie du premier coup : terminée. Sinon elle revient un autre jour,
    avant les nouvelles. Au plus « max » par jour.
  */
  function pickTransforms(list, items, log, today, max) {
    function tries(t) { return log[t.id] || []; }
    function on(t) { return tries(t).some(function (x) { return x.d === today; }); }
    var ready = list.filter(function (t) {
      return !on(t) && !tries(t).some(function (x) { return x.ok; }) &&
        isProducible(items[t.from]) && isProducible(items[t.uses]);
    });
    var again = ready.filter(function (t) { return tries(t).length; });
    var fresh = ready.filter(function (t) { return !tries(t).length; });
    return again.concat(fresh).slice(0, Math.max(0, max - list.filter(on).length))
      .map(function (t) { return t.id; });
  }

  var api = {
    reviewFirst: reviewFirst,
    isSay: isSay, base: base, sayKey: sayKey, split: split,
    INTERVALS: INTERVALS, localDate: localDate, addDays: addDays, daysBetween: daysBetween,
    newItem: newItem, review: review, isDue: isDue, dueIds: dueIds, decision: decision,
    isSolid: isSolid, isProducible: isProducible, canDoStatus: canDoStatus,
    nextLesson: nextLesson, lastLesson: lastLesson, nextUp: nextUp, quizItems: quizItems, lessonsOn: lessonsOn, pickTransforms: pickTransforms
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SRS = api;
})(this);
