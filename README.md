# Grec — personal Modern Greek app (v1)

A static web app: HTML, CSS and JavaScript, with no server, account or build step. Progress is saved in the browser of the device you use (Réglages › Exporter / Importer to back it up or move it).

## Files

```
index.html            entry page
css/style.css         design
fonts/                GFS Didot (SIL Open Font License)
js/srs.js             review schedule, 80 % rule, "acquis" rule (pure functions)
js/compare.js         answer checking: accents, final sigma, variants, common mistakes
js/rounds.js          correction rounds: mistakes come back hidden until all correct; only the first try counts
js/words.js           « Mes mots »: unlocked words, accuracy, mastery, choice of training words (pure functions)
js/hints.js           hints for typed answers (pure functions)
js/keyboard.js        on-screen Greek keyboard
js/storage.js         saving on the device, export / import
js/speech.js          plays the saved audio files
js/app.js             screens
content/index.js      list of content files, course order, "Je sais…" items
content/alphabet/     6 alphabet lessons
content/dialogues/    dialogues
content/words.js      words learned in the dialogues, for « Mes mots »
content/texts.js      texts to read, one after alphabet 6 and one after each dialogue
content/final-test.js final reading test
content/audio.js      text → audio file (generated, do not edit)
audio/                recorded Greek, normal and slow (generated; licence in audio/README.txt)
sw.js                 keeps the app, lessons and audio on the device for offline use
tools/make-audio.py   generates the audio for the lessons
tools/audio-list.js   lists every Greek text that needs audio
tests/run.js          automated tests
tests/serve.js        local server for trying the app
```

## Two rules for all content

1. Never ask the user to write or say something they have not learned yet. (Reading unknown words aloud is fine: that is decoding, not recall.)
2. Never add anything to the reviews that has not been corrected.

## Adding a lesson

1. Copy an existing file in `content/` (for example `content/dialogues/01-kafeneio.js`) and change its text and `id`.
2. In `content/index.js`, add its path to `files` and its `id` to `course`.
3. For a dialogue, add its new words to `content/words.js`, and new forms of known words. The comment at the top explains the format. List the 5 words to learn in `keep`: every line needs at least one learned word (the tests check it).
4. Generate its audio. This only creates what is missing, and removes files no longer used:
   ```powershell
   tools\voice\venv\Scripts\python tools\make-audio.py
   ```
5. Run `node tests/run.js`. It fails if a dialogue word is missing from `content/words.js`, or if any word or line has no audio.

The voice varies a little each time. From dialogue 2 on, unclear recordings were redone several times and the clearest one was kept, so do not delete existing files in `audio/` without a reason.

The voice (JOY, a Piper model) runs on the computer, with no account or cost. It lives in `tools/voice/`, which is not in git. On a new computer with Python 3.12, set it up once; the first run then downloads the model (61 MB):

```powershell
python -m venv tools\voice\venv
```
```powershell
tools\voice\venv\Scripts\python -m pip install -r tools\requirements.txt
```

JOY is licensed CC BY-NC 4.0: keep the credit in Réglages, and don't use the audio commercially.

In a dialogue, `parts` holds the accepted answers: the first option of each part is the reference, the others are accepted variants. `traps` are common mistakes that get a specific explanation. `transforms` holds the sentences for « Je transforme une phrase »: a known line with one word changed, using only words and forms already learned. The comment at the top of the dialogue file explains the format.

## Dialogues

The whole dialogue is heard, understood and repeated, but only 5 words (`keep`) are learned by heart. Then each line is shown in Greek with one word missing, always a word learned in this lesson or before (`Words.gapWords`). The 5 words and the 6 lines enter the reviews. In the reviews, a line has two words missing once it reaches the 21-day interval, if it holds two learned words. The filled line is checked against the accepted answers (`Words.checkGaps`), and only the missing words count in « Mes mots ».

The other words of the dialogue are in « Mes mots », marked « à découvrir », and are never asked unless the learner adds them. Writing whole lines is an optional challenge on the lesson page (`#/defi/…`): it never changes the reviews. « Je transforme une phrase » asks only for the changed word, once the last written answer for that word was right without a hint.

## Saying and writing

Every word and line has two separate challenges, each with its own review schedule: « Dire » (key `id:dire`, judged by the learner) and « Écrire » (key `id`, checked by the app). The app decides which one comes; there is no choice. The two challenges of one item never come on the same day: the more overdue one goes first, « Dire » if tied, and the other waits one day. In a session, everything to say comes first, then everything to write. An error comes back in the quick test in the form that was missed.

Older saves had one schedule per item: both challenges start from that level (`SRS.split`, `Words.split`), and a copy of the old save stays on the device under `grec-progression-v1-avant-dire-ecrire`.

## Home page

Three blocks, most important first: « Leçons » (progress, and the next step from `upcoming` in `js/app.js`), « M'entraîner » (`practice`: Dire, Écrire, Textes, Prononcer and the final test, for the words the lessons unlocked), then « Mes mots », the dictionary. Nothing locked is shown: an exercise appears once it can be used, and later lessons are folded under « leçons à venir ».

There is no tab bar. The next step is, in this order: reviews before the first lesson of the day, lesson in progress, final test, quick test, next lesson. The next lesson can also be started or continued from « Leçons » (`nextRow`), after its quick test if needed. Every other page starts with « ‹ Accueil ».

## « Mes mots » and the training

Every first answer in the cold test, the quick test and the final dictation counts for each word it contains. If one word is missing from a typed line, only that word is counted wrong. A line said aloud and missed counts only for the words the learner tapped, because the app cannot know which other words were missing. Lesson exercises do not count.

