/* Dialogue 4. Format expliqué en haut de 01-kafeneio.js. */
GREC.addLesson({
  id: 'dlg-4',
  type: 'dialogue',
  keep: ['kalispera', 'ligo', 'bravo', 'milao', 'ellinika'],
  number: 4,
  title: 'Μιλάς ελληνικά;',
  titleFr: 'Tu parles grec ?',
  characters: {
    M: { el: 'κυρία Μαρία', fr: 'la voisine' },
    K: { el: 'Κλερ', fr: 'une Française' }
  },
  lines: [
    { id: 'mil-1', speaker: 'M',
      parts: [['Καλησπέρα!'],
              ['Μιλάς ελληνικά;']],
      fr: 'Bonsoir ! Tu parles grec ?' },
    { id: 'mil-2', speaker: 'K',
      parts: [['Λίγο.'],
              ['Μαθαίνω ελληνικά με τον Γιώργο.', 'Μαθαίνω ελληνικά με το Γιώργο.']],
      fr: 'Un peu. J’apprends le grec avec Giorgos.',
      traps: [
        { contains: ' με γιωργο ', message: 'Les prénoms prennent l’article : με **τον** Γιώργο.' },
        { contains: ' γιωργοσ ', message: 'Après « με », Γιώργος perd son -ς : με τον **Γιώργο**.' },
        { contains: ' τα ελληνικα ', message: 'Ici, sans article : Μαθαίνω **ελληνικά**.' }
      ] },
    { id: 'mil-3', speaker: 'M',
      parts: [['Μπράβο!'],
              ['Ποιες γλώσσες μιλάς;', 'Τι γλώσσες μιλάς;']],
      fr: 'Bravo ! Quelles langues parles-tu ?',
      traps: [
        { contains: ' γλωσσα ', message: '« langues » est au pluriel : **γλώσσες**.' }
      ] },
    { id: 'mil-4', speaker: 'K',
      parts: [['Μιλάω', 'Μιλώ'],
              ['γαλλικά, ισπανικά και αγγλικά.']],
      fr: 'Je parle français, espagnol et anglais.' },
    { id: 'mil-5', speaker: 'M',
      parts: [['Εγώ μιλάω μόνο ελληνικά…', 'Εγώ μιλώ μόνο ελληνικά…'],
              ['αλλά πολύ!']],
      fr: 'Moi, je parle seulement grec… mais beaucoup !',
      traps: [
        { notContains: 'εγω', message: 'Le français insiste : « **Moi**, je… » : **Εγώ** μιλάω.' }
      ] },
    { id: 'mil-6', speaker: 'K',
      parts: [['Πιο αργά, παρακαλώ!', 'Παρακαλώ, πιο αργά!'],
              ['Δεν καταλαβαίνω.']],
      fr: 'Plus lentement, s’il vous plaît ! Je ne comprends pas.',
      lit: 'Plus lentement, s’il-vous-plaît ! Pas comprends.' }
  ],
  transforms: [
    { id: 'mil-t1', from: 'mil-1', swap: ['ελληνικά', 'γαλλικά'], uses: 'mil-4',
      fr: 'Bonsoir ! Tu parles **français** ?',
      parts: [['Καλησπέρα!'],
              ['Μιλάς γαλλικά;']] },
    { id: 'mil-t2', from: 'mil-2', swap: ['ελληνικά', 'ισπανικά'], uses: 'mil-4',
      fr: 'Un peu. J’apprends **l’espagnol** avec Giorgos.',
      parts: [['Λίγο.'],
              ['Μαθαίνω ισπανικά με τον Γιώργο.', 'Μαθαίνω ισπανικά με το Γιώργο.']],
      traps: [
        { contains: ' με γιωργο ', message: 'Les prénoms prennent l’article : με **τον** Γιώργο.' }
      ] },
    { id: 'mil-t3', from: 'mil-5', swap: ['πολύ', 'λίγο'], uses: 'mil-2',
      fr: 'Moi, je parle seulement grec… mais **un peu** !',
      parts: [['Εγώ μιλάω μόνο ελληνικά…', 'Εγώ μιλώ μόνο ελληνικά…'],
              ['αλλά λίγο!']] },
    { id: 'mil-t4', from: 'mil-5', swap: ['ελληνικά', 'αγγλικά'], uses: 'mil-4',
      fr: 'Moi, je parle seulement **anglais**… mais beaucoup !',
      parts: [['Εγώ μιλάω μόνο αγγλικά…', 'Εγώ μιλώ μόνο αγγλικά…'],
              ['αλλά πολύ!']] }
  ],
  notes: [
    '**Καλησπέρα** = bonsoir, dès l’après-midi. Même construction que **καλημέρα**.',
    '**μιλάω** = je parle, **μιλάς** = tu parles. On dit aussi **μιλώ**, plus court.',
    'Les langues se terminent en **-ικά** : ελληνικά, γαλλικά, ισπανικά, αγγλικά. Pas de majuscule, comme en français.',
    '**γλώσσα** = langue → *polyglotte*, *glossaire*. Au pluriel : **γλώσσες**.',
    '**μαθαίνω** = apprendre → *mathématiques*, « ce qu’on apprend ».',
    '**με τον Γιώργο** = avec Giorgos. En grec, les prénoms ont un article : **ο** Γιώργος, **η** Κλερ.',
    '**πιο** + mot = plus… : **πιο αργά** = plus lentement.',
    '**Δεν καταλαβαίνω** = je ne comprends pas. Avec **πιο αργά, παρακαλώ**, c’est la phrase qui vous sauvera le plus souvent.'
  ]
});
