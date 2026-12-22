/* Sauvegarde sur l'appareil (localStorage), export et import en fichier JSON. */
(function (root) {
  'use strict';

  var KEY = 'grec-progression-v1';

  function defaults() {
    return {
      version: 1,
      onboarded: false,
      items: {},          // id → élément de révision (voir srs.js)
      lessonsDone: {},    // id de leçon → date
      newLessonOn: null,  // date de la dernière nouvelle leçon
      days: {},           // date → { tested, correct } du test à froid
      finalTest: { passedOn: null, attempts: [] },
      sentences: [],      // { d, el, fr }
      settings: { voiceURI: null, rate: 0.85, answerMode: 'type' },
      session: null,        // séance du jour en cours (pour reprendre)
      lessonProgress: null  // leçon commencée et pas finie (pour reprendre)
    };
  }

  function merge(data) {
    var d = defaults();
    if (!data || typeof data !== 'object') return d;
    Object.keys(d).forEach(function (k) {
      if (data[k] === undefined) return;
      if (k === 'settings' || k === 'finalTest') {
        Object.keys(data[k]).forEach(function (s) { d[k][s] = data[k][s]; });
      } else d[k] = data[k];
    });
    return d;
  }

  function load() {
    try { return merge(JSON.parse(localStorage.getItem(KEY))); }
    catch (e) { return defaults(); }
  }

  function save(state) {
    localStorage.setItem(KEY, JSON.stringify(state));
  }

  function exportFile(state, today) {
    var blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'grec-progression-' + today + '.json';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  function importFile(file) {
    return file.text().then(function (txt) {
      var data = JSON.parse(txt);
      if (!data || data.version !== 1 || typeof data.items !== 'object') {
        throw new Error('Ce fichier n’est pas une sauvegarde de cette application.');
      }
      return merge(data);
    });
  }

  var api = { load: load, save: save, defaults: defaults, merge: merge, exportFile: exportFile, importFile: importFile };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Storage = api;
})(this);
