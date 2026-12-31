/* Tests : node tests/run.js */
'use strict';
var assert = require('assert');
var path = require('path');
var fs = require('fs');
var vm = require('vm');
var S = require('../js/srs.js');
var C = require('../js/compare.js');

var passed = 0, failed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('  ok  ' + name); }
  catch (e) { failed++; console.log('  ÉCHEC  ' + name + '\n        ' + e.message); }
}

// Charge le vrai contenu du cours, comme le navigateur.
var sandbox = { window: {} };
vm.createContext(sandbox);
var root = path.join(__dirname, '..');
vm.runInContext(fs.readFileSync(path.join(root, 'content/index.js'), 'utf8'), sandbox);
sandbox.GREC = sandbox.window.GREC;
sandbox.GREC.files.forEach(function (f) {
  vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), sandbox);
});
var G = sandbox.GREC;
var dlg = G.lessons['dlg-1'];
function line(n) { return dlg.lines[n - 1]; }
function word(id) {
  for (var k in G.lessons) {
    var w = (G.lessons[k].words || []).filter(function (x) { return x.id === id; })[0];
    if (w) return w;
  }
  throw new Error('mot inconnu ' + id);
}

console.log('\nCalendrier de révision');

test('un élément appris aujourd’hui revient demain', function () {
  var it = S.newItem('2027-01-01');
  assert.strictEqual(it.due, '2027-01-02');
});

test('réussites successives : 1, 3, 7, 21, 60 jours, puis tous les 60 jours', function () {
  var it = S.newItem('2027-01-01');
  var day = it.due, gaps = [];
  for (var k = 0; k < 6; k++) {
    it = S.review(it, true, day);
    gaps.push(S.daysBetween(day, it.due));
    day = it.due;
  }
  assert.deepStrictEqual(gaps, [3, 7, 21, 60, 60, 60]);
  // avec le jour d'apprentissage : 1, 3, 7, 21, 60
});

test('un raté fait revenir l’élément le lendemain, puis 3, 7… à nouveau', function () {
  var it = S.newItem('2027-01-01');
  it = S.review(it, true, '2027-01-02');   // → +3
  it = S.review(it, true, '2027-01-05');   // → +7
  it = S.review(it, false, '2027-01-12');  // raté
  assert.strictEqual(it.due, '2027-01-13');
  it = S.review(it, true, '2027-01-13');
  assert.strictEqual(it.due, '2027-01-16');
});

test('un élément vu aujourd’hui n’est plus dû aujourd’hui', function () {
  var it = S.review(S.newItem('2027-01-01'), false, '2027-01-02');
  assert.strictEqual(S.isDue(it, '2027-01-02'), false);
  assert.strictEqual(S.isDue(it, '2027-01-03'), true);
});

test('en retard : l’intervalle suivant compte depuis le jour de la réponse', function () {
  var it = S.newItem('2027-01-01');            // dû le 02
  it = S.review(it, true, '2027-01-10');      // répondu 8 jours plus tard
  assert.strictEqual(it.due, '2027-01-13');
});

test('les éléments dus sont triés, les plus en retard d’abord', function () {
  var items = {
    b: { stage: 0, due: '2027-01-05', history: [] },
    a: { stage: 0, due: '2027-01-03', history: [] },
    c: { stage: 0, due: '2027-01-09', history: [] }
  };
  assert.deepStrictEqual(S.dueIds(items, '2027-01-06'), ['a', 'b']);
});

test('passage d’année et années bissextiles', function () {
  assert.strictEqual(S.addDays('2027-12-31', 1), '2028-01-01');
  assert.strictEqual(S.addDays('2028-02-28', 1), '2028-02-29');
  assert.strictEqual(S.daysBetween('2027-12-25', '2028-01-04'), 10);
});

console.log('\nRègle des 80 %');

test('rien à tester → accepté', function () { assert.ok(S.decision(0, 0).newAllowed); });
test('4/5 = 80 % → réussi', function () { assert.ok(S.decision(5, 4).newAllowed); });
test('8/10 → réussi', function () { assert.ok(S.decision(10, 8).newAllowed); });
test('3/4 = 75 % → raté', function () { assert.ok(!S.decision(4, 3).newAllowed); });
test('7/9 = 78 % → raté', function () { assert.ok(!S.decision(9, 7).newAllowed); });
test('0/1 → raté', function () { assert.ok(!S.decision(1, 0).newAllowed); });
test('pourcentage arrondi affiché', function () { assert.strictEqual(S.decision(9, 7).percent, 78); });

console.log('\nTest rapide et leçons sans limite quotidienne');

var D1 = '2027-01-01', D2 = '2027-01-02';
function idsOf(lid) {
  var l = G.lessons[lid];
  return (l.words || []).filter(function (w) { return w.keep; }).concat(l.lines || []).map(function (x) { return x.id; });
}
function learnt(st, lid, day) {
  idsOf(lid).forEach(function (id) { [id, S.sayKey(id)].forEach(function (k) { if (!st.items[k]) st.items[k] = S.newItem(day); }); });
  st.lessonsDone[lid] = day; st.quiz = null;
}
function fresh() { return { items: {}, lessonsDone: {}, days: {}, quiz: null, lessonProgress: null }; }
function up(st, day) { return S.nextUp(st, G.course, idsOf, day); }
function reviewAll(st, day, wrong) {
  var d = st.days[day] = { tested: 0, correct: 0 };
  S.dueIds(st.items, day).forEach(function (id, i) {
    var ok = i >= wrong; st.items[id] = S.review(st.items[id], ok, day); d.tested++; if (ok) d.correct++;
  });
}

test('premier jour : alphabet 1 s’ouvre sans test', function () {
  var u = up(fresh(), D1);
  assert.strictEqual(u.mode + ' ' + u.lesson, 'lesson alpha-1');
});
test('après une leçon : test rapide, le jour même ou plus tard', function () {
  var st = fresh(); learnt(st, 'alpha-1', D1);
  [D1, '2027-03-01'].forEach(function (d) { assert.deepStrictEqual(up(st, d), { mode: 'quiz', lesson: 'alpha-2', last: 'alpha-1' }); });
});
test('test rapide réussi → leçon suivante, et seulement pour cette leçon-là', function () {
  var st = fresh(); learnt(st, 'alpha-1', D1);
  st.quiz = { after: 'alpha-1', passed: false };
  assert.strictEqual(up(st, D1).mode, 'quiz');
  st.quiz.passed = true;
  assert.strictEqual(up(st, D1).mode, 'lesson');
  assert.strictEqual(up(st, D2).mode, 'lesson');
  st.lessonsDone['alpha-2'] = D1;   // le même test réussi n'ouvre pas la suivante
  assert.strictEqual(up(st, D1).mode, 'quiz');
});
test('tout le parcours le même jour : aucune limite, un test rapide avant chacune', function () {
  var st = fresh(), modes = [];
  G.course.forEach(function (lid) {
    var u = up(st, D1); modes.push(u.mode);
    if (u.mode === 'quiz') { st.quiz = { after: u.last, passed: true }; u = up(st, D1); }
    assert.strictEqual(u.mode + ' ' + u.lesson, 'lesson ' + lid);
    learnt(st, lid, D1);
  });
  assert.strictEqual(modes.join(), G.course.map(function (_, i) { return i ? 'quiz' : 'lesson'; }).join());
  assert.strictEqual(up(st, D1).mode, 'finished');
});
test('leçon déjà commencée : elle reste ouverte', function () {
  var st = fresh(); learnt(st, 'alpha-1', D1);
  st.lessonProgress = { id: 'alpha-2', step: 1, ex: null };
  assert.strictEqual(up(st, D2).mode, 'lesson');
});
test('révisions du jour contenant toute la dernière leçon : 80 % ouvrent, moins demandent le test rapide', function () {
  var st = fresh(); learnt(st, 'alpha-1', D1); reviewAll(st, D2, 1);
  assert.strictEqual(up(st, D2).mode, 'lesson');
  st = fresh(); learnt(st, 'alpha-1', D1); reviewAll(st, D2, 2);
  assert.strictEqual(up(st, D2).mode, 'quiz');
});
test('révisions à 100 % sans toute la dernière leçon : test rapide', function () {
  var st = fresh(); learnt(st, 'alpha-1', D1); learnt(st, 'alpha-2', D2); reviewAll(st, D2, 0);
  assert.deepStrictEqual(st.days[D2], { tested: 5, correct: 5 });
  assert.strictEqual(up(st, D2).mode, 'quiz');
});
test('contenu : toute la dernière leçon, puis les ratés et les moins connus, 10 au plus', function () {
  var st = fresh(); learnt(st, 'alpha-1', D1);
  assert.strictEqual(S.quizItems(idsOf('alpha-1'), st.items, [], Math.random).map(S.base).sort().join(), idsOf('alpha-1').sort().join());
  ['alpha-2', 'alpha-3', 'alpha-4'].forEach(function (l) { learnt(st, l, D1); });
  idsOf('alpha-1').concat(idsOf('alpha-2')).forEach(function (id) { st.items[id].stage = st.items[S.sayKey(id)].stage = 2; });
  st.items.atomo.history = [{ d: D1, ok: false }];
  for (var k = 0; k < 50; k++) {
    var keys = S.quizItems(idsOf('alpha-4'), st.items, ['ora'], Math.random), q = keys.map(S.base);
    assert.ok(keys.indexOf('ora') !== -1, 'raté à l’écrit : redemandé à l’écrit');
    assert.strictEqual(keys.filter(S.isSay).length, 5);
    assert.ok(keys.slice(0, 5).every(S.isSay), 'dire d’abord');
    assert.strictEqual(q.length, 10); assert.strictEqual(new Set(q).size, 10);
    idsOf('alpha-4').concat(['ora', 'atomo']).forEach(function (id) { assert.ok(q.indexOf(id) !== -1, id); });
    assert.strictEqual(q.filter(function (id) { return idsOf('alpha-3').indexOf(id) !== -1; }).length, 3);
  }
});
test('le test rapide ne touche ni au calendrier ni à « acquis »', function () {
  var st = fresh(); learnt(st, 'alpha-1', D1); learnt(st, 'alpha-2', D1);
  var before = JSON.stringify(st);
  S.quizItems(idsOf('alpha-2'), st.items, [], Math.random); up(st, D1);
  assert.strictEqual(JSON.stringify(st), before);
  assert.strictEqual(S.dueIds(st.items, D2).length, 10);
});
test('nombre de leçons faites dans la journée', function () {
  assert.strictEqual(S.lessonsOn({ a: D1, b: D2, c: D2 }, D2), 2);
});
test('parcours terminé : révision seulement', function () {
  var done = {}; G.course.forEach(function (id) { done[id] = D1; });
  assert.strictEqual(up({ lessonsDone: done }, '2027-02-01').mode, 'finished');
});

