/*
  Audio : fichiers enregistrés avec l'application (audio/), les mêmes sur tous les appareils.
  La liste texte → fichier est dans content/audio.js, générée par tools/make-audio.py.
  La voix de l'appareil n'est jamais utilisée.
*/
(function (root) {
  'use strict';

  var NORMAL = 0.85;        // valeur du réglage « Vitesse » qui correspond à l'enregistrement d'origine
  var settings = { rate: NORMAL };
  var player = null;        // un seul lecteur : l'iPhone n'autorise que celui débloqué par un toucher
  var token = 0;            // change à chaque nouveau son ou arrêt
  var finish = null;        // termine l'attente du son en cours

  function file(text, slow) {
    var name = (root.GREC.audio || {})[text];
    return name ? 'audio/' + name + (slow ? '-l' : '-n') + '.mp3' : null;
  }

  function halt() {
    token++;
    if (player) player.pause();
    if (finish) finish('stopped');
  }

  // Résultat : 'ok' (écouté jusqu'au bout), 'stopped' (interrompu) ou 'error' (fichier introuvable).
  function speak(text, opts) {
    halt();
    var src = file(text, opts && opts.slow);
    if (!src) return Promise.resolve('error');
    if (!player) { player = new Audio(); player.preload = 'auto'; }
    return new Promise(function (resolve) {
      var done = function (result) {
        if (finish !== done) return;
        finish = null;
        player.onended = player.onerror = null;
        resolve(result);
      };
      finish = done;
      player.onended = function () { done('ok'); };
      player.onerror = function () { done('error'); };
      player.src = src;
      player.defaultPlaybackRate = player.playbackRate = opts && opts.slow ? 1 : settings.rate / NORMAL;
      var p = player.play();
      if (p) p.catch(function (e) { done(e && e.name === 'NotSupportedError' ? 'error' : 'stopped'); });
    });
  }

  function speakAll(texts) {
    return texts.reduce(function (p, t) {
      return p.then(function (go) {
        if (!go) return false;
        var playing = speak(t), mine = token;
        return playing.then(function (r) {
          if (r !== 'ok') return false;
          return new Promise(function (next) { setTimeout(function () { next(mine === token); }, 450); });
        });
      });
    }, Promise.resolve(true));
  }

  root.Speech = {
    file: file,
    configure: function (s) { settings.rate = s.rate || NORMAL; },
    speak: speak,
    speakAll: speakAll,
    stop: halt
  };
})(this);
