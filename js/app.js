/*
  Interface de l'application.
  Logique : srs.js (calendrier, 80 %), compare.js (vérification), rounds.js (tours de correction),
  words.js (collection de mots), hints.js (indices), keyboard.js (clavier grec), storage.js (sauvegarde).
*/
(function () {
  'use strict';

  var G = window.GREC;
  var st;            // état sauvegardé (progression, séance en cours, leçon en cours)
  var today;         // date du jour « AAAA-MM-JJ »
  var SPEC = {};     // id → élément de révision (mot gardé ou réplique), pour la vérification
  var TRANS = [];    // « Je transforme une phrase » : toutes les phrases, dans l'ordre du parcours
  var VIEW = {};     // id → { el, fr, … } pour tout ce qui peut être affiché (mots, répliques, test final)
  var WORDS;         // collection « Mes mots » (voir words.js)
  var app = document.getElementById('app');

  /* ---------- Démarrage ---------- */

  function loadScripts(files) {
    return files.reduce(function (p, src) {
      return p.then(function () {
        return new Promise(function (resolve, reject) {
          var s = document.createElement('script');
          s.src = src;
          s.onload = resolve;
          s.onerror = function () { reject(new Error('Fichier de contenu introuvable : ' + src)); };
          document.head.appendChild(s);
        });
      });
    }, Promise.resolve());
  }

  // ?jour=AAAA-MM-JJ dans l'adresse simule une autre date (pour tester le calendrier).
  function computeToday() {
    var m = /[?&]jour=(\d{4}-\d{2}-\d{2})/.exec(location.search);
    return m ? m[1] : SRS.localDate();
  }

  function buildIndex() {
    WORDS = Words.build(G);
    G.course.forEach(function (lid) {
      (G.lessons[lid].transforms || []).forEach(function (t) {
        t.lesson = lid;
        t.units = Words.pieces(WORDS, Compare.reference(t), G.names);
        t.gap = Words.swapGap(WORDS, t.units, t.swap[1]);
        TRANS.push(t);
        VIEW[t.id] = { el: Compare.reference(t), fr: t.fr.replace(/\*\*/g, ''), transform: true };
      });
    });
    Object.keys(G.lessons).forEach(function (lid) {
      var l = G.lessons[lid];
      (l.words || []).forEach(function (w) {
        VIEW[w.id] = { el: w.el, fr: w.fr, hint: w.hint, note: w.note, article: w.article };
        if (!w.keep) return;
        SPEC[w.id] = { id: w.id, kind: 'word', lesson: lid, el: w.el, article: w.article, alts: w.alts,
                       fr: w.prompt || w.fr, audio: w.el, sound: w.sound || w.hint, tip: w.tip };
      });
      (l.keep || []).forEach(function (id) {
        var w = WORDS.byId[id];
        SPEC[id] = Object.assign(wordSpec(w), { id: id, lesson: lid, fr: w.ask, audio: w.say });
      });
      var used = {};
      (l.lines || []).forEach(function (x) {
        var c = l.characters[x.speaker];
        var units = Words.pieces(WORDS, Compare.reference(x), G.names);
        var gaps = Words.gapWords(WORDS, units, lid, G.course, x.gap, used);
        used[units[gaps[0]].id] = (used[units[gaps[0]].id] || 0) + 1;
        SPEC[x.id] = { id: x.id, kind: 'line', lesson: lid, parts: x.parts, traps: x.traps, fr: x.fr,
                       audio: Compare.reference(x), who: c.el + ', ' + c.fr, units: units, gaps: gaps };
        VIEW[x.id] = { el: Compare.reference(x), fr: x.fr };
      });
    });
    WORDS.list.forEach(function (w) { if (!VIEW[w.id]) VIEW[w.id] = { el: w.say, fr: w.ask, card: true }; });
    G.finalTest.reading.forEach(function (w, i) { VIEW['ftr-' + i] = { el: w.el, fr: w.fr }; });
    G.finalTest.dictation.forEach(function (w, i) { VIEW['ftd-' + i] = { el: w.el, fr: w.fr }; });
  }

  function boot() {
    st = Storage.load();
    Speech.configure(st.settings);
    buildIndex();
    if (Object.keys(st.items).some(function (id) { return !SRS.isSay(id) && !st.items[SRS.sayKey(id)]; })) Storage.backup();
    startWords();
    // Une leçon déjà terminée n'a plus de progression en cours.
    if (st.lessonProgress && st.lessonsDone[st.lessonProgress.id] &&
        st.lessonProgress.step < (G.lessons[st.lessonProgress.id].type === 'dialogue' ? 5 : 4)) st.lessonProgress = null;
    // Dialogue commencé quand la 4e étape demandait d'écrire les répliques entières : on reprend aux 5 mots.
    var ex = st.lessonProgress && st.lessonProgress.step === 3 && st.lessonProgress.ex;
    if (ex && ex.items.some(function (id) { return SPEC[id] && SPEC[id].kind === 'line'; })) { st.lessonProgress.ex = null; save(); }
    window.addEventListener('hashchange', route);
    window.addEventListener('popstate', function () { if (onBack) onBack(); });
    route();
  }

  loadScripts(['content/audio.js'].concat(G.files)).then(boot).catch(function (e) {
    app.textContent = e.message;
  });

  // Hors ligne : sw.js garde l'application et l'audio sur l'appareil.
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(function () {});
  }

  /*
    Première ouverture de la collection : les tests à froid déjà faits sont repris.
    Puis dire et écrire sont séparés, dans les révisions comme dans les mots.
  */
  function startWords() {
    if (!st.words) st.words = Words.fromHistory(WORDS, st.items);
    st.words = Words.split(st.words);
    // Dialogues terminés avant que leurs 5 mots n'entrent seuls dans les révisions.
    Object.keys(st.lessonsDone).forEach(function (lid) {
      ((G.lessons[lid] || {}).keep || []).forEach(function (id) {
        [id, SRS.sayKey(id)].forEach(function (key) { if (!st.items[key]) st.items[key] = SRS.newItem(computeToday()); });
      });
    });
    // Mots déjà demandés avant que les dialogues n'en gardent que 5 : ils restent appris.
    Object.keys(st.words).forEach(function (id) {
      var w = WORDS.byId[id];
      if (w && !Words.learned(w, st.lessonsDone, st.found)) st.found[id] = computeToday();
    });
    SRS.split(st);
    save();
  }

  function save() { Storage.save(st); }

  /* ---------- Outils d'affichage ---------- */

  function h(tag, props) {
    var el = document.createElement(tag);
    props = props || {};
    Object.keys(props).forEach(function (k) {
      var v = props[k];
      if (v === null || v === undefined || v === false) return;
      if (k === 'class') el.className = v;
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
      else if (k === 'html') el.innerHTML = v;
      else if (k in el && typeof v !== 'string') el[k] = v;
      else el.setAttribute(k, v === true ? '' : v);
    });
    for (var i = 2; i < arguments.length; i++) add(el, arguments[i]);
    return el;
  }
  function add(el, kid) {
    if (kid === null || kid === undefined || kid === false) return;
    if (Array.isArray(kid)) { kid.forEach(function (k) { add(el, k); }); return; }
    el.appendChild(kid.nodeType ? kid : document.createTextNode(String(kid)));
  }

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  // **gras** et *italique* dans le contenu.
  function md(text, tag) {
    var html = esc(text).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>');
    return h(tag || 'span', { html: html });
  }

  function segs(list, cls) {
    return h('span', { class: cls || 'answer' }, list.map(function (s) {
      return s.cls ? h('span', { class: s.cls }, s.t) : s.t;
    }));
  }

  function mount() {
    app.innerHTML = '';
    for (var i = 0; i < arguments.length; i++) add(app, arguments[i]);
    window.scrollTo(0, 0);
  }

  function fmtDate(s, withDay) {
    var o = withDay ? { weekday: 'long', day: 'numeric', month: 'long' } : { day: 'numeric', month: 'long' };
    return new Date(s + 'T12:00:00').toLocaleDateString('fr-FR', o);
  }

  function plural(n, one, many) { return n + ' ' + (n > 1 ? many : one); }

  function say(text) { Speech.speak(text); }

  // Bouton d'écoute, suivi d'un bouton « Lent ».
  function playBtn(text, label, opts) {
    opts = opts || {};
    function btn(lbl, slow, aria) {
      var b = h('button', { class: 'play' + (opts.mini ? ' mini' : '') + (slow ? ' slow' : ''), type: 'button', 'aria-label': aria }, lbl);
      b.addEventListener('click', function () {
        Speech.speak(text, { slow: slow, waiting: function (on) { b.textContent = !on ? lbl : lbl.length < 5 ? '…' : 'Chargement…'; } }).then(function (r) {
          b.textContent = r === 'error' ? 'Audio indisponible' : lbl;
        });
      });
      return b;
    }
    return h('span', { class: 'audio' }, btn(label || '▶ Écouter', false, 'Écouter'), btn('Lent', true, 'Écouter lentement'));
  }

  function dots(n, cur) {
    var d = h('div', { class: 'dots', 'aria-hidden': 'true' });
    for (var i = 0; i < n; i++) d.appendChild(h('span', { class: i <= cur ? 'on' : '' }));
    return d;
  }

  function focusSoon(el) { setTimeout(function () { el.focus({ preventScroll: true }); }, 30); }

  // Champ de saisie grec, avec le clavier grec à l'écran juste en dessous.
  function greekField(multi, placeholder) {
    var props = { lang: 'el', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false',
                  autocorrect: 'off', placeholder: placeholder || 'Écrivez en grec…' };
    var input = multi ? h('textarea', Object.assign({ rows: 3 }, props)) : h('input', Object.assign({ type: 'text' }, props));
    var kb = Keyboard.attach(input);
    return {
      input: input,
      wrap: h('div', { class: 'gfield' }, input, kb),
      disable: function () { input.disabled = true; kb.hidden = true; }
    };
  }

  /* ---------- Aide : clavier ---------- */

  function keyboardHelp() {
    return h('div', null,
      h('p', null, 'Un clavier grec s’affiche sous chaque champ où vous écrivez en grec. Touchez les lettres pour écrire ; elles s’insèrent à l’endroit du curseur.'),
      h('ul', null,
        h('li', null, h('strong', null, '⇧ '), 'majuscule pour une lettre ; deux fois : majuscules verrouillées.'),
        h('li', null, h('strong', null, '΄ '), 'puis une voyelle : ά έ ή ί ό ύ ώ.'),
        h('li', null, h('strong', null, '⇧ puis ΄ '), '(¨) puis ι ou υ : ϊ ϋ.'),
        h('li', null, h('strong', null, '; '), 'est le point d’interrogation grec.')),
      h('p', { class: 'muted small-text' }, 'Sur ordinateur, votre clavier physique marche aussi. Avec la disposition grecque de Windows (Paramètres › Heure et langue › Langue › Ajouter une langue › Grec, puis Windows + Espace pour changer) : accent = touche ; puis la voyelle, ς = touche W.'),
      h('p', { class: 'muted small-text' }, 'Un accent oublié est signalé mais la réponse reste juste.'));
  }

  /* ---------- Navigation ---------- */

  function route() {
    today = computeToday();
    Speech.stop();
    onBack = null; parked = false;
    var hash = location.hash || '#/';
    crumbs(hash);
    if (!st.onboarded && hash !== '#/bienvenue') { location.hash = '#/bienvenue'; return; }
    if (hash === '#/seance') return viewSession();
    if (hash === '#/lecons') return viewLessons();
    if (hash.indexOf('#/lecon/') === 0) return viewLessonStatic(hash.slice(8));
    if (hash === '#/textes') return viewTexts();
    if (hash.indexOf('#/defi/') === 0) return viewChallenge(hash.slice(7));
    if (hash.indexOf('#/texte/') === 0) return viewText(hash.slice(8));
    if (hash === '#/test-final') return viewFinalTest();
    if (hash === '#/mots') return viewWords();
    if (hash.indexOf('#/mot/') === 0) return viewWord(hash.slice(6));
    if (hash === '#/prononcer') return viewSay();
    if (hash === '#/dire') return viewTrain('d');
    if (hash === '#/ecrire') return viewTrain('e');
    if (hash === '#/progres') return viewProgress();
    if (hash === '#/reglages') return viewSettings();
    if (hash === '#/bienvenue') return viewWelcome();
    return viewHome();
  }

  // En haut de chaque page, sauf l'accueil : « ‹ Accueil », puis la page au-dessus s'il y en a une.
  function crumbs(hash) {
    var nav = document.getElementById('nav');
    var up = /^#\/mot\//.test(hash) ? ['#/mots', 'Mes mots'] : /^#\/texte\//.test(hash) ? ['#/textes', 'Textes']
      : /^#\/(lecon|defi)\//.test(hash) ? ['#/lecons', 'Leçons'] : null;
    nav.innerHTML = '';
    nav.hidden = !st.onboarded || !/^#\/./.test(hash);
    add(nav, [h('a', { href: '#/' }, '‹ Accueil'), up ? h('a', { href: up[0] }, '‹ ' + up[1]) : null]);
  }

  function go(hash) { if (location.hash === hash) route(); else location.hash = hash; }

  /* ---------- Bienvenue ---------- */

  function viewWelcome() {
    mount(
      h('h1', null, 'Καλώς ήρθατε'),
      h('p', { class: 'muted' }, 'Bienvenue. Quelques mots sur la méthode, une seule fois.'),
      h('div', { class: 'card' },
        h('ul', null,
          h('li', null, 'Vous retrouvez le grec de mémoire, avant de voir la réponse. Pas de choix multiples.'),
          h('li', null, 'Dire et écrire sont deux défis séparés : chacun a ses propres révisions, jamais le même jour pour un même mot.'),
          h('li', null, 'Avant la première leçon du jour, un test à froid sur ce que vous avez appris, à intervalles croissants (1, 3, 7, 21, 60 jours).'),
          h('li', null, 'Avant chaque nouvelle leçon, un test rapide sur la précédente. À 80 % de réussite, la suivante s’ouvre ; sinon, vous reprenez vos erreurs et vous le repassez.'),
          h('li', null, 'Peu de choses nouvelles à la fois : environ 5 par leçon. Autant de leçons par jour que vous voulez.'),
          h('li', null, 'Une erreur revient, réponse cachée, jusqu’à ce qu’elle soit juste. Seule la première réponse compte pour vos progrès.'),
          h('li', null, 'Dans un dialogue, vous apprenez 5 mots, puis vous complétez les phrases : un seul mot manque, toujours un mot appris.'),
          h('li', null, 'Le progrès, c’est ce que vous savez dire ou écrire seul. Pas de points ni de séries.'))),
      h('h2', null, 'Clavier'),
      keyboardHelp(),
      h('p', { class: 'muted small-text' }, 'Votre progression reste sur cet appareil. Pensez à l’exporter de temps en temps (Réglages).'),
      h('button', { class: 'primary block', onclick: function () { st.onboarded = true; save(); go('#/'); } }, 'Commencer'));
  }

  /* ---------- Accueil ---------- */

  function sessionInProgress() {
    return !!(st.session && st.session.day === today && st.session.phase !== 'fin');
  }

  function dueSplit(keys) {
    var says = keys.filter(SRS.isSay).length, writes = keys.length - says;
    return [says ? says + ' à dire' : '', writes ? writes + ' à écrire' : ''].filter(Boolean).join(', ');
  }

  // Démarrer la séance directement à la bonne étape.
  function start(phase, lessonId) {
    st.session = phase ? { day: today, phase: phase, test: Rounds.create([]), lessonId: lessonId || null } : null;
    save();
    go('#/seance');
  }

  // Éléments à revoir aujourd'hui, dont le contenu existe toujours.
  function dueNow() { return SRS.dueIds(st.items, today).filter(function (key) { return SPEC[SRS.base(key)]; }); }

  // Le test à froid : avant la première leçon du jour seulement. Le reste du temps, il est proposé sans rien retarder.
  function reviewFirst() {
    return SRS.reviewFirst(st, nextUp().lesson, today, /[?&]jour=/.test(location.search) ? null : Date.now());
  }

  // Les révisions à faire ou à finir, ou null.
  function reviewStep() {
    var s = sessionInProgress() ? st.session : null, due = dueNow();
    if (s && s.phase === 'test' && !Rounds.isDone(s.test)) {
      var left = s.test.queue.length - s.test.pos;
      return { review: true, title: 'Finir les révisions', text: s.test.round > 1 ? plural(left, 'erreur à reprendre', 'erreurs à reprendre') : 'Encore ' + dueSplit(s.test.queue.slice(s.test.pos)),
               button: 'Reprendre les révisions', run: function () { go('#/seance'); } };
    }
    if (!due.length) return null;
    return { review: true, title: 'Réviser ' + plural(due.length, 'élément', 'éléments'), text: dueSplit(due),
             button: 'Commencer les révisions', run: function () { start(null); } };
  }

  /*
    La prochaine étape : { title, text, button, run, then }. Dans l'ordre : les révisions (avant la première
    leçon du jour), les phrases à transformer, la leçon commencée, le test final (une première fois), le test rapide ou la leçon suivante.
  */
  function upcoming() {
    var up = nextUp(), s = sessionInProgress() ? st.session : null;
    var lesson = up.lesson && G.lessons[up.lesson], name = lesson && shortTitle(lesson);
    var goLesson = (up.mode === 'quiz' ? 'un test rapide, puis ' : '') + name;
    var review = reviewStep();
    if (review && (!lesson || reviewFirst())) {
      review.then = lesson ? goLesson : null;
      return review;
    }
    if (s && (s.phase === 'transform' || s.phase === 'phrase') && transformsToday().length) {
      return { title: 'Je transforme une phrase', text: 'Une phrase connue, un seul mot changé.',
               button: 'Continuer', run: function () { go('#/seance'); }, then: lesson ? goLesson : null };
    }
    if (lesson && st.lessonProgress && st.lessonProgress.id === up.lesson) {
      var after = G.course[G.course.indexOf(up.lesson) + 1];
      return { title: 'Finir : ' + name, text: lessonName(lesson), button: 'Continuer la leçon',
               run: function () { start('lesson', up.lesson); }, then: after ? 'un test rapide, puis ' + shortTitle(G.lessons[after]) : null };
    }
    if (finalOpen() && !st.finalTest.attempts.length) {
      return { title: 'Test final de l’alphabet', text: 'Lire 8 mots inconnus, puis écrire 8 mots appris sous la dictée.',
               button: 'Passer le test', run: function () { go('#/test-final'); }, then: lesson ? goLesson : null, skip: true };
    }
    if (up.mode === 'quiz') {
      var begun = st.quiz && st.quiz.after === up.last && st.quiz.ex;
      return { title: name, text: lessonName(lesson),
               extra: h('p', { class: 'muted small-text' }, 'D’abord, un test rapide sur ' + shortTitle(G.lessons[up.last]) + ' : à 80 %, la leçon s’ouvre.'),
               button: begun ? 'Reprendre le test rapide' : 'Commencer par le test rapide', run: function () { start('quiz'); } };
    }
    if (up.mode === 'lesson') {
      return { title: name, text: lessonName(lesson), button: 'Commencer la leçon', run: function () { start('lesson', up.lesson); }, extra: tomorrowLine(up.lesson) };
    }
    if (transformsToday().length) {
      return { title: 'Je transforme une phrase', text: 'Une phrase connue, un seul mot changé.', button: 'Commencer', run: function () { start('transform'); } };
    }
    return { title: 'Maîtriser tous mes mots', text: 'Toutes les leçons sont faites. Rien à revoir aujourd’hui.', button: 'M’entraîner',
             run: function () { var c = wordCounts(); go(c.leftE > c.leftD ? '#/ecrire' : '#/dire'); } };
  }

  function lessonName(l) { return l.type === 'alphabet' ? l.title : l.titleFr; }

  function finalOpen() { return !!st.lessonsDone['alpha-6'] && !st.finalTest.passedOn; }

  function wordCounts() { return Words.counts(WORDS, st.words, st.lessonsDone); }

  var ICON = {
    say: '<path d="M4 5h16v11H10l-5 4v-4H4z"/><path d="M8 9h8M8 12h5"/>',
    sound: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>',
    write: '<path d="M4 20l1-5L16 4l4 4L9 19z"/><path d="M13.5 6.5l4 4"/>',
    words: '<rect x="4" y="7" width="11" height="13" rx="2"/><path d="M8 4h10a2 2 0 0 1 2 2v11"/>',
    text: '<path d="M12 6c-2-2-5-2-8-2v14c3 0 6 0 8 2 2-2 5-2 8-2V4c-3 0-6 0-8 2z"/><path d="M12 6v14"/>',
    final: '<circle cx="12" cy="9" r="5"/><path d="M9 13l-1 8 4-2 4 2-1-8"/>'
  };

  function icon(name) { return h('span', { class: 'tile-icon', 'aria-hidden': 'true', html: '<svg viewBox="0 0 24 24">' + ICON[name] + '</svg>' }); }

  // Un exercice de « M'entraîner » : ce qu'on y fait, puis ce qui reste. On n'affiche que les exercices ouverts.
  function tile(name, title, what, left, href, cls) {
    return h('a', { class: 'tile' + (cls ? ' ' + cls : ''), href: href }, icon(name),
      h('span', { class: 'tile-title' }, title), h('span', { class: 'tile-what' }, what), h('span', { class: 'tile-info' }, left));
  }

  function bar(n, of, cls) {
    return h('div', { class: 'bar' + (cls ? ' ' + cls : ''), 'aria-hidden': 'true' }, h('span', { style: 'width:' + (of ? 100 * n / of : 0) + '%' }));
  }

  // Les exercices ouverts. Vide avant la première leçon.
  function practice(c) {
    function left(n) { return n ? plural(n, 'mot', 'mots') + ' à maîtriser' : 'Tout est maîtrisé ✓'; }
    var hard = Object.keys(st.hard).length, toSay = wordsToSay().left;
    var texts = openTexts(), unread = texts.filter(function (t) { return !st.texts[t.id]; }).length;
    return [
      c.total ? tile('say', 'Dire', 'Traduire à voix haute', left(c.leftD), '#/dire', 'say') : null,
      c.total ? tile('write', 'Écrire', 'Traduire par écrit', left(c.leftE), '#/ecrire', 'write') : null,
      texts.length ? tile('text', 'Textes', 'Lire et repérer vos mots', unread ? plural(unread, 'texte', 'textes') + ' à lire' : 'Tous lus ✓', '#/textes') : null,
      hard ? tile('sound', 'Prononcer', 'Redire vos mots difficiles', toSay ? plural(toSay, 'mot', 'mots') + ' à travailler' : plural(hard, 'mot', 'mots') + ' à redire un autre jour', '#/prononcer') : null,
      finalOpen() ? tile('final', 'Test final', '« Je sais lire le grec »', 'Disponible', '#/test-final') : null
    ].filter(Boolean);
  }

  /*
    Trois niveaux, du plus au moins important : les leçons (la prochaine étape), l'entraînement des mots
    qu'elles débloquent, puis le dictionnaire. Rien de verrouillé n'est montré.
  */
  function viewHome() {
    var c = wordCounts(), step = upcoming(), later = step.review ? null : reviewStep(), exercises = practice(c);
    var all = G.course, done = all.filter(function (id) { return st.lessonsDone[id]; }).length;
    mount(
      h('p', { class: 'muted home-date' }, fmtDate(today, true)),
      h('div', { class: 'home-head' }, h('h2', null, 'Leçons'), h('span', { class: 'muted small-text' }, done + ' sur ' + all.length)),
      bar(done, all.length, 'lessons'),
      h('div', { class: 'card next' },
        h('div', { class: 'label' }, done ? 'Prochaine étape' : 'Commencez ici'),
        h('h1', null, step.title),
        h('p', null, step.text),
        step.extra || null,
        h('button', { class: 'primary block', type: 'button', onclick: step.run }, step.button),
        step.then ? h('p', { class: 'muted small-text home-then' }, 'Ensuite : ' + step.then) : null,
        later ? h('button', { class: 'block', type: 'button', onclick: later.run }, later.title + ' (facultatif)') : null,
        step.skip && nextUp().mode !== 'finished' ? h('button', { class: 'link small-text', type: 'button', onclick: function () { start('after'); } }, 'Passer à la leçon suivante sans attendre') : null,
        done ? null : h('p', { class: 'muted small-text home-then' }, 'Chaque leçon débloque des mots, à perfectionner ensuite dans des exercices.')),
      h('p', { class: 'home-more' }, h('a', { href: '#/lecons' }, 'Toutes les leçons ›')),
      exercises.length ? [
        h('div', { class: 'home-head' }, h('h2', null, 'M’entraîner'),
          c.total ? h('span', { class: 'muted small-text' }, plural(c.both, 'mot maîtrisé', 'mots maîtrisés') + ' sur ' + c.total) : null),
        c.total ? bar(c.both, c.total) : null,
        h('p', { class: 'muted small-text' }, 'En parallèle des leçons : perfectionnez les mots qu’elles ont débloqués.'),
        h('div', { class: 'tiles' + (exercises.length % 2 ? ' odd' : '') }, exercises)] : null,
      c.total ? h('a', { class: 'home-row', href: '#/mots' }, icon('words'),
        h('span', { class: 'grow' }, h('strong', null, 'Mes mots'), h('span', { class: 'muted small-text' }, 'Le dictionnaire de vos ' + c.total + ' mots débloqués')), '›') : null,
      h('p', { class: 'home-foot' }, done ? h('a', { href: '#/progres' }, 'Progrès') : null, h('a', { href: '#/reglages' }, 'Réglages')),
      st.finalTest.passedOn ? h('p', { class: 'milestone center' }, '✓ Je sais lire le grec') : null);
  }

  function lessonTitle(l) {
    if (l.type === 'alphabet') return 'Alphabet ' + l.number + ' — ' + l.title;
    return 'Dialogue ' + l.number + ' — ' + l.title + ' (' + l.titleFr + ')';
  }

  /* ---------- Moteur d'exercice : tours de correction ---------- */

  /*
    cfg :
      get(), set(state)            état des tours (sauvegardé par set)
      head()                       en-tête de l'écran
      item(id, retry, onAnswer, next)  carte d'exercice ; onAnswer(ok, typed) dès la réponse, next() pour avancer
                                       typed : { answer, matched, hint } si la réponse est tapée
      onFirst(id, ok, typed)       facultatif : réponse du premier tour (la seule qui compte)
      done()                       exercice terminé (tout est juste)
      past(id)                     facultatif : de quoi relire une réponse déjà donnée (voir pastCard) ; sans lui, pastRecall
      finished(state)              facultatif : vrai pour terminer avant que tout soit juste
      stop                         texte du lien pour s'arrêter, ou null
  */
  function runExercise(cfg) {
    function render() {
      var s = cfg.get();
      var c = Rounds.current(s);
      if (!c || (cfg.finished && cfg.finished(s))) { cfg.done(); return; }
      if (c.type === 'pause') {
        mount(cfg.head(), roundLine(s, c),
          pauseCard(SRS.base(Rounds.pauseCandidate(s, c.id) || '') || null, SRS.base(c.id), function () { cfg.set(Rounds.pauseDone(cfg.get())); render(); }),
          stopLink(cfg.stop));
        return;
      }
      var answered = false;
      mount(cfg.head(), h('div', { class: 'count-row' }, roundLine(s, c), backLink(cfg)),
        cfg.item(c.id, c.retry, function (ok, typed) {
          if (answered) return;
          answered = true;
          var cur = cfg.get();
          var first = cur.round === 1;
          cfg.set(Rounds.answer(cur, ok, typed));
          if (first && cfg.onFirst) cfg.onFirst(c.id, ok, typed);
        }, render),
        stopLink(cfg.stop));
    }
    render();
  }

  function roundLine(s, c) {
    if (s.round === 1) return h('p', { class: 'counter' }, (s.pos + 1) + ' / ' + s.queue.length);
    return h('p', { class: 'counter retry-line' },
      'À reprendre, réponse cachée — ' + plural(s.queue.length - s.pos, 'élément restant', 'éléments restants'));
  }

  /* ---------- Revenir en arrière, en lecture seule ---------- */

  var onBack = null;     // referme la relecture en cours
  var parked = false;    // l'exercice en cours est mis de côté pendant une relecture

  /*
    Relecture : l'écran en cours est mis de côté tel quel, puis remis à l'identique (réponse à moitié tapée comprise).
    Rien n'y modifie une réponse. pages : fonctions qui renvoient le contenu ; at : la première montrée.
    Le bouton « retour » du téléphone referme la relecture.
  */
  function lookBack(title, pages, at) {
    var kids = [].slice.call(app.childNodes), y = window.scrollY, i = at || 0;
    Speech.stop();
    parked = true;
    history.pushState(null, '');
    onBack = function () {
      onBack = null; parked = false;
      Speech.stop();
      app.innerHTML = '';
      add(app, kids);
      window.scrollTo(0, y);
    };
    function step(n, label) {
      return h('button', { type: 'button', disabled: i + n < 0 || i + n >= pages.length, onclick: function () { Speech.stop(); i += n; draw(); } }, label);
    }
    function draw() {
      mount(h('p', { class: 'mode past' }, 'Relecture'), h('h1', null, title),
        h('p', { class: 'muted small-text' }, 'Pour vérifier seulement : rien ne change dans vos réponses.'),
        pages.length > 1 ? h('p', { class: 'counter' }, (i + 1) + ' / ' + pages.length) : null,
        pages[i](),
        pages.length > 1 ? h('div', { class: 'row' }, step(-1, '‹ Précédente'), step(1, 'Suivante ›')) : null,
        h('button', { class: 'primary block', type: 'button', onclick: function () { history.back(); } }, 'Revenir où j’en étais'));
    }
    draw();
  }

  // Une page par réponse donnée. log : voir rounds.js ; past(id) : contenu à relire, ou null s'il a disparu.
  function pastPages(log, past) {
    return (log || []).map(function (x) { return { x: x, p: past(x.id) }; }).filter(function (y) { return y.p; })
      .map(function (y) { return function () { return pastCard(y.x, y.p); }; });
  }

  // p : { fr, text (réponse), who, says (dit à voix haute), spec (réponse tapée, à revérifier), yes, no, line (phrase : mots à travailler soulignés) }
  function pastCard(x, p) {
    var typed = x.a !== undefined && p.spec;
    return h('div', { class: 'card' },
      p.says === undefined ? null : h('div', { class: 'mode ' + (p.says ? 'say' : 'write') }, p.says ? 'Dire' : 'Écrire'),
      p.who ? h('div', { class: 'speaker' }, p.who) : null,
      p.fr ? h('p', { class: 'prompt' }, p.fr) : null,
      typed ? feedbackBox(Compare.check(x.a, p.spec), p.spec, p.text)
        : h('div', { class: 'feedback ' + (x.ok ? 'ok' : 'bad') },
            h('div', { class: 'verdict' }, x.ok ? p.yes || 'Juste.' : p.no || 'Raté.'),
            h('div', { class: 'answer' }, p.line ? staticLine(p.text) : p.text),
            h('div', { style: 'margin-top:10px' }, playBtn(p.text, '▶ Écouter', { mini: true }))),
      x.h || x.r > 1 ? h('p', { class: 'muted small-text', style: 'margin:10px 0 0' },
        [x.r > 1 ? 'Reprise d’une erreur' : null, x.h ? 'avec un indice' : null].filter(Boolean).join(', ') + '.') : null);
  }

  // Réplique ou mot des révisions. key : « id » (écrit) ou « id:dire ».
  function pastRecall(key) {
    var spec = SPEC[SRS.base(key)];
    return spec ? { says: SRS.isSay(key), who: spec.who, fr: spec.fr, text: spec.audio, spec: spec, line: spec.kind === 'line' } : null;
  }

  function backLink(cfg) {
    if (!(cfg.get().log || []).length) return null;
    return h('button', { class: 'link small-text', type: 'button', onclick: function () {
      var pages = pastPages(cfg.get().log, cfg.past || pastRecall);
      if (pages.length) lookBack('Mes réponses', pages, pages.length - 1);
    } }, '‹ Réponse précédente');
  }

  function answersButton(s, past) {
    var pages = s ? pastPages(s.log, past || pastRecall) : [];
    return pages.length ? h('button', { class: 'block', type: 'button', onclick: function () { lookBack('Mes réponses', pages, 0); } }, 'Revoir mes réponses') : null;
  }

  // Étapes déjà faites d'une leçon. pages(i) : contenu de l'étape i.
  function stepsBack(names, pages) {
    if (!names.length) return null;
    return h('p', { class: 'steps-back small-text' }, 'Revoir : ', names.map(function (n, i) {
      return [i ? ' · ' : null, h('button', { class: 'link small-text', type: 'button', onclick: function () { lookBack(n, pages(i), 0); } }, n)];
    }));
  }

  /* ---------- Mots mal prononcés ---------- */

  function lineUnits(text) { return Words.readText(WORDS, text, {}, G.names); }

  // Phrase en lecture seule ; les mots à travailler sont soulignés.
  function staticLine(text) {
    return lineUnits(text).map(function (u, i) {
      return [i ? ' ' : null, u.before, h('span', { class: st.hard[Compare.basic(u.word)] ? 'hard' : null }, u.word), u.after];
    });
  }

  /*
    Phrase dont on touche les mots mal prononcés : ils rejoignent « Prononcer » (st.hard). Toucher de nouveau annule.
    Renvoie { nodes, ids() : mots de la collection touchés ici }.
  */
  function sayLine(text, lineId, cls) {
    var on = {}, before = {}, units = lineUnits(text);
    var p = h('p', { class: cls + ' say-line' }), list = h('div', { 'aria-live': 'polite' });
    units.forEach(function (u, i) {
      u.key = Compare.basic(u.word);
      u.btn = h('button', { class: 'rword' + (st.hard[u.key] ? ' hard' : ''), type: 'button', 'aria-pressed': 'false', onclick: function () { toggle(u); } }, u.word);
      add(p, [i ? ' ' : null, h('span', { class: 'nobr' }, u.before, u.btn, u.after)]);
    });
    function toggle(u) {
      if (on[u.key]) {
        if (before[u.key]) st.hard[u.key] = before[u.key]; else delete st.hard[u.key];
        delete on[u.key];
      } else {
        before[u.key] = st.hard[u.key];
        st.hard[u.key] = Words.mark(u.id, u.word, lineId, today);
        on[u.key] = u;
      }
      save();
      units.forEach(function (x) {
        x.btn.classList.toggle('wrong', !!on[x.key]);
        x.btn.classList.toggle('hard', !!st.hard[x.key]);
        x.btn.setAttribute('aria-pressed', String(!!on[x.key]));
      });
      draw();
    }
    function draw() {
      var keys = Object.keys(on);
      list.innerHTML = '';
      add(list, [keys.map(function (k) { return h('p', { class: 'said-word' }, soundLine(st.hard[k])); }),
        h('p', { class: 'muted small-text' }, keys.length
          ? 'Ajouté à « Prononcer », sur l’accueil. Touchez de nouveau pour annuler.'
          : 'Un mot mal prononcé ? Touchez-le pour le travailler à part.')]);
    }
    draw();
    return { nodes: [p, list], ids: function () { return Object.keys(on).map(function (k) { return on[k].id; }).filter(Boolean); } };
  }

  // Un mot à travailler : la forme touchée (« είμαι », pas « είναι »), son, audio.
  function soundLine(m) {
    var w = m.id && WORDS.byId[m.id];
    var text = [m.w, Words.sayForm(m.w, !m.id)].concat(w ? [w.say, w.el] : []).filter(function (t) {
      return Compare.basic(t) === Compare.basic(m.w) && Speech.file(t);
    })[0];
    var sound = text && Hints.sound(text);
    return [h('span', { class: 'gr gr-m' }, m.w), sound ? h('span', { class: 'hint-sound' }, ' [' + sound + '] ') : ' ',
      text ? playBtn(text, '▶', { mini: true }) : null];
  }

  function stopLink(text) {
    if (!text) return null;
    return h('p', { class: 'center', style: 'margin-top:22px' },
      h('a', { href: '#/', class: 'small-text' }, text));
  }

  // Avant de redemander le dernier élément : regarder brièvement autre chose.
  function pauseCard(otherId, forId, cont) {
    var v = otherId && VIEW[otherId];
    if (!v) {
      var ids = Object.keys(VIEW).filter(function (k) { return k !== forId && k.indexOf('ft') !== 0 && !VIEW[k].transform && !VIEW[k].card; });
      v = VIEW[ids[(forId.length * 7) % ids.length]];
    }
    var btn = h('button', { class: 'primary block', onclick: cont }, 'Continuer');
    focusSoon(btn);
    return h('div', { class: 'card center' },
      h('p', { class: 'muted small-text' }, 'Petite pause, avant la dernière reprise'),
      h('div', { class: v.el.length > 14 ? 'gr-m' : 'gr-l' }, v.el),
      h('p', { class: 'muted' }, v.fr),
      playBtn(v.el, '▶ Écouter', { mini: true }),
      btn);
  }

  /* ---------- Cartes d'exercice ---------- */

  /*
    Réponse tapée, vérifiée automatiquement.
    o : { spec, fr, who, audio, wordAudio (écouter le mot avant de répondre), dictation,
          hints (élément dont on peut demander les indices), hintNote,
          gap : { units, gaps } (phrase à trou : seuls les mots manquants sont à écrire) }
  */
  function typedCard(o, onAnswer, next) {
    var card = h('div', { class: 'card' });
    var field = greekField(o.spec.kind === 'line' && !o.gap, o.gap && (gapSize(o.gap) > 1 ? 'Les mots manquants, dans l’ordre' : 'Le mot manquant'));
    var input = field.input;
    var out = h('div');
    var check = h('button', { class: 'primary block', type: 'button' }, 'Vérifier');
    var locked = false;
    function verify() {
      if (locked || !input.value.trim()) return;
      locked = true;
      var filled = o.gap && Words.checkGaps(o.gap.units, o.gap.gaps, input.value, o.spec);
      var r = filled ? filled.r : Compare.check(input.value, o.spec);
      field.disable(); check.remove();
      if (hints) hints.close();
      onAnswer(r.ok, { answer: filled ? filled.answer : input.value, matched: r.matched, hint: !!(hints && hints.used()), words: filled ? filled.words : null });
      if (!r.ok) say(o.audio);
      var nextBtn = h('button', { class: 'primary block', type: 'button', onclick: next }, 'Suivant');
      add(out, [feedbackBox(r, o.spec.kind ? o.spec : null, o.audio), r.ok ? null : h('p', { class: 'muted small-text' }, 'Ce point reviendra, réponse cachée.'), nextBtn]);
      focusSoon(nextBtn);
    }
    check.addEventListener('click', verify);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); verify(); }
    });
    add(card, [
      o.who ? h('div', { class: 'speaker' }, o.who) : null,
      o.fr ? h('p', { class: 'prompt' }, o.fr) : null,
      o.gap ? gapLine(o.gap) : null,
      o.dictation ? playBtn(o.audio, '▶ Écouter') : null,
      o.wordAudio ? playBtn(o.audio, '▶ Écouter le mot', { mini: true }) : null,
      field.wrap, check, out]);
    var hints = o.gap ? hintBox(gapHints(o.gap), true, o.hintNote, input)
      : o.hints ? hintBox(Hints.list(o.hints), o.hints.kind === 'word', o.hintNote, input) : null;
    if (hints) input.after(hints.box);
    if (o.dictation) say(o.audio);
    focusSoon(input);
    return card;
  }

  // La phrase grecque avec ses trous.
  function gapLine(g) {
    return h('p', { class: 'gr gap-line' }, g.units.map(function (u, i) {
      return [i ? ' ' : null, h('span', { class: 'nobr' }, u.before,
        g.gaps.indexOf(i) === -1 ? u.word : u.word.split(' ').map(function (w, n) {   // un blanc par mot (« με λένε »)
          return [n ? ' ' : null, h('span', { class: 'gap', role: 'img', 'aria-label': 'mot manquant' })];
        }), u.after)];
    }));
  }
  function gapSize(g) { return g.gaps.reduce(function (n, i) { return n + g.units[i].word.split(' ').length; }, 0); }

  // Indices d'une phrase à trou : ceux de chaque mot manquant, l'un après l'autre.
  function gapSpec(u) {
    var w = WORDS.byId[u.id];
    return Compare.basic(u.word) === Compare.basic(w.say) ? wordSpec(w) : { kind: 'word', el: u.word.toLowerCase() };
  }
  function gapHints(g) {
    return [].concat.apply([], g.gaps.map(function (i) { return Hints.list(gapSpec(g.units[i])); }));
  }

  // Réplique à retrouver : un mot manque ; deux quand elle a été réussie plusieurs fois (intervalle de 21 jours atteint).
  function gapOf(spec, key) {
    var it = key && st.items[key], n = it && it.stage >= 3 ? 2 : 1;
    return { units: spec.units, gaps: spec.gaps.slice(0, n).sort(function (a, b) { return a - b; }) };
  }

  // Bouton « Indice » : chaque toucher aide un peu plus. keep : garder les indices précédents à l'écran.
  function hintBox(list, keep, note, input) {
    var n = 0;
    var zone = h('div', { 'aria-live': 'polite' });
    var btn = h('button', { class: 'play mini', type: 'button', onclick: more }, 'Indice');
    function more() {
      var x = list[n++];
      if (!keep) zone.innerHTML = '';   // phrase : chaque indice contient le précédent
      add(zone, x.kind === 'tip' ? md(x.text, 'p') : h('p', { class: x.kind === 'greek' ? 'gr hint-greek' : 'hint-sound' }, x.text));
      if (n === 1 && note) box.appendChild(h('p', { class: 'muted small-text' }, note));
      if (n < list.length) btn.textContent = 'Autre indice (' + (list.length - n) + ')';
      else btn.remove();
      if (input) input.focus({ preventScroll: true });
    }
    var box = h('div', { class: 'hints' }, zone, btn);
    return { box: box, used: function () { return n > 0; }, close: function () { if (n) btn.remove(); else box.remove(); } };
  }

  /*
    Réponse auto-évaluée (lire, dire à voix haute) : on révèle, puis « Juste » / « Raté ».
    o : { prompt (nœud), revealLabel, reveal() → nœuds, audio, yes, no, again, hints (hintBox) }
  */
  function selfCard(o, onAnswer, next) {
    var card = h('div', { class: 'card' + (o.center ? ' center' : '') });
    var zone = h('div');
    var btn = h('button', { class: 'play block' }, o.revealLabel);
    btn.addEventListener('click', function () {
      btn.remove();
      if (o.hints) o.hints.close();
      say(o.audio);
      add(zone, [o.reveal(),
        playBtn(o.audio, '▶ Réécouter', { mini: true }),
        o.question ? h('p', { style: 'margin-top:12px' }, o.question) : null,
        h('div', { class: 'row' },
          h('button', { class: 'yes', onclick: function () { onAnswer(true); next(); } }, o.yes || 'Juste'),
          h('button', { class: 'no', onclick: function () { missed(); } }, o.no || 'Raté'))]);
    });
    function missed() {
      onAnswer(false);
      zone.innerHTML = '';
      say(o.audio);
      var nextBtn = h('button', { class: 'primary block', onclick: next }, 'Suivant');
      add(zone, [h('div', { class: 'feedback bad' },
          h('div', { class: 'verdict' }, 'À reprendre.'),
          o.reveal(),
          playBtn(o.audio, '▶ Réécouter', { mini: true })),
        h('p', { class: 'muted small-text' }, o.again || 'Ce point reviendra, réponse cachée.'),
        nextBtn]);
      focusSoon(nextBtn);
    }
    add(card, [o.prompt, o.hints ? o.hints.box : null, btn, zone]);
    return card;
  }

  // Rappel de mémoire : le défi (dire ou écrire) vient de la clé, on ne choisit pas.
  function recallCard(key, onAnswer, next, hintNote) {
    var spec = SPEC[SRS.base(key)], says = SRS.isSay(key), card;
    var gap = spec.kind === 'line' ? gapOf(spec, key) : null;
    if (says) {
      var hints = hintBox(gap ? [].concat.apply([], gap.gaps.map(function (i) { return Hints.first(gapSpec(gap.units[i])); })) : Hints.first(spec), true, hintNote);
      var line = spec.kind === 'line' ? sayLine(spec.audio, spec.id, 'answer') : null;
      card = selfCard({
        prompt: [spec.who ? h('div', { class: 'speaker' }, spec.who) : null,
                 h('p', { class: 'prompt' }, spec.fr),
                 gap ? gapLine(gap) : null,
                 h('p', { class: 'muted' }, !gap ? 'Dites-le à voix haute, puis écoutez.' : 'Dites la phrase entière à voix haute, avec ' + (gapSize(gap) > 1 ? 'les mots manquants.' : 'le mot manquant.'))],
        revealLabel: '▶ Écouter et voir la réponse',
        reveal: function () { return [h('div', { class: 'label' }, 'Réponse'), line ? line.nodes : h('div', { class: 'answer' }, spec.audio)]; },
        audio: spec.audio,
        question: 'Aviez-vous dit la même chose ?',
        hints: hints
      }, function (ok) {
        onAnswer(ok, { hint: hints.used(), wrong: line ? line.ids() : [],
                       words: gap ? gap.gaps.map(function (i) { return { id: gap.units[i].id, ok: ok }; }) : null });
      }, next);
    } else {
      card = typedCard({ spec: spec, fr: spec.fr, who: spec.who, audio: spec.audio, wordAudio: spec.kind === 'word',
                         hints: spec, hintNote: hintNote, gap: gap }, onAnswer, next);
    }
    card.insertBefore(h('div', { class: 'mode ' + (says ? 'say' : 'write') }, says ? 'Dire' : 'Écrire'), card.firstChild);
    return card;
  }

  function feedbackBox(r, spec, audio) {
    var cls = r.level === 'exact' ? 'ok' : r.level === 'small' ? 'small' : 'bad';
    var box = h('div', { class: 'feedback ' + cls });
    if (r.ok) {
      add(box, h('div', { class: 'verdict' }, r.level === 'exact' ? 'Juste.' : 'Juste — petite faute.'));
      if (r.accent) add(box, h('p', { class: 'small-text' }, 'Accent manquant ou mal placé (surligné).'));
      if (r.sigma) add(box, h('p', { class: 'small-text' }, 'En fin de mot, σ s’écrit ς.'));
      add(box, segs(r.expected));
      if (r.variant) {
        add(box, [h('div', { class: 'label' }, 'Variante acceptée. La référence :'), h('div', { class: 'answer' }, r.reference)]);
      }
    } else {
      add(box, h('div', { class: 'verdict' }, 'Raté.'));
      if (r.given.length) add(box, [h('div', { class: 'label' }, 'Votre réponse'), segs(r.given)]);
      add(box, [h('div', { class: 'label' }, 'Attendu'), segs(r.expected)]);
      if (r.matched !== r.reference) {
        add(box, [h('div', { class: 'label' }, 'Référence'), h('div', { class: 'answer' }, r.reference)]);
      }
      r.messages.forEach(function (m) { var p = md(m, 'p'); p.className = 'message'; add(box, p); });
    }
    if (spec && spec.article) {
      add(box, h('p', { class: 'small-text muted', style: 'margin-top:8px' }, 'Avec l’article : ', h('span', { class: 'gr' }, spec.article + ' ' + spec.el)));
    }
    if (audio) add(box, h('div', { style: 'margin-top:10px' }, playBtn(audio, '▶ Écouter', { mini: true })));
    return box;
  }

  /* ---------- Séance ---------- */

  // Séance d'un autre jour à continuer telle quelle : une leçon commencée, ou le test rapide entre deux leçons à la suite.
  function resumes(s) {
    if (s.phase === 'lesson') return !!st.lessonProgress && st.lessonProgress.id === s.lessonId && !st.lessonsDone[s.lessonId];
    return s.phase === 'quiz' && !reviewFirst();
  }

  function viewSession() {
    var s = st.session;
    if (s && s.day !== today && resumes(s)) {
      s.day = today;   // le jour a changé pendant une leçon : elle continue
      save();
    } else if (!s || s.day !== today) {
      var due = dueNow(), test = due.length && (!s || !nextUp().lesson || reviewFirst());
      st.session = { day: today, phase: test ? 'test' : 'after', test: Rounds.create(test ? due : []), lessonId: null };
      save();
    }
    renderSession();
  }

  function setPhase(phase) { st.session.phase = phase; save(); renderSession(); }

  function renderSession() {
    var p = st.session.phase;
    if (p === 'test') return phaseTest();
    if (p === 'after') return phaseAfter();
    if (p === 'quiz') return phaseQuiz();
    if (p === 'lesson') return phaseLesson();
    if (p === 'transform' || p === 'phrase') return phaseTransform();   // « phrase » : séance d'une ancienne version
    return phaseEnd();
  }

  /*
    « Mes mots » : une première réponse compte pour chaque mot qu'elle contient. Phrase dite à voix haute
    et ratée : seuls les mots touchés (mal prononcés) comptent, car on ne sait pas lesquels manquaient.
  */
  function track(spec, ok, detail) {
    var tokens, typed = !!detail && detail.answer !== undefined, hint = !!detail && detail.hint, wrong = detail && detail.wrong || [];
    if (detail && detail.words) {
      // Phrase à trou : seuls les mots manquants comptent. À voix haute et ratée avec deux trous, ou avec d'autres mots touchés :
      // on ne sait pas lequel manquait.
      var sure = typed || ok || (detail.words.length === 1 && !wrong.length), got = {};
      if (sure) detail.words.forEach(function (x) { got[x.id] = x.ok; });
      wrong.forEach(function (id) { got[id] = false; });
      Object.keys(got).forEach(function (id) { countWord(id, got[id], typed ? (hint ? 'h' : 'e') : (hint ? 'i' : 'o')); });
      return save();
    }
    if (typed) tokens = Compare.wordResults(detail.answer, detail.matched);
    else if (ok || wrong.length || spec.kind === 'word') {
      tokens = Compare.basic(spec.audio).split(' ').map(function (t) { return { k: t, ok: ok }; });
    } else return;
    var found = Words.credit(WORDS, tokens);
    // Mots touchés parce que mal prononcés : faux, même si la phrase était juste.
    wrong.forEach(function (id) { if (id in found) found[id] = false; });
    if (!ok && !typed && wrong.length) Object.keys(found).forEach(function (id) { if (wrong.indexOf(id) === -1) delete found[id]; });
    Object.keys(found).forEach(function (id) { countWord(id, found[id], typed ? (hint ? 'h' : 'e') : (hint ? 'i' : 'o')); });
    save();
  }

  function countWord(id, ok, how) {
    if (Words.learned(WORDS.byId[id], st.lessonsDone, st.found)) st.words[id] = Words.record(st.words[id], ok, today, how);
  }

  // key : « id » (écrit) ou « id:dire ». Seul le calendrier de ce défi change.
  function record(key, ok, detail) {
    if (!st.items[key]) return;
    track(SPEC[SRS.base(key)], ok, detail);
    st.items[key] = SRS.review(st.items[key], ok, today, detail && detail.hint);
    var d = st.days[today] || (st.days[today] = { tested: 0, correct: 0 });
    d.tested++;
    if (ok) d.correct++;
    save();
  }

  function phaseTest() {
    // Un élément dont le contenu a disparu est retiré du test.
    var s = st.session.test;
    s.queue = s.queue.filter(function (key) { return SPEC[SRS.base(key)]; });
    runExercise({
      get: function () { return st.session.test; },
      set: function (n) { st.session.test = n; save(); },
      head: function () { return [h('h1', null, 'Test à froid'), h('p', { class: 'muted small-text' }, 'De mémoire.')]; },
      item: function (id, retry, onAnswer, next) {
        return recallCard(id, onAnswer, next, retry ? null : 'Une réponse juste avec un indice compte, et revient demain.');
      },
      onFirst: record,
      done: function () { setPhase('after'); },
      stop: 'Arrêter ici et reprendre plus tard'
    });
  }

  function nextUp() { return SRS.nextUp(st, G.course, lessonItems, today); }

  // Éléments de révision appris dans une leçon.
  function lessonItems(lid) {
    return Object.keys(SPEC).filter(function (id) { return SPEC[id].lesson === lid; });
  }

  function lessonButton(lid) {
    return h('button', { class: 'primary block', onclick: function () { st.session.lessonId = lid; setPhase('lesson'); } },
      st.lessonProgress && st.lessonProgress.id === lid ? 'Reprendre la leçon' : 'Commencer la leçon');
  }

  // À partir de la 3e leçon de la journée : une information, pas un blocage.
  function tomorrowLine(lid) {
    if (SRS.lessonsOn(st.lessonsDone, today) < 2) return null;
    var fresh = lessonItems(lid).filter(function (id) { return !st.items[id]; }).length;
    var n = SRS.dueIds(st.items, SRS.addDays(today, 1)).length + fresh;
    return h('p', { class: 'muted small-text' }, 'Demain : ' + plural(n, 'révision prévue', 'révisions prévues') + ', avec cette leçon.');
  }

  function endButton(cls) {
    return h('button', { class: cls, onclick: function () { setPhase('transform'); } },
      transformsToday().length ? 'Je transforme une phrase' : 'Terminer la séance');
  }

  function phaseAfter() {
    var up = nextUp();
    var score = Rounds.firstScore(st.session.test);
    var lines = [];
    if (score.tested) {
      var p = Math.round(100 * score.correct / score.tested);
      lines.push(h('p', { class: 'big-number' }, score.correct + ' / ' + score.tested));
      lines.push(h('p', { class: 'muted' }, 'justes du premier coup au test à froid (' + p + ' %)'));
      if (score.correct < score.tested) lines.push(h('p', { class: 'small-text muted' }, 'Vos erreurs ont été reprises jusqu’à être justes ; elles reviennent demain.'));
    } else {
      var waiting = dueNow().length;
      lines.push(h('p', null, waiting ? plural(waiting, 'élément', 'éléments') + ' à revoir, quand vous voulez, depuis l’accueil.' : 'Rien à revoir aujourd’hui.'));
    }
    if (up.mode === 'finished') {
      lines.push(h('p', null, 'Toutes les leçons disponibles sont faites : aujourd’hui, révision seulement.'), endButton('primary block'));
    } else if (up.mode === 'lesson') {
      lines.push(h('p', null, 'Leçon suivante :'), h('p', null, h('strong', null, lessonTitle(G.lessons[up.lesson]))),
        tomorrowLine(up.lesson), lessonButton(up.lesson), endButton('block'));
    } else {
      var started = st.quiz && st.quiz.after === up.last && st.quiz.ex;
      lines.push(h('p', null, 'Un test rapide, de mémoire, ouvre la leçon suivante :'),
        h('p', null, h('strong', null, lessonTitle(G.lessons[up.lesson]))),
        h('button', { class: 'primary block', onclick: function () { setPhase('quiz'); } },
          started ? 'Reprendre le test rapide' : 'Commencer le test rapide'),
        endButton('block'));
    }
    lines.push(answersButton(st.session.test));
    mount(h('h1', null, score.tested ? 'Bilan du test' : 'Séance du jour'), h('div', { class: 'card' }, lines));
  }

  /* ---------- Test rapide avant une nouvelle leçon ---------- */

  // Il ne passe jamais par record() : ni le calendrier, ni les 7 jours, ni les progrès n'en tiennent compte.
  function phaseQuiz() {
    var up = nextUp();
    if (up.mode === 'finished') return setPhase('transform');
    if (!st.quiz || st.quiz.after !== up.last) st.quiz = { after: up.last, passed: false, ex: null, missed: [] };
    var q = st.quiz;
    if (!q.ex) q.ex = Rounds.create(SRS.quizItems(lessonItems(up.last), knownItems(), q.missed, Math.random, today));
    q.ex.queue = q.ex.queue.filter(function (key) { return SPEC[SRS.base(key)]; });
    save();

    // Fin du premier tour à 80 % : la leçon s'ouvre tout de suite, sauf si l'on choisit de reprendre ses erreurs.
    function openNow() {
      var s = st.quiz.ex, score = Rounds.firstScore(s);
      return s.round > 1 && SRS.decision(score.tested, score.correct).newAllowed && !st.quiz.fix;
    }
    runExercise({
      get: function () { return st.quiz.ex; },
      set: function (n) { st.quiz.ex = n; if (openNow()) st.quiz.passed = true; save(); },
      head: function () {
        return [h('h1', null, 'Test rapide'), h('p', { class: 'muted small-text' },
          'De mémoire : la dernière leçon et quelques éléments plus anciens. Vos révisions prévues ne changent pas.')];
      },
      item: function (id, retry, onAnswer, next) { return recallCard(id, onAnswer, next); },
      onFirst: function (id, ok, detail) { track(SPEC[SRS.base(id)], ok, detail); },
      finished: openNow,
      done: quizResult,
      stop: 'Arrêter ici et reprendre plus tard'
    });
  }

  // Éléments appris dont le contenu existe toujours.
  function knownItems() {
    var out = {};
    Object.keys(st.items).forEach(function (id) { if (SPEC[SRS.base(id)]) out[id] = st.items[id]; });
    return out;
  }

  function quizResult() {
    var q = st.quiz, s = q.ex, score = Rounds.firstScore(s);
    var next = SRS.nextLesson(G.course, st.lessonsDone);
    var passed = SRS.decision(score.tested, score.correct).newAllowed;
    var wrong = score.tested - score.correct;
    var card = [h('p', { class: 'big-number' }, score.correct + ' / ' + score.tested),
      h('p', { class: 'muted' }, 'justes du premier coup (' + SRS.decision(score.tested, score.correct).percent + ' %)')];
    if (passed) {
      card.push(h('p', null, 'La leçon suivante est ouverte :'), h('p', null, h('strong', null, lessonTitle(G.lessons[next]))),
        tomorrowLine(next), lessonButton(next));
      if (!Rounds.isDone(s)) {
        card.push(h('button', { class: 'block', onclick: function () { q.fix = true; save(); phaseQuiz(); } },
          'Reprendre d’abord ' + (wrong > 1 ? 'mes ' + wrong + ' erreurs' : 'mon erreur')));
      }
    } else {
      card.push(h('p', null, 'Il faut 80 % pour ouvrir la leçon suivante. Vos erreurs ont été reprises : vous pouvez repasser le test tout de suite.'),
        h('button', { class: 'primary block', onclick: function () {
          q.missed = Object.keys(s.first).filter(function (id) { return !s.first[id]; });
          q.ex = null;
          save(); phaseQuiz();
        } }, 'Repasser le test'),
        endButton('block'));
    }
    card.push(answersButton(s));
    mount(h('h1', null, 'Test rapide'), h('div', { class: 'card' }, card));
  }

  function phaseLesson() {
    var lesson = G.lessons[st.session.lessonId];
    if (st.lessonsDone[lesson.id] && !st.lessonProgress) return setPhase('transform');
    if (!st.lessonProgress || st.lessonProgress.id !== lesson.id) {
      st.lessonProgress = { id: lesson.id, step: 0, ex: null };
      save();
    }
    var done = function () { st.lessonProgress = null; setPhase('transform'); };
    if (lesson.type === 'alphabet') runAlphabet(lesson, done);
    else runDialogue(lesson, done);
  }

  // Fin de leçon : ce qu'elle vient d'ouvrir dans « M'entraîner ».
  function unlockedLine(lesson) {
    var n = WORDS.list.filter(function (w) { return w.lesson === lesson.id; }).length;
    var text = G.texts.some(function (t) { return t.after === lesson.id; });
    return h('p', null, h('strong', null, plural(n, 'mot débloqué', 'mots débloqués') + (text ? ' et un texte' : '')), ' : à travailler quand vous voulez dans « M’entraîner », sur l’accueil.');
  }

  function learn(lesson, ids) {
    if (st.lessonsDone[lesson.id]) return;   // bilan réaffiché
    today = computeToday();                  // minuit a pu passer pendant la leçon
    st.session.day = today;
    st.lastLesson = Date.now();
    ids.forEach(function (id) {
      [id, SRS.sayKey(id)].forEach(function (key) { if (!st.items[key]) st.items[key] = SRS.newItem(today); });
    });
    st.lessonsDone[lesson.id] = today;
    st.quiz = null;   // le prochain test rapide portera sur cette leçon
    save();
  }

  /* ---------- « Je transforme une phrase » ---------- */

  function transformSpec(t) { return { id: t.id, kind: 'line', parts: t.parts, traps: t.traps }; }
  function pastTransform(id) {
    var t = TRANS.filter(function (x) { return x.id === id; })[0];
    return t ? { fr: md(t.fr), text: Compare.reference(t), spec: transformSpec(t) } : null;
  }

  function transformsToday() { return SRS.pickTransforms(TRANS, canTransform, st.transforms, today, 3); }

  // Le nouveau mot est appris, et sa dernière réponse écrite était juste, sans indice.
  function canTransform(t) {
    if (t.gap === null || !st.lessonsDone[t.lesson]) return false;
    var id = t.units[t.gap].id, rec = Words.half(st.words[id], 'e'), last = rec && rec.h[rec.h.length - 1];
    return Words.learned(WORDS.byId[id], st.lessonsDone, st.found) && !!last && last.ok && last.m === 'e';
  }

  // Phrases préparées et corrigées dans le contenu. Elles n'entrent pas dans les révisions
  // et ne comptent ni dans les 80 % ni dans les progrès.
  function phaseTransform() {
    var byId = {};
    TRANS.forEach(function (t) { byId[t.id] = t; });
    if (!st.session.transform) { st.session.transform = Rounds.create(transformsToday()); save(); }
    var s = st.session.transform;
    s.queue = s.queue.filter(function (id) { return byId[id] && byId[id].gap !== null; });
    if (!s.items.length) return setPhase('fin');
    runExercise({
      get: function () { return st.session.transform; },
      set: function (n) { st.session.transform = n; save(); },
      head: function () {
        return [h('h1', null, 'Je transforme une phrase'),
          h('p', { class: 'muted small-text' }, 'Une phrase que vous connaissez, avec un seul mot changé (en gras). Retrouvez ce mot en grec, de mémoire.')];
      },
      item: function (id, retry, onAnswer, next) {
        var t = byId[id], spec = transformSpec(t);
        return typedCard({ spec: spec, fr: md(t.fr), audio: Compare.reference(t), gap: { units: t.units, gaps: [t.gap] } }, onAnswer, next);
      },
      onFirst: function (id, ok) {
        (st.transforms[id] = st.transforms[id] || []).push({ d: today, ok: ok });
        save();
      },
      past: pastTransform,
      done: function () { setPhase('fin'); },
      stop: 'Arrêter ici et reprendre plus tard'
    });
  }

  function phaseEnd() {
    var tomorrow = SRS.dueIds(st.items, SRS.addDays(today, 1)).length;
    var up = nextUp();
    mount(
      h('h1', null, 'Séance terminée'),
      h('div', { class: 'card' },
        h('p', null, 'Καλή συνέχεια! (bonne continuation)'),
        h('p', null, tomorrow ? 'Demain : ' + plural(tomorrow, 'élément à revoir', 'éléments à revoir') + '.' : 'Demain : rien à revoir.')),
      up.mode === 'finished' ? null : h('button', { class: 'primary block', onclick: function () {
        st.session = { day: today, phase: up.mode === 'quiz' ? 'quiz' : 'after', test: Rounds.create([]), lessonId: null };
        save(); renderSession();
      } }, 'Continuer : leçon suivante'),
      answersButton(st.session.transform, pastTransform),
      h('a', { class: 'btn block', href: '#/progres' }, 'Voir mes progrès'),
      h('a', { class: 'btn block', href: '#/' }, 'Retour à l’accueil'));
  }

  /* ---------- Leçons : progression sauvegardée ---------- */

  // État des tours de l'étape en cours de la leçon (créé au premier besoin).
  function lessonEx(ids) {
    return {
      get: function () {
        if (!st.lessonProgress.ex) { st.lessonProgress.ex = Rounds.create(ids); save(); }
        return st.lessonProgress.ex;
      },
      set: function (n) { st.lessonProgress.ex = n; save(); }
    };
  }

  function nextStep(render) {
    var p = st.lessonProgress;
    if (p.ex) (p.past = p.past || {})[p.step] = p.ex.log;   // réponses de l'étape, pour les relire
    p.step++;
    p.ex = null;
    save();
    render();
  }

  /* ---------- Leçon d'alphabet ---------- */

  function runAlphabet(lesson, done) {
    var names = ['Les lettres', 'Lire', 'Mots à garder'];
    var kept = lesson.words.filter(function (w) { return w.keep; });
    var keptIds = kept.map(function (w) { return w.id; });

    function head() {
      var i = Math.min(st.lessonProgress.step, 2);
      return [h('p', { class: 'muted small-text' }, 'Alphabet ' + lesson.number + ' · étape ' + (i + 1) + ' / 3'),
              h('h1', null, names[i]), dots(3, i),
              stepsBack(names.slice(0, [0, 1, 2, 2, 3][st.lessonProgress.step]), stepPages)];
    }

    function render() {
      var step = st.lessonProgress.step;
      if (step === 0) return letters();
      if (step === 1) return reading();
      if (step === 2) return nextStep(render);   // ancienne étape « Sur papier », supprimée : le numéro reste pour les sauvegardes
      if (step === 3) return keep();
      return summary();
    }

    // Étape déjà faite, à relire. Leçon commencée avant cette version : pas de réponses gardées, la liste des mots à la place.
    function stepPages(i) {
      if (i === 0) return [lettersView];
      var log = (st.lessonProgress.past || {})[i === 1 ? 1 : 3];
      var pages = log ? pastPages(log, i === 1 ? pastReading : pastRecall) : [];
      return pages.length ? pages : [function () { return h('div', { class: 'card' }, (i === 1 ? lesson.words : kept).map(function (w) {
        return h('p', null, h('span', { class: 'gr gr-m' }, w.el), ' ', w.fr, ' ', playBtn(w.el, '▶', { mini: true }));
      })); }];
    }
    function pastReading(id) { var w = VIEW[id]; return w ? { fr: w.fr, text: w.el, yes: 'Bien lu', no: 'À revoir' } : null; }

    function lettersView() {
      return [h('p', { class: 'muted' }, lesson.title), lesson.intro.map(function (p) { return md(p, 'p'); }), lesson.letters.map(letterCard)];
    }

    function letters() {
      mount(head(), lettersView(),
        h('button', { class: 'primary block', onclick: function () { nextStep(render); } }, 'Suivant : lire'));
    }

    function reading() {
      var ex = lessonEx(lesson.words.map(function (w) { return w.id; }));
      runExercise({
        get: ex.get, set: ex.set,
        head: function () { return head().concat([h('p', { class: 'muted small-text' }, 'Lisez chaque mot à voix haute, puis vérifiez.')]); },
        item: function (id, retry, onAnswer, next) {
          var w = VIEW[id];
          return selfCard({
            center: true,
            prompt: h('div', { class: 'gr-l' }, w.el),
            revealLabel: '▶ Écouter pour vérifier',
            reveal: function () { return wordInfo(w); },
            audio: w.el,
            yes: 'Bien lu', no: 'À revoir',
            again: 'Ce mot reviendra.'
          }, onAnswer, next);
        },
        past: pastReading,
        done: function () { nextStep(render); },
        stop: 'Arrêter ici et reprendre plus tard'
      });
    }

    function keep() {
      var ex = lessonEx(keptIds);
      runExercise({
        get: ex.get, set: ex.set,
        head: function () { return head().concat([h('p', { class: 'muted small-text' }, 'Écrivez chaque mot de mémoire.')]); },
        item: function (id, retry, onAnswer, next) {
          var spec = SPEC[id];
          return typedCard({ spec: spec, fr: spec.fr, audio: spec.audio, wordAudio: true, hints: spec }, onAnswer, next);
        },
        done: function () { nextStep(render); },
        stop: 'Arrêter ici et reprendre plus tard'
      });
    }

    function summary() {
      learn(lesson, keptIds);
      mount(head(), h('div', { class: 'card' },
        unlockedLine(lesson),
        h('p', null, 'Ces 5 mots entrent dans vos révisions. Vous les retrouverez demain, à froid.'),
        h('ul', { class: 'list' }, kept.map(function (w) {
          return h('li', { class: 'word-row' }, h('span', { class: 'gr grow' }, w.el), h('span', { class: 'muted' }, w.prompt || w.fr));
        })),
        h('button', { class: 'primary block', onclick: done }, 'Continuer')));
    }

    render();
  }

  function letterCard(l) {
    return h('div', { class: 'card' },
      h('div', { class: 'letter-pair' }, h('span', { class: 'gr-xl' }, l.upper), h('span', { class: 'gr-xl lower' }, l.lower)),
      h('p', null, l.name ? h('span', { class: 'gr' }, l.name + ' · ') : null, h('strong', null, '« ' + l.sound + ' »')),
      md(l.note, 'p'),
      l.example ? h('div', { class: 'row', style: 'align-items:center' },
        h('span', { class: 'gr-m' }, l.example), playBtn(l.example, '▶', { mini: true })) : null);
  }

  function wordInfo(w) {
    return h('div', { style: 'margin-top:10px' },
      w.hint ? h('p', { class: 'muted' }, '[' + w.hint + ']') : null,
      h('p', null, h('strong', null, w.fr), w.article ? h('span', { class: 'muted' }, ' · ', h('span', { class: 'gr' }, w.article + ' ' + w.el)) : null),
      w.note ? md(w.note, 'p') : null);
  }

  /* ---------- Dialogue ---------- */

  function lineText(x) { return Compare.reference(x); }

  function runDialogue(lesson, done) {
    var names = ['Écouter', 'Comprendre', 'Répéter', 'Cinq mots', 'Compléter'];
    var ids = lesson.lines.map(function (x) { return x.id; });
    var byId = {};
    lesson.lines.forEach(function (x) { byId[x.id] = x; });

    function head() {
      var i = Math.min(st.lessonProgress.step, 4);
      return [h('p', { class: 'muted small-text' }, 'Dialogue ' + lesson.number + ' · étape ' + (i + 1) + ' / 5'),
              h('h1', null, names[i]), dots(5, i),
              stepsBack(names.slice(0, Math.min(st.lessonProgress.step, 5)), stepPages)];
    }

    function render() {
      var step = st.lessonProgress.step;
      if (step === 0) return listen();
      if (step === 1) return understand();
      if (step === 2) return repeat();
      if (step === 3) return keep();
      if (step === 4) return complete();
      return summary();
    }

    // Étape déjà faite, à relire. Leçon commencée avant cette version : pas de réponses gardées, le dialogue à la place.
    function stepPages(i) {
      if (i === 0) return [listenView];
      var log = i > 1 && (st.lessonProgress.past || {})[i];
      var pages = log ? pastPages(log, i === 2 ? pastRepeat : pastRecall) : [];
      return pages.length ? pages : [function () { return dialogueSideBySide(lesson); }];
    }
    function pastRepeat(id) {
      var x = byId[id];
      return x ? { who: lesson.characters[x.speaker].el, fr: x.fr, text: lineText(x), line: true, yes: 'Ça va', no: 'Pas encore' } : null;
    }

    function listen() {
      mount(head(), listenView(),
        h('button', { class: 'primary block', onclick: function () { nextStep(render); } }, 'Suivant : comprendre'));
    }

    function listenView() {
      return [
        h('p', { class: 'gr-m' }, lesson.title),
        h('p', { class: 'muted' }, 'Écoutez d’abord, sans traduction. Plusieurs fois si vous voulez.'),
        h('button', { class: 'play block', onclick: function () {
          Speech.speakAll(lesson.lines.map(lineText));
        } }, '▶ Tout écouter'),
        h('div', { class: 'card' }, lesson.lines.map(function (x) {
          return h('div', { class: 'dlg-line' },
            h('div', { class: 'who' }, lesson.characters[x.speaker].el + (x.stage ? ' (' + x.stage + ')' : '')),
            h('div', { class: 'row', style: 'margin-top:2px;align-items:center' },
              h('span', { class: 'gr-m', style: 'flex:4' }, lineText(x)), playBtn(lineText(x), '▶', { mini: true })));
        }))];
    }

    function understand() {
      mount(head(), dialogueSideBySide(lesson),
        h('button', { class: 'primary block', onclick: function () { nextStep(render); } }, 'Suivant : répéter'));
    }

    function repeat() {
      var ex = lessonEx(ids);
      runExercise({
        get: ex.get, set: ex.set,
        head: function () { return head().concat([h('p', { class: 'muted small-text' }, 'Écoutez, puis répétez à voix haute.')]); },
        item: function (id, retry, onAnswer, next) {
          var x = byId[id];
          var card = h('div', { class: 'card' });
          var zone = h('div');
          add(card, [
            h('div', { class: 'speaker' }, lesson.characters[x.speaker].el),
            sayLine(lineText(x), id, 'gr-m').nodes,
            h('p', { class: 'muted' }, x.fr),
            playBtn(lineText(x), '▶ Écouter'),
            zone]);
          add(zone, h('div', { class: 'row' },
            h('button', { class: 'yes', onclick: function () { onAnswer(true); next(); } }, 'Ça va'),
            h('button', { class: 'no', onclick: function () {
              onAnswer(false);
              say(lineText(x));
              zone.innerHTML = '';
              var nextBtn = h('button', { class: 'primary block', onclick: next }, 'Suivant');
              add(zone, [h('p', { class: 'muted small-text', style: 'margin-top:12px' }, 'Réécoutez-la bien. Cette réplique reviendra.'), nextBtn]);
              focusSoon(nextBtn);
            } }, 'Pas encore')));
          return card;
        },
        past: pastRepeat,
        done: function () { nextStep(render); },
        stop: 'Arrêter ici et reprendre plus tard'
      });
    }

    // Les 5 mots à retenir : montrés un par un, puis écrits.
    function keep() {
      function start() {
        exercise(lesson.keep, 'Écrivez chaque mot en grec. Vous pouvez l’écouter.', function (spec) {
          return { spec: spec, fr: spec.fr, audio: spec.audio, wordAudio: true, hints: spec };
        });
      }
      if (st.lessonProgress.ex) return start();
      discover(lesson.keep, head, start, 'Répétez-le à voix haute. Vous l’écrirez juste après.');
    }

    // Le dialogue, avec un mot appris qui manque dans chaque réplique.
    function complete() {
      exercise(ids, 'Retrouvez le mot qui manque dans chaque réplique.', function (spec) {
        return { spec: spec, fr: spec.fr, who: spec.who, audio: spec.audio, gap: gapOf(spec) };
      });
    }

    function exercise(list, text, card) {
      var ex = lessonEx(list);
      runExercise({
        get: ex.get, set: ex.set,
        head: function () { return head().concat([h('p', { class: 'muted small-text' }, text)]); },
        item: function (id, retry, onAnswer, next) { return typedCard(card(SPEC[id]), onAnswer, next); },
        done: function () { nextStep(render); },
        stop: 'Arrêter ici et reprendre plus tard'
      });
    }

    function summary() {
      learn(lesson, lessonItems(lesson.id));
      mount(head(), h('div', { class: 'card' },
        unlockedLine(lesson),
        h('p', null, 'Vos ' + lesson.keep.length + ' mots et les phrases à trou entrent dans vos révisions, à dire et à écrire.'),
        h('p', null, 'Les autres mots du dialogue se découvrent peu à peu dans « M’entraîner ». Ils ne sont pas nécessaires pour la leçon suivante.'),
        h('button', { class: 'primary block', onclick: done }, 'Continuer')));
    }

    render();
  }

  function dialogueSideBySide(lesson) {
    return [
      h('p', null, h('span', { class: 'gr-m' }, lesson.title), ' — ', lesson.titleFr),
      h('p', { class: 'muted small-text' }, Object.keys(lesson.characters).map(function (k) {
        var c = lesson.characters[k]; return c.el + ' : ' + c.fr;
      }).join(' · ')),
      h('div', { class: 'card' }, lesson.lines.map(function (x) {
        return h('div', { class: 'dlg-line' },
          h('div', { class: 'who' }, lesson.characters[x.speaker].el + (x.stage ? ' (' + x.stage + ')' : '')),
          h('div', { class: 'side' },
            h('div', null, h('span', { class: 'gr-m' }, lineText(x)), ' ', playBtn(lineText(x), '▶', { mini: true })),
            h('div', null, h('div', { class: 'fr' }, x.fr), x.lit ? h('div', { class: 'lit' }, 'Mot à mot : ' + x.lit) : null)));
      })),
      h('h2', null, 'Notes'),
      h('ol', { class: 'notes' }, lesson.notes.map(function (n) { return md(n, 'li'); }))
    ];
  }

  /* ---------- Leçons (relecture) ---------- */

  // La leçon suivante : on la commence ou on la continue aussi d'ici, après le test rapide s'il reste à faire.
  function nextRow(l, inProgress) {
    var quiz = nextUp().mode === 'quiz', review = reviewFirst() ? reviewStep() : null;
    return h('li', { class: 'next-lesson' },
      h('div', { class: 'grow' }, h('strong', null, lessonTitle(l)),
        review ? h('p', { class: 'muted small-text' }, 'Première leçon du jour : d’abord vos révisions.')
          : quiz ? h('p', { class: 'muted small-text' }, 'Un test rapide sur la leçon précédente l’ouvre.') : null,
        h('button', { class: 'primary block', type: 'button', onclick: review ? review.run : function () { start(quiz ? 'quiz' : 'lesson', l.id); } },
          review ? review.button : inProgress ? 'Continuer la leçon' : quiz ? 'Commencer par le test rapide' : 'Commencer la leçon')));
  }

  function viewLessons() {
    mount(
      h('h1', null, 'Leçons'),
      h('p', { class: 'muted' }, 'Chaque leçon débloque des mots, à retrouver dans « M’entraîner ». Relire une leçon ne change pas le calendrier de révision.'),
      h('div', { class: 'card' }, h('ul', { class: 'list' }, G.course.filter(isOpen).map(lessonRow).concat(st.lessonsDone['alpha-6'] ? [
        h('li', null,
          h('span', { class: 'grow' }, h('a', { href: '#/test-final' }, 'Test final — Je sais lire le grec')),
          h('span', { class: 'tag' }, st.finalTest.passedOn ? 'réussi le ' + fmtDate(st.finalTest.passedOn) : 'disponible'))] : []))),
      comingUp(G.course.filter(isClosed)));
  }

  function lessonRow(id) {
    var l = G.lessons[id], d = st.lessonsDone[id];
    if (!d) return nextRow(l, !!st.lessonProgress && st.lessonProgress.id === id);
    return h('li', null, h('span', { class: 'grow' }, h('a', { href: '#/lecon/' + id }, lessonTitle(l))), h('span', { class: 'tag' }, 'faite le ' + fmtDate(d)));
  }

  // Leçons pas encore ouvertes : repliées, pour ne pas les confondre avec ce qu'on peut faire maintenant.
  function comingUp(ids) {
    return ids.length ? h('details', { class: 'coming' }, h('summary', null, plural(ids.length, 'leçon à venir', 'leçons à venir')),
      h('ul', null, ids.map(function (id) { return h('li', null, lessonTitle(G.lessons[id])); }))) : null;
  }
  function isOpen(id) { return !!st.lessonsDone[id] || nextUp().lesson === id; }
  function isClosed(id) { return !isOpen(id); }

  function viewLessonStatic(id) {
    var l = G.lessons[id];
    if (!l || !st.lessonsDone[id]) return go('#/lecons');
    if (l.type === 'dialogue') {
      return mount(h('h1', null, 'Dialogue ' + l.number), dialogueSideBySide(l),
        h('h2', null, 'Défi facultatif'),
        h('p', { class: 'muted small-text' }, 'Écrire les répliques entières, de mémoire. Pour le plaisir : rien n’en dépend.'),
        h('a', { class: 'btn block', href: '#/defi/' + id }, 'Essayer'));
    }
    mount(
      h('h1', null, lessonTitle(l)),
      l.intro.map(function (p) { return md(p, 'p'); }),
      l.letters.map(letterCard),
      h('h2', null, 'Mots'),
      h('div', { class: 'card' }, h('ul', { class: 'list' }, l.words.map(function (w) {
        return h('li', null,
          h('div', { class: 'grow' },
            h('div', { class: 'gr', style: 'font-size:1.5rem' }, w.el, w.keep ? h('span', { class: 'tag' }, '  ★ gardé') : null),
            h('div', null, w.fr),
            w.note ? md(w.note, 'div') : null),
          playBtn(w.el, '▶', { mini: true }));
      }))),
      h('h2', null, 'Écriture à la main'),
      md(l.handwriting, 'p'));
  }

  // Défi : traduire les répliques entières. Compte pour la maîtrise des mots, jamais pour les révisions.
  function viewChallenge(id) {
    var l = G.lessons[id];
    if (!l || l.type !== 'dialogue' || !st.lessonsDone[id]) return go('#/lecons');
    var ex = Rounds.create(l.lines.map(function (x) { return x.id; }));
    function head() { return [h('h1', null, 'Défi : ' + shortTitle(l)), h('p', { class: 'muted small-text' }, 'Écrivez chaque réplique en grec, de mémoire.')]; }
    runExercise({
      get: function () { return ex; },
      set: function (n) { ex = n; },
      head: head,
      item: function (key, retry, onAnswer, next) {
        var spec = SPEC[key];
        return typedCard({ spec: spec, fr: spec.fr, who: spec.who, audio: spec.audio, hints: spec }, onAnswer, next);
      },
      onFirst: function (key, ok, detail) { track(SPEC[key], ok, detail); },
      done: function () {
        var score = Rounds.firstScore(ex);
        mount(head()[0], h('div', { class: 'card' },
          h('p', { class: 'big-number' }, score.correct + ' / ' + score.tested),
          h('p', { class: 'muted' }, 'justes du premier coup'),
          answersButton(ex)),
          h('a', { class: 'btn block', href: '#/lecon/' + id }, 'Retour au dialogue'));
      },
      stop: 'Arrêter le défi'
    });
  }

  /* ---------- Textes : toucher les mots reconnus ---------- */

  // Les textes ouverts : un après chaque leçon qui en a un.
  function allTexts() { return G.texts; }
  function openTexts() { return allTexts().filter(function (t) { return st.lessonsDone[t.after]; }); }

  function viewTexts() {
    var open = openTexts(), more = allTexts().length - open.length;
    mount(
      h('h1', null, 'Textes'),
      h('p', { class: 'muted' }, 'Un vrai texte en grec : touchez les mots que vous reconnaissez.'),
      open.length ? h('div', { class: 'card' }, h('ul', { class: 'list' }, open.map(function (t) {
        var x = st.texts[t.id];
        return h('li', null, h('span', { class: 'grow' }, h('a', { href: '#/texte/' + t.id }, t.title)),
          h('span', { class: 'tag' }, x ? x.found + ' / ' + x.of + ' reconnus' : 'à lire'));
      }))) : null,
      more ? h('p', { class: 'muted small-text' }, open.length ? 'Vos prochaines leçons ouvriront d’autres textes.' : 'Vos leçons ouvriront bientôt un premier texte.') : null);
  }

  // Un mot touché s'allume partout où il apparaît : on compte des mots différents, pas des répétitions.
  function viewText(id) {
    var t = G.texts.filter(function (x) { return x.id === id; })[0];
    if (!t || !st.lessonsDone[t.after]) return go('#/textes');
    var units = Words.readText(WORDS, t.el, G.nearForms, G.names.concat(G.textNames));
    var touched = {}, shown = false;
    var info = h('div', { class: 'word-zone' }), out = h('div', { class: 'text-result' });

    // Compté : seulement un mot déjà débloqué.
    function known(u) { return !!(u.id && Words.unlocked(WORDS.byId[u.id], st.lessonsDone)); }
    units.forEach(function (u) { u.key = known(u) ? u.id : 'x-' + Compare.basic(u.word); });

    var text = h('p', { class: 'gr reading' });
    units.forEach(function (u, i) {
      u.btn = h('button', { class: 'rword', type: 'button', 'aria-pressed': 'false', onclick: function () { touch(u); } }, u.word);
      add(text, [i ? ' ' : null, h('span', { class: 'nobr' }, u.before, u.btn, u.after)]);
    });

    function touch(u) {
      if (shown) { tell(u); return; }
      touched[u.key] = !touched[u.key];
      units.forEach(function (x) {
        if (x.key !== u.key) return;
        x.btn.classList.toggle('on', touched[u.key]);
        x.btn.setAttribute('aria-pressed', String(touched[u.key]));
      });
    }

    // Après « Voir » : le sens d'un mot connu, au toucher.
    function tell(u) {
      var w = WORDS.byId[u.id];
      units.forEach(function (x) { x.btn.classList.toggle('sel', x === u); });
      info.innerHTML = '';
      add(info, h('div', { class: 'card word-info' },
        h('span', { class: 'gr gr-m' }, u.word),
        known(u) ? [h('p', null, wordMeaning(u, w)), playBtn(w.say, '▶ Écouter' + (sameForm(u, w) ? '' : ' ' + w.say), { mini: true })]
                 : h('p', { class: 'muted' }, u.name ? 'Un prénom.' : 'Pas encore appris.')));
    }

    var see = h('button', { class: 'primary block', type: 'button', onclick: reveal }, 'Voir');

    function reveal() {
      shown = true;
      var all = {}, missed = [];
      units.forEach(function (u) {
        u.btn.classList.remove('on');
        u.btn.removeAttribute('aria-pressed');
        if (!known(u)) { u.btn.classList.add('new'); return; }
        u.btn.classList.add(touched[u.key] ? 'found' : 'missed');
        if (!all[u.key] && !touched[u.key]) missed.push(u);
        all[u.key] = true;
      });
      var of = Object.keys(all).length, found = of - missed.length;
      st.texts[t.id] = { d: today, found: found, of: of };
      save();
      see.remove();
      add(out, [
        h('div', { class: 'card' },
          h('p', { class: 'big-number' }, found + ' / ' + of),
          h('p', null, 'Vous avez reconnu ' + plural(found, 'mot', 'mots') + ' sur ' + of + '.'),
          h('p', { class: 'muted small-text' }, 'En gris : des mots pas encore appris, ou des prénoms. Touchez un mot pour voir son sens.'),
          missed.length ? [h('h3', null, 'Vous les connaissiez aussi'), h('ul', { class: 'list' }, missed.map(function (u) {
            var w = WORDS.byId[u.id];
            return h('li', null, h('div', { class: 'grow' }, h('div', { class: 'gr', style: 'font-size:1.4rem' }, u.word),
              h('div', { class: 'muted small-text' }, wordMeaning(u, w))), playBtn(w.say, '▶', { mini: true }));
          }))] : null),
        h('button', { class: 'block', type: 'button', onclick: function () { viewText(id); window.scrollTo(0, 0); } }, 'Recommencer'),
        nextText(id),
        h('a', { class: 'btn block', href: '#/textes' }, 'Tous les textes')]);
      out.scrollIntoView({ block: 'nearest' });
    }

    mount(
      h('h1', null, t.title),
      h('p', { class: 'muted' }, 'Touchez les mots que vous reconnaissez. Pas besoin de tout comprendre.'),
      h('div', { class: 'card' }, text), info, see, out);
  }

  // Après un texte : le prochain qui n'a pas encore été lu.
  function nextText(id) {
    var t = openTexts().filter(function (x) { return x.id !== id && !st.texts[x.id]; })[0];
    return t ? h('a', { class: 'btn block primary', href: '#/texte/' + t.id }, 'Texte suivant') : null;
  }

  function sameForm(u, w) { return Compare.basic(u.word) === Compare.basic(w.say); }

  // Forme différente de celle de la leçon : on rappelle le mot appris.
  function wordMeaning(u, w) {
    var same = sameForm(u, w) || Compare.basic(u.word) === Compare.basic(w.el);
    return same ? w.fr : [h('span', { class: 'gr' }, w.el), ' : ' + w.fr];
  }

  /* ---------- Test final ---------- */

  function viewFinalTest() {
    var T = G.finalTest;
    if (!st.lessonsDone['alpha-6']) {
      return mount(h('h1', null, T.title), h('p', null, 'Ce test devient disponible après l’alphabet 6.'));
    }
    // Un test interrompu recommence depuis le début : rien n'est sauvegardé avant le résultat.
    var run = { reading: null, dictation: null };

    function head(part) {
      return [h('p', { class: 'muted small-text' }, T.title), h('h1', null, part)];
    }

    function intro() {
      mount(
        h('h1', null, T.title),
        st.finalTest.passedOn ? h('p', { class: 'milestone' }, '✓ Réussi le ' + fmtDate(st.finalTest.passedOn)) : null,
        h('div', { class: 'card' },
          h('p', null, h('strong', null, 'Partie 1 : '), 'lire à voix haute ' + T.reading.length + ' mots jamais vus, puis vérifier avec l’audio.'),
          h('p', null, h('strong', null, 'Partie 2 : '), 'écrire ' + T.dictation.length + ' mots déjà appris, sous la dictée. Orthographe exacte ; seul un accent oublié est toléré.'),
          h('p', null, 'Réussite : au moins ' + T.pass + ' / 8 du premier coup dans chaque partie. Les erreurs sont ensuite reprises, pour s’entraîner.'),
          h('p', { class: 'muted small-text' }, 'Si vous quittez le test en cours, il recommencera depuis le début.')),
        h('button', { class: 'primary block', onclick: reading }, 'Commencer'));
    }

    function reading() {
      run.reading = Rounds.create(T.reading.map(function (_, i) { return 'ftr-' + i; }));
      runExercise({
        get: function () { return run.reading; },
        set: function (n) { run.reading = n; },
        head: function () { return head('Partie 1 — lire'); },
        item: function (id, retry, onAnswer, next) {
          var w = VIEW[id];
          return selfCard({
            center: true,
            prompt: [h('p', { class: 'muted small-text' }, 'Lisez à voix haute.'), h('div', { class: 'gr-l' }, w.el)],
            revealLabel: '▶ Écouter pour vérifier',
            reveal: function () { return h('p', { class: 'muted', style: 'margin-top:10px' }, w.fr); },
            audio: w.el,
            question: 'L’aviez-vous lu ainsi ?'
          }, onAnswer, next);
        },
        past: function (id) { return { fr: VIEW[id].fr, text: VIEW[id].el }; },
        done: dictation,
        stop: 'Quitter le test'
      });
    }

    function dictation() {
      run.dictation = Rounds.create(T.dictation.map(function (_, i) { return 'ftd-' + i; }));
      runExercise({
        get: function () { return run.dictation; },
        set: function (n) { run.dictation = n; },
        head: function () { return head('Partie 2 — dictée'); },
        item: function (id, retry, onAnswer, next) {
          var w = VIEW[id];
          return typedCard({ spec: { el: w.el }, audio: w.el, dictation: true }, onAnswer, next);
        },
        onFirst: function (id, ok, typed) { track(null, ok, typed); },   // des mots déjà appris, toujours tapés
        past: function (id) { return { text: VIEW[id].el, spec: { el: VIEW[id].el }, dictation: true }; },
        done: result,
        stop: 'Quitter le test'
      });
    }

    function result() {
      var r = Rounds.firstScore(run.reading).correct;
      var d = Rounds.firstScore(run.dictation).correct;
      var passed = r >= T.pass && d >= T.pass;
      st.finalTest.attempts.push({ d: today, reading: r, dictation: d, passed: passed });
      if (passed && !st.finalTest.passedOn) st.finalTest.passedOn = today;
      save();
      mount(h('h1', null, T.title),
        h('div', { class: 'card' },
          h('p', null, 'Du premier coup — lecture : ' + r + ' / 8 · dictée : ' + d + ' / 8'),
          passed
            ? h('p', { class: 'milestone' }, '✓ Je sais lire le grec')
            : h('p', null, 'Pas encore : il faut ' + T.pass + ' / 8 dans chaque partie. Refaites-le quand vous voulez.')),
        h('a', { class: 'btn block', href: '#/' }, 'Retour à l’accueil'));
    }

    intro();
  }

  /* ---------- Mes mots ---------- */

  var HOW = { e: 'par écrit', h: 'avec indice', o: 'à voix haute', i: 'avec indice', c: 'entraînement', a: 'test à froid' };
  var wordFilter = 'all', wordSearch = '';

  function wordStatus(w) { return Words.status(w, st.words[w.id], st.lessonsDone, st.found); }

  // Recherche : sans accents ni majuscules, en grec comme en français.
  function plain(s) {
    return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ς/g, 'σ').replace(/’/g, '\'');
  }

  function shortTitle(l) { return (l.type === 'dialogue' ? 'Dialogue ' : 'Alphabet ') + l.number; }

  function viewWords() {
    var open = WORDS.list.filter(function (w) { return Words.unlocked(w, st.lessonsDone); });
    var known = open.filter(function (w) { return wordStatus(w) === 'mastered'; }).length;
    var album = h('div');
    var search = h('input', { type: 'text', class: 'fr', placeholder: 'Chercher en grec ou en français', 'aria-label': 'Chercher un mot',
                              autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' });
    search.value = wordSearch;
    search.addEventListener('input', function () { wordSearch = search.value; draw(); });
    var chips = [['all', 'Tous'], ['mastered', 'Maîtrisés'], ['learning', 'À renforcer'], ['say', 'À prononcer']].map(function (f) {
      var b = h('button', { class: 'chip', type: 'button', onclick: function () { wordFilter = f[0]; draw(); } }, f[1]);
      b.filter = f[0];
      return b;
    });

    function draw() {
      chips.forEach(function (b) {
        b.classList.toggle('on', b.filter === wordFilter);
        b.setAttribute('aria-pressed', String(b.filter === wordFilter));
      });
      var q = plain(wordSearch.trim()), found = 0;
      album.innerHTML = '';
      G.course.forEach(function (lid) {
        var list = WORDS.list.filter(function (w) { return w.lesson === lid; });
        if (!st.lessonsDone[lid]) return;
        var shown = list.filter(function (w) {
          return (wordFilter === 'all' || (wordFilter === 'say' ? hardOf(w.id).length > 0 : (wordStatus(w) === 'mastered') === (wordFilter === 'mastered'))) &&
                 (!q || plain((w.article || '') + ' ' + w.el + ' ' + w.fr + ' ' + w.forms.join(' ')).indexOf(q) !== -1);
        });
        if (!shown.length) return;
        found += shown.length;
        add(album, [
          h('h2', { class: 'album-title' }, shortTitle(G.lessons[lid]),
            h('span', { class: 'tag' }, plural(list.length, 'mot', 'mots'))),
          h('div', { class: 'album' }, shown.map(wordCard))]);
      });
      if (!found) add(album, h('p', { class: 'muted' }, 'Aucun mot ici pour l’instant.'));
    }

    mount(
      h('h1', null, 'Mes mots'),
      h('p', { class: 'muted' }, 'Votre dictionnaire : les mots débloqués par vos leçons.'),
      h('div', { class: 'card center collection' },
        h('div', { class: 'huge-number' }, open.length),
        h('p', null, open.length > 1 ? 'mots débloqués' : 'mot débloqué', h('span', { class: 'muted' }, ' sur ' + WORDS.list.length)),
        h('p', { class: 'mastered-line' }, plural(known, 'maîtrisé', 'maîtrisés')),
        open.length ? null : h('p', { class: 'muted small-text' }, 'Les premiers arrivent avec votre première leçon.')),
      search, h('div', { class: 'chips' }, chips), album);
    draw();
  }

  function wordCard(w) {
    var s = wordStatus(w), rec = st.words[w.id];
    function line(side, label) {
      var half = Words.half(rec, side), p = Words.percent(half), ok = Words.sideMastered(half);
      return h('span', { class: 'wcard-tag' + (ok ? ' ok' : '') }, label + ' ' + (p === null ? '–' : p + ' %') + (ok ? ' ✓' : ''));
    }
    return h('a', { class: 'wcard ' + s, href: '#/mot/' + w.id },
      h('span', { class: 'gr wcard-el' }, w.el),
      h('span', { class: 'wcard-fr' }, w.fr),
      hardOf(w.id).length ? h('span', { class: 'wcard-tag say' }, 'à prononcer') : null,
      rec ? [line('d', 'Dire'), line('e', 'Écrire')] : h('span', { class: 'wcard-tag' }, s === 'read' ? 'à découvrir' : 'nouveau'));
  }

  function viewWord(id) {
    var w = WORDS.byId[id];
    if (!w || !Words.unlocked(w, st.lessonsDone)) return go('#/mots');
    var rec = st.words[id], s = wordStatus(w), l = G.lessons[w.lesson];
    mount(
      h('div', { class: 'card center wpage ' + s },
        h('div', { class: w.el.length > 12 ? 'gr-m' : 'gr-l' }, (w.article ? w.article + ' ' : '') + w.el),
        h('p', { class: 'prompt' }, w.fr),
        playBtn(w.el, '▶ Écouter', { mini: true }),
        w.say !== w.el ? h('p', { class: 'small-text', style: 'margin-top:12px' }, 'Dans la leçon : ', h('span', { class: 'gr' }, w.say), ' ', playBtn(w.say, '▶', { mini: true })) : null,
        w.note ? md(w.note, 'p') : null,
        h('p', { class: 'small-text muted', style: 'margin:12px 0 0' }, 'Débloqué dans ', h('a', { href: '#/lecon/' + w.lesson }, shortTitle(l)), ', le ' + fmtDate(st.lessonsDone[w.lesson]))),
      s === 'read'
        ? h('div', { class: 'card' }, h('p', null, 'Vu en lecture seulement. L’entraînement vous le fera découvrir avant de vous le demander.'))
        : [hardCard(id), h('p', { class: 'center' }, h('strong', null, s === 'mastered' ? 'Maîtrisé' : 'À renforcer')),
           halfCard('Dire', Words.half(rec, 'd')), halfCard('Écrire', Words.half(rec, 'e')),
           h('p', { class: 'muted small-text' },
             'Un mot est maîtrisé quand les deux moitiés le sont. Pour chacune : 3 réponses justes de suite, sur 2 jours différents, sans indice.')]);
  }

  // Une moitié de la carte d'un mot : pourcentage, ce qui manque, dernières réponses.
  function halfCard(title, rec) {
    var m = Words.missing(rec);
    return h('div', { class: 'card half' + (m.left ? '' : ' ok') },
      h('h2', null, title, h('span', { class: 'big-number' }, rec ? Words.percent(rec) + ' %' : '–')),
      h('p', null, !m.left ? '✓ Maîtrisé'
        : 'Il manque ' + plural(m.left, 'réponse juste', 'réponses justes de suite') + (m.otherDay ? ', un autre jour' : '') + '.'),
      rec ? h('ul', { class: 'list' }, rec.h.slice(-5).reverse().map(function (x) {
        return h('li', null, h('span', { class: x.ok ? 'mark-ok' : 'mark-bad' }, x.ok ? '✓' : '✗'),
          h('span', { class: 'grow' }, x.ok ? 'juste' : 'faux'), h('span', { class: 'tag' }, HOW[x.m] + ' · ' + fmtDate(x.d)));
      })) : null);
  }

  /* ---------- M'entraîner : dire, écrire ---------- */

  /*
    Séries de 10 mots de la collection, indépendantes des leçons. side : 'd' (cartes à dire, jugées par vous)
    ou 'e' (à écrire, vérifiées). Elles comptent pour la maîtrise des mots, jamais pour le calendrier de révision.
  */
  function viewTrain(side) {
    var says = side === 'd', title = says ? 'Dire mes mots' : 'Écrire mes mots';
    var series = Words.pickSeries(WORDS, st.words, { done: st.lessonsDone, found: st.found, side: side, today: today, max: 10 }, Math.random);
    if (!series.ids.length) return go('#/');
    var ex = Rounds.create(series.ids), times = [];

    function goal() {
      var c = wordCounts(), n = says ? c.leftD : c.leftE;
      return n ? plural(n, 'mot', 'mots') + ' à maîtriser ' + (says ? 'à l’oral' : 'à l’écrit') : 'Tous vos mots sont maîtrisés ' + (says ? 'à l’oral.' : 'à l’écrit.');
    }
    function head() { return [h('h1', null, title), h('p', { class: 'muted small-text' }, goal())]; }
    function past(id) { var w = WORDS.byId[id]; return { says: says, fr: w.ask, text: w.say, spec: wordSpec(w) }; }

    discover(series.fresh, head, function () {
      runExercise({
        get: function () { return ex; },
        set: function (n) { ex = n; },
        head: head,
        item: function (id, retry, onAnswer, next) {
          var w = WORDS.byId[id];
          if (says) return flipCard(w, function (ms) { if (!retry && ms < 60000) times.push(ms); }, function (ok) { onAnswer(ok); next(); });
          return typedCard({ spec: wordSpec(w), fr: w.ask, audio: w.say, wordAudio: true, hints: wordSpec(w) }, onAnswer, next);
        },
        onFirst: function (id, ok, detail) { countWord(id, ok, says ? 'c' : detail.hint ? 'h' : 'e'); save(); },
        past: past,
        done: result,
        stop: 'Arrêter ici'
      });
    });

    function result() {
      var score = Rounds.firstScore(ex);
      var missed = series.ids.filter(function (id) { return !ex.first[id]; });
      var avg = times.reduce(function (a, b) { return a + b; }, 0) / times.length / 1000;
      mount(head(),
        h('div', { class: 'card' },
          h('p', { class: 'big-number' }, score.correct + ' / ' + score.tested),
          h('p', { class: 'muted' }, 'justes du premier coup'),
          times.length ? h('p', null, 'En moyenne ' + avg.toFixed(1).replace('.', ',') + ' s pour retrouver un mot.') : null,
          missed.length ? [h('h3', null, 'À revoir'), h('ul', { class: 'list' }, missed.map(function (id) {
            var w = WORDS.byId[id];
            return h('li', null, h('div', { class: 'grow' }, h('div', { class: 'gr', style: 'font-size:1.4rem' }, w.say), h('div', { class: 'muted small-text' }, w.ask)),
              playBtn(w.say, '▶', { mini: true }));
          }))] : null,
          answersButton(ex, past)),
        h('button', { class: 'primary block', onclick: function () { viewTrain(side); } }, 'Une autre série'),
        h('a', { class: 'btn block', href: says ? '#/ecrire' : '#/dire' }, says ? 'Écrire mes mots' : 'Dire mes mots'),
        h('a', { class: 'btn block', href: '#/' }, 'Retour à l’accueil'));
    }
  }

  /* ---------- M'entraîner : prononcer ---------- */

  function wordsToSay() { return Words.toSay(st.hard, today, 10); }

  // Les mots touchés dans une phrase : le mot, puis sa phrase. Ne compte ni pour les révisions, ni pour la maîtrise.
  function viewSay() {
    var keys = wordsToSay().keys, title = h('h1', null, 'Prononcer'), marks = {}, gone = [];
    if (!keys.length) {
      return mount(title, h('div', { class: 'card' },
        h('p', null, 'Aucun mot à travailler pour l’instant.'),
        h('p', { class: 'muted' }, 'Quand vous répétez ou dites une phrase, touchez les mots que vous avez mal prononcés : vous les retrouverez ici.')),
        h('a', { class: 'btn block', href: '#/' }, 'Retour à l’accueil'));
    }
    keys.forEach(function (k) { marks[k] = st.hard[k]; });
    var ex = Rounds.create(keys);
    function head() { return [title, h('p', { class: 'muted small-text' }, 'Écoutez, répétez le mot, puis la phrase entière. Un mot sort de la liste après deux jours réussis.')]; }

    // La phrase où le mot a été touché, avec ce mot en évidence.
    function phrase(k) {
      var spec = SPEC[marks[k].line];
      return spec ? [h('p', { class: 'gr-m', style: 'margin-top:16px' }, lineUnits(spec.audio).map(function (u, i) {
        return [i ? ' ' : null, u.before, Compare.basic(u.word) === k ? h('strong', { class: 'hard' }, u.word) : u.word, u.after];
      })), h('p', { class: 'muted' }, spec.fr), playBtn(spec.audio, '▶ La phrase')] : null;
    }
    runExercise({
      get: function () { return ex; },
      set: function (n) { ex = n; },
      head: head,
      item: function (k, retry, onAnswer, next) {
        return h('div', { class: 'card' }, h('div', { class: 'mode say' }, 'Prononcer'),
          h('p', { class: 'said-word big' }, soundLine(marks[k])), phrase(k),
          h('div', { class: 'row' },
            h('button', { class: 'yes', type: 'button', onclick: function () { onAnswer(true); next(); } }, 'Ça va'),
            h('button', { class: 'no', type: 'button', onclick: function () { onAnswer(false); next(); } }, 'Pas encore')));
      },
      onFirst: function (k, ok) {
        var m = Words.said(marks[k], ok, today);
        if (m) st.hard[k] = m; else { delete st.hard[k]; gone.push(marks[k].w); }
        save();
      },
      past: function (k) {
        var spec = SPEC[marks[k].line];
        return spec ? { fr: marks[k].w, text: spec.audio, line: true, yes: 'Ça va', no: 'Pas encore' } : null;
      },
      done: function () {
        var score = Rounds.firstScore(ex), left = wordsToSay().left, all = Object.keys(st.hard).length;
        mount(title, h('div', { class: 'card' },
          h('p', { class: 'big-number' }, score.correct + ' / ' + score.tested),
          h('p', { class: 'muted' }, 'bien prononcés du premier coup'),
          gone.length ? h('p', null, '✓ Sorti de la liste : ', h('span', { class: 'gr' }, gone.join(', '))) : null,
          h('p', null, !all ? 'Votre liste est vide. Bravo !' : left ? 'Encore ' + plural(left, 'mot', 'mots') + ' à travailler aujourd’hui.' : 'À redire un autre jour : ' + plural(all, 'mot', 'mots') + '.')),
          left ? h('button', { class: 'primary block', type: 'button', onclick: viewSay }, 'Continuer') : null,
          h('a', { class: 'btn block', href: '#/' }, 'Retour à l’accueil'));
      },
      stop: 'Arrêter ici'
    });
  }

  // Les mots à prononcer d'une carte de la collection, avec leur phrase.
  function hardOf(id) { return Object.keys(st.hard).filter(function (k) { return st.hard[k].id === id; }); }
  function hardCard(id) {
    var keys = hardOf(id);
    if (!keys.length) return null;
    return h('div', { class: 'card' }, h('h2', { style: 'margin-top:0' }, 'À prononcer'), keys.map(function (k) {
      var m = st.hard[k], spec = SPEC[m.line];
      return [h('p', { class: 'said-word' }, soundLine(m)),
        spec ? h('p', null, h('span', { class: 'gr' }, spec.audio), ' ', playBtn(spec.audio, '▶', { mini: true })) : null,
        h('button', { class: 'link small-text', type: 'button', onclick: function () { delete st.hard[k]; save(); viewWord(id); } }, 'Retirer « ' + m.w + ' » de la liste')];
    }));
  }

  // Mot de la collection à écrire : la forme vue dans la leçon, avec les autres réponses justes.
  function wordSpec(w) {
    return SPEC[w.id] || { kind: 'word', el: w.say, article: w.say === w.el ? w.article : null, alts: w.also };
  }

  // Mots seulement lus dans une leçon : montrés et écoutés d'abord, demandés ensuite dans la série.
  function discover(ids, head, then, text) {
    var i = 0;
    function show() {
      if (i >= ids.length) return then();
      var w = WORDS.byId[ids[i]];
      var btn = h('button', { class: 'primary block', type: 'button', onclick: function () {
        st.found[w.id] = today; save(); i++; show();
      } }, 'Continuer');
      mount(head(), h('p', { class: 'counter' }, 'Mot nouveau ' + (i + 1) + ' / ' + ids.length),
        h('div', { class: 'card center' },
          h('div', { class: 'mode' }, 'Découvrir'),
          h('div', { class: w.say.length > 12 ? 'gr-m' : 'gr-l' }, (w.article ? w.article + ' ' : '') + w.say),
          h('p', { class: 'hint-sound' }, '[' + Hints.sound(w.say) + ']'),
          h('p', { class: 'prompt' }, w.fr),
          playBtn(w.say, '▶ Écouter', { mini: true }),
          w.note ? md(w.note, 'p') : null,
          h('p', { class: 'muted small-text', style: 'margin-top:14px' }, text || 'Répétez-le à voix haute. Il vous sera demandé à la fin de cette série.'),
          btn),
        stopLink('Arrêter ici'));
      say(w.say);
      focusSoon(btn);
    }
    show();
  }

  /*
    Carte : le français ; on la touche pour voir le grec ; puis on la glisse, à droite « juste », à gauche « faux ».
    Aussi : deux boutons, et au clavier Espace, → et ←.
  */
  function flipCard(w, onFlip, onAnswer) {
    var start = Date.now(), flipped = false, done = false, from = null, dx = 0;
    var body = h('div', { class: 'flip-body' }, h('p', { class: 'flip-fr' }, w.ask), h('p', { class: 'muted small-text' }, 'Dites-le en grec, puis touchez la carte.'));
    var card = h('div', { class: 'flip', role: 'button', tabindex: '0', 'aria-label': 'Voir la réponse' }, body);
    var no = h('button', { class: 'no', type: 'button', onclick: function () { answer(false); } }, '← J’avais tort');
    var yes = h('button', { class: 'yes', type: 'button', onclick: function () { answer(true); } }, 'J’avais raison →');
    var choice = h('div', { class: 'row flip-choice' }, no, yes);
    var wrap = h('div', { class: 'flip-wrap' }, card, choice);

    function flip() {
      if (flipped) return;
      flipped = true;
      onFlip(Date.now() - start);
      say(w.say);
      body.innerHTML = '';
      add(body, [h('p', { class: 'muted' }, w.ask),
        h('div', { class: w.say.length > 12 ? 'gr-m' : 'gr-l' }, w.say),
        w.say !== w.el ? h('p', { class: 'muted small-text' }, 'Forme de base : ', h('span', { class: 'gr' }, (w.article ? w.article + ' ' : '') + w.el)) : null]);
      card.classList.add('flipped');
      card.removeAttribute('role');
      card.removeAttribute('aria-label');
      choice.classList.add('ready');
    }
    function answer(ok) {
      if (!flipped || done) return;
      done = true;
      document.removeEventListener('keydown', key);
      move(ok ? 500 : -500);
      card.style.opacity = '0';
      setTimeout(function () { if (wrap.isConnected) onAnswer(ok); }, 160);
    }
    function move(x) {
      card.style.transform = x ? 'translateX(' + x + 'px) rotate(' + x / 25 + 'deg)' : '';
      card.classList.toggle('right', x > 30);
      card.classList.toggle('left', x < -30);
    }
    function key(e) {
      if (!wrap.isConnected) { if (!parked) document.removeEventListener('keydown', key); return; }
      if (e.repeat) return;
      if (e.key === 'ArrowRight') answer(true);
      else if (e.key === 'ArrowLeft') answer(false);
      else if ((e.key === ' ' || e.key === 'Enter') && !flipped) { e.preventDefault(); flip(); }
    }
    card.addEventListener('pointerdown', function (e) {
      if (done) return;
      from = e.clientX; dx = 0;
      card.setPointerCapture(e.pointerId);
      card.classList.add('drag');
    });
    card.addEventListener('pointermove', function (e) {
      if (from === null || !flipped) return;
      dx = e.clientX - from;
      move(dx);
    });
    card.addEventListener('pointerup', function () {
      if (from === null) return;
      from = null;
      card.classList.remove('drag');
      if (!flipped) flip();
      else if (Math.abs(dx) > 80) answer(dx > 0);
      else move(0);
    });
    card.addEventListener('pointercancel', function () { from = null; card.classList.remove('drag'); move(0); });
    document.addEventListener('keydown', key);
    return wrap;
  }

  /* ---------- Progrès ---------- */

  function canDo(c) {
    if (c.milestone === 'finalTest') {
      var on = st.finalTest.passedOn;
      return { green: !!on, tag: on ? 'test réussi le ' + fmtDate(on) : 'test final' };
    }
    var s = SRS.canDoStatus(c.items, st.items);
    return { green: s.green, tag: s.solid + ' / ' + s.total + ' acquis' };
  }

  function viewProgress() {
    var count = { say: { word: 0, line: 0 }, write: { word: 0, line: 0 } };
    Object.keys(st.items).forEach(function (key) {
      var spec = SPEC[SRS.base(key)];
      if (spec && SRS.isProducible(st.items[key])) count[SRS.isSay(key) ? 'say' : 'write'][spec.kind === 'word' ? 'word' : 'line']++;
    });
    function stats(title, c) {
      return [h('h3', null, title), h('div', { class: 'stats' },
        h('div', null, h('div', { class: 'big-number' }, c.word), h('div', { class: 'muted' }, c.word > 1 ? 'mots' : 'mot')),
        h('div', null, h('div', { class: 'big-number' }, c.line), h('div', { class: 'muted' }, c.line > 1 ? 'phrases' : 'phrase')))];
    }
    mount(
      h('h1', null, 'Ce que je sais dire et écrire'),
      h('div', { class: 'card' },
        h('p', { class: 'muted small-text' }, 'Seul, de mémoire, du premier coup au dernier test à froid :'),
        stats('Dire', count.say), stats('Écrire', count.write)),
      h('h2', null, 'Je sais…'),
      h('div', { class: 'card' }, h('ul', { class: 'list' }, G.canDo.map(function (c) {
        var s = canDo(c);
        return h('li', null, h('span', { class: 'dot' + (s.green ? ' green' : '') }),
          h('span', { class: 'grow' }, c.text), h('span', { class: 'tag' }, s.tag));
      }))),
      h('p', { class: 'muted small-text' }, 'Un élément devient vert quand vous savez le dire et l’écrire : pour chacun, deux réussites de mémoire à au moins 7 jours d’écart, sans raté depuis.'),
      h('p', { class: 'small-text' }, 'Niveau : ' + G.level + '.'));
  }

  /* ---------- Réglages ---------- */

  function viewSettings() {
    var msg = h('p', { class: 'small-text', role: 'status' });
    // 100 % = vitesse de l'enregistrement (0,85 dans les sauvegardes).
    function pct() { return Math.round(st.settings.rate / 0.85 * 100) + ' %'; }
    var rateLabel = h('span', null, pct());
    var rate = h('input', { type: 'range', min: '0.6', max: '1.1', step: '0.05', value: String(st.settings.rate), 'aria-label': 'Vitesse', style: 'width:100%' });
    rate.addEventListener('input', function () {
      st.settings.rate = parseFloat(rate.value);
      rateLabel.textContent = pct();
      Speech.configure(st.settings); save();
    });
    var offline = h('p', { class: 'small-text muted', role: 'status' },
      'Pas encore disponible hors ligne : gardez l’application ouverte quelques instants avec Internet.');
    if ('serviceWorker' in navigator && location.protocol !== 'file:') {
      navigator.serviceWorker.ready.then(function () { offline.textContent = '✓ Leçons et audio disponibles hors ligne sur cet appareil.'; });
    }
    var audioBlock = [
      h('p', null, 'Vitesse : ', rateLabel), rate,
      playBtn('Καλημέρα! Τι θα πάρετε;', '▶ Tester la voix'),
      offline,
      h('p', { class: 'small-text muted' }, 'Voix : JOY (Chara Kaltsou), licence ',
        h('a', { href: 'https://creativecommons.org/licenses/by-nc/4.0/' }, 'CC BY-NC 4.0'), '. Les mêmes enregistrements sur tous vos appareils.')];

    var file = h('input', { type: 'file', accept: 'application/json,.json', hidden: true });
    file.addEventListener('change', function () {
      if (!file.files[0]) return;
      Storage.importFile(file.files[0]).then(function (data) {
        if (!confirm('Remplacer la progression de cet appareil par celle du fichier ?')) return;
        st = data; startWords(); save(); Speech.configure(st.settings);
        msg.textContent = 'Progression importée.';
      }).catch(function (e) { msg.textContent = 'Import impossible : ' + e.message; });
      file.value = '';
    });

    mount(
      h('h1', null, 'Réglages'),
      h('h2', null, 'Audio'), h('div', { class: 'card' }, audioBlock),
      h('h2', null, 'Clavier grec'), h('div', { class: 'card' }, keyboardHelp()),
      h('h2', null, 'Ma progression'),
      h('div', { class: 'card' },
        h('p', { class: 'muted small-text' }, 'Elle est enregistrée sur cet appareil seulement. Exportez-la pour la garder ou la transférer.'),
        h('button', { class: 'block', onclick: function () { Storage.exportFile(st, today); } }, 'Exporter (fichier .json)'),
        h('button', { class: 'block', onclick: function () { file.click(); } }, 'Importer un fichier'),
        file, msg,
        h('hr'),
        h('button', { class: 'link', onclick: function () {
          if (!confirm('Effacer toute la progression de cet appareil ? C’est définitif (sauf si vous avez un export).')) return;
          Storage.dropBackup();
          st = Storage.defaults(); st.onboarded = true; startWords(); save(); Speech.configure(st.settings);
          msg.textContent = 'Progression effacée.';
        } }, 'Tout effacer')));
  }
})();