test('le dialogue vient après l’alphabet 6', function () {
  var done = {}; G.course.slice(0, 6).forEach(function (id) { done[id] = '2027-01-01'; });
  assert.strictEqual(S.nextLesson(G.course, done), 'dlg-1');
});

console.log('\nProgrès : « acquis » = deux réussites à 7 jours d’écart, sans raté après');

function hist(list) { return { history: list.map(function (x) { return { d: x[0], ok: x[1] }; }) }; }

test('deux réussites à 3 jours d’écart → pas encore', function () {
  assert.ok(!S.isSolid(hist([['2027-01-02', true], ['2027-01-05', true]])));
});
test('réussites les jours 2, 5 et 12 → acquis', function () {
  assert.ok(S.isSolid(hist([['2027-01-02', true], ['2027-01-05', true], ['2027-01-12', true]])));
});
test('raté après les réussites → plus acquis', function () {
  assert.ok(!S.isSolid(hist([['2027-01-02', true], ['2027-01-12', true], ['2027-02-02', false]])));
});
test('raté, puis deux nouvelles réussites à 7 jours → acquis', function () {
  assert.ok(S.isSolid(hist([['2027-01-02', false], ['2027-01-03', true], ['2027-01-10', true]])));
});
test('jamais revu → pas acquis', function () { assert.ok(!S.isSolid(undefined)); });
test('« je sais » vert seulement si tous ses éléments sont acquis', function () {
  var good = hist([['2027-01-02', true], ['2027-01-09', true]]);
  var weak = hist([['2027-01-02', true]]);
  assert.deepStrictEqual(S.canDoStatus(['x', 'y'], { x: good, 'x:dire': good, y: good, 'y:dire': weak }), { solid: 1, total: 2, green: false });
  assert.ok(S.canDoStatus(['x', 'y'], { x: good, 'x:dire': good, y: good, 'y:dire': good }).green);
});

console.log('\nVérification des réponses');

function chk(ans, spec) { return C.check(ans, spec); }

test('mot exact', function () {
  var r = chk('καφές', word('kafes'));
  assert.strictEqual(r.level, 'exact'); assert.ok(!r.variant);
});
test('avec l’article → juste, pas une variante', function () {
  var r = chk('ο καφές', word('kafes'));
  assert.strictEqual(r.level, 'exact'); assert.ok(!r.variant);
});
test('accent manquant → juste, petite faute signalée', function () {
  var r = chk('θαλασσα', word('thalassa'));
  assert.ok(r.ok); assert.strictEqual(r.level, 'small'); assert.ok(r.accent);
  assert.ok(r.expected.some(function (s) { return s.cls === 'acc' && s.t === 'ά'; }));
});
test('accent mal placé → juste, petite faute', function () {
  var r = chk('θαλάσσα', word('thalassa'));
  assert.ok(r.ok); assert.ok(r.accent);
});
test('σ au lieu de ς en fin de mot → juste, petite faute', function () {
  var r = chk('καφέσ', word('kafes'));
  assert.ok(r.ok); assert.ok(r.sigma); assert.ok(!r.accent);
});
test('variante listée : μπίρα', function () {
  var r = chk('μπίρα', word('byra'));
  assert.strictEqual(r.level, 'exact'); assert.ok(r.variant);
});
test('variante listée : τομάτα', function () { assert.ok(chk('η τομάτα', word('ntomata')).variant); });
test('faute d’orthographe → raté', function () {
  var r = chk('ζάχαρι', word('zachari'));
  assert.ok(!r.ok);
  assert.ok(r.given.some(function (s) { return s.cls === 'bad' && s.t === 'ι'; }));
});
test('réponse vide → raté', function () { assert.ok(!chk('   ', word('kafes')).ok); });

test('réplique exacte, ponctuation et majuscules ignorées', function () {
  assert.strictEqual(chk('καλημέρα τι θα πάρετε', line(1)).level, 'exact');
});
test('réplique 1 : « Γεια σας » accepté comme variante', function () {
  var r = chk('Γεια σας! Τι θα πάρετε;', line(1));
  assert.ok(r.ok); assert.ok(r.variant);
});
test('réplique 2 : variantes combinées', function () {
  var r = chk('Παρακαλώ, έναν ελληνικό καφέ. Πόσο είναι;', line(2));
  assert.strictEqual(r.level, 'exact'); assert.ok(r.variant);
});
test('réplique 2 : « Ένα ελληνικό » → raté, avec l’explication', function () {
  var r = chk('Ένα ελληνικό καφέ, παρακαλώ. Πόσο κάνει;', line(2));
  assert.ok(!r.ok);
  assert.ok(r.messages.some(function (m) { return m.indexOf('έναν') !== -1; }));
});
test('réplique 2 : « καφές » au lieu de « καφέ » → raté, avec l’explication', function () {
  var r = chk('Έναν ελληνικό καφές, παρακαλώ. Πόσο κάνει;', line(2));
  assert.ok(!r.ok); assert.strictEqual(r.messages.length, 1);
});
test('réplique 3 : « Δυο » sans accent est une variante, pas une faute', function () {
  var r = chk('Δυο ευρώ. Και το νερό είναι δωρεάν.', line(3));
  assert.strictEqual(r.level, 'exact');
});
test('réplique 3 : sans « Και » → raté, mot manquant signalé', function () {
  var r = chk('Δύο ευρώ. Το νερό είναι δωρεάν.', line(3));
  assert.ok(!r.ok);
  assert.ok(r.expected.some(function (s) { return s.cls === 'miss' && s.t === 'Και'; }));
  assert.strictEqual(r.messages.length, 1);
});
test('réplique 4 : points de suspension facultatifs', function () {
  assert.strictEqual(chk('Τότε μόνο νερό', line(4)).level, 'exact');
});
test('réplique 5 : un seul « Εντάξει » → raté, avec l’explication', function () {
  var r = chk('Εντάξει! Ο καφές είναι κέρασμα.', line(5));
  assert.ok(!r.ok); assert.ok(r.messages.length >= 1);
});
test('réplique 5 : « κερασμένος » accepté', function () {
  assert.ok(chk('Εντάξει, εντάξει! Ο καφές είναι κερασμένος.', line(5)).variant);
});
test('réplique 6 : accents oubliés partout → juste, petite faute', function () {
  var r = chk('Ευχαριστω πολυ! Τοτε και ενα γλυκο;', line(6));
  assert.ok(r.ok); assert.ok(r.accent);
});

console.log('\nTest final : dictée stricte');
test('φαγιτό pour φαγητό → raté', function () { assert.ok(!chk('φαγιτό', { el: 'φαγητό' }).ok); });
test('φαγητο sans accent → juste, petite faute', function () {
  assert.strictEqual(chk('φαγητο', { el: 'φαγητό' }).level, 'small');
});
test('le test final contient 8 + 8 mots, réussite à 7', function () {
  assert.strictEqual(G.finalTest.reading.length, 8);
  assert.strictEqual(G.finalTest.dictation.length, 8);
  assert.strictEqual(G.finalTest.pass, 7);
});

