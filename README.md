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
js/keyboard.js        on-screen Greek keyboard
js/storage.js         saving on the device, export / import
js/speech.js          Greek voice of the device
js/app.js             screens
content/index.js      list of content files, course order, "Je sais…" items
content/alphabet/     6 alphabet lessons
content/dialogues/    dialogues
content/final-test.js final reading test
tests/run.js          automated tests
tests/serve.js        local server for trying the app
```

## Adding a lesson

1. Copy an existing file in `content/` (for example `content/dialogues/01-kafeneio.js`) and change its text and `id`.
2. In `content/index.js`, add its path to `files` and its `id` to `course`.

In a dialogue, `parts` holds the accepted answers: the first option of each part is the reference, the others are accepted variants. `traps` are common mistakes that get a specific explanation. The comment at the top of the dialogue file explains the format.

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

These cover the review schedule (1, 3, 7, 21, 60 days; a miss comes back the next day), the 80 % rule, the "green after two successes 7 days apart" rule, answer checking, variants and common mistakes, the strict dictation, and the course content: 24 letters, 5 kept words per lesson, and final-test words that never appear in the lessons.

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

## Device checklist

- **A Greek voice**: the app tells you if there is none and explains how to install one.
- **A Greek keyboard**: setup steps are in Réglages.
