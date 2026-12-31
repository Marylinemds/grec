/* Dialogue 10. Format expliqué en haut de 01-kafeneio.js. */
GREC.addLesson({
  id: 'dlg-10',
  type: 'dialogue',
  keep: ['paralia', 'eftheia', 'dexia', 'makria', 'aristera'],
  number: 10,
  title: 'Πού είναι η παραλία;',
  titleFr: 'Où est la plage ?',
  characters: {
    K: { el: 'Κλερ', fr: 'une Française' },
    P: { el: 'παππούς', fr: 'un vieux monsieur' }
  },
  lines: [
    { id: 'par-1', speaker: 'K',
      parts: [['Συγγνώμη,', 'Συγνώμη,', 'Με συγχωρείτε,'],
              ['πού είναι η παραλία;']],
      fr: 'Pardon, où est la plage ?',
      traps: [
        { contains: ' το παραλια ', message: 'παραλία est féminin : **η** παραλία.' }
      ] },
    { id: 'par-2', speaker: 'P',
      parts: [['Πήγαινε ευθεία', 'Πας ευθεία'],
              ['και μετά δεξιά.', 'και ύστερα δεξιά.', 'και έπειτα δεξιά.']],
      fr: 'Va tout droit, et après à droite.',
      traps: [
        { contains: ' αριστερα ', message: 'αριστερά = à gauche. « à droite » : **δεξιά**.' }
      ] },
    { id: 'par-3', speaker: 'K',
      parts: [['Είναι μακριά;']],
      fr: 'C’est loin ?' },
    { id: 'par-4', speaker: 'P',
      parts: [['Όχι, πέντε λεπτά με τα πόδια.']],
      fr: 'Non, cinq minutes à pied.',
      lit: 'Non, cinq minutes avec les pieds.',
      traps: [
        { contains: ' λεπτο ', message: '« minutes » est au pluriel : **λεπτά**.' },
        { contains: ' με ποδια ', message: 'Il faut l’article : με **τα** πόδια.' }
      ] },
    { id: 'par-5', speaker: 'K',
      parts: [['Υπάρχει', 'Έχει'],
              ['ταβέρνα εκεί;', 'μια ταβέρνα εκεί;', 'μία ταβέρνα εκεί;']],
      fr: 'Il y a une taverne là-bas ?',
      traps: [
        { contains: ' εδω ', message: 'εδώ = ici. « là-bas » : **εκεί**.' }
      ] },
    { id: 'par-6', speaker: 'P',
      parts: [['Ναι, αριστερά.'],
              ['Η ταβέρνα είναι δική μου!', 'Η ταβέρνα είναι δικιά μου!']],
      fr: 'Oui, à gauche. La taverne est à moi !',
      traps: [
        { contains: ' δεξια ', message: 'δεξιά = à droite. « à gauche » : **αριστερά**.' },
        { contains: ' δικο μου ', message: 'ταβέρνα est féminin : **δική** μου.' }
      ] }
  ],
  transforms: [
    { id: 'par-t1', from: 'par-1', swap: ['παραλία', 'ταβέρνα'], uses: 'taverna',
      fr: 'Pardon, où est **la taverne** ?',
      parts: [['Συγγνώμη,', 'Συγνώμη,', 'Με συγχωρείτε,'],
              ['πού είναι η ταβέρνα;']] },
    { id: 'par-t2', from: 'par-2', swap: ['δεξιά', 'αριστερά'], uses: 'par-6',
      fr: 'Va tout droit, et après **à gauche**.',
      parts: [['Πήγαινε ευθεία', 'Πας ευθεία'],
              ['και μετά αριστερά.', 'και ύστερα αριστερά.', 'και έπειτα αριστερά.']],
      traps: [
        { contains: ' δεξια ', message: 'δεξιά = à droite. « à gauche » : **αριστερά**.' }
      ] },
    { id: 'par-t3', from: 'par-4', swap: ['πέντε', 'έξι'], uses: 'hor-4',
      fr: 'Non, **six** minutes à pied.',
      parts: [['Όχι, έξι λεπτά με τα πόδια.']],
      traps: [
        { contains: ' με ποδια ', message: 'Il faut l’article : με **τα** πόδια.' }
      ] },
    { id: 'par-t4', from: 'par-5', swap: ['ταβέρνα', 'μουσική'], uses: 'mousiki',
      fr: 'Il y a **de la musique** là-bas ?',
      parts: [['Υπάρχει μουσική εκεί;', 'Έχει μουσική εκεί;']],
      traps: [
        { contains: ' εδω ', message: 'εδώ = ici. « là-bas » : **εκεί**.' }
      ] }
  ],
  notes: [
    '**Συγγνώμη** = pardon, pour s’excuser comme pour aborder quelqu’un. Avec une personne qu’on vouvoie, on peut dire **Με συγχωρείτε**.',
    '**ευθεία** = tout droit, **δεξιά** = à droite, **αριστερά** = à gauche, **εκεί** = là-bas, **εδώ** = ici.',
    '**Πήγαινε** = va ! Un ordre donné à quelqu’un qu’on tutoie.',
    '**με τα πόδια** = à pied, « avec les pieds » → *podologue*.',
    '**λεπτό** = minute, **λεπτά** = minutes. Beaucoup de noms neutres font leur pluriel en **-α**.',
    '**Υπάρχει** = il y a, il existe. **Έχει** dit la même chose, en plus familier.',
    '**δική μου** = à moi, la mienne. Au masculin **δικός μου**, au neutre **δικό μου**.',
    '**παππούς** = grand-père. On appelle parfois ainsi, avec affection, un vieux monsieur du village.'
  ]
});