console.log('\nContenu');
test('chaque leçon d’alphabet garde exactement 5 mots', function () {
  G.course.filter(function (id) { return G.lessons[id].type === 'alphabet'; }).forEach(function (id) {
    var n = G.lessons[id].words.filter(function (w) { return w.keep; }).length;
    assert.strictEqual(n, 5, id + ' garde ' + n + ' mots');
  });
});
test('les 24 lettres sont toutes enseignées', function () {
  var seen = {};
  G.course.forEach(function (id) {
    (G.lessons[id].letters || []).forEach(function (l) { if (l.upper.length === 1) seen[l.upper] = true; });
  });
  assert.strictEqual(Object.keys(seen).length, 24);
});
test('les éléments « je sais » existent tous', function () {
  var ids = {};
  G.course.forEach(function (id) {
    var l = G.lessons[id];
    (l.words || []).forEach(function (w) { if (w.keep) ids[w.id] = true; });
    (l.lines || []).forEach(function (x) { ids[x.id] = true; });
  });
  G.canDo.forEach(function (c) {
    (c.items || []).forEach(function (id) { assert.ok(ids[id], c.id + ' : ' + id); });
  });
});
test('lecture du test final : des mots jamais vus dans les leçons', function () {
  var all = {};
  G.course.forEach(function (id) { (G.lessons[id].words || []).forEach(function (w) { all[w.el] = true; }); });
  G.finalTest.reading.forEach(function (w) { assert.ok(!all[w.el], w.el); });
});
test('dictée du test final : uniquement des mots à garder de l’alphabet', function () {
  var kept = {};
  G.course.forEach(function (id) {
    if (G.lessons[id].type === 'alphabet') G.lessons[id].words.forEach(function (w) { if (w.keep) kept[w.el] = true; });
  });
  G.finalTest.dictation.forEach(function (w) { assert.ok(kept[w.el], w.el); });
});

console.log('\nJe transforme une phrase');

function wordsOf(text) { return C.basic(text).split(' '); }
// Chaque leçon qui a des phrases à transformer, avec ce qui est appris jusqu'à elle comprise.
function eachTransform(fn) {
  var known = {}, forms = {}, n = 0;
  G.course.forEach(function (lid) {
    var l = G.lessons[lid];
    (l.words || []).forEach(function (w) { if (w.keep) { known[w.id] = w.el; forms[C.basic(w.el)] = true; } });
    (l.lines || []).forEach(function (x) {
      known[x.id] = C.reference(x);
      wordsOf(C.reference(x)).forEach(function (w) { forms[w] = true; });
    });
    (l.transforms || []).forEach(function (t) { n++; fn(t, known, forms); });
  });
  return n;
}
test('uniquement des mots et des formes déjà appris', function () {
  var n = eachTransform(function (t, known, forms) {
    wordsOf(C.reference(t)).forEach(function (w) { assert.ok(forms[w], t.id + ' : « ' + w + ' » n’est pas encore appris'); });
  });
  assert.strictEqual(n, 48);
});
test('un seul mot change, et c’est celui annoncé', function () {
  eachTransform(function (t, known) {
    assert.ok(known[t.from] && known[t.uses], t.id + ' : « from » ou « uses » inconnu');
    var a = wordsOf(known[t.from]), b = wordsOf(C.reference(t));
    assert.strictEqual(a.length, b.length, t.id);
    var diff = b.map(function (w, i) { return w === a[i] ? null : a[i] + '>' + w; }).filter(Boolean);
    assert.strictEqual(diff.join(), C.basic(t.swap[0]) + '>' + C.basic(t.swap[1]), t.id);
    assert.ok(wordsOf(known[t.uses]).indexOf(C.basic(t.swap[1])) !== -1, t.id + ' : « uses » n’apprend pas ce mot');
    assert.strictEqual(t.fr.split('**').length, 3, t.id + ' : un seul passage en gras');
  });
});
test('chaque réponse acceptée est juste ; la réplique de départ ne l’est pas', function () {
  eachTransform(function (t, known) {
    C.candidates(t).forEach(function (c) {
      var r = C.check(c, t);
      assert.ok(r.ok && r.level === 'exact', t.id + ' : ' + c);
    });
    assert.ok(!C.check(known[t.from], t).ok, t.id);
    assert.ok(!C.check('', t).ok, t.id);
  });
});
test('dialogues : chaque réponse acceptée est juste, et aucune erreur expliquée ne la contredit', function () {
  G.course.forEach(function (lid) {
    var l = G.lessons[lid];
    (l.lines || []).concat(l.transforms || []).forEach(function (x) {
      C.candidates(x).forEach(function (c) {
        assert.ok(C.check(c, x).level === 'exact', x.id + ' : ' + c);
        assert.ok(C.check(C.stripAccents(c), x).ok, x.id + ' sans accents : ' + c);
        var bad = ' ' + C.loose(c) + ' ';
        (x.traps || []).forEach(function (t) {
          var hit = t.contains ? bad.indexOf(t.contains) !== -1 : bad.indexOf(' ' + t.notContains + ' ') === -1;
          assert.ok(!hit, x.id + ' : « ' + t.message + ' » contredit « ' + c + ' »');
        });
      });
      assert.ok(!/[A-Za-z]/.test(C.candidates(x).join('')), x.id + ' : lettre latine');
    });
  });
});
test('σ’ ένα : apostrophe sans accents → petite faute, sans remarque sur le ς', function () {
  var r = C.check('Ειμαι δασκαλα. Δουλευω σ\' ενα σχολειο', G.lessons['dlg-6'].lines[1]);
  assert.ok(r.ok && r.accent && !r.sigma);
});
test('erreurs expliquées : « μόνο καφές », « ο γάλα », τότε au lieu de μετά', function () {
  var T = {}; eachTransform(function (t) { T[t.id] = t; });
  [['kaf-t6', 'Τότε… μόνο καφές!', 'καφέ'], ['kaf-t5', 'Δύο ευρώ. Και ο γάλα είναι δωρεάν.', 'γάλα'],
   ['kaf-t4', 'Ευχαριστώ πολύ! Τότε… και ένα γλυκό;', 'μετά']].forEach(function (x) {
    var r = C.check(x[1], T[x[0]]);
    assert.ok(!r.ok && r.messages.join().indexOf(x[2]) !== -1, x[0]);
  });
});
test('aucune phrase transformée ne peut entrer dans les révisions', function () {
  var ids = {};
  eachTransform(function (t, known) { assert.ok(!known[t.id] && !ids[t.id], t.id); ids[t.id] = true; });
  G.canDo.forEach(function (c) { (c.items || []).forEach(function (id) { assert.ok(!ids[id], id); }); });
});

var TL = [{ id: 't1', from: 'a', uses: 'x' }, { id: 't2', from: 'a', uses: 'y' }, { id: 't3', from: 'b', uses: 'x' }, { id: 't4', from: 'b', uses: 'y' }];
var ALL = { x: true, y: true };
function pick(known, log, day) { return S.pickTransforms(TL, function (t) { return !!known[t.uses]; }, log, day || '2027-01-02', 3); }
test('rien tant que le nouveau mot n’est pas su', function () {
  assert.deepStrictEqual(pick({}, {}), []);
  assert.deepStrictEqual(pick({ x: true }, {}), ['t1', 't3']);
});
test('trois au plus par jour, dans l’ordre', function () {
  assert.deepStrictEqual(pick(ALL, {}), ['t1', 't2', 't3']);
  var log = { t1: [{ d: '2027-01-02', ok: true }], t2: [{ d: '2027-01-02', ok: false }] };
  assert.deepStrictEqual(pick(ALL, log), ['t3']);
});
test('réussie : terminée ; ratée : elle revient un autre jour, en premier', function () {
  var log = { t1: [{ d: '2027-01-02', ok: true }], t3: [{ d: '2027-01-02', ok: false }] };
  assert.deepStrictEqual(pick(ALL, log, '2027-01-03'), ['t3', 't2', 't4']);
});

var R = require('../js/rounds.js');
var K = require('../js/keyboard.js');
var ST = require('../js/storage.js');

console.log('\nTours de correction');

function play(s, answers) { answers.forEach(function (ok) { s = R.answer(s, ok); }); return s; }

test('tout juste au premier tour → terminé', function () {
  var s = play(R.create(['a', 'b', 'c']), [true, true, true]);
  assert.strictEqual(R.current(s), null);
  assert.deepStrictEqual(R.firstScore(s), { tested: 3, correct: 3 });
});
test('les erreurs reviennent seules, dans l’ordre, au tour suivant', function () {
  var s = play(R.create(['a', 'b', 'c', 'd']), [false, true, false, true]);
  assert.strictEqual(s.round, 2);
  assert.deepStrictEqual(s.queue, ['a', 'c']);
  assert.deepStrictEqual(R.current(s), { type: 'item', id: 'a', retry: true, left: 2 });
});
test('on recommence jusqu’à ce que tout soit juste', function () {
  var s = play(R.create(['a', 'b']), [false, false]);   // tour 1
  s = play(s, [true, false]);                             // tour 2 : b encore faux
  assert.deepStrictEqual(s.queue, ['b']);
  assert.strictEqual(R.current(s).type, 'pause');
  s = R.pauseDone(s);
  s = play(s, [false]);                                   // tour 3 : encore faux
  assert.strictEqual(R.current(s).type, 'pause');         // pause à nouveau
  s = play(R.pauseDone(s), [true]);
  assert.strictEqual(R.current(s), null);
});
test('seule la première réponse compte', function () {
  var s = play(R.create(['a', 'b']), [false, true]);
  s = play(R.pauseDone(s), [true]);
  assert.deepStrictEqual(s.first, { a: false, b: true });
  assert.deepStrictEqual(R.firstScore(s), { tested: 2, correct: 1 });
});
test('pas de pause au premier tour, même avec un seul élément', function () {
  assert.strictEqual(R.current(R.create(['a'])).type, 'item');
});
test('pause : un autre élément, de préférence réussi', function () {
  var s = play(R.create(['a', 'b', 'c']), [true, false, true]);
  var p = R.pauseCandidate(s, 'b');
  assert.ok(p === 'a' || p === 'c');
  assert.strictEqual(R.pauseCandidate(R.create(['x']), 'x'), null);
});
test('l’état se sauvegarde et se recharge (JSON) sans perte', function () {
  var s = play(R.create(['a', 'b', 'c']), [false, true]);
  var back = JSON.parse(JSON.stringify(s));
  assert.deepStrictEqual(R.current(back), R.current(s));
  assert.deepStrictEqual(play(back, [true, true]), play(s, [true, true]));
});
test('exercice vide → terminé tout de suite', function () { assert.strictEqual(R.current(R.create([])), null); });
test('raté au test à froid puis juste en reprise : revient quand même demain', function () {
  var item = S.newItem('2027-01-01');
  var s = play(R.create(['x']), [false]);
  // Le premier tour est enregistré dans le calendrier, pas la reprise.
  item = S.review(item, s.first.x, '2027-01-02');
  s = play(R.pauseDone(s), [true]);
  assert.strictEqual(item.due, '2027-01-03');
  assert.strictEqual(item.history.length, 1);
});

