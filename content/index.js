/*
  Contenu du cours — séparé du code.

  Pour ajouter une leçon :
    1. créer son fichier dans content/ (copier un fichier existant comme modèle) ;
    2. ajouter son chemin dans GREC.files ci-dessous ;
    3. ajouter son id dans GREC.course, à la place voulue ;
    4. générer son audio : tools\voice\venv\Scripts\python tools\make-audio.py
       (node tests/run.js échoue tant qu'un audio manque).
*/
window.GREC = {
  lessons: {},
  finalTest: null,
  addLesson: function (lesson) { this.lessons[lesson.id] = lesson; },

  // Fichiers de contenu à charger.
  files: [
    'content/alphabet/01.js',
    'content/alphabet/02.js',
    'content/alphabet/03.js',
    'content/alphabet/04.js',
    'content/alphabet/05.js',
    'content/alphabet/06.js',
    'content/final-test.js',
    'content/dialogues/01-kafeneio.js',
    'content/dialogues/02-pos-se-lene.js',
    'content/dialogues/03-apo-pou-eisai.js',
    'content/dialogues/04-milas-ellinika.js',
    'content/dialogues/05-i-oikogeneia-mou.js',
    'content/dialogues/06-ti-douleia-kaneis.js',
    'content/dialogues/07-stin-taverna.js',
    'content/dialogues/08-stin-agora.js',
    'content/dialogues/09-ti-ora-einai.js',
    'content/dialogues/10-pou-einai-i-paralia.js',
    'content/dialogues/11-sto-limani.js',
    'content/words.js',
    'content/texts.js'
  ],

  // Ordre des nouvelles leçons (un test rapide avant chacune).
  course: ['alpha-1', 'alpha-2', 'alpha-3', 'alpha-4', 'alpha-5', 'alpha-6',
           'dlg-1', 'dlg-2', 'dlg-3', 'dlg-4', 'dlg-5', 'dlg-6',
           'dlg-7', 'dlg-8', 'dlg-9', 'dlg-10', 'dlg-11'],

  // Page « Progrès ». Un élément devient vert quand chacun de ses éléments
  // de révision a deux rappels réussis à au moins 7 jours d'écart, sans raté après.
  level: 'A1 (début) — estimation personnelle, pas un résultat officiel',
  canDo: [
    { id: 'lire', text: 'Je sais lire le grec', milestone: 'finalTest' },
    { id: 'mots', text: 'Je sais écrire de mémoire une trentaine de mots courants',
      items: ['atomo', 'moketa', 'nota', 'meta', 'kati',
              'ora', 'nychta', 'taverna', 'michani', 'chaos',
              'kafes', 'filos', 'nisi', 'spiti', 'ilios',
              'thalassa', 'psomi', 'gala', 'zachari', 'xenos',
              'mousiki', 'kai', 'einai', 'efcharisto', 'avrio',
              'byra', 'bouzouki', 'ntomata', 'garsoni', 'antio'] },
    { id: 'saluer', text: 'Je sais saluer, remercier et dire d’accord', items: ['kaf-1', 'kaf-5', 'kaf-6'] },
    { id: 'commander', text: 'Je sais commander au café', items: ['kaf-2', 'kaf-4', 'kaf-6'] },
    { id: 'prix', text: 'Je sais demander un prix et comprendre la réponse', items: ['kaf-2', 'kaf-3'] },
    { id: 'presenter', text: 'Je sais me présenter et dire d’où je viens', items: ['nom-1', 'nom-2', 'nom-5', 'pou-1', 'pou-2'] },
    { id: 'langues', text: 'Je sais dire quelles langues je parle, et que je ne comprends pas', items: ['mil-1', 'mil-2', 'mil-4', 'mil-6'] },
    { id: 'famille', text: 'Je sais parler de ma famille', items: ['oik-1', 'oik-2', 'oik-3'] },
    { id: 'metier', text: 'Je sais parler de mon travail', items: ['dou-1', 'dou-2', 'dou-5'] },
    { id: 'taverne', text: 'Je sais commander à la taverne et demander l’addition', items: ['tav-2', 'tav-4', 'tav-6'] },
    { id: 'marche', text: 'Je sais faire mes courses au marché', items: ['ago-2', 'ago-4'] },
    { id: 'heure', text: 'Je sais demander l’heure et les horaires d’un magasin', items: ['hor-1', 'hor-2', 'hor-3', 'hor-4'] },
    { id: 'chemin', text: 'Je sais demander mon chemin et comprendre la réponse', items: ['par-1', 'par-2', 'par-4', 'par-5'] },
    { id: 'bateau', text: 'Je sais acheter un billet de bateau', items: ['pli-1', 'pli-3', 'pli-4'] }
  ]
};
