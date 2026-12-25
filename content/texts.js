/*
  Textes à lire, un par étape : on touche les mots que l'on reconnaît (voir readText dans js/words.js).

  { id, after (leçon qui ouvre le texte), title, el, fr }
    fr : traduction pour relire le contenu ; l'application ne l'affiche pas.

  GREC.nearForms : formes absentes des dialogues mais proches d'un mot appris, comptées comme reconnues
  (forme → id du mot). GREC.textNames : prénoms, ni appris ni à apprendre.
*/
GREC.textNames = ['Νίκος', 'Νίκο', 'Άννα', 'Γιώργου'];
GREC.nearForms = {
  μιλάει: 'milao', μαθαίνει: 'mathaino', καταλαβαίνει: 'katalavaino', θέλει: 'thelo', δουλεύει: 'doulevo',
  παίζει: 'paizo', κοιμάται: 'koimasai', αρέσει: 'aresei', λίγα: 'ligo', ελληνική: 'ellinikos', μεγάλη: 'megalos',
  καλό: 'kalos', όλη: 'ola', γιο: 'gios', ένας: 'ena', οι: 'o'
};
GREC.texts = [
  { id: 'txt-0', after: 'alpha-6', title: 'L’île tranquille',
    el: 'Το σπίτι είναι κοντά στη θάλασσα. Ο ήλιος είναι ζεστός και το νησί είναι ήσυχο. Κάθε πρωί ο Νίκος πίνει καφέ και τρώει ψωμί με ντομάτα. Τη νύχτα, στην ταβέρνα, ακούει μουσική: ένας φίλος παίζει μπουζούκι. «Ευχαριστώ, αντίο, αύριο πάλι!»',
    fr: 'La maison est près de la mer. Le soleil est chaud et l’île est tranquille. Chaque matin, Nikos boit un café et mange du pain avec de la tomate. La nuit, à la taverne, il écoute de la musique : un ami joue du bouzouki. « Merci, au revoir, à demain ! »' },
  { id: 'txt-1', after: 'dlg-1', title: 'Un café et un dessert',
    el: 'Καλημέρα! Το καφενείο είναι κοντά στη θάλασσα. Ο ξένος θέλει έναν ελληνικό καφέ και ένα γλυκό. «Πόσο κάνει ο καφές, παρακαλώ;» «Ο καφές κάνει δύο ευρώ. Το νερό είναι δωρεάν!» «Εντάξει. Ευχαριστώ πολύ!» Μετά, ο φίλος του παίρνει μόνο μία μπύρα. Ο ήλιος είναι ζεστός και η μουσική είναι ωραία.',
    fr: 'Bonjour ! Le café est près de la mer. L’étranger veut un café grec et un dessert. « Combien coûte le café, s’il vous plaît ? » « Le café coûte deux euros. L’eau est gratuite ! » « D’accord. Merci beaucoup ! » Ensuite, son ami prend seulement une bière. Le soleil est chaud et la musique est belle.' },
  { id: 'txt-2', after: 'dlg-2', title: 'Hélène et Nikos',
    el: '«Καλημέρα! Πώς σε λένε;» «Με λένε Ελένη. Εσένα;» «Με λένε Νίκο. Χαίρω πολύ!» «Κι εγώ! Είσαι από εδώ, Νίκο;» «Όχι, δεν είμαι από το νησί. Είμαι από τη Ρώμη. Εσύ;» «Εγώ είμαι από εδώ. Το σπίτι μου είναι κοντά στη θάλασσα.» Η Ελένη δεν είναι τουρίστρια. Τώρα ο Νίκος έχει μία φίλη στο νησί.',
    fr: '« Bonjour ! Comment tu t’appelles ? » « Je m’appelle Hélène. Et toi ? » « Je m’appelle Nikos. Enchanté ! » « Moi aussi ! Tu es d’ici, Nikos ? » « Non, je ne suis pas de l’île. Je suis de Rome. Et toi ? » « Moi, je suis d’ici. Ma maison est près de la mer. » Hélène n’est pas une touriste. Maintenant, Nikos a une amie sur l’île.' },
  { id: 'txt-3', after: 'dlg-3', title: 'Claire sur l’île',
    el: 'Η Κλερ είναι από τη Γαλλία και μένει στο Παρίσι. Σήμερα είναι σε ένα μικρό νησί. Το νησί δεν είναι μεγάλο, αλλά έχει θάλασσα, ήλιο και ένα παλιό καφενείο. Εκεί ο Γιώργος φτιάχνει ελληνικό καφέ. «Σου αρέσει το νησί;» «Ναι, πολύ! Τότε, μένω εδώ», λέει η Κλερ, και ο Γιώργος γελάει.',
    fr: 'Claire est de France et habite à Paris. Aujourd’hui, elle est sur une petite île. L’île n’est pas grande, mais elle a la mer, le soleil et un vieux café. Là, Yorgos prépare du café grec. « L’île te plaît ? » « Oui, beaucoup ! Alors, je reste ici », dit Claire, et Yorgos rit.' },
  { id: 'txt-4', after: 'dlg-4', title: 'Claire apprend le grec',
    el: 'Η Κλερ μιλάει γαλλικά, αγγλικά και λίγα ισπανικά. Τώρα μαθαίνει ελληνικά. Κάθε βράδυ ακούει ελληνική μουσική και διαβάζει ένα μικρό βιβλίο. «Καλησπέρα, Γιώργο! Μιλάω λίγο ελληνικά.» «Μπράβο, Κλερ!» «Ευχαριστώ… αλλά πιο αργά, παρακαλώ! Δεν καταλαβαίνω.» Ο Γιώργος μιλάει πιο αργά, και η Κλερ καταλαβαίνει. Της αρέσει πολύ η γλώσσα!',
    fr: 'Claire parle français, anglais et un peu espagnol. Maintenant, elle apprend le grec. Chaque soir, elle écoute de la musique grecque et lit un petit livre. « Bonsoir, Yorgos ! Je parle un peu grec. » « Bravo, Claire ! » « Merci… mais plus lentement, s’il te plaît ! Je ne comprends pas. » Yorgos parle plus lentement, et Claire comprend. La langue lui plaît beaucoup !' },
  { id: 'txt-5', after: 'dlg-5', title: 'La famille de Yorgos',
    el: 'Ο Γιώργος έχει μεγάλη οικογένεια. Έχει έναν αδερφό, τον Νίκο, και μία αδερφή, την Άννα. Η αδερφή του μένει στην Αθήνα και είναι γιατρός. Ο Νίκος μένει στο νησί και έχει δύο παιδιά, έναν γιο και μία κόρη. Κάθε καλοκαίρι όλη η οικογένεια είναι μαζί στο σπίτι του Γιώργου. «Έχετε ωραία οικογένεια!» λέει η Κλερ.',
    fr: 'Yorgos a une grande famille. Il a un frère, Nikos, et une sœur, Anna. Sa sœur habite à Athènes et est médecin. Nikos habite sur l’île et a deux enfants, un fils et une fille. Chaque été, toute la famille est réunie chez Yorgos. « Vous avez une belle famille ! » dit Claire.' },
  { id: 'txt-6', after: 'dlg-6', title: 'Quand est-ce que tu dors ?',
    el: 'Η Κλερ είναι δασκάλα. Το πρωί δουλεύει σε ένα σχολείο στο Παρίσι. Ο Γιώργος έχει πολλή δουλειά: το πρωί φτιάχνει καφέ, και το βράδυ είναι σερβιτόρος σε μία ταβέρνα. Ο αδερφός του, ο Νίκος, είναι μουσικός και παίζει μπουζούκι. «Και πότε κοιμάσαι, Γιώργο;» «Τον χειμώνα!» Τότε το νησί είναι ήσυχο και δεν έχει τουρίστες.',
    fr: 'Claire est institutrice. Le matin, elle travaille dans une école à Paris. Yorgos a beaucoup de travail : le matin il prépare le café, et le soir il est serveur dans une taverne. Son frère, Nikos, est musicien et joue du bouzouki. « Et quand est-ce que tu dors, Yorgos ? » « L’hiver ! » Alors, l’île est tranquille et il n’y a pas de touristes.' },
  { id: 'txt-7', after: 'dlg-7', title: 'Un soir à la taverne',
    el: 'Το βράδυ η Κλερ και ο Γιώργος είναι στην ταβέρνα. Το τραπέζι είναι κοντά στη θάλασσα. Ο σερβιτόρος φέρνει ψωμί και νερό. «Τι θα φάτε;» «Μία χωριάτικη σαλάτα και ένα ψάρι, παρακαλώ.» «Και τι θα πιείτε; Κρασί ή μπύρα;» «Κρασί!» Το ψάρι είναι πολύ καλό και η νύχτα είναι ζεστή. Μετά ο σερβιτόρος φέρνει ένα γλυκό. «Κέρασμα!» λέει. Και ο λογαριασμός; Αύριο!',
    fr: 'Le soir, Claire et Yorgos sont à la taverne. La table est près de la mer. Le serveur apporte du pain et de l’eau. « Qu’est-ce que vous allez manger ? » « Une salade grecque et un poisson, s’il vous plaît. » « Et qu’est-ce que vous allez boire ? Du vin ou de la bière ? » « Du vin ! » Le poisson est très bon et la nuit est chaude. Ensuite, le serveur apporte un dessert. « C’est offert ! » dit-il. Et l’addition ? Demain !' },
  { id: 'txt-8', after: 'dlg-8', title: 'Au marché',
    el: 'Σήμερα το πρωί η Κλερ πάει στην αγορά. Θέλει ντομάτες, ελιές, ψωμί και ένα λεμόνι για το ψάρι. Οι ντομάτες είναι κόκκινες και πολύ καλές. «Ορίστε! Τι θέλετε;» «Θέλω ένα κιλό ντομάτες και μισό κιλό ελιές. Πόσο κάνουν όλα μαζί;» «Πέντε ευρώ. Και το λεμόνι είναι δώρο!» «Ευχαριστώ πολύ!» Η Κλερ αγαπάει την Ελλάδα.',
    fr: 'Ce matin, Claire va au marché. Elle veut des tomates, des olives, du pain et un citron pour le poisson. Les tomates sont rouges et très bonnes. « Je vous écoute ! Qu’est-ce que vous voulez ? » « Je veux un kilo de tomates et un demi-kilo d’olives. Ça fait combien, tout ensemble ? » « Cinq euros. Et le citron est un cadeau ! » « Merci beaucoup ! » Claire aime la Grèce.' },
  { id: 'txt-9', after: 'dlg-9', title: 'L’heure de la sieste',
    el: 'Είναι τρεις το μεσημέρι. Ο ήλιος είναι δυνατός και το νησί κοιμάται. Η Κλερ θέλει νερό, αλλά το μαγαζί είναι κλειστό. «Τι ώρα ανοίγει;» «Στις έξι», λέει ο Γιώργος. «Και τι κάνουμε μέχρι τις έξι;» «Τίποτα! Είναι ώρα για ύπνο.» Στις έξι και μισή το μαγαζί είναι πάλι ανοιχτό… αλλά τώρα κοιμάται η Κλερ!',
    fr: 'Il est trois heures de l’après-midi. Le soleil est fort et l’île dort. Claire veut de l’eau, mais le magasin est fermé. « À quelle heure est-ce qu’il ouvre ? » « À six heures », dit Yorgos. « Et qu’est-ce qu’on fait jusqu’à six heures ? » « Rien ! C’est l’heure de dormir. » À six heures et demie, le magasin est de nouveau ouvert… mais maintenant, c’est Claire qui dort !' },
  { id: 'txt-10', after: 'dlg-10', title: 'Le chemin de la plage',
    el: '«Συγγνώμη, πού είναι η παραλία;» «Πήγαινε ευθεία και μετά δεξιά. Δεν είναι μακριά: πέντε λεπτά με τα πόδια.» Η Κλερ πάει ευθεία. Αριστερά βλέπει μία μικρή εκκλησία και δεξιά ένα παλιό σπίτι. Μετά βλέπει τη θάλασσα! Στην παραλία υπάρχει μία ταβέρνα, και εκεί είναι ο Γιώργος. «Καλώς ήρθες! Η ταβέρνα είναι δική μου.»',
    fr: '« Pardon, où est la plage ? » « Va tout droit, puis à droite. Ce n’est pas loin : cinq minutes à pied. » Claire va tout droit. À gauche, elle voit une petite église et à droite une vieille maison. Puis elle voit la mer ! Sur la plage, il y a une taverne, et là se trouve Yorgos. « Bienvenue ! La taverne est à moi. »' },
  { id: 'txt-11', after: 'dlg-11', title: 'Bon voyage',
    el: 'Η Κλερ είναι στο λιμάνι. Θέλει ένα εισιτήριο για την Κρήτη, με επιστροφή. Το πλοίο φεύγει στις οκτώ το πρωί και φτάνει το βράδυ. Σήμερα έχει αέρα. «Φεύγει το πλοίο;» «Αν δεν έχει πολύ αέρα, ναι!» Η Κλερ παίρνει έναν καφέ και περιμένει. Στις οκτώ και μισή το πλοίο φεύγει. Αντίο, μικρό νησί! «Καλό ταξίδι, Κλερ!» φωνάζει ο Γιώργος.',
    fr: 'Claire est au port. Elle veut un billet pour la Crète, aller-retour. Le bateau part à huit heures du matin et arrive le soir. Aujourd’hui, il y a du vent. « Le bateau part ? » « S’il n’y a pas trop de vent, oui ! » Claire prend un café et attend. À huit heures et demie, le bateau part. Au revoir, petite île ! « Bon voyage, Claire ! » crie Yorgos.' }
];