console.log('\nClavier grec');

function typeKeys(keys, init) {
  var s = init || { value: '', start: 0, end: 0, shift: 'off', dead: null };
  keys.forEach(function (k) { s = K.apply(s, k); });
  return s;
}
test('lettres simples', function () { assert.strictEqual(typeKeys(['κ', 'α', 'φ', 'ε', 'ς']).value, 'καφες'); });
test('΄ puis voyelle → voyelle accentuée, pour les 7 voyelles', function () {
  var out = ['α', 'ε', 'η', 'ι', 'ο', 'υ', 'ω'].map(function (v) { return typeKeys(['ACCENT', v]).value; });
  assert.deepStrictEqual(out, ['ά', 'έ', 'ή', 'ί', 'ό', 'ύ', 'ώ']);
});
test('΄ puis consonne → consonne seule, accent oublié', function () {
  var s = typeKeys(['ACCENT', 'κ']);
  assert.strictEqual(s.value, 'κ'); assert.strictEqual(s.dead, null);
});
test('΄ deux fois → annulé', function () { assert.strictEqual(typeKeys(['ACCENT', 'ACCENT', 'α']).value, 'α'); });
test('⇧ + ΄ (¨) puis ι / υ → ϊ ϋ', function () {
  assert.strictEqual(typeKeys(['SHIFT', 'ACCENT', 'ι']).value, 'ϊ');
  assert.strictEqual(typeKeys(['SHIFT', 'ACCENT', 'υ']).value, 'ϋ');
});
test('⇧ : une seule majuscule', function () { assert.strictEqual(typeKeys(['SHIFT', 'ε', 'ν']).value, 'Εν'); });
test('⇧ deux fois : majuscules verrouillées, trois fois : retour', function () {
  assert.strictEqual(typeKeys(['SHIFT', 'SHIFT', 'κ', 'α', 'ι']).value, 'ΚΑΙ');
  assert.strictEqual(typeKeys(['SHIFT', 'SHIFT', 'SHIFT', 'κ']).value, 'κ');
});
test('majuscule accentuée : ⇧ ΄ donne ¨, donc ΄ puis ⇧ puis voyelle', function () {
  assert.strictEqual(typeKeys(['ACCENT', 'SHIFT', 'ε']).value, 'Έ');
});
test('ς en majuscule → Σ', function () { assert.strictEqual(typeKeys(['SHIFT', 'ς']).value, 'Σ'); });
test('insertion à l’endroit du curseur', function () {
  var s = typeKeys(['ε'], { value: 'καφς', start: 3, end: 3 });
  assert.strictEqual(s.value, 'καφες'); assert.strictEqual(s.start, 4);
});
test('une lettre remplace la sélection', function () {
  var s = typeKeys(['ο'], { value: 'καφές', start: 1, end: 2 });
  assert.strictEqual(s.value, 'κοφές');
});
test('⌫ efface avant le curseur, ou la sélection, ou annule un accent en attente', function () {
  assert.strictEqual(typeKeys(['BACK'], { value: 'καφές', start: 2, end: 2 }).value, 'κφές');
  assert.strictEqual(typeKeys(['BACK'], { value: 'καφές', start: 1, end: 3 }).value, 'κές');
  assert.strictEqual(typeKeys(['BACK'], { value: '', start: 0, end: 0 }).value, '');
  var s = typeKeys(['ACCENT', 'BACK'], { value: 'κ', start: 1, end: 1 });
  assert.strictEqual(s.value, 'κ'); assert.strictEqual(s.dead, null);
});
test('espace et ponctuation, dont le ; grec', function () {
  assert.strictEqual(typeKeys(['τ', 'ι', 'SPACE', 'κ', 'ι', ';']).value, 'τι κι;');
});
test('disposition : 24 lettres, ς, ΄, ⇧, ⌫, espace, ; , . !', function () {
  var keys = [].concat.apply([], K.ROWS);
  var letters = keys.filter(function (k) { return /^[α-ω]$/.test(k) && k !== 'ς'; });
  assert.strictEqual(letters.length, 24);
  ['ς', 'ACCENT', 'SHIFT', 'BACK', 'SPACE', ';', ',', '.', '!'].forEach(function (k) { assert.ok(keys.indexOf(k) !== -1, k); });
});
test('le clavier tapé passe la vérification des réponses', function () {
  var s = typeKeys(['SHIFT', 'ε', 'ν', 'τ', 'ACCENT', 'α', 'ξ', 'ε', 'ι', ',', 'SPACE',
                    'ε', 'ν', 'τ', 'ACCENT', 'α', 'ξ', 'ε', 'ι', '!']);
  assert.strictEqual(s.value, 'Εντάξει, εντάξει!');
  assert.ok(C.check(s.value + ' Ο καφές είναι κέρασμα.', line(5)).ok);
});

console.log('\nSauvegarde : une progression existante est gardée');

test('phrases vraies effacées, tout le reste de la progression est gardé', function () {
  var old = {
    version: 1, onboarded: true,
    items: { atomo: { stage: 2, due: '2027-01-11', learned: '2027-01-01', history: [{ d: '2027-01-02', ok: true }, { d: '2027-01-04', ok: true }] } },
    lessonsDone: { 'alpha-1': '2027-01-01' }, newLessonOn: '2027-01-01',
    days: { '2027-01-02': { tested: 5, correct: 4 } },
    finalTest: { passedOn: null, attempts: [] },
    sentences: [{ d: '2027-01-01', el: 'Μετά, κάτι.', fr: '' }],
    settings: { voiceURI: 'x', rate: 0.8, answerMode: 'speak' }
  };
  var m = ST.merge(JSON.parse(JSON.stringify(old)));
  ['version', 'onboarded', 'items', 'lessonsDone', 'days', 'finalTest', 'settings'].forEach(function (k) {
    assert.deepStrictEqual(m[k], old[k], k);
  });
  assert.strictEqual(m.sentences, undefined);
  assert.deepStrictEqual(m.transforms, {});
  assert.strictEqual(m.quiz, null);
  assert.strictEqual(m.session, null);
  assert.strictEqual(m.lessonProgress, null);
});
test('une séance en cours sauvegardée se recharge', function () {
  var sess = { day: '2027-01-05', phase: 'test', test: play(R.create(['a', 'b']), [false]), lessonId: null };
  var m = ST.merge(JSON.parse(JSON.stringify({ version: 1, items: {}, session: sess, lessonProgress: { id: 'alpha-2', step: 2, ex: null } })));
  assert.deepStrictEqual(m.session, sess);
  assert.strictEqual(m.lessonProgress.step, 2);
});

console.log('\nMes mots');

var W = require('../js/words.js');
var H = require('../js/hints.js');
var WX = W.build(G);
function toks(text, bad) { return C.basic(text).split(' ').map(function (k) { return { k: k, ok: (bad || []).indexOf(k) === -1 }; }); }
function series(recs, o) { return W.pickSeries(WX, recs, Object.assign({ side: 'd', max: 10, today: '2027-01-09' }, o), Math.random); }
function answers(list) { return list.reduce(function (r, x) { return W.record(r, x[0], x[1], x[2]); }, null); }
var ALL = {}; G.course.forEach(function (id) { ALL[id] = '2027-01-01'; });

