/* Audio : synthèse vocale de l'appareil, avec une voix grecque. */
(function (root) {
  'use strict';

  var synth = root.speechSynthesis;
  var voices = [];
  var settings = { voiceURI: null, rate: 0.85 };

  function isGreek(v) { return /^el([-_]|$)/i.test(v.lang); }

  function refresh() {
    voices = synth ? synth.getVoices().filter(isGreek) : [];
  }

  // Attend que l'appareil ait donné sa liste de voix (elle arrive parfois en retard).
  function init() {
    return new Promise(function (resolve) {
      if (!synth) { resolve(); return; }
      refresh();
      if (voices.length) { resolve(); return; }
      var done = false;
      function finish() { if (!done) { done = true; refresh(); resolve(); } }
      synth.addEventListener('voiceschanged', function () { refresh(); if (voices.length) finish(); });
      setTimeout(finish, 2000);
    });
  }

  function voice(uri) {
    uri = uri || settings.voiceURI;
    var v = voices.filter(function (x) { return x.voiceURI === uri; })[0];
    return v || voices.filter(function (x) { return x.localService; })[0] || voices[0] || null;
  }

  /*
    Éviter que le début du son soit coupé :
    - on n'interrompt que si quelque chose joue vraiment, puis on laisse une courte pause ;
    - si rien n'a joué depuis un moment, une courte amorce silencieuse « réveille » la sortie audio
      (téléphone, écouteurs Bluetooth) avant le vrai mot.
  */
  var GAP_MS = 150;
  var SLEEP_MS = 3000;
  var lastEnd = 0;
  var token = 0;

  function speak(text, opts) {
    opts = opts || {};
    var mine = ++token;
    return new Promise(function (resolve) {
      if (!synth || !voices.length) { resolve(false); return; }
      var busy = synth.speaking || synth.pending;
      if (busy) synth.cancel();
      // Sans attente quand rien ne joue : sur iPhone, le premier son doit partir directement du toucher.
      function start() {
        if (mine !== token) { resolve(false); return; }   // un autre son a été demandé entre-temps
        if (synth.paused) synth.resume();
        var v = voice(opts.voiceURI);
        if (Date.now() - lastEnd > SLEEP_MS) {
          var warm = new SpeechSynthesisUtterance(',');
          warm.lang = 'el-GR';
          warm.voice = v;
          warm.volume = 0;
          synth.speak(warm);
        }
        var u = new SpeechSynthesisUtterance(text);
        u.lang = 'el-GR';
        u.voice = v;
        u.rate = opts.rate || settings.rate;
        u.onend = function () { lastEnd = Date.now(); resolve(true); };
        u.onerror = function () { lastEnd = Date.now(); resolve(false); };
        api.lastSent = { text: text, voice: v ? v.name : '', lang: v ? v.lang : u.lang, rate: u.rate };
        synth.speak(u);
      }
      if (busy) setTimeout(start, GAP_MS); else start();
    });
  }

  function speakAll(texts, opts) {
    return texts.reduce(function (p, t) {
      return p.then(function () { return speak(t, opts); })
              .then(function () { return new Promise(function (r) { setTimeout(r, 450); }); });
    }, Promise.resolve());
  }

  var api = root.Speech = {
    lastSent: null,
    init: init,
    available: function () { return voices.length > 0; },
    supported: function () { return !!synth; },
    voices: function () { return voices.slice(); },
    current: function () { var v = voice(); return v ? v.voiceURI : null; },
    configure: function (s) { settings.voiceURI = s.voiceURI; settings.rate = s.rate; },
    speak: speak,
    speakAll: speakAll,
    stop: function () { token++; if (synth) synth.cancel(); }
  };
})(this);
