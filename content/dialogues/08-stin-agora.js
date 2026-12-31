/* Dialogue 8. Format expliqué en haut de 01-kafeneio.js. */
GREC.addLesson({
  id: 'dlg-8',
  type: 'dialogue',
  keep: ['oriste', 'thelo', 'kilo', 'pente', 'doro'],
  number: 8,
  title: 'Στην αγορά',
  titleFr: 'Au marché',
  characters: {
    P: { el: 'Παύλος', fr: 'le marchand' },
    K: { el: 'Κλερ', fr: 'une Française' }
  },
  lines: [
    { id: 'ago-1', speaker: 'P',
      parts: [['Ορίστε!'],
              ['Τι θέλετε;', 'Τι θα θέλατε;']],
      fr: 'Je vous écoute ! Qu’est-ce que vous voulez ?',
      traps: [
        { contains: ' θελεισ ', message: '« vous voulez » : **θέλετε**.' }
      ] },
    { id: 'ago-2', speaker: 'K',
      parts: [['Θέλω', 'Θα ήθελα'],
              ['ένα κιλό'],
              ['ντομάτες, παρακαλώ.', 'τομάτες, παρακαλώ.']],
      fr: 'Je veux un kilo de tomates, s’il vous plaît.',
      traps: [
        { contains: ' κιλο απο ', message: 'Pas de mot pour « de » : ένα κιλό **ντομάτες**.' },
        { contains: ' ντοματα ', message: '« tomates » est au pluriel : **ντομάτες**.' },
        { contains: ' τοματα ', message: '« tomates » est au pluriel : **τομάτες**.' }
      ] },
    { id: 'ago-3', speaker: 'P',
      parts: [['Είναι πολύ καλές!'],
              ['Θέλετε και ελιές;']],
      fr: 'Elles sont très bonnes ! Vous voulez aussi des olives ?',
      lit: 'Sont très bonnes ! Voulez et olives ?',
      traps: [
        { contains: ' θελεισ ', message: '« vous voulez » : **θέλετε**.' },
        { contains: ' καλα ', message: 'Les tomates : féminin pluriel, **καλές**.' },
        { contains: ' ελια ', message: '« olives » est au pluriel : **ελιές**.' }
      ] },
    { id: 'ago-4', speaker: 'K',
      parts: [['Ναι, μισό κιλό.'],
              ['Πόσο κάνουν όλα μαζί;', 'Πόσο κάνουν όλα;', 'Πόσο κοστίζουν όλα μαζί;', 'Πόσο κοστίζουν όλα;']],
      fr: 'Oui, un demi-kilo. Ça fait combien, tout ensemble ?',
      lit: 'Oui, demi kilo. Combien font tous ensemble ?',
      traps: [
        { contains: ' ενα μισο ', message: '« un demi-kilo » se dit sans « un » : **μισό κιλό**.' },
        { contains: ' κανει ', message: 'όλα est un pluriel : Πόσο **κάνουν** όλα μαζί;' }
      ] },
    { id: 'ago-5', speaker: 'P',
      parts: [['Πέντε ευρώ.'],
              ['Και ένα λεμόνι δώρο!']],
      fr: 'Cinq euros. Et un citron en cadeau !' },
    { id: 'ago-6', speaker: 'K',
      parts: [['Ευχαριστώ!'],
              ['Στην Ελλάδα όλα είναι δώρο;', 'Στην Ελλάδα είναι όλα δώρο;']],
      fr: 'Merci ! En Grèce, tout est cadeau ?',
      traps: [
        { contains: ' σε ελλαδα ', message: 'Les pays prennent l’article : **στην** Ελλάδα.' },
        { contains: ' στη ελλαδα ', message: 'Devant une voyelle, στην garde son -ν : **στην** Ελλάδα.' }
      ] }
  ],
  transforms: [
    { id: 'ago-t1', from: 'ago-2', swap: ['ντομάτες', 'ελιές'], uses: 'ago-3',
      fr: 'Je veux un kilo **d’olives**, s’il vous plaît.',
      parts: [['Θέλω', 'Θα ήθελα'],
              ['ένα κιλό ελιές, παρακαλώ.']],
      traps: [
        { contains: ' κιλο απο ', message: 'Pas de mot pour « de » : ένα κιλό **ελιές**.' }
      ] },
    { id: 'ago-t2', from: 'ago-3', swap: ['ελιές', 'ψωμί'], uses: 'psomi',
      fr: 'Elles sont très bonnes ! Vous voulez aussi **du pain** ?',
      parts: [['Είναι πολύ καλές!'],
              ['Θέλετε και ψωμί;']] },
    { id: 'ago-t3', from: 'ago-5', swap: ['Πέντε', 'Δύο'], uses: 'kaf-3',
      fr: '**Deux** euros. Et un citron en cadeau !',
      parts: [['Δύο ευρώ.', 'Δυο ευρώ.'],
              ['Και ένα λεμόνι δώρο!']] },
    { id: 'ago-t4', from: 'ago-5', swap: ['λεμόνι', 'ψάρι'], uses: 'tav-4',
      fr: 'Cinq euros. Et un **poisson** en cadeau !',
      parts: [['Πέντε ευρώ.'],
              ['Και ένα ψάρι δώρο!']] }
  ],
  notes: [
    '**Ορίστε** : un mot pour tout. « Je vous écoute », « voici », « tenez », et même « pardon ? ».',
    '**θέλω** = je veux, **θέλετε** = vous voulez. **Θα ήθελα** (je voudrais) est plus doux ; les deux sont corrects.',
    'Beaucoup de noms féminins font leur pluriel en **-ες** : ντομάτα → **ντομάτες**, ελιά → **ελιές**. L’adjectif suit : καλή → **καλές**.',
    '**ένα κιλό ντομάτες** : pas de mot pour « de ».',
    '**και** = et, mais aussi « aussi » : **Θέλετε και ελιές;**',
    '**δώρο** = cadeau : c’est le mot caché dans **δωρεάν** (gratuit), au premier dialogue.',
    '**αγορά** = marché. Dans la Grèce antique, l’*agora* était aussi la place où l’on parlait politique → *agoraphobie*.'
  ]
});