test('identifiants uniques, et aucun ne ressemble à une réplique', function () {
  assert.strictEqual(new Set(WX.list.map(function (w) { return w.id; })).size, WX.list.length);
  G.course.forEach(function (l) { (G.lessons[l].lines || []).forEach(function (x) { assert.ok(!WX.byId[x.id], x.id); }); });
  Object.keys(G.words).forEach(function (l) { assert.ok(G.lessons[l], l); });
});
test('chaque mot des dialogues est dans la collection, débloqué au plus tard dans cette leçon', function () {
  var names = G.names.map(C.basic);
  G.course.forEach(function (lid, n) {
    (G.lessons[lid].lines || []).forEach(function (x) {
      var t = toks(C.reference(x));
      W.spot(WX, t).forEach(function (s) {
        if (!s.id) { assert.ok(names.indexOf(t[s.from].k) !== -1, x.id + ' : ' + t[s.from].k); return; }
        assert.ok(G.course.indexOf(WX.byId[s.id].lesson) <= n, x.id + ' : ' + s.id);
      });
    });
  });
});
test('dialogue : 5 mots à apprendre, vus pour la première fois dans cette leçon et présents dans ses répliques', function () {
  var n = 0;
  G.course.forEach(function (lid) {
    var l = G.lessons[lid];
    if (!l.lines) return;
    n++;
    assert.strictEqual(new Set(l.keep).size, 5, lid);
    var text = ' ' + l.lines.map(function (x) { return C.basic(C.reference(x)); }).join(' | ') + ' ';
    l.keep.forEach(function (id) {
      var w = WX.byId[id];
      assert.ok(w && w.lesson === lid && w.learn === lid && w.quick, lid + ' : ' + id);
      assert.ok(text.indexOf(' ' + C.basic(w.say) + ' ') !== -1, lid + ' : ' + w.say);
    });
    WX.list.forEach(function (w) { if (w.learn === lid) assert.ok(l.keep.indexOf(w.id) !== -1, w.id); });
  });
  assert.strictEqual(n, 11);
});
// Chaque réplique avec ses morceaux et ses trous possibles, comme dans l'application.
function eachGap(fn) {
  G.course.forEach(function (lid, n) {
    (G.lessons[lid].lines || []).forEach(function (x) {
      var u = W.pieces(WX, C.reference(x), G.names);
      fn(x, u, W.gapWords(WX, u, lid, G.course, x.gap, {}), n);
    });
  });
}
test('phrases à trou : chaque réplique en a un, toujours un mot appris, sous sa forme apprise', function () {
  eachGap(function (x, u, g, n) {
    assert.ok(g.length, x.id);
    g.forEach(function (i) {
      var w = WX.byId[u[i].id];
      assert.ok(w.learn && G.course.indexOf(w.learn) <= n, x.id + ' : ' + u[i].word);
      assert.ok(w.id === x.gap || C.basic(w.say) === C.basic(u[i].word), x.id + ' : ' + u[i].word);
    });
    assert.strictEqual(new Set(g).size, g.length);
  });
});
test('phrases à trou : le bon mot est juste, un autre est faux, l’accent est toléré', function () {
  eachGap(function (x, u, g) {
    [g.slice(0, 1), g.slice(0, 2).sort(function (a, b) { return a - b; })].forEach(function (gaps) {
      var right = gaps.map(function (i) { return u[i].word; }).join(' ');
      var r = W.checkGaps(u, gaps, right, x);
      assert.ok(r.r.level === 'exact' && r.answer === C.reference(x), x.id);
      assert.ok(r.words.every(function (w) { return w.ok; }), x.id);
      assert.ok(W.checkGaps(u, gaps, C.stripAccents(right).toLowerCase(), x).r.ok, x.id + ' sans accents');
      assert.ok(W.checkGaps(u, gaps, C.reference(x), x).r.ok, x.id + ' : phrase entière');
      var bad = W.checkGaps(u, gaps, 'ψψψ', x);
      assert.ok(!bad.r.ok && !bad.words[0].ok, x.id);
      // La réponse gardée est relue plus tard avec la seule réplique : même verdict.
      assert.ok(C.check(r.answer, x).ok && !C.check(bad.answer, x).ok, x.id);
    });
  });
});
test('phrases à trou : deux mots manquants, un seul juste → seul l’autre compte faux', function () {
  var x = G.lessons['dlg-1'].lines[2], u = W.pieces(WX, C.reference(x), G.names);
  var r = W.checkGaps(u, [0, 1], 'δύο νερό', x);
  assert.ok(!r.r.ok);
  assert.strictEqual(r.words.map(function (w) { return w.id + w.ok; }).join(), 'dyotrue,evrofalse');
});
test('phrases à trou : l’explication d’une erreur fréquente reste donnée', function () {
  var x = G.lessons['dlg-1'].lines[1], u = W.pieces(WX, C.reference(x), G.names);
  assert.strictEqual(u[2].word, 'καφέ');
  assert.ok(/perd son -ς/.test(W.checkGaps(u, [2], 'καφές', x).r.messages.join()));
});
test('phrases transformées : seul le mot changé manque, et c’est un mot de la collection qu’on peut apprendre', function () {
  var n = 0;
  G.course.forEach(function (lid) {
    (G.lessons[lid].transforms || []).forEach(function (t) {
      var u = W.pieces(WX, C.reference(t), G.names), g = W.swapGap(WX, u, t.swap[1]);
      if (g === null) return;
      n++;
      assert.ok(C.basic(u[g].word).split(' ').indexOf(C.basic(t.swap[1])) !== -1, t.id);   // « με » dans « με λένε »
      assert.ok(W.checkGaps(u, [g], u[g].word, t).r.ok, t.id);
      assert.ok(!W.checkGaps(u, [g], C.basic(u[g].word).replace(C.basic(t.swap[1]), C.basic(t.swap[0])), t).r.ok, t.id);
    });
  });
  assert.strictEqual(n, 41);
});
test('une carte rapide ne demande jamais une forme jamais vue', function () {
  var words = [], text = '';
  G.course.forEach(function (lid) {
    (G.lessons[lid].words || []).forEach(function (w) { words.push(C.basic(w.el)); });
    (G.lessons[lid].lines || []).forEach(function (x) { text += ' ' + C.basic(C.reference(x)) + ' |'; });
    WX.list.filter(function (w) { return w.learn === lid && w.quick; }).forEach(function (w) {
      var f = C.basic(w.say);
      assert.ok(words.indexOf(f) !== -1 || text.indexOf(' ' + f + ' ') !== -1, w.id + ' : ' + w.say);
    });
  });
});
test('deux cartes rapides n’ont jamais la même question', function () {
  var q = WX.list.filter(function (w) { return w.quick && w.learn; }).map(function (w) { return w.ask; });
  assert.strictEqual(new Set(q).size, q.length);
});
test('débloqués : seulement les leçons faites ; un mot seulement lu est découvert avant d’être demandé', function () {
  var done = { 'alpha-1': '2027-01-01' };
  var open = WX.list.filter(function (w) { return W.unlocked(w, done); });
  assert.strictEqual(open.length, G.lessons['alpha-1'].words.length);
  var s = series({}, { done: done });
  assert.strictEqual(s.ids.slice().sort().join(), 'atomo,kano,kati,komma,meta,moketa,nota,tokio');
  assert.strictEqual(s.fresh.length, 3);
  assert.deepStrictEqual(s.ids.slice(-3), s.fresh, 'découverts d’abord, demandés à la fin');
  var found = {}; s.fresh.forEach(function (id) { found[id] = '2027-01-02'; });
  assert.strictEqual(series({}, { done: done, found: found }).fresh.length, 0);
  assert.strictEqual(W.status(WX.byId.kano, null, done, { kano: '2027-01-02' }), 'learning');
  assert.strictEqual(W.status(WX.byId.kalimera, null, done, { kalimera: '2027-01-02' }), 'locked');
  assert.strictEqual(W.status(WX.byId.kano, null, done), 'read');
  assert.strictEqual(W.status(WX.byId.kalimera, null, done), 'locked');
  assert.deepStrictEqual(series({}, { done: {} }).ids, []);
});
test('phrase ratée : seul le mot manquant est compté faux', function () {
  var r = C.wordResults('Το Παρίσι είναι μεγαλο! αρέσει;', 'Το Παρίσι είναι μεγάλο! Σου αρέσει;');
  var c = W.credit(WX, r);
  assert.strictEqual(c.parisi, true);
  assert.strictEqual(c.megalos, true);   // accent oublié : toléré, comme partout
  assert.strictEqual(c.aresei, false);
});
test('une orthographe acceptée compte pour son mot (μπίρα → μπύρα)', function () {
  G.course.forEach(function (l) {
    (G.lessons[l].words || []).forEach(function (w) {
      (w.alts || []).forEach(function (a) {
        assert.strictEqual(W.credit(WX, C.wordResults(a, C.check(a, w).matched))[w.id], true, a);
      });
    });
  });
});
test('« με λένε » passe avant « με » ; un mot présent deux fois doit être juste deux fois', function () {
  assert.deepStrictEqual(W.credit(WX, toks('Με λένε Κλερ')), { 'me-lene': true });
  var t = toks('ναι ναι'); t[1].ok = false;
  assert.deepStrictEqual(W.credit(WX, t), { nai: false });
});
test('une moitié maîtrisée : 3 justes de suite, 2 jours, sans indice', function () {
  var a = '2027-01-01', b = '2027-01-02';
  function e(l) { return W.sideMastered(W.half(answers(l), 'e')); }
  assert.ok(e([[true, a, 'e'], [true, a, 'e'], [true, b, 'e']]));
  assert.ok(e([[false, a, 'e'], [true, a, 'e'], [true, a, 'e'], [true, b, 'e']]), 'une ancienne erreur ne bloque pas');
  assert.ok(!e([[true, a, 'e'], [true, b, 'e']]), 'deux réponses');
  assert.ok(!e([[true, a, 'e'], [true, a, 'e'], [true, a, 'e']]), 'un seul jour');
  assert.ok(!e([[true, a, 'e'], [true, a, 'e'], [true, b, 'e'], [false, b, 'e']]), 'raté ensuite');
  assert.ok(!e([[true, a, 'e'], [true, b, 'e'], [true, b, 'h']]), 'avec indice');
  assert.ok(e([[true, a, 'e'], [true, b, 'e'], [true, b, 'e'], [true, b, 'e'], [true, b, 'e']]), 'plusieurs le même jour');
});
test('un mot est maîtrisé seulement si on sait le dire et l’écrire', function () {
  var a = '2027-01-01', b = '2027-01-02';
  var write = [[true, a, 'e'], [true, a, 'e'], [true, b, 'e']], say = [[true, a, 'o'], [true, a, 'c'], [true, b, 'c']];
  assert.ok(!W.mastered(answers(write)));
  assert.ok(!W.mastered(answers(say)));
  assert.ok(W.mastered(answers(write.concat(say))));
  assert.ok(!W.mastered(answers(write.concat(say, [[false, b, 'o']]))));
  assert.ok(!W.mastered(null));
  var w = answers([[true, a, 'o'], [false, a, 'e']]);
  assert.strictEqual(W.percent(w.d), 100);
  assert.strictEqual(W.percent(w.e), 0);
});
test('ce qui manque à une moitié', function () {
  var a = '2027-01-01', b = '2027-01-02';
  function m(l) { var x = W.missing(l.length ? answers(l).e : null); return x.left + (x.otherDay ? ' autre jour' : ''); }
  assert.strictEqual(m([]), '3');
  assert.strictEqual(m([[true, a, 'e']]), '2');
  assert.strictEqual(m([[true, a, 'e'], [true, a, 'e']]), '1 autre jour');
  assert.strictEqual(m([[true, a, 'e'], [true, b, 'e']]), '1');
  assert.strictEqual(m([[true, a, 'e'], [true, a, 'e'], [true, a, 'e']]), '1 autre jour');
  assert.strictEqual(m([[true, a, 'e'], [true, a, 'e'], [true, b, 'e']]), '0');
});
test('pourcentage sur toutes les réponses, 20 gardées', function () {
  var l = [], i;
  for (i = 0; i < 15; i++) l.push([false, '2027-01-01', 'e']);
  for (i = 0; i < 10; i++) l.push([true, '2027-01-02', 'e']);
  var r = answers(l).e;
  assert.strictEqual(W.percent(r), 40);
  assert.strictEqual(r.h.length, 20);
});
test('ancien suivi : chaque réponse va dans sa moitié, une seule fois', function () {
  var d = '2027-01-01';
  var old = { atomo: { n: 5, k: 4, w: true, f: d, h: [{ d: d, ok: true, m: 'a' }, { d: d, ok: true, m: 'e' }, { d: d, ok: false, m: 'o' }, { d: d, ok: true, m: 'c' }, { d: d, ok: true, m: 'h' }] } };
  var s = W.split(old);
  assert.strictEqual(s.atomo.e.h.map(function (x) { return x.m; }).join(''), 'aeh');
  assert.strictEqual(s.atomo.d.h.map(function (x) { return x.m; }).join(''), 'aoc');
  assert.strictEqual(W.percent(s.atomo.d), 67);
  assert.deepStrictEqual(W.split(s), s);
});
test('série : 10 mots, sans doublon, les moins maîtrisés d’abord, 3 nouveaux au plus', function () {
  var recs = {}, good = answers([[true, '2027-01-01', 'o'], [true, '2027-01-01', 'c'], [true, '2027-01-02', 'c']]);
  WX.list.forEach(function (w) { recs[w.id] = good; });
  recs.nero = answers([[false, '2027-01-01', 'o']]);
  delete recs.krasi;
  for (var k = 0; k < 20; k++) {
    var s = series(recs, { done: ALL });
    assert.strictEqual(new Set(s.ids).size, 10);
    assert.strictEqual(s.fresh.length, 3);
    assert.ok(s.ids.indexOf('nero') !== -1 && s.ids.indexOf('krasi') !== -1);
    s.ids.forEach(function (id) { assert.ok(WX.byId[id].quick, id); });
  }
});
test('série : dire et écrire se choisissent séparément ; un mot qui attend demain laisse sa place', function () {
  var recs = {}, all = {}, e3 = [[true, '2027-01-01', 'e'], [true, '2027-01-01', 'e'], [true, '2027-01-02', 'e']];
  WX.list.forEach(function (w) { all[w.id] = '2027-01-01'; recs[w.id] = answers(e3); });
  recs.nero = answers(e3.concat([[true, '2027-01-01', 'c'], [true, '2027-01-02', 'c'], [true, '2027-01-03', 'c']]));
  assert.ok(series(recs, { done: ALL, found: all }).ids.indexOf('nero') === -1);
  recs = {}; WX.list.forEach(function (w) { recs[w.id] = answers([[true, '2027-01-08', 'e']]); });
  recs.nero = answers([[true, '2027-01-09', 'e'], [true, '2027-01-09', 'e']]);
  assert.ok(series(recs, { done: ALL, found: all, side: 'e' }).ids.indexOf('nero') === -1);
});
test('tout le dictionnaire peut être maîtrisé avec le seul entraînement, sauf θα, σε et les articles', function () {
  var recs = {}, found = {}, day = '2027-01-01', n = 0;
  ['d', 'e'].forEach(function (side) {
    for (var i = 0; i < 400; i++) {
      if (i % 5 === 0) day = S.addDays(day, 1);
      var c = W.counts(WX, recs, ALL);
      if (!(side === 'd' ? c.leftD : c.leftE)) break;
      var s = series(recs, { done: ALL, found: found, side: side, today: day });
      s.fresh.forEach(function (id) { found[id] = day; });
      s.ids.forEach(function (id) { recs[id] = W.record(recs[id], n++ % 7 !== 0, day, side === 'd' ? 'c' : 'e'); });
    }
  });
  var end = W.counts(WX, recs, ALL);
  assert.ok(end.both > 0.9 * (end.total - 3), JSON.stringify(end));
  assert.strictEqual(WX.list.filter(function (w) { return !w.quick; }).length, 3);
});
test('écrire un mot seul : la forme de la leçon et ses variantes sont justes, avec au moins deux indices', function () {
  WX.list.filter(function (w) { return w.quick; }).forEach(function (w) {
    var spec = { kind: 'word', el: w.say, article: w.say === w.el ? w.article : null, alts: w.also };
    assert.ok(C.check(w.say, spec).ok, w.id);
    w.also.forEach(function (a) { assert.ok(C.check(a, spec).ok, w.id + ' : ' + a); });
    var hs = H.list(spec);
    assert.ok(hs.length >= 2, w.id);
    hs.forEach(function (x) { assert.ok(!C.check(x.text, spec).ok, w.id + ' : ' + x.text); });
    assert.ok(!/[α-ωά-ώ]/i.test(H.sound(w.say)), w.id + ' ' + H.sound(w.say));
  });
  assert.ok(!C.check('ελληνικός', { kind: 'word', el: 'ελληνικό' }).ok);
});
test('son généré : le même que les indices écrits à la main', function () {
  var diff = [];
  G.course.forEach(function (l) { (G.lessons[l].words || []).filter(function (w) { return w.keep; }).forEach(function (w) {
    if (H.sound(w.el).toLowerCase() !== (w.sound || w.hint).toLowerCase()) diff.push(w.id);
  }); });
  assert.deepStrictEqual(diff, ['meta']);   // è écrit « é » à la main
  assert.strictEqual(H.sound('συγγνώμη'), 'sighNOmi');
  assert.strictEqual(H.sound('Πώς σε λένε;'), 'pos sè LÈnè');
  assert.strictEqual(H.gaps('με λένε'), 'μ _   λ _ ν _');
});
test('accueil : comptes des mots maîtrisés et restants', function () {
  var done = { 'alpha-1': '2027-01-01' };
  var e3 = [[true, '2027-01-01', 'e'], [true, '2027-01-01', 'e'], [true, '2027-01-02', 'e']];
  assert.deepStrictEqual(W.counts(WX, { nota: answers(e3) }, done), { total: 8, both: 0, d: 0, e: 1, leftD: 8, leftE: 7 });
  assert.deepStrictEqual(W.counts(WX, {}, {}), { total: 0, both: 0, d: 0, e: 0, leftD: 0, leftE: 0 });
});
test('ancienne sauvegarde : l’historique est repris sans rien changer au reste', function () {
  var items = { atomo: { stage: 1, history: [{ d: '2027-01-02', ok: true }, { d: '2027-01-05', ok: false }] }, 'kaf-1': { stage: 0, history: [{ d: '2027-01-05', ok: true }] } };
  var before = JSON.stringify(items), w = W.fromHistory(WX, items);
  assert.deepStrictEqual(Object.keys(w), ['atomo']);
  assert.strictEqual(W.percent(w.atomo.d), 50);
  assert.strictEqual(W.percent(w.atomo.e), 50);
  assert.strictEqual(JSON.stringify(items), before);
  assert.strictEqual(ST.merge({ version: 1, items: items }).words, null);
});

