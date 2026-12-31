/* Dialogue 5. Format expliqué en haut de 01-kafeneio.js. */
GREC.addLesson({
  id: 'dlg-5',
  type: 'dialogue',
  keep: ['aderfia', 'echo', 'kori', 'athina', 'oikogeneia'],
  number: 5,
  title: 'Η οικογένειά μου',
  titleFr: 'Ma famille',
  characters: {
    M: { el: 'κυρία Μαρία', fr: 'la voisine' },
    K: { el: 'Κλερ', fr: 'une Française' }
  },
  lines: [
    { id: 'oik-1', speaker: 'M',
      parts: [['Έχεις αδέρφια, Κλερ;', 'Έχεις αδέλφια, Κλερ;', 'Κλερ, έχεις αδέρφια;', 'Κλερ, έχεις αδέλφια;']],
      fr: 'Tu as des frères et sœurs, Claire ?' },
    { id: 'oik-2', speaker: 'K',
      parts: [['Ναι, έχω'],
              ['έναν αδερφό', 'έναν αδελφό'],
              ['και'],
              ['μία αδερφή.', 'μια αδερφή.', 'μία αδελφή.', 'μια αδελφή.']],
      fr: 'Oui, j’ai un frère et une sœur.',
      traps: [
        { contains: ' ενα αδερφο ', message: 'έναν garde son -ν devant une voyelle : **έναν αδερφό**.' },
        { contains: ' ενα αδελφο ', message: 'έναν garde son -ν devant une voyelle : **έναν αδελφό**.' },
        { contains: ' αδερφοσ ', message: 'Après « έχω », c’est le complément : έναν **αδερφό**, sans -ς.' },
        { contains: ' αδελφοσ ', message: 'Après « έχω », c’est le complément : έναν **αδελφό**, sans -ς.' }
      ] },
    { id: 'oik-3', speaker: 'M',
      parts: [['Εγώ έχω'],
              ['δύο', 'δυο'],
              ['παιδιά.'],
              ['Ο Γιώργος είναι ο γιος μου!', 'Ο Γιώργος είναι γιος μου!']],
      fr: 'Moi, j’ai deux enfants. Giorgos est mon fils !',
      lit: '… Le Giorgos est le fils de-moi !',
      traps: [
        { notContains: 'εγω', message: 'Le français insiste : « **Moi**, j’ai… » : **Εγώ** έχω.' },
        { notContains: 'ο γιωργοσ', message: 'Les prénoms prennent l’article : **Ο** Γιώργος.' },
        { contains: ' μου γιοσ ', message: '« mon » se place après le nom : ο γιος **μου**.' },
        { contains: ' παιδι ', message: '« enfants » est au pluriel : **παιδιά**.' }
      ] },
    { id: 'oik-4', speaker: 'K',
      parts: [['Αλήθεια;'],
              ['Και η κόρη σας;']],
      fr: 'C’est vrai ? Et votre fille ?',
      lit: 'Vérité ? Et la fille de-vous ?',
      traps: [
        { contains: ' κορη σου ', message: 'Claire vouvoie la voisine : η κόρη **σας**.' },
        { contains: ' σασ κορη ', message: '« votre » se place après le nom : η κόρη **σας**.' }
      ] },
    { id: 'oik-5', speaker: 'M',
      parts: [['Η Ελένη μένει στην Αθήνα.'],
              ['Είναι γιατρός.']],
      fr: 'Eleni habite à Athènes. Elle est médecin.',
      traps: [
        { notContains: 'η ελενη', message: 'Les prénoms prennent l’article : **Η** Ελένη.' },
        { contains: ' στη αθηνα ', message: 'Devant une voyelle, στην garde son -ν : **στην** Αθήνα.' },
        { contains: ' μια γιατροσ ', message: 'Pas d’article devant un métier : Είναι **γιατρός**.' }
      ] },
    { id: 'oik-6', speaker: 'K',
      parts: [['Έχετε ωραία οικογένεια!', 'Έχετε όμορφη οικογένεια!', 'Έχετε μια ωραία οικογένεια!', 'Έχετε μία ωραία οικογένεια!', 'Έχετε μια όμορφη οικογένεια!', 'Έχετε μία όμορφη οικογένεια!']],
      fr: 'Vous avez une belle famille !',
      traps: [
        { contains: ' εχεισ ', message: 'Claire vouvoie la voisine : **Έχετε**.' }
      ] }
  ],
  transforms: [
    { id: 'oik-t1', from: 'oik-1', swap: ['αδέρφια', 'παιδιά'], uses: 'oik-3',
      fr: 'Tu as **des enfants**, Claire ?',
      parts: [['Έχεις παιδιά, Κλερ;', 'Κλερ, έχεις παιδιά;']] },
    { id: 'oik-t2', from: 'oik-2', swap: ['αδερφή', 'κόρη'], uses: 'oik-4',
      fr: 'Oui, j’ai un frère et une **fille**.',
      parts: [['Ναι, έχω'],
              ['έναν αδερφό', 'έναν αδελφό'],
              ['και'],
              ['μία κόρη.', 'μια κόρη.']],
      traps: [
        { contains: ' ενα αδερφο ', message: 'έναν garde son -ν devant une voyelle : **έναν αδερφό**.' }
      ] },
    { id: 'oik-t3', from: 'oik-4', swap: ['κόρη', 'αδερφή'], uses: 'oik-2',
      fr: 'C’est vrai ? Et votre **sœur** ?',
      parts: [['Αλήθεια;'],
              ['Και η αδερφή σας;', 'Και η αδελφή σας;']],
      traps: [
        { contains: ' αδερφη σου ', message: 'On garde le vouvoiement : η αδερφή **σας**.' }
      ] },
    { id: 'oik-t4', from: 'oik-6', swap: ['οικογένεια', 'θάλασσα'], uses: 'thalassa',
      fr: 'Vous avez une belle **mer** !',
      parts: [['Έχετε ωραία θάλασσα!', 'Έχετε όμορφη θάλασσα!', 'Έχετε μια ωραία θάλασσα!', 'Έχετε μία ωραία θάλασσα!', 'Έχετε μια όμορφη θάλασσα!', 'Έχετε μία όμορφη θάλασσα!']],
      traps: [
        { contains: ' εχεισ ', message: 'On garde le vouvoiement : **Έχετε**.' }
      ] }
  ],
  notes: [
    '**έχω** = j’ai, **έχεις** = tu as, **έχετε** = vous avez.',
    'Le possessif se place **après** le nom, et l’article reste : **ο γιος μου** = « le fils de moi ». **μου** = mon / ma, **σας** = votre.',
    '**οικογένειά μου** a deux accents : devant **μου**, un mot long accentué sur l’avant-avant-dernière syllabe en reçoit un second.',
    '**αδερφός** / **αδερφή** = frère / sœur → *Philadelphie*, « amour fraternel ». Avec un λ (**αδελφός**), c’est aussi correct. **αδέρφια** désigne les deux.',
    '**έναν** au masculin, **μία** (ou **μια**) au féminin, **ένα** au neutre.',
    '**παιδί** = enfant → *pédiatre*, *pédagogie*. Au pluriel : **παιδιά**.',
    '**γιατρός** = médecin → *psychiatre*, *pédiatre*. Le même mot pour un homme et une femme.',
    '**κυρία Μαρία** : la voisine tutoie Claire, qui la vouvoie : **σας**, **έχετε**.'
  ]
});
