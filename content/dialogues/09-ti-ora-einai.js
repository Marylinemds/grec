/* Dialogue 9. Format expliqué en haut de 01-kafeneio.js. */
GREC.addLesson({
  id: 'dlg-9',
  type: 'dialogue',
  keep: ['treis', 'magazi', 'tora', 'exi', 'tipota'],
  number: 9,
  title: 'Τι ώρα είναι;',
  titleFr: 'Quelle heure est-il ?',
  characters: {
    K: { el: 'Κλερ', fr: 'une Française' },
    G: { el: 'Γιώργος', fr: 'le serveur' }
  },
  lines: [
    { id: 'hor-1', speaker: 'K',
      parts: [['Γιώργο, τι ώρα είναι;', 'Τι ώρα είναι, Γιώργο;']],
      fr: 'Giorgos, quelle heure est-il ?',
      traps: [
        { contains: ' γιωργοσ ', message: 'Quand on appelle quelqu’un, Γιώργος perd son -ς : **Γιώργο**!' }
      ] },
    { id: 'hor-2', speaker: 'G',
      parts: [['Είναι τρεις και μισή.', 'Είναι τρεισήμισι.']],
      fr: 'Il est trois heures et demie.',
      lit: 'Est trois et demie.',
      traps: [
        { contains: ' τρια ', message: 'ώρα (heure) est féminin : **τρεις**, pas τρία.' },
        { contains: ' μισο ', message: 'ώρα (heure) est féminin : **μισή**.' }
      ] },
    { id: 'hor-3', speaker: 'K',
      parts: [['Το μαγαζί είναι ανοιχτό τώρα;', 'Το μαγαζί είναι ανοικτό τώρα;', 'Είναι ανοιχτό το μαγαζί τώρα;', 'Είναι ανοικτό το μαγαζί τώρα;']],
      fr: 'Le magasin est ouvert maintenant ?',
      traps: [
        { contains: ' ανοιχτοσ ', message: 'μαγαζί est neutre : **ανοιχτό**.' },
        { contains: ' ο μαγαζι ', message: 'μαγαζί est neutre : **το** μαγαζί.' }
      ] },
    { id: 'hor-4', speaker: 'G',
      parts: [['Όχι, είναι κλειστό.'],
              ['Ανοίγει στις έξι.']],
      fr: 'Non, il est fermé. Il ouvre à six heures.',
      traps: [
        { contains: ' στα εξι ', message: '« à » + heure = **στις** : στις έξι.' },
        { contains: ' στην εξι ', message: '« à » + heure = **στις** : στις έξι.' },
        { contains: ' κλειστοσ ', message: 'μαγαζί est neutre : **κλειστό**.' }
      ] },
    { id: 'hor-5', speaker: 'K',
      parts: [['Και τι κάνουμε'],
              ['μέχρι τις έξι;', 'ως τις έξι;', 'έως τις έξι;']],
      fr: 'Et qu’est-ce qu’on fait jusqu’à six heures ?',
      traps: [
        { contains: ' μεχρι στισ ', message: 'Après μέχρι : μέχρι **τις** έξι.' }
      ] },
    { id: 'hor-6', speaker: 'G',
      parts: [['Τίποτα!', 'Τίποτε!'],
              ['Είναι ώρα για ύπνο.']],
      fr: 'Rien ! C’est l’heure de dormir.',
      lit: 'Rien ! Est heure pour sommeil.',
      traps: [
        { contains: ' υπνοσ ', message: 'Après « για », c’est le complément : για **ύπνο**, sans -ς.' }
      ] }
  ],
  transforms: [
    { id: 'hor-t1', from: 'hor-2', swap: ['τρεις', 'έξι'], uses: 'hor-4',
      fr: 'Il est **six** heures et demie.',
      parts: [['Είναι έξι και μισή.', 'Είναι εξίμισι.']],
      traps: [
        { contains: ' μισο ', message: 'ώρα (heure) est féminin : **μισή**.' }
      ] },
    { id: 'hor-t2', from: 'hor-3', swap: ['μαγαζί', 'σχολείο'], uses: 'dou-2',
      fr: '**L’école** est ouverte maintenant ?',
      parts: [['Το σχολείο είναι ανοιχτό τώρα;', 'Το σχολείο είναι ανοικτό τώρα;', 'Είναι ανοιχτό το σχολείο τώρα;', 'Είναι ανοικτό το σχολείο τώρα;']],
      traps: [
        { contains: ' ανοιχτη ', message: '« école » est féminin en français, mais σχολείο est neutre : **ανοιχτό**.' },
        { contains: ' η σχολειο ', message: 'σχολείο est neutre : **το** σχολείο.' }
      ] },
    { id: 'hor-t3', from: 'hor-4', swap: ['έξι', 'τρεις'], uses: 'hor-2',
      fr: 'Non, il est fermé. Il ouvre à **trois** heures.',
      parts: [['Όχι, είναι κλειστό.'],
              ['Ανοίγει στις τρεις.']],
      traps: [
        { contains: ' τρια ', message: 'ώρα (heure) est féminin : στις **τρεις**.' }
      ] },
    { id: 'hor-t4', from: 'hor-6', swap: ['ύπνο', 'καφέ'], uses: 'kaf-2',
      fr: 'Rien ! C’est l’heure **du café**.',
      parts: [['Τίποτα!', 'Τίποτε!'],
              ['Είναι ώρα για καφέ.']],
      traps: [
        { contains: ' καφεσ ', message: 'Après « για », c’est le complément : για **καφέ**, sans -ς.' }
      ] }
  ],
  notes: [
    '**Τι ώρα είναι;** mot à mot « quelle heure est ? ». Vous connaissez **ώρα** depuis l’alphabet → *horaire*, *horloge*.',
    'Les heures sont au féminin, comme **ώρα** : **τρεις** (et non τρία), **μία**, **τέσσερις**. **έξι** et **πέντε** ne changent jamais.',
    '**στις έξι** = à six heures. Seule exception : **στη μία** = à une heure.',
    '**ανοιχτό** = ouvert, **κλειστό** = fermé : les deux mots à lire sur les portes. **Ανοίγει** = il ouvre.',
    '**κάνουμε** = nous faisons. Le grec dit « nous » là où le français dit « on ».',
    '**ύπνος** = sommeil → *hypnose*. C’est aussi le nom du dieu du sommeil.',
    'L’après-midi, beaucoup de petits magasins ferment pour la sieste, surtout l’été dans les villages. Évitez de téléphoner à ces heures-là.'
  ]
});
