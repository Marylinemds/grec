/* Interface de l'application. La logique de révision est dans srs.js, la vérification dans compare.js. */
(function () {
  'use strict';

  var G = window.GREC;
  var st;            // état sauvegardé
  var today;         // date du jour « AAAA-MM-JJ »
  var sess = null;   // séance en cours (en mémoire)
  var SPEC = {};     // id → élément de révision (mot gardé ou réplique)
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

  function buildSpecs() {
    Object.keys(G.lessons).forEach(function (lid) {
      var l = G.lessons[lid];
      (l.words || []).forEach(function (w) {
        if (!w.keep) return;
        SPEC[w.id] = { id: w.id, kind: 'word', lesson: lid, el: w.el, article: w.article, alts: w.alts,
                       fr: w.prompt || w.fr, audio: w.el };
      });
      (l.lines || []).forEach(function (x) {
        var c = l.characters[x.speaker];
        SPEC[x.id] = { id: x.id, kind: 'line', lesson: lid, parts: x.parts, traps: x.traps, fr: x.fr,
                       audio: Compare.reference(x), who: c.el + ', ' + c.fr };
      });
    });
  }

  function boot() {
    st = Storage.load();
    Speech.configure(st.settings);
    buildSpecs();
    window.addEventListener('hashchange', route);
    route();
  }

  loadScripts(G.files).then(Speech.init).then(boot).catch(function (e) {
    app.textContent = e.message;
  });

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

  function playBtn(text, label, opts) {
    opts = opts || {};
    var b = h('button', { class: 'play' + (opts.mini ? ' mini' : ''), type: 'button', 'aria-label': 'Écouter' },
              label || '▶ Écouter');
    b.addEventListener('click', function () {
      if (!Speech.available()) { b.textContent = 'Pas de voix grecque sur cet appareil'; return; }
      Speech.speak(text, opts.rate ? { rate: opts.rate } : null);
      if (opts.after) opts.after();
    });
    return b;
  }

  function dots(n, cur) {
    var d = h('div', { class: 'dots', 'aria-hidden': 'true' });
    for (var i = 0; i < n; i++) d.appendChild(h('span', { class: i <= cur ? 'on' : '' }));
    return d;
  }

  function focusSoon(el) { setTimeout(function () { el.focus(); }, 30); }

  function greekInput(multi) {
    var props = { lang: 'el', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false',
                  autocorrect: 'off', placeholder: 'Écrivez en grec…' };
    if (multi) return h('textarea', Object.assign({ rows: 3 }, props));
    return h('input', Object.assign({ type: 'text' }, props));
  }

  /* ---------- Aide : voix et clavier ---------- */

  function voiceHelp() {
    return h('div', null,
      h('p', null, Speech.supported()
        ? 'Cet appareil n’a pas de voix grecque : l’audio, les exercices à voix haute et la dictée ne peuvent pas fonctionner.'
        : 'Ce navigateur ne sait pas lire à voix haute : l’audio ne peut pas fonctionner.'),
      h('p', null, 'Pour installer une voix grecque :'),
      h('ul', null,
        h('li', null, h('strong', null, 'Android : '), 'Paramètres › Accessibilité (ou Gestion globale) › Synthèse vocale › moteur Google › Installer les données vocales › Ελληνικά.'),
        h('li', null, h('strong', null, 'iPhone : '), 'Réglages › Accessibilité › Contenu énoncé › Voix › Grec › Melina.'),
        h('li', null, h('strong', null, 'Windows : '), 'Paramètres › Heure et langue › Voix › Ajouter des voix › Grec.')),
      h('p', { class: 'muted small-text' }, 'Ensuite, fermez complètement le navigateur et rouvrez l’application.'));
  }

  function voiceBanner() {
    if (Speech.available()) return null;
    return h('div', { class: 'banner' }, h('h3', null, 'Pas de voix grecque'), voiceHelp());
  }

  function keyboardHelp() {
    return h('div', null,
      h('p', null, 'Pour taper vos réponses, ajoutez un clavier grec à votre appareil :'),
      h('ul', null,
        h('li', null, h('strong', null, 'Android (Gboard) : '), 'Paramètres › Système › Langues et saisie › Clavier à l’écran › Gboard › Langues › Ajouter › Ελληνικά. Accent : appui long sur la voyelle.'),
        h('li', null, h('strong', null, 'iPhone : '), 'Réglages › Général › Clavier › Claviers › Ajouter un clavier › Grec. Accent : appui long sur la voyelle.'),
        h('li', null, h('strong', null, 'Windows : '), 'Paramètres › Heure et langue › Langue › Ajouter une langue › Grec. Changer de clavier : Windows + Espace. Accent : touche ; puis la voyelle. Le ς est sur la touche W.')),
      h('p', { class: 'muted small-text' }, 'Un accent oublié est signalé mais la réponse reste juste.'));
  }

  /* ---------- Navigation ---------- */

  function route() {
    today = computeToday();
    Speech.stop();
    var hash = location.hash || '#/';
    var nav = document.getElementById('nav');
    nav.hidden = false;
    Array.prototype.forEach.call(nav.querySelectorAll('a'), function (a) {
      var target = a.getAttribute('href');
      a.classList.toggle('active', target === '#/' ? (hash === '#/' || hash === '#/seance') : hash.indexOf(target) === 0);
    });
    if (!st.onboarded && hash !== '#/bienvenue') { location.hash = '#/bienvenue'; return; }
    if (hash === '#/seance') return viewSession();
    if (hash === '#/lecons') return viewLessons();
    if (hash.indexOf('#/lecon/') === 0) return viewLessonStatic(hash.slice(8));
    if (hash === '#/test-final') return viewFinalTest();
    if (hash === '#/progres') return viewProgress();
    if (hash === '#/reglages') return viewSettings();
    if (hash === '#/bienvenue') return viewWelcome();
    return viewHome();
  }

  function go(hash) { if (location.hash === hash) route(); else location.hash = hash; }

  /* ---------- Bienvenue ---------- */

  function viewWelcome() {
    document.getElementById('nav').hidden = true;
    mount(
      h('h1', null, 'Καλώς ήρθατε'),
      h('p', { class: 'muted' }, 'Bienvenue. Quelques mots sur la méthode, une seule fois.'),
      h('div', { class: 'card' },
        h('ul', null,
          h('li', null, 'Vous retrouvez le grec de mémoire, à l’écrit ou à voix haute, avant de voir la réponse. Pas de choix multiples.'),
          h('li', null, 'Chaque séance commence par un test à froid de ce que vous avez appris, à intervalles croissants (1, 3, 7, 21, 60 jours).'),
          h('li', null, 'Moins de 80 % de réussite : la séance est une révision, sans nouveauté.'),
          h('li', null, 'Peu de choses nouvelles à la fois : environ 5 par séance.'),
          h('li', null, 'Vous terminez en écrivant une phrase vraie sur votre vie.'),
          h('li', null, 'Le progrès, c’est ce que vous savez dire ou écrire seul. Pas de points ni de séries.'))),
      h('h2', null, 'Audio'),
      Speech.available()
        ? h('p', null, '✓ Voix grecque trouvée sur cet appareil.')
        : h('div', { class: 'banner' }, voiceHelp()),
      h('h2', null, 'Clavier'),
      keyboardHelp(),
      h('p', { class: 'muted small-text' }, 'Votre progression reste sur cet appareil. Pensez à l’exporter de temps en temps (Réglages).'),
      h('button', { class: 'primary block', onclick: function () { st.onboarded = true; save(); go('#/'); } }, 'Commencer'));
  }

  /* ---------- Accueil ---------- */

  function viewHome() {
    var due = SRS.dueIds(st.items, today);
    var next = SRS.nextLesson(G.course, st.lessonsDone);
    var lessonLine;
    var day = st.days[today];
    if (st.newLessonOn === today) lessonLine = 'Leçon du jour faite. Demain, la suite.';
    else if (day && !SRS.decision(day.tested, day.correct).newAllowed) lessonLine = 'Aujourd’hui, révision seulement : le test à froid est sous 80 %.';
    else if (next) lessonLine = 'Ensuite : ' + lessonTitle(G.lessons[next]) + (due.length ? ' (si le test à froid atteint 80 %)' : '');
    else lessonLine = 'Toutes les leçons disponibles sont faites : la séance est une révision.';

    var inProgress = sess && sess.day === today && sess.step !== 'fin';
    var finalCard = null;
    if (st.lessonsDone['alpha-6'] && !st.finalTest.passedOn) {
      finalCard = h('div', { class: 'card' },
        h('h3', null, 'Test final : « Je sais lire le grec »'),
        h('p', null, 'Lire 8 mots inconnus et en écrire 8 sous la dictée.'),
        h('a', { class: 'btn block', href: '#/test-final' }, 'Passer le test'));
    }

    mount(
      h('p', { class: 'muted' }, fmtDate(today, true)),
      h('h1', null, due.length ? plural(due.length, 'élément à revoir', 'éléments à revoir') : 'Rien à revoir aujourd’hui'),
      h('p', null, lessonLine),
      voiceBanner(),
      h('button', { class: 'primary block', onclick: function () {
        if (!inProgress) sess = null;
        go('#/seance');
      } }, inProgress ? 'Reprendre la séance' : 'Commencer la séance'),
      st.finalTest.passedOn ? h('p', { class: 'milestone center', style: 'margin-top:18px' }, '✓ Je sais lire le grec') : null,
      finalCard);
  }

  function lessonTitle(l) {
    if (l.type === 'alphabet') return 'Alphabet ' + l.number + ' — ' + l.title;
    return 'Dialogue ' + l.number + ' — ' + l.title + ' (' + l.titleFr + ')';
  }

  /* ---------- Séance ---------- */

  function viewSession() {
    if (!sess || sess.day !== today) {
      var q = SRS.dueIds(st.items, today);
      sess = { day: today, queue: q, idx: 0, missed: [], tested: 0, correct: 0, step: q.length ? 'test' : 'after' };
    }
    renderSession();
  }

  function setStep(step) { sess.step = step; renderSession(); }

  function renderSession() {
    if (sess.step === 'test') return stepTest();
    if (sess.step === 'after') return stepAfter();
    if (sess.step === 'lesson') return stepLesson();
    if (sess.step === 'redo') return stepRedo();
    if (sess.step === 'phrase') return stepPhrase();
    return stepEnd();
  }

  function record(id, ok) {
    st.items[id] = SRS.review(st.items[id], ok, today);
    var d = st.days[today] || (st.days[today] = { tested: 0, correct: 0 });
    d.tested++;
    if (ok) d.correct++;
    save();
    sess.tested++;
    if (ok) sess.correct++; else sess.missed.push(id);
  }

  function stepTest() {
    var id = sess.queue[sess.idx];
    var spec = SPEC[id];
    if (!spec) { sess.idx++; return sess.idx < sess.queue.length ? stepTest() : setStep('after'); }
    mount(
      h('h1', null, 'Test à froid'),
      h('p', { class: 'counter' }, (sess.idx + 1) + ' / ' + sess.queue.length + ' — de mémoire, sans aide'),
      recallCard(spec, function (ok) {
        record(id, ok);
      }, function () {
        sess.idx++;
        if (sess.idx < sess.queue.length) stepTest(); else setStep('after');
      }));
  }

  // Rappel à froid d'un élément : tapé (vérifié) ou à voix haute (auto-évalué).
  function recallCard(spec, onResult, onNext) {
    var card = h('div', { class: 'card' });
    var answered = false;

    function render() {
      card.innerHTML = '';
      var spoken = st.settings.answerMode === 'speak';
      add(card, [
        spec.who ? h('div', { class: 'speaker' }, spec.who) : null,
        h('p', { class: 'prompt' }, spec.fr)
      ]);
      var toggle = h('button', { class: 'link small-text', type: 'button', onclick: function () {
        st.settings.answerMode = spoken ? 'type' : 'speak'; save(); render();
      } }, spoken ? 'Répondre en tapant' : 'Répondre à voix haute');

      if (spoken) {
        var reveal = h('div');
        var btn = h('button', { class: 'play block', type: 'button', onclick: function () {
          btn.remove(); toggle.remove();
          var played = Speech.available();
          if (played) Speech.speak(spec.audio);
          add(reveal, [
            h('div', { class: 'label' }, 'Réponse'),
            h('div', { class: 'answer' }, spec.audio),
            played ? playBtn(spec.audio, '▶ Réécouter', { mini: true }) : h('p', { class: 'muted small-text' }, 'Pas de voix grecque : comparez avec le texte.'),
            h('p', { style: 'margin-top:12px' }, 'Aviez-vous dit la même chose ?'),
            h('div', { class: 'row' },
              h('button', { class: 'yes', onclick: function () { done(true); } }, 'Juste'),
              h('button', { class: 'no', onclick: function () { done(false); } }, 'Raté'))
          ]);
        } }, '▶ Écouter et voir la réponse');
        add(card, [h('p', { class: 'muted' }, 'Dites-le à voix haute, puis écoutez.'), btn, reveal, toggle]);
        return;
      }

      var input = greekInput(spec.kind === 'line');
      var out = h('div');
      var check = h('button', { class: 'primary block', type: 'button' }, 'Vérifier');
      function verify() {
        if (answered || !input.value.trim()) return;
        answered = true;
        var r = Compare.check(input.value, spec);
        input.disabled = true; check.remove(); toggle.remove();
        onResult(r.ok);
        var next = h('button', { class: 'primary block', type: 'button', onclick: onNext }, 'Suivant');
        add(out, [feedbackBox(r, spec), next]);
        focusSoon(next);
      }
      check.addEventListener('click', verify);
      input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); verify(); }
      });
      add(card, [spec.kind === 'word' ? playBtn(spec.audio, '▶ Écouter le mot', { mini: true }) : null,
                 input, check, out, toggle]);
      focusSoon(input);
    }

    function done(ok) {
      if (answered) return;
      answered = true;
      onResult(ok);
      onNext();
    }

    render();
    return card;
  }

  function feedbackBox(r, spec) {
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
    if (spec && spec.audio) add(box, h('div', { style: 'margin-top:10px' }, playBtn(spec.audio, '▶ Écouter', { mini: true })));
    return box;
  }

  function stepAfter() {
    var plan = SRS.planAfterTest(st, G.course, today);
    sess.plan = plan;
    var lines = [];
    if (sess.tested) {
      var p = Math.round(100 * sess.correct / sess.tested);
      lines.push(h('p', { class: 'big-number' }, sess.correct + ' / ' + sess.tested));
      lines.push(h('p', { class: 'muted' }, 'justes au test à froid (' + p + ' %)'));
    } else {
      lines.push(h('p', null, 'Rien à revoir aujourd’hui.'));
    }
    var after = sess.missed.length ? 'redo' : 'phrase';
    var btn;
    if (plan.mode === 'lesson') {
      if (sess.tested) lines.push(h('p', null, 'Au moins 80 % : nouvelle leçon aujourd’hui.'));
      lines.push(h('p', null, h('strong', null, lessonTitle(G.lessons[plan.lesson]))));
      btn = h('button', { class: 'primary block', onclick: function () { sess.lesson = plan.lesson; setStep('lesson'); } }, 'Commencer la leçon');
    } else if (plan.mode === 'review') {
      lines.push(h('p', null, 'Moins de 80 % : aujourd’hui, pas de nouvelle leçon. On revoit ce qui a échappé, tranquillement.'));
      btn = h('button', { class: 'primary block', onclick: function () { setStep(after); } }, 'Revoir mes erreurs');
    } else {
      lines.push(h('p', null, plan.mode === 'doneToday'
        ? 'La leçon du jour est déjà faite.'
        : 'Toutes les leçons disponibles sont faites : aujourd’hui, révision seulement.'));
      btn = h('button', { class: 'primary block', onclick: function () { setStep(after); } },
              sess.missed.length ? 'Revoir mes erreurs' : 'Écrire ma phrase vraie');
    }
    mount(h('h1', null, sess.tested ? 'Bilan du test' : 'Séance du jour'), h('div', { class: 'card' }, lines, btn));
  }

  function stepLesson() {
    var lesson = G.lessons[sess.lesson];
    var done = function () { setStep(sess.missed.length ? 'redo' : 'phrase'); };
    if (lesson.type === 'alphabet') runAlphabet(lesson, done);
    else runDialogue(lesson, done);
  }

  function learn(lesson, ids) {
    ids.forEach(function (id) { if (!st.items[id]) st.items[id] = SRS.newItem(today); });
    st.lessonsDone[lesson.id] = today;
    st.newLessonOn = today;
    save();
  }

  function stepRedo() {
    var list = sess.missed.slice();
    var i = 0;
    function next() {
      if (i >= list.length) { setStep('phrase'); return; }
      var spec = SPEC[list[i]];
      mount(
        h('h1', null, 'Ce qui a échappé'),
        h('p', { class: 'counter' }, (i + 1) + ' / ' + list.length + ' — ne change pas le calendrier'),
        practiceCard(spec, { showFirst: true, onDone: function () { i++; next(); } }));
    }
    next();
  }

  /*
    Entraînement jusqu'à la bonne réponse (leçons et erreurs du jour). N'affecte pas le calendrier.
    showFirst : montrer d'abord la réponse, puis la cacher.
  */
  function practiceCard(spec, opts) {
    var card = h('div', { class: 'card' });

    function study() {
      card.innerHTML = '';
      add(card, [
        spec.who ? h('div', { class: 'speaker' }, spec.who) : null,
        h('p', { class: 'prompt' }, spec.fr),
        h('div', { class: 'gr-m', style: 'margin:10px 0' }, spec.audio),
        playBtn(spec.audio, '▶ Écouter', { mini: true }),
        h('button', { class: 'primary block', onclick: attempt }, 'Je cache et je l’écris')
      ]);
    }

    function attempt() {
      card.innerHTML = '';
      var input = greekInput(spec.kind === 'line');
      var out = h('div');
      var check = h('button', { class: 'primary block', type: 'button' }, 'Vérifier');
      var locked = false;
      function verify() {
        if (locked || !input.value.trim()) return;
        locked = true;
        var r = Compare.check(input.value, spec);
        input.disabled = true; check.remove();
        var btn = r.ok
          ? h('button', { class: 'primary block', onclick: opts.onDone }, 'Suivant')
          : h('button', { class: 'primary block', onclick: attempt }, 'Réessayer');
        add(out, [feedbackBox(r, spec), btn]);
        focusSoon(btn);
      }
      check.addEventListener('click', verify);
      input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); verify(); }
      });
      add(card, [
        spec.who ? h('div', { class: 'speaker' }, spec.who) : null,
        h('p', { class: 'prompt' }, spec.fr),
        spec.kind === 'word' ? playBtn(spec.audio, '▶ Écouter le mot', { mini: true }) : null,
        input, check, out
      ]);
      focusSoon(input);
    }

    if (opts.showFirst) study(); else attempt();
    return card;
  }

  function stepPhrase() {
    var el = greekInput(true);
    el.placeholder = 'Une phrase vraie, en grec. Même 2 ou 3 mots.';
    var fr = h('input', { type: 'text', class: 'fr', placeholder: 'Ce que je voulais dire (facultatif, en français)' });
    var msg = h('div', { class: 'muted small-text', role: 'status', style: 'margin-top:8px' });
    mount(
      h('h1', null, 'Ma phrase vraie'),
      h('p', null, 'Écrivez de mémoire une phrase vraie sur votre vie. Mélanger avec du français est permis.'),
      h('div', { class: 'card' },
        el, fr,
        h('button', { class: 'block', onclick: function () {
          if (!el.value.trim()) { msg.textContent = 'Écrivez d’abord votre phrase.'; return; }
          var text = claudeText(el.value.trim(), fr.value.trim());
          copy(text).then(function (ok) {
            msg.innerHTML = '';
            if (ok) { msg.textContent = 'Copié. Collez-le dans Claude.'; return; }
            var t = h('textarea', { class: 'fr', readonly: true, rows: 6 });
            t.value = text;
            add(msg, ['La copie automatique a échoué. Sélectionnez ce texte et copiez-le :', t]);
            t.focus(); t.select();
          });
        } }, 'Copier pour Claude'),
        msg),
      h('button', { class: 'primary block', onclick: function () {
        if (el.value.trim()) { st.sentences.push({ d: today, el: el.value.trim(), fr: fr.value.trim() }); save(); }
        setStep('fin');
      } }, 'Terminer la séance'));
    focusSoon(el);
  }

  function claudeText(el, fr) {
    return 'Je débute en grec moderne (je suis francophone). Voici une phrase vraie sur ma vie, écrite de mémoire : « ' +
      el + ' »' + (fr ? ' (je voulais dire : « ' + fr + ' »)' : '') +
      '. Corrige-la (orthographe, accents, grammaire, naturel), explique brièvement mes erreurs en français, ' +
      'et donne-moi la version qu’un Grec dirait naturellement.';
  }

  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return fallbackCopy(text); });
    }
    return Promise.resolve(fallbackCopy(text));
  }
  function fallbackCopy(text) {
    var t = h('textarea', { style: 'position:fixed;opacity:0' });
    t.value = text;
    document.body.appendChild(t);
    t.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    t.remove();
    return ok;
  }

  function stepEnd() {
    var tomorrow = SRS.dueIds(st.items, SRS.addDays(today, 1)).length;
    mount(
      h('h1', null, 'Séance terminée'),
      h('div', { class: 'card' },
        h('p', null, 'Καλή συνέχεια! (bonne continuation)'),
        h('p', null, tomorrow ? 'Demain : ' + plural(tomorrow, 'élément à revoir', 'éléments à revoir') + '.' : 'Demain : rien à revoir.')),
      h('a', { class: 'btn block', href: '#/progres' }, 'Voir mes progrès'),
      h('a', { class: 'btn block', href: '#/' }, 'Retour à l’accueil'));
  }

  /* ---------- Leçon d'alphabet ---------- */

  function runAlphabet(lesson, done) {
    var names = ['Les lettres', 'Lire', 'Sur papier', 'Mots à garder'];
    var kept = lesson.words.filter(function (w) { return w.keep; });

    function head(i) {
      return [h('p', { class: 'muted small-text' }, 'Alphabet ' + lesson.number + ' · étape ' + (i + 1) + ' / 4'),
              h('h1', null, names[i]), dots(4, i)];
    }

    function letters() {
      mount(head(0),
        h('p', { class: 'muted' }, lesson.title),
        lesson.intro.map(function (p) { return md(p, 'p'); }),
        lesson.letters.map(letterCard),
        h('button', { class: 'primary block', onclick: reading }, 'Suivant : lire'));
    }

    function reading() {
      var i = 0, good = 0;
      function show() {
        if (i >= lesson.words.length) {
          mount(head(1), h('div', { class: 'card' },
            h('p', null, good + ' / ' + lesson.words.length + ' bien lus, selon vous.'),
            h('button', { class: 'primary block', onclick: paper }, 'Suivant : écrire sur papier')));
          return;
        }
        var w = lesson.words[i];
        var reveal = h('div');
        var check = h('button', { class: 'play block' }, Speech.available() ? '▶ Écouter pour vérifier' : 'Voir la réponse');
        check.addEventListener('click', function () {
          check.remove();
          if (Speech.available()) Speech.speak(w.el);
          add(reveal, [
            wordInfo(w),
            Speech.available() ? playBtn(w.el, '▶ Réécouter', { mini: true }) : null,
            h('div', { class: 'row' },
              h('button', { class: 'yes', onclick: function () { good++; i++; show(); } }, 'Bien lu'),
              h('button', { class: 'no', onclick: function () { i++; show(); } }, 'À revoir'))
          ]);
        });
        mount(head(1),
          h('p', { class: 'counter' }, (i + 1) + ' / ' + lesson.words.length + ' — lisez à voix haute'),
          h('div', { class: 'card center' }, h('div', { class: 'gr-l' }, w.el), check, reveal));
      }
      show();
    }

    function paper() {
      var answers = h('div');
      var showBtn = h('button', { class: 'primary block' }, 'Voir la réponse');
      showBtn.addEventListener('click', function () {
        showBtn.remove();
        add(answers, [
          h('div', { class: 'card' },
            h('ul', { class: 'list' }, kept.map(function (w) {
              return h('li', { class: 'word-row' }, h('span', { class: 'gr grow' }, w.el), h('span', { class: 'muted' }, w.fr));
            }))),
          h('div', { class: 'card soft' },
            h('h3', null, 'Vérifiez'),
            h('ul', null,
              h('li', null, 'Chaque accent est-il sur la bonne voyelle ?'),
              h('li', null, 'Le sigma final est-il un ς ?'),
              h('li', null, 'ν (pointu) et υ (arrondi) bien distincts ?')),
            md(lesson.handwriting, 'p')),
          h('button', { class: 'primary block', onclick: keep }, 'J’ai vérifié')
        ]);
      });
      mount(head(2),
        h('p', null, 'Prenez une feuille. Écrivez ces 5 mots à la main, en minuscules, avec les accents. Écoutez-les autant que nécessaire.'),
        h('div', { class: 'card' }, h('ul', { class: 'list' }, kept.map(function (w, n) {
          return h('li', null, h('span', { class: 'grow' }, (n + 1) + '. ' + (w.prompt || w.fr)), playBtn(w.el, '▶', { mini: true }));
        }))),
        md('Conseil d’écriture : ' + lesson.handwriting, 'p'),
        showBtn, answers);
    }

    function keep() {
      var i = 0;
      function show() {
        if (i >= kept.length) {
          learn(lesson, kept.map(function (w) { return w.id; }));
          mount(head(3), h('div', { class: 'card' },
            h('p', null, 'Ces 5 mots entrent dans vos révisions. Vous les retrouverez demain, à froid.'),
            h('ul', { class: 'list' }, kept.map(function (w) {
              return h('li', { class: 'word-row' }, h('span', { class: 'gr grow' }, w.el), h('span', { class: 'muted' }, w.prompt || w.fr));
            })),
            h('button', { class: 'primary block', onclick: done }, 'Continuer')));
          return;
        }
        mount(head(3),
          h('p', { class: 'counter' }, (i + 1) + ' / ' + kept.length + ' — écrivez le mot de mémoire'),
          practiceCard(SPEC[kept[i].id], { showFirst: false, onDone: function () { i++; show(); } }));
      }
      show();
    }

    letters();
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
    var names = ['Écouter', 'Comprendre', 'Répéter', 'Écrire'];

    function head(i) {
      return [h('p', { class: 'muted small-text' }, 'Dialogue ' + lesson.number + ' · étape ' + (i + 1) + ' / 4'),
              h('h1', null, names[i]), dots(4, i)];
    }

    function listen() {
      mount(head(0),
        h('p', { class: 'gr-m' }, lesson.title),
        h('p', { class: 'muted' }, 'Écoutez d’abord, sans traduction. Plusieurs fois si vous voulez.'),
        h('button', { class: 'play block', onclick: function () {
          if (!Speech.available()) return;
          Speech.speakAll(lesson.lines.map(lineText));
        } }, Speech.available() ? '▶ Tout écouter' : 'Pas de voix grecque sur cet appareil'),
        h('div', { class: 'card' }, lesson.lines.map(function (x) {
          return h('div', { class: 'dlg-line' },
            h('div', { class: 'who' }, lesson.characters[x.speaker].el + (x.stage ? ' (' + x.stage + ')' : '')),
            h('div', { class: 'row', style: 'margin-top:2px;align-items:center' },
              h('span', { class: 'gr-m', style: 'flex:4' }, lineText(x)), playBtn(lineText(x), '▶', { mini: true })));
        })),
        h('button', { class: 'primary block', onclick: understand }, 'Suivant : comprendre'));
    }

    function understand() {
      mount(head(1), dialogueSideBySide(lesson),
        h('button', { class: 'primary block', onclick: repeat }, 'Suivant : répéter'));
    }

    function repeat() {
      var i = 0;
      function show() {
        if (i >= lesson.lines.length) { produce(); return; }
        var x = lesson.lines[i];
        mount(head(2),
          h('p', { class: 'counter' }, (i + 1) + ' / ' + lesson.lines.length + ' — écoutez, puis répétez à voix haute'),
          h('div', { class: 'card' },
            h('div', { class: 'speaker' }, lesson.characters[x.speaker].el),
            h('p', { class: 'gr-m' }, lineText(x)),
            h('p', { class: 'muted' }, x.fr),
            playBtn(lineText(x), '▶ Écouter'),
            h('div', { class: 'row' },
              h('button', { class: 'yes', onclick: function () { i++; show(); } }, 'Ça va'),
              h('button', { class: 'no', onclick: function () { Speech.speak(lineText(x)); } }, 'Encore une fois'))));
      }
      show();
    }

    function produce() {
      var i = 0;
      function show() {
        if (i >= lesson.lines.length) {
          learn(lesson, lesson.lines.map(function (x) { return x.id; }));
          mount(head(3), h('div', { class: 'card' },
            h('p', null, 'Les ' + lesson.lines.length + ' répliques entrent dans vos révisions.'),
            h('p', null, 'Demain, le test à froid vous demandera de retraduire le dialogue du français vers le grec.'),
            h('button', { class: 'primary block', onclick: done }, 'Continuer')));
          return;
        }
        mount(head(3),
          h('p', { class: 'counter' }, (i + 1) + ' / ' + lesson.lines.length + ' — écrivez la réplique en grec'),
          practiceCard(SPEC[lesson.lines[i].id], { showFirst: false, onDone: function () { i++; show(); } }));
      }
      show();
    }

    listen();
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

  function viewLessons() {
    mount(
      h('h1', null, 'Leçons'),
      h('p', { class: 'muted' }, 'Relire une leçon ne change pas le calendrier de révision.'),
      h('div', { class: 'card' }, h('ul', { class: 'list' }, G.course.map(function (id) {
        var l = G.lessons[id], d = st.lessonsDone[id];
        return h('li', null,
          h('span', { class: 'grow' }, d ? h('a', { href: '#/lecon/' + id }, lessonTitle(l)) : h('span', { class: 'muted' }, lessonTitle(l))),
          h('span', { class: 'tag' }, d ? 'faite le ' + fmtDate(d) : 'à venir'));
      }).concat([
        h('li', null,
          h('span', { class: 'grow' }, st.lessonsDone['alpha-6']
            ? h('a', { href: '#/test-final' }, 'Test final — Je sais lire le grec')
            : h('span', { class: 'muted' }, 'Test final — Je sais lire le grec')),
          h('span', { class: 'tag' }, st.finalTest.passedOn ? 'réussi le ' + fmtDate(st.finalTest.passedOn)
            : st.lessonsDone['alpha-6'] ? 'disponible' : 'après l’alphabet 6'))
      ]))));
  }

  function viewLessonStatic(id) {
    var l = G.lessons[id];
    if (!l || !st.lessonsDone[id]) return go('#/lecons');
    var back = h('a', { href: '#/lecons' }, '‹ Leçons');
    if (l.type === 'dialogue') {
      return mount(back, h('h1', null, 'Dialogue ' + l.number), dialogueSideBySide(l));
    }
    mount(back,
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

  /* ---------- Test final ---------- */

  function viewFinalTest() {
    var T = G.finalTest;
    if (!st.lessonsDone['alpha-6']) {
      return mount(h('h1', null, T.title), h('p', null, 'Ce test devient disponible après l’alphabet 6.'));
    }
    if (!Speech.available()) {
      return mount(h('h1', null, T.title), h('div', { class: 'banner' }, voiceHelp()));
    }
    var score = { reading: 0, dictation: 0 };

    function intro() {
      mount(
        h('h1', null, T.title),
        st.finalTest.passedOn ? h('p', { class: 'milestone' }, '✓ Réussi le ' + fmtDate(st.finalTest.passedOn)) : null,
        h('div', { class: 'card' },
          h('p', null, h('strong', null, 'Partie 1 : '), 'lire à voix haute ' + T.reading.length + ' mots jamais vus, puis vérifier avec l’audio.'),
          h('p', null, h('strong', null, 'Partie 2 : '), 'écrire ' + T.dictation.length + ' mots sous la dictée. Orthographe exacte ; seul un accent oublié est toléré.'),
          h('p', null, 'Réussite : au moins ' + T.pass + ' / 8 dans chaque partie. Vous pouvez le refaire quand vous voulez.')),
        h('button', { class: 'primary block', onclick: function () { reading(0); } }, 'Commencer'));
    }

    function reading(i) {
      if (i >= T.reading.length) return dictation(0);
      var w = T.reading[i];
      var reveal = h('div');
      var btn = h('button', { class: 'play block' }, '▶ Écouter pour vérifier');
      btn.addEventListener('click', function () {
        btn.remove();
        Speech.speak(w.el);
        add(reveal, [
          h('p', { class: 'muted', style: 'margin-top:10px' }, w.fr),
          playBtn(w.el, '▶ Réécouter', { mini: true }),
          h('p', { style: 'margin-top:12px' }, 'L’aviez-vous lu ainsi ?'),
          h('div', { class: 'row' },
            h('button', { class: 'yes', onclick: function () { score.reading++; reading(i + 1); } }, 'Juste'),
            h('button', { class: 'no', onclick: function () { reading(i + 1); } }, 'Raté'))
        ]);
      });
      mount(h('p', { class: 'muted small-text' }, 'Partie 1 — lire'),
        h('p', { class: 'counter' }, (i + 1) + ' / ' + T.reading.length + ' — lisez à voix haute'),
        h('div', { class: 'card center' }, h('div', { class: 'gr-l' }, w.el), btn, reveal));
    }

    function dictation(i) {
      if (i >= T.dictation.length) return result();
      var w = T.dictation[i];
      var input = greekInput(false);
      var out = h('div');
      var check = h('button', { class: 'primary block' }, 'Vérifier');
      var locked = false;
      function verify() {
        if (locked || !input.value.trim()) return;
        locked = true;
        var r = Compare.check(input.value, { el: w.el });
        if (r.ok) score.dictation++;
        input.disabled = true; check.remove();
        var next = h('button', { class: 'primary block', onclick: function () { dictation(i + 1); } }, 'Suivant');
        add(out, [feedbackBox(r, null), h('p', { class: 'muted small-text' }, w.fr), next]);
        focusSoon(next);
      }
      check.addEventListener('click', verify);
      input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); verify(); } });
      mount(h('p', { class: 'muted small-text' }, 'Partie 2 — dictée'),
        h('p', { class: 'counter' }, (i + 1) + ' / ' + T.dictation.length + ' — écrivez le mot entendu'),
        h('div', { class: 'card' },
          h('div', { class: 'row' }, playBtn(w.el, '▶ Écouter'), playBtn(w.el, '▶ Lentement', { rate: 0.6 })),
          input, check, out));
      Speech.speak(w.el);
      focusSoon(input);
    }

    function result() {
      var passed = score.reading >= T.pass && score.dictation >= T.pass;
      st.finalTest.attempts.push({ d: today, reading: score.reading, dictation: score.dictation, passed: passed });
      if (passed && !st.finalTest.passedOn) st.finalTest.passedOn = today;
      save();
      mount(h('h1', null, T.title),
        h('div', { class: 'card' },
          h('p', null, 'Lecture : ' + score.reading + ' / 8 · Dictée : ' + score.dictation + ' / 8'),
          passed
            ? h('p', { class: 'milestone' }, '✓ Je sais lire le grec')
            : h('p', null, 'Pas encore : il faut ' + T.pass + ' / 8 dans chaque partie. Refaites-le quand vous voulez.')),
        h('a', { class: 'btn block', href: '#/' }, 'Retour à l’accueil'));
    }

    intro();
  }

  /* ---------- Progrès ---------- */

  function viewProgress() {
    var words = 0, lines = 0;
    Object.keys(st.items).forEach(function (id) {
      if (!SPEC[id] || !SRS.isProducible(st.items[id])) return;
      if (SPEC[id].kind === 'word') words++; else lines++;
    });
    mount(
      h('h1', null, 'Ce que je sais dire et écrire'),
      h('div', { class: 'card' },
        h('p', { class: 'muted small-text' }, 'Seul, de mémoire, au dernier test à froid :'),
        h('div', { class: 'stats' },
          h('div', null, h('div', { class: 'big-number' }, words), h('div', { class: 'muted' }, words > 1 ? 'mots' : 'mot')),
          h('div', null, h('div', { class: 'big-number' }, lines), h('div', { class: 'muted' }, lines > 1 ? 'phrases' : 'phrase')))),
      h('h2', null, 'Je sais…'),
      h('div', { class: 'card' }, h('ul', { class: 'list' }, G.canDo.map(function (c) {
        var green, tag;
        if (c.milestone === 'finalTest') {
          green = !!st.finalTest.passedOn;
          tag = green ? 'test réussi le ' + fmtDate(st.finalTest.passedOn) : 'test final';
        } else {
          var s = SRS.canDoStatus(c.items, st.items);
          green = s.green;
          tag = s.solid + ' / ' + s.total + ' acquis';
        }
        return h('li', null, h('span', { class: 'dot' + (green ? ' green' : '') }),
          h('span', { class: 'grow' }, c.text), h('span', { class: 'tag' }, tag));
      }))),
      h('p', { class: 'muted small-text' }, 'Un élément devient vert après deux réussites de mémoire à au moins 7 jours d’écart, sans raté depuis.'),
      h('p', { class: 'small-text' }, 'Niveau : ' + G.level + '.'),
      st.sentences.length ? [
        h('h2', null, 'Mes phrases vraies'),
        h('div', { class: 'card' }, h('ul', { class: 'list' }, st.sentences.slice().reverse().map(function (s) {
          return h('li', null, h('div', { class: 'grow' },
            h('div', { class: 'gr', style: 'font-size:1.25rem' }, s.el),
            s.fr ? h('div', { class: 'muted small-text' }, s.fr) : null),
            h('span', { class: 'tag' }, fmtDate(s.d)));
        })))
      ] : null);
  }

  /* ---------- Réglages ---------- */

  function viewSettings() {
    var msg = h('p', { class: 'small-text', role: 'status' });
    var voiceBlock;
    if (Speech.available()) {
      var sel = h('select', { style: 'width:100%;font:inherit;padding:10px;border-radius:10px;margin-top:6px' },
        Speech.voices().map(function (v) {
          return h('option', { value: v.voiceURI, selected: v.voiceURI === st.settings.voiceURI }, v.name + ' (' + v.lang + ')');
        }));
      sel.addEventListener('change', function () { st.settings.voiceURI = sel.value; Speech.configure(st.settings); save(); });
      var rateLabel = h('span', null, Math.round(st.settings.rate * 100) + ' %');
      var rate = h('input', { type: 'range', min: '0.6', max: '1.1', step: '0.05', value: String(st.settings.rate), style: 'width:100%' });
      rate.addEventListener('input', function () {
        st.settings.rate = parseFloat(rate.value);
        rateLabel.textContent = Math.round(st.settings.rate * 100) + ' %';
        Speech.configure(st.settings); save();
      });
      voiceBlock = [h('label', null, 'Voix grecque'), sel,
        h('p', { style: 'margin-top:14px' }, 'Vitesse : ', rateLabel), rate,
        playBtn('Καλημέρα! Τι θα πάρετε;', '▶ Tester la voix')];
    } else {
      voiceBlock = voiceHelp();
    }

    function modeRadio(value, label) {
      var r = h('input', { type: 'radio', name: 'mode', value: value, checked: st.settings.answerMode === value });
      r.addEventListener('change', function () { st.settings.answerMode = value; save(); });
      return h('label', { style: 'display:block;padding:6px 0' }, r, ' ', label);
    }

    var file = h('input', { type: 'file', accept: 'application/json,.json', hidden: true });
    file.addEventListener('change', function () {
      if (!file.files[0]) return;
      Storage.importFile(file.files[0]).then(function (data) {
        if (!confirm('Remplacer la progression de cet appareil par celle du fichier ?')) return;
        st = data; save(); Speech.configure(st.settings); sess = null;
        msg.textContent = 'Progression importée.';
      }).catch(function (e) { msg.textContent = 'Import impossible : ' + e.message; });
      file.value = '';
    });

    mount(
      h('h1', null, 'Réglages'),
      h('h2', null, 'Audio'), h('div', { class: 'card' }, voiceBlock),
      h('h2', null, 'Réponses au test à froid'),
      h('div', { class: 'card' }, modeRadio('type', 'En tapant (vérifié automatiquement)'), modeRadio('speak', 'À voix haute (je compare avec l’audio et je juge)')),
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
          st = Storage.defaults(); st.onboarded = true; save(); sess = null; Speech.configure(st.settings);
          msg.textContent = 'Progression effacée.';
        } }, 'Tout effacer')));
  }
})();