« Dire » and « Écrire » on the home page train the words of the collection, independently of the lessons, in series of 10, least mastered first (`Words.pickSeries`). « Dire » uses flip cards, « Écrire » typed answers with hints. They ask only for forms seen in a lesson, and count for the words, never for the review schedule.

« Dire » and « Écrire » never bring a new word: only words learned in a finished lesson (`Words.learned`). A word that was only read can be added from its page in « Mes mots » (`found` in the save). θα, σε and the articles cannot be guessed alone: they only count inside sentences.

A word has two halves, « Dire » and « Écrire ». A half is mastered with 3 right answers in a row, on at least 2 different days, without a hint. The word is mastered when both halves are. Cold tests from before the collection show in both halves but do not count towards mastery, because the app does not know whether they were said or written.

## Quick test

At most once a day, before the first lesson of the day and after the cold test; never between lessons done in a row (`SRS.nextUp`). It asks only for errors made on earlier days, 10 at most (`SRS.quizItems`). No error, no test. `errors` in the save holds them: a wrong first answer enters it (lesson, cold test, quick test, training), a right one without a hint leaves it. Errors the day's reviews already ask for are left out.

At 80 % the next lesson opens at once, and correcting the rest is optional. Below, the errors are corrected until right, then the lesson opens: the test is not taken again. It never changes the review schedule.

## When the cold test comes

The cold test comes before the first lesson of the day (`SRS.reviewFirst`). It never interrupts a lesson, even if midnight passes or the lesson is resumed another day, and it is skipped between lessons done in a row: once a lesson was finished today, or less than 3 hours ago. Reviews left over stay on the home page as an optional button.

## Mispronounced words

When a line is said aloud (« Répéter », and « Dire » lines once the answer is shown), the learner taps the words they mispronounced (`sayLine` in `js/app.js`). They are saved in `hard`, stay underlined in every line, and are practised in « Prononcer » on the home page: the word, then its line. A word leaves the list after two different days judged « Ça va » (`Words.said`); « Pas encore » starts again. In the cold and quick tests, a tapped word counts wrong in « Dire », and a missed line counts only its tapped words. « Prononcer » itself changes neither the reviews nor the mastery.

## Looking back

Every answer of an exercise is kept in its state (`log` in `js/rounds.js`). « ‹ Réponse précédente », the steps listed at the top of a lesson and « Revoir mes réponses » show them read-only (`lookBack`): the current screen is set aside as it is and put back unchanged. Answers of finished steps stay until the lesson is finished (`lessonProgress.past`).

## Hints

In the cold test, the quick test and the lesson exercises, « Indice » helps in three steps. For a word: its sound (`sound`, or `hint`), its tricky letters (`tip`), then the word with gaps. For a line: first letters, first halves, then one word missing. Line hints and gaps are automatic. A word without `sound` or `tip` gets generated ones (`Hints.sound`, `Hints.tip`). When the item is to be said, the only hint is its first sound.

A right answer with a hint counts as right for the 80 % rule. In the cold test the item comes back the next day, and a success alone then restores its interval. It never counts towards « acquis », « Ce que je sais dire et écrire » or a mastered word.

## Texts

Each text opens after its lesson, is optional and blocks nothing. The user taps the words they recognise, then « Voir » shows the learned words they missed. Repeats count once, and names and unlearned words do not count. The result is only shown in « Textes »: it changes neither the reviews nor the word accuracy. The French translation in `content/texts.js` is for checking the content, and the app does not show it.

## Trying it on the computer

```powershell
node tests/serve.js
```

Then open http://localhost:8642.

To test the schedule, add `?jour=2027-01-15` before the `#` in the address (for example `http://localhost:8642/?jour=2027-01-15#/`): the app behaves as if it were that day.

## Tests

```powershell
node tests/run.js
```

These cover the review schedule (1, 3, 7, 21, 60 days; a miss comes back the next day), the 80 % rule, the quick test (once a day at most, only errors, never changes the schedule), the "green after two successes 7 days apart" rule, answer checking, variants and common mistakes, the strict dictation, and the course content: 24 letters, 5 kept words per lesson, final-test reading words that never appear in the lessons, dictation words that were all learned, sentences to transform (one word changed, only learned words), sentences with missing words (5 words per dialogue, never an unlearned word), « Mes mots » (every dialogue word is there, training never asks for an unseen form, accuracy word by word, mastery), and audio for every word and line.

## Putting it on your phone (GitHub Pages)

GitHub Pages serves the files as a static site at an address like `https://<your-name>.github.io/grec/`. Your progress is never uploaded: it stays in your phone's browser.

On the free plan, the repository must be **public**. That means the app's code and lesson content can be seen by anyone; your progress cannot, because it is never uploaded.

1. Create the repository and push the `grec` folder:
   ```powershell
   cd grec
   ```
   ```powershell
   git init
   ```
   ```powershell
   git add .
   ```
   ```powershell
   git commit -m "Grec v1"
   ```
   ```powershell
   gh repo create grec --public --source . --push
   ```
2. Turn on Pages: on github.com, open the repository › Settings › Pages › Source: *Deploy from a branch* › Branch: `main`, folder `/ (root)` › Save.
3. After a minute or two, open `https://<your-name>.github.io/grec/` on your phone and add it to your home screen.

To update the app later: `git add .`, `git commit -m "…"`, `git push`.

## On the device

- **Audio**: nothing to install. The recordings are the same on every device.
- **Offline**: open the app once with internet. Réglages shows when the lessons and audio are available offline.
- **Greek keyboard**: on screen, under every Greek field. A physical keyboard also works.
