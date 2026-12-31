/* Dialogue 11. Format expliqué en haut de 01-kafeneio.js. */
GREC.addLesson({
  id: 'dlg-11',
  type: 'dialogue',
  keep: ['eisitirio', 'epistrofi', 'ploio', 'fevgei', 'ftanei'],
  number: 11,
  title: 'Στο λιμάνι',
  titleFr: 'Au port',
  characters: {
    K: { el: 'Κλερ', fr: 'une Française' },
    Y: { el: 'υπάλληλος', fr: 'au guichet' }
  },
  lines: [
    { id: 'pli-1', speaker: 'K',
      parts: [['Ένα εισιτήριο για την Κρήτη, παρακαλώ.', 'Παρακαλώ, ένα εισιτήριο για την Κρήτη.']],
      fr: 'Un billet pour la Crète, s’il vous plaît.',
      traps: [
        { contains: ' για κρητη ', message: 'Il faut l’article : για **την** Κρήτη.' },
        { contains: ' στην κρητη ', message: '« pour » (destination) = **για** : για την Κρήτη.' }
      ] },
    { id: 'pli-2', speaker: 'Y',
      parts: [['Με επιστροφή;']],
      fr: 'Aller-retour ?',
      lit: 'Avec retour ?' },
    { id: 'pli-3', speaker: 'K',
      parts: [['Ναι, με επιστροφή.'],
              ['Τι ώρα φεύγει το πλοίο;', 'Τι ώρα φεύγει το καράβι;']],
      fr: 'Oui, aller-retour. À quelle heure part le bateau ?',
      traps: [
        { contains: ' ποτε ', message: 'πότε = quand. « À quelle heure » : **Τι ώρα**.' },
        { contains: ' σε τι ωρα ', message: 'Sans mot pour « à » : **Τι ώρα** φεύγει…' }
      ] },
    { id: 'pli-4', speaker: 'Y',
      parts: [['Φεύγει στις οκτώ το πρωί.', 'Φεύγει στις οχτώ το πρωί.']],
      fr: 'Il part à huit heures du matin.',
      traps: [
        { contains: ' του πρωι ', message: '« du matin » se dit « le matin » : **το πρωί**.' },
        { contains: ' στα οκτω ', message: '« à » + heure = **στις** : στις οκτώ.' },
        { contains: ' στα οχτω ', message: '« à » + heure = **στις** : στις οχτώ.' }
      ] },
    { id: 'pli-5', speaker: 'K',
      parts: [['Και πότε φτάνει;', 'Και πότε φθάνει;']],
      fr: 'Et quand est-ce qu’il arrive ?',
      traps: [
        { notContains: 'και', message: 'Le français dit « **Et** quand… » : n’oubliez pas **Και**.' }
      ] },
    { id: 'pli-6', speaker: 'Y',
      parts: [['Το βράδυ…'],
              ['αν δεν έχει αέρα!', 'αν δεν έχει άνεμο!']],
      fr: 'Le soir… s’il n’y a pas de vent !',
      lit: 'Le soir… si pas a vent !',
      traps: [
        { contains: ' αερασ ', message: 'Après « έχει », c’est le complément : **αέρα**, sans -ς.' },
        { contains: ' ανεμοσ ', message: 'Après « έχει », c’est le complément : **άνεμο**, sans -ς.' },
        { notContains: 'αν', message: '« si » se dit **αν** : **αν** δεν έχει αέρα.' }
      ] }
  ],
  transforms: [
    { id: 'pli-t1', from: 'pli-1', swap: ['Κρήτη', 'Αθήνα'], uses: 'oik-5',
      fr: 'Un billet pour **Athènes**, s’il vous plaît.',
      parts: [['Ένα εισιτήριο για την Αθήνα, παρακαλώ.', 'Παρακαλώ, ένα εισιτήριο για την Αθήνα.']],
      traps: [
        { contains: ' για αθηνα ', message: 'Les villes prennent l’article : για **την** Αθήνα.' }
      ] },
    { id: 'pli-t2', from: 'pli-3', swap: ['φεύγει', 'φτάνει'], uses: 'pli-5',
      fr: 'Oui, aller-retour. À quelle heure **arrive** le bateau ?',
      parts: [['Ναι, με επιστροφή.'],
              ['Τι ώρα'],
              ['φτάνει', 'φθάνει'],
              ['το πλοίο;', 'το καράβι;']],
      traps: [
        { contains: ' φευγει ', message: 'φεύγει = il part. « il arrive » : **φτάνει**.' }
      ] },
    { id: 'pli-t3', from: 'pli-4', swap: ['οκτώ', 'έξι'], uses: 'hor-4',
      fr: 'Il part à **six** heures du matin.',
      parts: [['Φεύγει στις έξι το πρωί.']],
      traps: [
        { contains: ' του πρωι ', message: '« du matin » se dit « le matin » : **το πρωί**.' }
      ] },
    { id: 'pli-t4', from: 'pli-6', swap: ['βράδυ', 'πρωί'], uses: 'dou-3',
      fr: '**Le matin**… s’il n’y a pas de vent !',
      parts: [['Το πρωί…'],
              ['αν δεν έχει αέρα!', 'αν δεν έχει άνεμο!']] }
  ],
  notes: [
    '**για** + article = pour : **για την Κρήτη**, comme **ώρα για ύπνο** (l’heure du sommeil).',
    '**με επιστροφή** = aller-retour, « avec retour ».',
    '**φεύγω** = partir, **φτάνω** = arriver. Pour un bateau : **φεύγει**, **φτάνει**.',
    '**πλοίο** est le mot des horaires et des billets ; **καράβι** est plus courant et plus poétique : on le trouve partout dans les chansons.',
    '**το πρωί** = le matin, mais aussi « du matin » : **στις οκτώ το πρωί**.',
    '**αέρας** = air et vent → *aérien*, *aéroport*. **άνεμος** est le mot plus littéraire → *anémomètre*.',
    'Quand le vent souffle fort, les bateaux restent au port. Gardez toujours une journée de marge avant un avion !',
    '**αν** = si : **αν δεν έχει αέρα**, s’il n’y a pas de vent.'
  ]
});
