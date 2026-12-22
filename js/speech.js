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

  function voice() {
    var v = voices.filter(function (x) { return x.voiceURI === settings.voiceURI; })[0];
    return v || voices.filter(function (x) { return x.localService; })[0] || voices[0] || null;
  }

  function speak(text, opts) {
    opts = opts || {};
    return new Promise(function (resolve) {
      if (!synth || !voices.length) { resolve(false); return; }
      synth.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = 'el-GR';
      u.voice = voice();
      u.rate = opts.rate || settings.rate;
      u.onend = function () { resolve(true); };
      u.onerror = function () { resolve(false); };
      synth.speak(u);
    });
  }

  function speakAll(texts, opts) {
    return texts.reduce(function (p, t) {
      return p.then(function () { return speak(t, opts); })
              .then(function () { return new Promise(function (r) { setTimeout(r, 450); }); });
    }, Promise.resolve());
  }

  root.Speech = {
    init: init,
    available: function () { return voices.length > 0; },
    supported: function () { return !!synth; },
    voices: function () { return voices.slice(); },
    configure: function (s) { settings.voiceURI = s.voiceURI; settings.rate = s.rate; },
    speak: speak,
    speakAll: speakAll,
    stop: function () { if (synth) synth.cancel(); }
  };
})(this);