console.log('\nIndices');

test('mot à trous : une lettre ou un son sur deux, un trait par lettre cachée', function () {
  assert.strictEqual(H.gaps('γκαρσόνι'), 'γκ _ ρ _ ό _ ι');
  assert.strictEqual(H.gaps('και'), 'κ _ _');
  assert.strictEqual(H.gaps('μπουζούκι'), 'μπ _ _ ζ _ _ κ _');
});
test('phrase : premières lettres, moitiés, puis un mot manquant', function () {
  assert.strictEqual(H.firstLetters('Καλημέρα! Τι θα πάρετε;'), 'Κ…! Τ… θ… π…;');
  assert.strictEqual(H.firstLetters('Τότε… μόνο νερό. Ναι.'), 'Τ… μ… ν… Ν…');
  assert.strictEqual(H.halves('Καλημέρα! Τι θα πάρετε;'), 'Καλη…! Τι θα πάρ…;');
  assert.strictEqual(H.oneMissing('Καλημέρα! Τι θα πάρετε;'), '____! Τι θα πάρετε;');
});
test('les 30 mots gardés ont un son et un conseil, dont chaque lettre citée est dans le mot', function () {
  var n = 0;
  G.course.forEach(function (l) { (G.lessons[l].words || []).filter(function (w) { return w.keep; }).forEach(function (w) {
    n++;
    assert.ok((w.sound || w.hint) && w.tip, w.id);
    (w.tip.match(/[α-ω]+/g) || []).forEach(function (x) {
      assert.ok(C.stripAccents(w.el).indexOf(x) !== -1, w.id + ' : ' + x);
    });
  }); });
  assert.strictEqual(n, 30);
});
test('aucun indice ne donne la réponse complète', function () {
  G.course.forEach(function (l) {
    (G.lessons[l].words || []).filter(function (w) { return w.keep; }).forEach(function (w) {
      H.list({ kind: 'word', el: w.el, sound: w.sound || w.hint, tip: w.tip }).forEach(function (x) { assert.ok(!C.check(x.text, w).ok, w.id); });
    });
    (G.lessons[l].lines || []).forEach(function (x) {
      var hs = H.list({ kind: 'line', audio: C.reference(x) });
      assert.strictEqual(hs.length, 3);
      hs.forEach(function (y) { assert.ok(!C.check(y.text, x).ok, x.id + ' : ' + y.text); });
    });
  });
});
test('juste avec un indice : revient demain, puis retrouve son intervalle', function () {
  var it = { stage: 2, due: '2027-01-10', learned: '2027-01-01', history: [{ d: '2027-01-03', ok: true }] };
  var a = S.review(it, true, '2027-01-10', true);
  assert.strictEqual(a.due, '2027-01-11');
  assert.ok(!S.isProducible(a));
  var b = S.review(a, true, '2027-01-11');
  assert.strictEqual(b.due, '2027-01-18');
  assert.ok(S.isProducible(b));
  assert.strictEqual(S.review(S.newItem('2027-01-01'), true, '2027-01-02', true).due, '2027-01-03');
  assert.strictEqual(S.review(it, false, '2027-01-10', true).stage, 0);
});
test('un indice ne casse pas « acquis » et ne le donne pas', function () {
  function h() { return { history: Array.prototype.slice.call(arguments).map(function (x) { return { d: x[0], ok: true, h: x[1] }; }) }; }
  assert.ok(!S.isSolid(h(['2027-01-02', false], ['2027-01-12', true])));
  assert.ok(S.isSolid(h(['2027-01-02', false], ['2027-01-12', true], ['2027-01-13', false])));
});
test('dire : l’indice donne seulement le premier son', function () {
  assert.strictEqual(H.first({ kind: 'word', sound: 'garSOni' })[0].text, 'Commence par [g…]');
  assert.strictEqual(H.first({ kind: 'word', sound: 'KSÈnos' })[0].text, 'Commence par [ks…]');
  assert.strictEqual(H.first({ kind: 'line', audio: 'Έναν καφέ' })[0].text, 'Έ…');
  G.course.forEach(function (l) {
    (G.lessons[l].words || []).filter(function (w) { return w.keep; }).forEach(function (w) { assert.ok(H.first({ kind: 'word', sound: w.sound || w.hint })[0].text, w.id); });
    (G.lessons[l].lines || []).forEach(function (x) { assert.ok(H.first({ kind: 'line', audio: C.reference(x) })[0].text, x.id); });
  });
});

