/*
  Calendrier de révision et règles de progression. Fonctions pures, sans interface :
  utilisées par l'application et par les tests (tests/run.js).

  Dates : chaînes « AAAA-MM-JJ » (jour local).
  Élément : { stage, due, learned, history: [{ d, ok }] }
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

  // Résultat d'un test à froid. Réussi : intervalle suivant. Raté : retour à demain.
  function review(item, ok, today) {
    var stage = ok ? Math.min(item.stage + 1, INTERVALS.length - 1) : 0;
    return {
      stage: stage,
      due: addDays(today, INTERVALS[stage]),
      learned: item.learned,
      history: item.history.concat([{ d: today, ok: !!ok }])
    };
  }

  function isDue(item, today) {
    var last = lastReview(item);
    return item.due <= today && !(last && last.d === today);
  }

  // Identifiants à revoir aujourd'hui, les plus en retard d'abord.
  function dueIds(items, today) {
    return Object.keys(items)
      .filter(function (id) { return isDue(items[id], today); })
      .sort(function (a, b) {
        if (items[a].due !== items[b].due) return items[a].due < items[b].due ? -1 : 1;
        return a < b ? -1 : a > b ? 1 : 0;
      });
  }

  // Règle des 80 % : nouvelle leçon seulement si au moins 80 % de réussite,
  // ou si rien n'était à revoir.
  function decision(tested, correct) {
    return {
      tested: tested,
      correct: correct,
      percent: tested ? Math.round(100 * correct / tested) : null,
      newAllowed: tested === 0 || correct * PASS_DEN >= tested * PASS_NUM
    };
  }

  // Acquis : deux réussites à au moins 7 jours d'écart, sans raté après elles.
  function isSolid(item) {
    if (!item) return false;
    var h = item.history, start = 0;
    for (var i = 0; i < h.length; i++) if (!h[i].ok) start = i + 1;
    var wins = h.slice(start);
    if (wins.length < 2) return false;
    return daysBetween(wins[0].d, wins[wins.length - 1].d) >= SOLID_GAP;
  }

  // Su seul : le dernier rappel à froid était juste.
  function isProducible(item) {
    var last = item && lastReview(item);
    return !!(last && last.ok);
  }

  function canDoStatus(ids, items) {
    var solid = ids.filter(function (id) { return isSolid(items[id]); }).length;
    return { solid: solid, total: ids.length, green: ids.length > 0 && solid === ids.length };
  }

  // Prochaine leçon du parcours, ou null si tout est fait.
  function nextLesson(course, lessonsDone) {
    for (var i = 0; i < course.length; i++) if (!lessonsDone[course[i]]) return course[i];
    return null;
  }

  /*
    Ce que la séance du jour propose, une fois le test à froid fait.
    dayStats : { tested, correct } cumulés sur la journée.
    Une seule nouvelle leçon par jour, et seulement si la règle des 80 % le permet.
  */
  function planAfterTest(state, course, today) {
    var day = (state.days && state.days[today]) || { tested: 0, correct: 0 };
    var d = decision(day.tested, day.correct);
    var next = nextLesson(course, state.lessonsDone || {});
    var alreadyToday = state.newLessonOn === today;
    var mode;
    if (!d.newAllowed) mode = 'review';          // moins de 80 % : révision seulement
    else if (!next) mode = 'finished';           // plus de leçon disponible
    else if (alreadyToday) mode = 'doneToday';   // déjà une leçon aujourd'hui
    else mode = 'lesson';
    return { decision: d, mode: mode, lesson: mode === 'lesson' ? next : null };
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
    INTERVALS: INTERVALS, localDate: localDate, addDays: addDays, daysBetween: daysBetween,
    newItem: newItem, review: review, isDue: isDue, dueIds: dueIds, decision: decision,
    isSolid: isSolid, isProducible: isProducible, canDoStatus: canDoStatus,
    nextLesson: nextLesson, planAfterTest: planAfterTest, pickTransforms: pickTransforms
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SRS = api;
})(this);
