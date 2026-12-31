/* Dialogue 7. Format expliqué en haut de 01-kafeneio.js. */
GREC.addLesson({
  id: 'dlg-7',
  type: 'dialogue',
  keep: ['trapezi', 'vevaios', 'psari', 'krasi', 'logariasmos'],
  number: 7,
  title: 'Στην ταβέρνα',
  titleFr: 'À la taverne',
  characters: {
    N: { el: 'Νίκος', fr: 'le patron' },
    K: { el: 'Κλερ', fr: 'une Française' }
  },
  lines: [
    { id: 'tav-1', speaker: 'N',
      parts: [['Καλησπέρα σας!', 'Καλησπέρα!'],
              ['Είστε δύο;', 'Είστε δυο;']],
      fr: 'Bonsoir ! Vous êtes deux ?',
      traps: [
        { contains: ' εισαι δυο ', message: '« vous êtes » : **είστε**.' }
      ] },
    { id: 'tav-2', speaker: 'K',
      parts: [['Ναι.'],
              ['Ένα τραπέζι κοντά στη θάλασσα, παρακαλώ.', 'Ένα τραπέζι κοντά στην θάλασσα, παρακαλώ.', 'Ένα τραπέζι, παρακαλώ, κοντά στη θάλασσα.', 'Παρακαλώ, ένα τραπέζι κοντά στη θάλασσα.']],
      fr: 'Oui. Une table près de la mer, s’il vous plaît.',
      traps: [
        { contains: ' κοντα θαλασσα ', message: '« près de » = **κοντά στη(ν)** : κοντά **στη** θάλασσα.' },
        { contains: ' κοντα στο ', message: 'θάλασσα est féminin : κοντά **στη** θάλασσα.' },
        { contains: ' κοντα απο ', message: '« près de » se dit avec σε : κοντά **στη** θάλασσα.' }
      ] },
    { id: 'tav-3', speaker: 'N',
      parts: [['Βεβαίως!', 'Βέβαια!', 'Φυσικά!'],
              ['Τι θα φάτε;']],
      fr: 'Bien sûr ! Qu’est-ce que vous allez manger ?',
      lit: 'Bien sûr ! Quoi allez-vous manger ?',
      traps: [
        { contains: ' φασ ', message: '« vous » : Τι θα **φάτε**;' },
        { notContains: 'θα', message: 'Le futur se dit avec **θα** : Τι **θα** φάτε;' }
      ] },
    { id: 'tav-4', speaker: 'K',
      parts: [['Μία', 'Μια'],
              ['χωριάτικη σαλάτα'],
              ['και ένα ψάρι.']],
      fr: 'Une salade grecque et un poisson.',
      lit: 'Une salade du-village et un poisson.',
      traps: [
        { contains: ' ελληνικη σαλατα ', message: 'En Grèce, la « salade grecque » s’appelle salade du village : **χωριάτικη**.' },
        { contains: ' ενα χωριατικη ', message: 'σαλάτα est féminin : **μία** σαλάτα.' }
      ] },
    { id: 'tav-5', speaker: 'N',
      parts: [['Και τι θα πιείτε;'],
              ['Κρασί ή μπύρα;', 'Κρασί ή μπίρα;']],
      fr: 'Et qu’est-ce que vous allez boire ? Du vin ou de la bière ?',
      traps: [
        { contains: ' κρασι και ', message: '« ou » se dit **ή** : Κρασί **ή** μπύρα;' },
        { contains: ' πιεισ ', message: '« vous » : τι θα **πιείτε**;' }
      ] },
    { id: 'tav-6', speaker: 'K',
      parts: [['Κρασί.'],
              ['Και μετά,', 'Και ύστερα,', 'Και έπειτα,'],
              ['τον λογαριασμό!', 'το λογαριασμό!']],
      fr: 'Du vin. Et après, l’addition !',
      traps: [
        { contains: ' λογαριασμοσ ', message: 'On demande l’addition, c’est le complément : **τον λογαριασμό**, sans -ς.' }
      ] }
  ],
  transforms: [
    { id: 'tav-t1', from: 'tav-2', swap: ['θάλασσα', 'μουσική'], uses: 'mousiki',
      fr: 'Oui. Une table près de **la musique**, s’il vous plaît.',
      parts: [['Ναι.'],
              ['Ένα τραπέζι κοντά στη μουσική, παρακαλώ.', 'Ένα τραπέζι κοντά στην μουσική, παρακαλώ.', 'Ένα τραπέζι, παρακαλώ, κοντά στη μουσική.', 'Παρακαλώ, ένα τραπέζι κοντά στη μουσική.']],
      traps: [
        { contains: ' κοντα μουσικη ', message: '« près de » = **κοντά στη(ν)** : κοντά **στη** μουσική.' }
      ] },
    { id: 'tav-t2', from: 'tav-4', swap: ['ψάρι', 'γλυκό'], uses: 'kaf-6',
      fr: 'Une salade grecque et un **dessert**.',
      parts: [['Μία', 'Μια'],
              ['χωριάτικη σαλάτα'],
              ['και ένα γλυκό.', 'και ένα επιδόρπιο.']],
      traps: [
        { contains: ' ελληνικη σαλατα ', message: 'La « salade grecque » s’appelle **χωριάτικη** σαλάτα.' }
      ] },
    { id: 'tav-t3', from: 'tav-5', swap: ['μπύρα', 'νερό'], uses: 'kaf-3',
      fr: 'Et qu’est-ce que vous allez boire ? Du vin ou de **l’eau** ?',
      parts: [['Και τι θα πιείτε;'],
              ['Κρασί ή νερό;']],
      traps: [
        { contains: ' κρασι και ', message: '« ou » se dit **ή** : Κρασί **ή** νερό;' }
      ] },
    { id: 'tav-t4', from: 'tav-6', swap: ['Κρασί', 'Μπύρα'], uses: 'byra',
      fr: '**De la bière.** Et après, l’addition !',
      parts: [['Μπύρα.', 'Μπίρα.'],
              ['Και μετά,', 'Και ύστερα,', 'Και έπειτα,'],
              ['τον λογαριασμό!', 'το λογαριασμό!']],
      traps: [
        { contains: ' λογαριασμοσ ', message: 'C’est le complément : **τον λογαριασμό**, sans -ς.' }
      ] }
  ],
  notes: [
    '**Καλησπέρα σας** : **σας** (vous) rend le bonsoir plus poli.',
    '**θα** + verbe = futur, comme dans **Τι θα πάρετε;** Ici : **θα φάτε** (vous mangerez), **θα πιείτε** (vous boirez).',
    '**είστε** = vous êtes. Vous avez maintenant είμαι, είσαι, είναι, είστε.',
    '**κοντά στη θάλασσα** = près de la mer. **κοντά σε** + article : στη, στο, στον.',
    '**χωριάτικη σαλάτα** : « salade du village » (**χωριό**) : tomates, concombre, oignon, olives et feta, sans laitue.',
    '**τραπέζι** = table, « à quatre pieds » → *trapèze*.',
    '**ή** (ou) porte toujours un accent, pour ne pas le confondre avec l’article **η**.',
    'L’addition arrive rarement toute seule en Grèce : il faut la demander.'
  ]
});