test('aucune fonction de l’application n’est définie deux fois', function () {
  fs.readdirSync(path.join(root, 'js')).forEach(function (f) {
    var names = fs.readFileSync(path.join(root, 'js', f), 'utf8').match(/^  function \w+/gm) || [];
    names.forEach(function (n, i) { assert.strictEqual(names.indexOf(n), i, f + ' :' + n); });
  });
});

console.log('\nDire et écrire');

test('jamais les deux défis d’un élément le même jour : dire d’abord, écrire le lendemain', function () {
  var it = { x: S.newItem(D1), 'x:dire': S.newItem(D1) };
  assert.deepStrictEqual(S.dueIds(it, D2), ['x:dire']);
  it['x:dire'] = S.review(it['x:dire'], false, D2);
  assert.deepStrictEqual(S.dueIds(it, D2), []);
  assert.deepStrictEqual(S.dueIds(it, '2027-01-03'), ['x'], 'le plus en retard passe');
  it.x = S.review(it.x, true, '2027-01-03');
  assert.deepStrictEqual(S.dueIds(it, '2027-01-03'), []);
  assert.deepStrictEqual(S.dueIds(it, '2027-01-04'), ['x:dire']);
});
test('raté à l’écrit : seul « écrire » recule', function () {
  var it = { x: { stage: 3, due: D2, learned: D1, history: [] }, 'x:dire': { stage: 3, due: '2027-01-20', learned: D1, history: [] } };
  it.x = S.review(it.x, false, D2);
  assert.strictEqual(it.x.due, '2027-01-03');
  assert.strictEqual(it['x:dire'].due, '2027-01-20');
});
test('la séance montre d’abord ce qu’il faut dire, puis ce qu’il faut écrire', function () {
  var it = { a: { due: D1, history: [] }, 'b:dire': { due: D2, history: [] }, 'c:dire': { due: D1, history: [] } };
  assert.deepStrictEqual(S.dueIds(it, D2), ['c:dire', 'b:dire', 'a']);
});
test('120 jours simulés : jamais les deux le même jour, aucun défi oublié', function () {
  var it = {}, seed = 7, seen = {};
  function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  for (var i = 0; i < 30; i++) { it['w' + i] = S.newItem(D1); it['w' + i + ':dire'] = S.newItem(D1); }
  for (var n = 1; n <= 120; n++) {
    var day = S.addDays(D1, n), due = S.dueIds(it, day);
    assert.strictEqual(new Set(due.map(S.base)).size, due.length);
    due.forEach(function (k) {
      assert.ok(S.daysBetween(it[k].due, day) <= 1, k + ' attend plus d’un jour');
      it[k] = S.review(it[k], rnd() < 0.7, day); seen[k] = true;
    });
    assert.deepStrictEqual(S.dueIds(it, day), []);
  }
  assert.strictEqual(Object.keys(seen).length, 60);
});
test('ancienne progression : deux calendriers au même niveau, séance en cours gardée', function () {
  var st = { items: { a: { stage: 2, due: D2, learned: D1, history: [{ d: D1, ok: true }] }, b: S.newItem(D1), c: S.newItem(D1) },
             session: { day: D2, test: { items: ['a', 'b', 'c'], round: 1, queue: ['a', 'b', 'c'], pos: 1, missed: [], first: { a: true }, paused: false } }, quiz: null };
  var before = JSON.stringify(st.items.a);
  assert.ok(S.split(st));
  assert.strictEqual(JSON.stringify(st.items.a), before);
  assert.strictEqual(JSON.stringify(st.items['a:dire']), before);
  assert.notStrictEqual(st.items['a:dire'], st.items.a);
  assert.deepStrictEqual(st.session.test.queue, ['a', 'b:dire', 'c:dire']);
  var after = JSON.stringify(st);
  assert.ok(!S.split(st));
  assert.strictEqual(JSON.stringify(st), after);
});
test('test rapide : un élément déjà vu aujourd’hui garde la forme du jour', function () {
  var st = fresh(); learnt(st, 'alpha-1', D1);
  st.items.atomo = S.review(st.items.atomo, true, D2);
  st.items['nota:dire'] = S.review(st.items['nota:dire'], true, D2);
  for (var k = 0; k < 30; k++) {
    var q = S.quizItems(idsOf('alpha-1'), st.items, [], Math.random, D2);
    assert.ok(q.indexOf('atomo') !== -1 && q.indexOf('nota:dire') !== -1);
  }
});

console.log('\nTextes');console.log('\nTextes');

