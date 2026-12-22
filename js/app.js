/*
  Interface de l'application.
  Logique : srs.js (calendrier, 80 %), compare.js (vérification), rounds.js (tours de correction),
  keyboard.js (clavier grec), storage.js (sauvegarde).
*/
(function () {
  'use strict';

  var G = window.GREC;
  var st;            // état sauvegardé (progression, séance en cours, leçon en cours)
  var today;         // date du jour « AAAA-MM-JJ »
  var SPEC = {};     // id → élément de révision (mot gardé ou réplique), pour la vérification
  var VIEW = {};     // id → { el, fr, … } pour tout ce qui peut être affiché (mots, répliques, test final)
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
    Object.keys(G.lessons).forEach(function (lid) {
      var l = G.lessons[lid];
      (l.words || []).forEach(function (w) {
        VIEW[w.id] = { el: w.el, fr: w.fr, hint: w.hint, note: w.note, article: w.article };
        if (!w.keep) return;
        SPEC[w.id] = { id: w.id, kind: 'word', lesson: lid, el: w.el, article: w.article, alts: w.alts,
                       fr: w.prompt || w.fr, audio: w.el };
      });
      (l.lines || []).forEach(function (x) {
        var c = l.characters[x.speaker];
        SPEC[x.id] = { id: x.id, kind: 'line', lesson: lid, parts: x.parts, traps: x.traps, fr: x.fr,
                       audio: Compare.reference(x), who: c.el + ', ' + c.fr };
        VIEW[x.id] = { el: Compare.reference(x), fr: x.fr };
      });
    });
    G.finalTest.reading.forEach(function (w, i) { VIEW['ftr-' + i] = { el: w.el, fr: w.fr }; });
    G.finalTest.dictation.forEach(function (w, i) { VIEW['ftd-' + i] = { el: w.el, fr: w.fr }; });
  }

  function boot() {
    st = Storage.load();
    Speech.configure(st.settings);
    buildIndex();
    // Une leçon déjà terminée n'a plus de progression en cours.
    if (st.lessonProgress && st.lessonsDone[st.lessonProgress.id] && st.lessonProgress.step < 4) st.lessonProgress = null;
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

  function say(text, rate) {
    if (Speech.available()) Speech.speak(text, rate ? { rate: rate } : null);
  }

  var SLOW = 0.6;

  // Bouton d'écoute, suivi d'un bouton « Lent » (sauf opts.noSlow).
  function playBtn(text, label, opts) {
    opts = opts || {};
    function btn(lbl, rate, aria, extra) {
      var b = h('button', { class: 'play' + (opts.mini ? ' mini' : '') + (extra || ''), type: 'button', 'aria-label': aria }, lbl);
      b.addEventListener('click', function () {
        if (!Speech.available()) { b.textContent = 'Pas de voix grecque sur cet appareil'; return; }
        Speech.speak(text, { rate: rate || opts.rate, voiceURI: opts.voiceURI });
        if (opts.onPlay) opts.onPlay();
      });
      return b;
    }
    var main = btn(label || '▶ Écouter', null, 'Écouter');
    if (opts.noSlow || !Speech.available()) return main;
    return h('span', { class: 'audio' }, main, btn('Lent', SLOW, 'Écouter lentement', ' slow'));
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
          h('li', null, 'Une erreur revient, réponse cachée, jusqu’à ce qu’elle soit juste. Seule la première réponse compte pour vos progrès.'),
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

  function sessionInProgress() {
    return !!(st.session && st.session.day === today && st.session.phase !== 'fin');
  }

  function viewHome() {
    var due = SRS.dueIds(st.items, today);
    var next = SRS.nextLesson(G.course, st.lessonsDone);
    var day = st.days[today];
    var lessonLine;
    if (st.newLessonOn === today) lessonLine = 'Leçon du jour faite. Demain, la suite.';
    else if (day && !SRS.decision(day.tested, day.correct).newAllowed) lessonLine = 'Aujourd’hui, révision seulement : le test à froid est sous 80 %.';
    else if (next) lessonLine = (st.lessonProgress && st.lessonProgress.id === next ? 'Leçon en cours : ' : 'Ensuite : ') +
      lessonTitle(G.lessons[next]) + (due.length ? ' (si le test à froid atteint 80 %)' : '');
    else lessonLine = 'Toutes les leçons disponibles sont faites : la séance est une révision.';

    var inProgress = sessionInProgress();
    var finalCard = null;
    if (st.lessonsDone['alpha-6'] && !st.finalTest.passedOn) {
      finalCard = h('div', { class: 'card' },
        h('h3', null, 'Test final : « Je sais lire le grec »'),
        h('p', null, 'Lire 8 mots inconnus et en écrire 8 sous la dictée.'),
        h('a', { class: 'btn block', href: '#/test-final' }, 'Passer le test'));
    }

    mount(
      h('p', { class: 'muted' }, fmtDate(today, true)),
      h('h1', null, inProgress ? 'Séance en cours'
        : due.length ? plural(due.length, 'élément à revoir', 'éléments à revoir') : 'Rien à revoir aujourd’hui'),
      h('p', null, lessonLine),
      voiceBanner(),
      h('button', { class: 'primary block', onclick: function () {
        if (!inProgress) { st.session = null; save(); }
        go('#/seance');
      } }, inProgress ? 'Reprendre la séance' : 'Commencer la séance'),
      st.finalTest.passedOn ? h('p', { class: 'milestone center', style: 'margin-top:18px' }, '✓ Je sais lire le grec') : null,
      finalCard);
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
      item(id, retry, onAnswer, next)  carte d'exercice ; onAnswer(ok) dès la réponse, next() pour avancer
      onFirst(id, ok)              facultatif : réponse du premier tour (la seule qui compte)
      done()                       exercice terminé (tout est juste)
      stop                         texte du lien pour s'arrêter, ou null
  */
  function runExercise(cfg) {
    function render() {
      var s = cfg.get();
      var c = Rounds.current(s);
      if (!c) { cfg.done(); return; }
      if (c.type === 'pause') {
        mount(cfg.head(), roundLine(s, c),
          pauseCard(Rounds.pauseCandidate(s, c.id), c.id, function () { cfg.set(Rounds.pauseDone(cfg.get())); render(); }),
          stopLink(cfg.stop));
        return;
      }
      var answered = false;
      mount(cfg.head(), roundLine(s, c),
        cfg.item(c.id, c.retry, function (ok) {
          if (answered) return;
          answered = true;
          var cur = cfg.get();
          var first = cur.round === 1;
          cfg.set(Rounds.answer(cur, ok));
          if (first && cfg.onFirst) cfg.onFirst(c.id, ok);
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

  function stopLink(text) {
    if (!text) return null;
    return h('p', { class: 'center', style: 'margin-top:22px' },
      h('a', { href: '#/', class: 'small-text' }, text));
  }

  // Avant de redemander le dernier élément : regarder brièvement autre chose.
  function pauseCard(otherId, forId, cont) {
    var v = otherId && VIEW[otherId];
    if (!v) {
      var ids = Object.keys(VIEW).filter(function (k) { return k !== forId && k.indexOf('ft') !== 0; });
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
    o : { spec, fr, who, audio, wordAudio (écouter le mot avant de répondre), dictation }
  */
  function typedCard(o, onAnswer, next) {
    var card = h('div', { class: 'card' });
    var field = greekField(o.spec.kind === 'line');
    var input = field.input;
    var out = h('div');
    var check = h('button', { class: 'primary block', type: 'button' }, 'Vérifier');
    var locked = false;
    function verify() {
      if (locked || !input.value.trim()) return;
      locked = true;
      var r = Compare.check(input.value, o.spec);
      field.disable(); check.remove();
      if (o.extra) o.extra.remove();
      onAnswer(r.ok);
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
      o.dictation ? playBtn(o.audio, '▶ Écouter') : null,
      o.wordAudio ? playBtn(o.audio, '▶ Écouter le mot', { mini: true }) : null,
      field.wrap, check, out]);
    if (o.dictation) say(o.audio);
    focusSoon(input);
    return card;
  }

  /*
    Réponse auto-évaluée (lire, dire à voix haute) : on révèle, puis « Juste » / « Raté ».
    o : { prompt (nœud), revealLabel, reveal() → nœuds, audio, yes, no, again }
  */
  function selfCard(o, onAnswer, next) {
    var card = h('div', { class: 'card' + (o.center ? ' center' : '') });
    var zone = h('div');
    var btn = h('button', { class: 'play block' }, Speech.available() ? o.revealLabel : 'Voir la réponse');
    btn.addEventListener('click', function () {
      btn.remove();
      say(o.audio);
      add(zone, [o.reveal(),
        Speech.available() ? playBtn(o.audio, '▶ Réécouter', { mini: true }) : h('p', { class: 'muted small-text' }, 'Pas de voix grecque : comparez avec le texte.'),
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
    add(card, [o.prompt, btn, zone]);
    return card;
  }

  // Rappel à froid : tapé ou à voix haute (bascule possible avant de répondre).
  function recallCard(spec, onAnswer, next) {
    var holder = h('div');
    function render() {
      holder.innerHTML = '';
      var spoken = st.settings.answerMode === 'speak';
      var toggle = h('button', { class: 'link small-text', type: 'button', onclick: function () {
        st.settings.answerMode = spoken ? 'type' : 'speak'; save(); render();
      } }, spoken ? 'Répondre en tapant' : 'Répondre à voix haute');
      var card;
      if (spoken) {
        card = selfCard({
          prompt: [spec.who ? h('div', { class: 'speaker' }, spec.who) : null,
                   h('p', { class: 'prompt' }, spec.fr),
                   h('p', { class: 'muted' }, 'Dites-le à voix haute, puis écoutez.')],
          revealLabel: '▶ Écouter et voir la réponse',
          reveal: function () { return [h('div', { class: 'label' }, 'Réponse'), h('div', { class: 'answer' }, spec.audio)]; },
          audio: spec.audio,
          question: 'Aviez-vous dit la même chose ?'
        }, function (ok) { toggle.remove(); onAnswer(ok); }, next);
      } else {
        card = typedCard({ spec: spec, fr: spec.fr, who: spec.who, audio: spec.audio, wordAudio: spec.kind === 'word', extra: toggle },
                         onAnswer, next);
      }
      add(holder, [card, toggle]);
    }
    render();
    return holder;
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

  function viewSession() {
    if (!st.session || st.session.day !== today) {
      var due = SRS.dueIds(st.items, today);
      st.session = { day: today, phase: due.length ? 'test' : 'after', test: Rounds.create(due), lessonId: null };
      save();
    }
    renderSession();
  }

  function setPhase(phase) { st.session.phase = phase; save(); renderSession(); }

  function renderSession() {
    var p = st.session.phase;
    if (p === 'test') return phaseTest();
    if (p === 'after') return phaseAfter();
    if (p === 'lesson') return phaseLesson();
    if (p === 'phrase') return phasePhrase();
    return phaseEnd();
  }

  function record(id, ok) {
    if (!st.items[id]) return;
    st.items[id] = SRS.review(st.items[id], ok, today);
    var d = st.days[today] || (st.days[today] = { tested: 0, correct: 0 });
    d.tested++;
    if (ok) d.correct++;
    save();
  }

  function phaseTest() {
    // Un élément dont le contenu a disparu est retiré du test.
    var s = st.session.test;
    s.queue = s.queue.filter(function (id) { return SPEC[id]; });
    runExercise({
      get: function () { return st.session.test; },
      set: function (n) { st.session.test = n; save(); },
      head: function () { return [h('h1', null, 'Test à froid'), h('p', { class: 'muted small-text' }, 'De mémoire, sans aide.')]; },
      item: function (id, retry, onAnswer, next) { return recallCard(SPEC[id], onAnswer, next); },
      onFirst: record,
      done: function () { setPhase('after'); },
      stop: 'Arrêter ici et reprendre plus tard'
    });
  }

  function phaseAfter() {
    var plan = SRS.planAfterTest(st, G.course, today);
    var score = Rounds.firstScore(st.session.test);
    var lines = [];
    if (score.tested) {
      var p = Math.round(100 * score.correct / score.tested);
      lines.push(h('p', { class: 'big-number' }, score.correct + ' / ' + score.tested));
      lines.push(h('p', { class: 'muted' }, 'justes du premier coup au test à froid (' + p + ' %)'));
      if (score.correct < score.tested) lines.push(h('p', { class: 'small-text muted' }, 'Vos erreurs ont été reprises jusqu’à être justes ; elles reviennent demain.'));
    } else {
      lines.push(h('p', null, 'Rien à revoir aujourd’hui.'));
    }
    var btn;
    if (plan.mode === 'lesson') {
      if (score.tested) lines.push(h('p', null, 'Au moins 80 % : nouvelle leçon aujourd’hui.'));
      lines.push(h('p', null, h('strong', null, lessonTitle(G.lessons[plan.lesson]))));
      var resuming = st.lessonProgress && st.lessonProgress.id === plan.lesson;
      btn = h('button', { class: 'primary block', onclick: function () {
        st.session.lessonId = plan.lesson; setPhase('lesson');
      } }, resuming ? 'Reprendre la leçon' : 'Commencer la leçon');
    } else {
      lines.push(h('p', null, plan.mode === 'review'
        ? 'Moins de 80 % : aujourd’hui, pas de nouvelle leçon.'
        : plan.mode === 'doneToday'
          ? 'La leçon du jour est déjà faite.'
          : 'Toutes les leçons disponibles sont faites : aujourd’hui, révision seulement.'));
      btn = h('button', { class: 'primary block', onclick: function () { setPhase('phrase'); } }, 'Écrire ma phrase vraie');
    }
    mount(h('h1', null, score.tested ? 'Bilan du test' : 'Séance du jour'), h('div', { class: 'card' }, lines, btn));
  }

  function phaseLesson() {
    var lesson = G.lessons[st.session.lessonId];
    if (!st.lessonProgress || st.lessonProgress.id !== lesson.id) {
      st.lessonProgress = { id: lesson.id, step: 0, ex: null };
      save();
    }
    var done = function () { st.lessonProgress = null; setPhase('phrase'); };
    if (lesson.type === 'alphabet') runAlphabet(lesson, done);
    else runDialogue(lesson, done);
  }

  function learn(lesson, ids) {
    ids.forEach(function (id) { if (!st.items[id]) st.items[id] = SRS.newItem(today); });
    st.lessonsDone[lesson.id] = today;
    st.newLessonOn = today;
    save();
  }

  function phasePhrase() {
    var field = greekField(true, 'Une phrase vraie, en grec. Même 2 ou 3 mots.');
    var el = field.input;
    var fr = h('input', { type: 'text', class: 'fr', placeholder: 'Ce que je voulais dire (facultatif, en français)' });
    var msg = h('div', { class: 'muted small-text', role: 'status', style: 'margin-top:8px' });
    mount(
      h('h1', null, 'Ma phrase vraie'),
      h('p', null, 'Écrivez de mémoire une phrase vraie sur votre vie. Mélanger avec du français est permis.'),
      h('div', { class: 'card' },
        field.wrap, fr,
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
        if (el.value.trim()) { st.sentences.push({ d: today, el: el.value.trim(), fr: fr.value.trim() }); }
        setPhase('fin');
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

  function phaseEnd() {
    var tomorrow = SRS.dueIds(st.items, SRS.addDays(today, 1)).length;
    mount(
      h('h1', null, 'Séance terminée'),
      h('div', { class: 'card' },
        h('p', null, 'Καλή συνέχεια! (bonne continuation)'),
        h('p', null, tomorrow ? 'Demain : ' + plural(tomorrow, 'élément à revoir', 'éléments à revoir') + '.' : 'Demain : rien à revoir.')),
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
    st.lessonProgress.step++;
    st.lessonProgress.ex = null;
    save();
    render();
  }

  /* ---------- Leçon d'alphabet ---------- */

  function runAlphabet(lesson, done) {
    var names = ['Les lettres', 'Lire', 'Sur papier', 'Mots à garder', 'Mots à garder'];
    var kept = lesson.words.filter(function (w) { return w.keep; });
    var keptIds = kept.map(function (w) { return w.id; });

    function head() {
      var i = Math.min(st.lessonProgress.step, 3);
      return [h('p', { class: 'muted small-text' }, 'Alphabet ' + lesson.number + ' · étape ' + (i + 1) + ' / 4'),
              h('h1', null, names[i]), dots(4, i)];
    }

    function render() {
      var step = st.lessonProgress.step;
      if (step === 0) return letters();
      if (step === 1) return reading();
      if (step === 2) return paper();
      if (step === 3) return keep();
      return summary();
    }

    function letters() {
      mount(head(),
        h('p', { class: 'muted' }, lesson.title),
        lesson.intro.map(function (p) { return md(p, 'p'); }),
        lesson.letters.map(letterCard),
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
        done: function () { nextStep(render); },
        stop: 'Arrêter ici et reprendre plus tard'
      });
    }

    function paper() {
      var ex = lessonEx(keptIds);
      runPaper(ex, head, kept, lesson.handwriting, function () { nextStep(render); });
    }

    function keep() {
      var ex = lessonEx(keptIds);
      runExercise({
        get: ex.get, set: ex.set,
        head: function () { return head().concat([h('p', { class: 'muted small-text' }, 'Écrivez chaque mot de mémoire.')]); },
        item: function (id, retry, onAnswer, next) {
          var spec = SPEC[id];
          return typedCard({ spec: spec, fr: spec.fr, audio: spec.audio, wordAudio: true }, onAnswer, next);
        },
        done: function () { nextStep(render); },
        stop: 'Arrêter ici et reprendre plus tard'
      });
    }

    function summary() {
      learn(lesson, keptIds);
      mount(head(), h('div', { class: 'card' },
        h('p', null, 'Ces 5 mots entrent dans vos révisions. Vous les retrouverez demain, à froid.'),
        h('ul', { class: 'list' }, kept.map(function (w) {
          return h('li', { class: 'word-row' }, h('span', { class: 'gr grow' }, w.el), h('span', { class: 'muted' }, w.prompt || w.fr));
        })),
        h('button', { class: 'primary block', onclick: done }, 'Continuer')));
    }

    render();
  }

  /*
    Écriture sur papier, par tours : on écrit tous les mots du tour, on voit la réponse,
    on coche ceux qui étaient faux. Les faux reviennent, réponse cachée, jusqu'à ce que tout soit juste.
  */
  function runPaper(ex, head, words, handwriting, done) {
    var byId = {};
    words.forEach(function (w) { byId[w.id] = w; });

    function render() {
      var s = ex.get();
      var c = Rounds.current(s);
      if (!c) { done(); return; }
      if (c.type === 'pause') {
        mount(head(), roundLine(s, c),
          pauseCard(Rounds.pauseCandidate(s, c.id), c.id, function () { ex.set(Rounds.pauseDone(ex.get())); render(); }),
          stopLink('Arrêter ici et reprendre plus tard'));
        return;
      }
      var list = s.queue.slice(s.pos).map(function (id) { return byId[id]; });
      var answers = h('div');
      var showBtn = h('button', { class: 'primary block' }, 'Voir la réponse');
      showBtn.addEventListener('click', function () { showBtn.remove(); check(list, answers); });
      mount(head(),
        s.round === 1 ? null : h('p', { class: 'counter retry-line' }, 'À réécrire, réponse cachée — ' + plural(list.length, 'mot', 'mots')),
        h('p', null, s.round === 1
          ? 'Prenez une feuille. Écrivez ces ' + list.length + ' mots à la main, en minuscules, avec les accents. Écoutez-les autant que nécessaire.'
          : 'Réécrivez ces mots sur papier, de mémoire.'),
        h('div', { class: 'card' }, h('ul', { class: 'list' }, list.map(function (w, n) {
          return h('li', null, h('span', { class: 'grow' }, (n + 1) + '. ' + (w.prompt || w.fr)), playBtn(w.el, '▶', { mini: true }));
        }))),
        md('Conseil d’écriture : ' + handwriting, 'p'),
        showBtn, answers,
        stopLink('Arrêter ici et reprendre plus tard'));
    }

    function check(list, zone) {
      var marks = {};
      var validate = h('button', { class: 'primary block', disabled: true }, 'Valider');
      var rows = list.map(function (w) {
        var yes = h('button', { class: 'mark', type: 'button' }, 'Juste');
        var no = h('button', { class: 'mark', type: 'button' }, 'Faux');
        function set(v) {
          marks[w.id] = v;
          yes.classList.toggle('yes', v === true);
          no.classList.toggle('no', v === false);
          validate.disabled = Object.keys(marks).length < list.length;
        }
        yes.addEventListener('click', function () { set(true); });
        no.addEventListener('click', function () { set(false); });
        return h('li', { class: 'paper-row' },
          h('div', { class: 'grow' }, h('div', { class: 'gr', style: 'font-size:1.6rem' }, w.el), h('div', { class: 'muted small-text' }, w.prompt || w.fr)),
          playBtn(w.el, '▶', { mini: true }), yes, no);
      });
      validate.addEventListener('click', function () {
        var s = ex.get();
        list.forEach(function (w) { s = Rounds.answer(s, marks[w.id]); });
        ex.set(s);
        var wrong = list.filter(function (w) { return !marks[w.id]; });
        if (!wrong.length) { render(); return; }
        // Montrer les mots faux, avec l'audio, avant de les redemander.
        if (Speech.available()) Speech.speakAll(wrong.map(function (w) { return w.el; }));
        var nextBtn = h('button', { class: 'primary block', onclick: render }, 'Suivant');
        mount(head(),
          h('div', { class: 'feedback bad' },
            h('div', { class: 'verdict' }, 'À réécrire : ' + plural(wrong.length, 'mot', 'mots')),
            h('ul', { class: 'list' }, wrong.map(function (w) {
              return h('li', null, h('span', { class: 'answer grow' }, w.el), playBtn(w.el, '▶', { mini: true }));
            }))),
          h('p', { class: 'muted small-text' }, 'Regardez bien ce qui différait sur votre feuille. Ils reviennent ensuite, réponse cachée.'),
          nextBtn);
      });
      add(zone, [
        h('div', { class: 'card' },
          h('p', { class: 'small-text muted' }, 'Comparez avec votre feuille et marquez chaque mot.'),
          h('ul', { class: 'list' }, rows)),
        h('div', { class: 'card soft' },
          h('h3', null, 'Vérifiez'),
          h('ul', null,
            h('li', null, 'Chaque accent est-il sur la bonne voyelle ?'),
            h('li', null, 'Le sigma final est-il un ς ?'),
            h('li', null, 'ν (pointu) et υ (arrondi) bien distincts ?')),
          md(handwriting, 'p')),
        validate]);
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
    var names = ['Écouter', 'Comprendre', 'Répéter', 'Écrire', 'Écrire'];
    var ids = lesson.lines.map(function (x) { return x.id; });
    var byId = {};
    lesson.lines.forEach(function (x) { byId[x.id] = x; });

    function head() {
      var i = Math.min(st.lessonProgress.step, 3);
      return [h('p', { class: 'muted small-text' }, 'Dialogue ' + lesson.number + ' · étape ' + (i + 1) + ' / 4'),
              h('h1', null, names[i]), dots(4, i)];
    }

    function render() {
      var step = st.lessonProgress.step;
      if (step === 0) return listen();
      if (step === 1) return understand();
      if (step === 2) return repeat();
      if (step === 3) return produce();
      return summary();
    }

    function listen() {
      mount(head(),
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
        h('button', { class: 'primary block', onclick: function () { nextStep(render); } }, 'Suivant : comprendre'));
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
            h('p', { class: 'gr-m' }, lineText(x)),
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
        done: function () { nextStep(render); },
        stop: 'Arrêter ici et reprendre plus tard'
      });
    }

    function produce() {
      var ex = lessonEx(ids);
      runExercise({
        get: ex.get, set: ex.set,
        head: function () { return head().concat([h('p', { class: 'muted small-text' }, 'Écrivez chaque réplique en grec, de mémoire.')]); },
        item: function (id, retry, onAnswer, next) {
          var spec = SPEC[id];
          return typedCard({ spec: spec, fr: spec.fr, who: spec.who, audio: spec.audio }, onAnswer, next);
        },
        done: function () { nextStep(render); },
        stop: 'Arrêter ici et reprendre plus tard'
      });
    }

    function summary() {
      learn(lesson, ids);
      mount(head(), h('div', { class: 'card' },
        h('p', null, 'Les ' + lesson.lines.length + ' répliques entrent dans vos révisions.'),
        h('p', null, 'Demain, le test à froid vous demandera de retraduire le dialogue du français vers le grec.'),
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

  function viewLessons() {
    mount(
      h('h1', null, 'Leçons'),
      h('p', { class: 'muted' }, 'Relire une leçon ne change pas le calendrier de révision.'),
      h('div', { class: 'card' }, h('ul', { class: 'list' }, G.course.map(function (id) {
        var l = G.lessons[id], d = st.lessonsDone[id];
        var inProgress = !d && st.lessonProgress && st.lessonProgress.id === id;
        return h('li', null,
          h('span', { class: 'grow' }, d ? h('a', { href: '#/lecon/' + id }, lessonTitle(l)) : h('span', { class: 'muted' }, lessonTitle(l))),
          h('span', { class: 'tag' }, d ? 'faite le ' + fmtDate(d) : inProgress ? 'en cours' : 'à venir'));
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
          h('p', null, h('strong', null, 'Partie 2 : '), 'écrire ' + T.dictation.length + ' mots sous la dictée. Orthographe exacte ; seul un accent oublié est toléré.'),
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
        h('p', { class: 'muted small-text' }, 'Seul, de mémoire, du premier coup au dernier test à froid :'),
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
      var diag = h('p', { class: 'small-text muted diag', role: 'status' });
      var showSent = function () {
        var d = Speech.lastSent;
        if (!d) return;
        var codes = Array.from(d.text).map(function (c) { return 'U+' + c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0'); }).join(' ');
        diag.textContent = 'Envoyé : « ' + d.text + ' » (' + codes + ') · voix : ' + d.voice + ' (' + d.lang + ') · vitesse ' + Math.round(d.rate * 100) + ' %';
      };
      var list = h('ul', { class: 'list voices' });
      var renderVoices = function () {
        list.innerHTML = '';
        var used = Speech.current();
        Speech.voices().forEach(function (v) {
          var on = v.voiceURI === used;
          add(list, h('li', { class: 'voice-row' + (on ? ' chosen' : '') },
            h('div', { class: 'grow' },
              h('div', null, h('strong', null, v.name), on ? h('span', { class: 'tag' }, ' ✓ utilisée') : null),
              h('div', { class: 'muted small-text' }, v.lang + ' · ' + (v.localService ? 'sur l’appareil (hors ligne)' : 'en ligne'))),
            h('div', { class: 'voice-btns' },
              playBtn('νότα', '▶ νότα', { mini: true, noSlow: true, voiceURI: v.voiceURI, onPlay: function () { setTimeout(showSent, 50); } }),
              playBtn('μπότα', '▶ μπότα', { mini: true, noSlow: true, voiceURI: v.voiceURI, onPlay: function () { setTimeout(showSent, 50); } }),
              on ? null : h('button', { class: 'mini-choose', type: 'button', onclick: function () {
                st.settings.voiceURI = v.voiceURI; Speech.configure(st.settings); save(); renderVoices();
              } }, 'Choisir'))));
        });
      };
      renderVoices();
      var rateLabel = h('span', null, Math.round(st.settings.rate * 100) + ' %');
      var rate = h('input', { type: 'range', min: '0.6', max: '1.1', step: '0.05', value: String(st.settings.rate), style: 'width:100%' });
      rate.addEventListener('input', function () {
        st.settings.rate = parseFloat(rate.value);
        rateLabel.textContent = Math.round(st.settings.rate * 100) + ' %';
        Speech.configure(st.settings); save();
      });
      voiceBlock = [
        h('p', null, plural(Speech.voices().length, 'voix grecque sur cet appareil', 'voix grecques sur cet appareil') + '. Écoutez « νότα » (n) et « μπότα » (b, une botte) avec chacune, et choisissez la plus claire.'),
        list, diag,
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
        st = data; save(); Speech.configure(st.settings);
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
          st = Storage.defaults(); st.onboarded = true; save(); Speech.configure(st.settings);
          msg.textContent = 'Progression effacée.';
        } }, 'Tout effacer')));
  }
})();
