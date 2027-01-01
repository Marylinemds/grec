/* Sauvegarde sur l'appareil (localStorage), export et import en fichier JSON. */
(function (root) {
  'use strict';

  var KEY = 'grec-progression-v1', BACKUP = KEY + '-avant-dire-ecrire';

  function defaults() {
    return {
      version: 1,
      onboarded: false,
      items: {},          // id (à écrire) ou id:dire → élément de révision (voir srs.js)
      lessonsDone: {},    // id de leçon → date
      days: {},           // date → { tested, correct } du test à froid
      finalTest: { passedOn: null, attempts: [] },
      transforms: {},     // « Je transforme une phrase » : id → [{ d, ok }], premières réponses
      words: null,        // « Mes mots » : id → suivi (voir words.js) ; null tant que rien n'a été repris
      found: {},          // mots seulement lus, ajoutés à l'entraînement : id → date
      hard: {},           // mots mal prononcés, à travailler : forme → suivi (voir words.js)
      texts: {},          // textes lus : id → { d, found, of }, dernière lecture
      settings: { voiceURI: null, rate: 0.85 },
      errors: null,       // erreurs à reprendre au test rapide : clé → date (voir srs.js) ; null tant que rien n'a été repris
      quiz: null,         // dernier test rapide : { day, done, fix, ex }
      lastLesson: null,     // heure (ms) de la dernière leçon finie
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
    try {
      var data = JSON.parse(localStorage.getItem(KEY));
      var state = merge(data);
      // Anciennes « phrases vraies », jamais corrigées : effacées de l'appareil. Le reste est gardé.
      if (data && data.sentences !== undefined) save(state);
      return state;
    } catch (e) { return defaults(); }
  }

  function save(state) {
    localStorage.setItem(KEY, JSON.stringify(state));
  }

  // Copie de la progression telle qu'elle était avant de séparer dire et écrire. Écrite une seule fois.
  function backup() {
    var old = localStorage.getItem(KEY);
    try { if (old && !localStorage.getItem(BACKUP)) localStorage.setItem(BACKUP, old); } catch (e) { /* place insuffisante */ }
  }

  function dropBackup() { localStorage.removeItem(BACKUP); }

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

  var api = { load: load, save: save, backup: backup, dropBackup: dropBackup, defaults: defaults, merge: merge, exportFile: exportFile, importFile: importFile };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Storage = api;
})(this);