function read(t) { return W.readText(WX, t.el, G.nearForms, G.names.concat(G.textNames)); }
test('un texte après l’alphabet 6, puis un après chaque dialogue', function () {
  assert.strictEqual(G.texts.map(function (t) { return t.after; }).join(), G.course.slice(G.course.indexOf('alpha-6')).join());
  assert.strictEqual(new Set(G.texts.map(function (t) { return t.id; })).size, G.texts.length);
});
test('les morceaux à toucher redonnent exactement le texte, sans ponctuation dans les mots', function () {
  G.texts.forEach(function (t) {
    var u = read(t);
    assert.strictEqual(u.map(function (x) { return x.before + x.word + x.after; }).join(' '), t.el, t.id);
    u.forEach(function (x) { assert.ok(/^\p{L}.*\p{L}$|^\p{L}$/u.test(x.word) && !/[«».!?:;…]/.test(x.word), t.id + ' : ' + x.word); });
  });
});
test('formes proches : le mot existe, et la forme n’est pas déjà connue ni inutile', function () {
  var all = G.texts.map(function (t) { return ' ' + C.basic(t.el) + ' '; }).join('');
  Object.keys(G.nearForms).forEach(function (f) {
    assert.ok(WX.byId[G.nearForms[f]], f);
    assert.ok(!WX.single[f], f + ' est déjà dans la collection');
    assert.ok(all.indexOf(' ' + f + ' ') !== -1, f);
  });
});
test('dès le premier dialogue, au moins 75 % des mots d’un texte sont déjà débloqués', function () {
  G.texts.forEach(function (t, n) {
    var max = G.course.indexOf(t.after);
    var u = read(t).filter(function (x) { return !x.name; });
    var ok = u.filter(function (x) { return x.id && G.course.indexOf(WX.byId[x.id].lesson) <= max; }).length;
    assert.ok(ok / u.length >= (n ? 0.75 : 0.45), t.id + ' : ' + Math.round(100 * ok / u.length) + ' %');
  });
});
test('ancienne sauvegarde : aucun texte lu, le reste est gardé', function () {
  assert.deepStrictEqual(ST.merge({ version: 1, items: {}, words: { a: 1 } }).texts, {});
  assert.deepStrictEqual(ST.merge({ version: 1, items: {}, words: { a: 1 } }).words, { a: 1 });
});

console.log('\nAudio et hors ligne');

var AL = require('../tools/audio-list.js');
vm.runInContext(fs.readFileSync(path.join(root, 'content/audio.js'), 'utf8'), sandbox);
var FIX = ' — lancez : tools\\voice\\venv\\Scripts\\python tools\\make-audio.py';
test('chaque mot et chaque réplique a son audio, normal et lent', function () {
  AL.texts(G).forEach(function (t) {
    var n = G.audio[t];
    assert.ok(n, 'pas d’audio pour « ' + t + ' »' + FIX);
    ['n', 'l'].forEach(function (s) {
      var f = path.join(root, 'audio', n + '-' + s + '.mp3');
      assert.ok(fs.existsSync(f) && fs.statSync(f).size > 3000, 'fichier manquant ou vide : ' + n + '-' + s + '.mp3' + FIX);
    });
  });
});
test('aucun audio en trop, et chaque texte a son propre fichier', function () {
  var names = Object.keys(G.audio).map(function (t) { return G.audio[t]; });
  assert.strictEqual(new Set(names).size, names.length);
  assert.deepStrictEqual(Object.keys(G.audio).sort(), AL.texts(G).sort());
  assert.strictEqual(fs.readdirSync(path.join(root, 'audio')).filter(function (f) { return /\.mp3$/.test(f); }).length, names.length * 2);
});
test('νότα commence par la lettre grecque ν (U+03BD)', function () {
  assert.strictEqual(word('nota').el.codePointAt(0), 0x3BD);
  assert.ok(/^nota-/.test(G.audio['νότα']));
});
test('tous les fichiers de l’application sont gardés pour le mode hors ligne', function () {
  var sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  var html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  var used = (html.match(/(?:src|href)="((?:js|css|fonts|content)\/[^"]+)"/g) || []).map(function (m) { return m.split('"')[1]; });
  assert.ok(used.length > 8);
  used.concat('content/audio.js').forEach(function (f) { assert.ok(sw.indexOf("'" + f + "'") !== -1, f); });
  (sw.match(/'(?:js|css|fonts|content)\/[^']+'/g) || []).forEach(function (f) { assert.ok(fs.existsSync(path.join(root, f.slice(1, -1))), f); });
});

console.log('\nTest à froid : avant la première leçon du jour');

test('avant la première leçon du jour, jamais pendant une leçon ni entre deux leçons à la suite', function () {
  var T = 1800000000000, H = 3600000;
  function first(st, now) { return S.reviewFirst(st, 'n', '2027-01-02', now); }
  assert.ok(first({ lessonsDone: { a: '2027-01-01' } }, T));
  assert.ok(first({ lessonsDone: { a: '2027-01-01' }, lastLesson: T - 9 * H }, T));
  assert.ok(!first({ lessonsDone: { a: '2027-01-01' }, lastLesson: T - H }, T), 'minuit vient de passer');
  assert.ok(!first({ lessonsDone: { a: '2027-01-02' } }, T), 'une leçon déjà finie aujourd’hui');
  assert.ok(!first({ lessonsDone: { a: '2027-01-01' }, lessonProgress: { id: 'n', step: 1 } }, T), 'leçon en cours');
  assert.ok(first({ lessonsDone: { a: '2027-01-01' }, lessonProgress: { id: 'a', step: 4 } }, T), 'leçon finie hier, bilan resté ouvert');
});

console.log('\nMots mal prononcés');

test('un mot touché sort de la liste après deux jours réussis de suite', function () {
  var m = W.mark('water', 'water', 'l1', '2027-01-01');
  m = W.said(m, true, '2027-01-01');
  assert.deepStrictEqual(m.ok, ['2027-01-01']);
  assert.deepStrictEqual(W.said(m, true, '2027-01-01').ok, ['2027-01-01'], 'deux fois le même jour ne suffit pas');
  assert.strictEqual(W.said(m, true, '2027-01-02'), null);
  assert.deepStrictEqual(W.said(m, false, '2027-01-02').ok, [], 'raté : on recommence');
});
test('liste du jour : les plus anciens d’abord, puis ceux déjà réussis seulement s’il ne reste qu’eux', function () {
  var marks = { a: W.mark('a', 'a', 'l', '2027-01-03'), b: W.mark('b', 'b', 'l', '2027-01-01'), c: W.said(W.mark('c', 'c', 'l', '2027-01-01'), true, '2027-01-04') };
  assert.deepStrictEqual(W.toSay(marks, '2027-01-04', 10), { left: 2, keys: ['b', 'a'] });
  assert.deepStrictEqual(W.toSay(marks, '2027-01-04', 1), { left: 2, keys: ['b'] });
  assert.deepStrictEqual(W.toSay({ c: marks.c }, '2027-01-04', 10), { left: 0, keys: ['c'] });
  assert.deepStrictEqual(W.toSay({ c: marks.c }, '2027-01-05', 10), { left: 1, keys: ['c'] });
  assert.deepStrictEqual(W.toSay({}, '2027-01-05', 10), { left: 0, keys: [] });
});
test('chaque réplique se découpe en mots à toucher, qui redonnent exactement la phrase', function () {
  Object.keys(G.lessons).forEach(function (k) {
    (G.lessons[k].lines || []).forEach(function (x) {
      var t = C.reference(x), u = W.readText(WX, t, {}, Array.from(G.names));
      assert.strictEqual(u.map(function (y) { return y.before + y.word + y.after; }).join(' '), t, x.id);
      u.forEach(function (y) { assert.ok(y.word && (y.id || y.name), x.id + ' : ' + y.word); });
    });
  });
});
test('chaque mot qu’on peut toucher a son propre enregistrement', function () {
  Object.keys(G.lessons).forEach(function (k) {
    (G.lessons[k].lines || []).forEach(function (x) {
      W.readText(WX, C.reference(x), {}, G.names).forEach(function (u) {
        var w = u.id && WX.byId[u.id];
        var t = [u.word, W.sayForm(u.word, u.name)].concat(w ? [w.say, w.el] : []).filter(function (y) { return C.basic(y) === C.basic(u.word) && G.audio[y]; });
        assert.ok(t.length, x.id + ' : ' + u.word);
      });
    });
  });
});
test('sauvegarde d’avant cette version : liste vide, rien d’autre ne change', function () {
  var d = ST.merge({ version: 1, items: { x: { a: 1 } }, words: { y: 1 } });
  assert.deepStrictEqual(d.hard, {});
  assert.deepStrictEqual(d.items, { x: { a: 1 } });
  assert.deepStrictEqual(ST.merge({ hard: { a: 1 } }).hard, { a: 1 });
});

console.log('\nRelecture');

test('toutes les réponses sont gardées dans l’ordre, avec leur tour', function () {
  var s = R.create(['a', 'b']);
  s = R.answer(s, false, { answer: 'x', hint: true });
  s = R.answer(s, true, { hint: false });
  s = R.answer(R.pauseDone(s), true, { answer: 'y' });
  assert.deepStrictEqual(s.log, [{ id: 'a', ok: false, r: 1, a: 'x', h: true }, { id: 'b', ok: true, r: 1 }, { id: 'a', ok: true, r: 2, a: 'y' }]);
  assert.deepStrictEqual(s.first, { a: false, b: true });
});
test('exercice commencé avant cette version : il continue sans erreur', function () {
  var s = R.create(['a', 'b']); delete s.log;
  assert.strictEqual(R.answer(R.pauseDone(s), true).log.length, 1);
});

console.log('\n' + passed + ' réussis, ' + failed + ' échoués\n');
process.exit(failed ? 1 : 0);
