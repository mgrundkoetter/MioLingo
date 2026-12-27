# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

MioLingo is a personal PWA for practising Italian on an iPhone, focused on listening and speaking. The same code builds a second app, MyLingo, for English, which is a trial with two units. UI text, commit messages and issues are in German. There is no backend; GitHub Pages serves the builds under `/MioLingo/` and `/MioLingo/en/`.

## Commands

- `SPRACHE=en` in front of a command selects the English app, the default is `it`. `npm run build` and `npm test` cover both.
- `npm run dev`, `npm run build`, `npm run lint`, `npm run typecheck`
- `npm test` runs the unit and content tests. Single test: `npx vitest run src/core/core.test.ts -t "streak"`
- `npm run test:e2e` builds and runs Playwright (WebKit, iPhone profile) on port 4173. Single test: `npx playwright test -g "Backup"`. A server already running on 4173 is reused, so stop it after code changes.
- `npm run audio` creates missing or changed clips, transcribes each take, repeats bad ones and removes orphans (Apple Silicon only, needs `uv` and `ffmpeg`, about 2 seconds per clip)
- `npm run audio:check -- al-bar` transcribes existing clips again and lists mismatches. Record a bad take again with `npm run audio -- al-bar.s01`. Some mismatches on single words are recogniser errors.

Pushing to `main` deploys once the `check` and `e2e` jobs pass.

## Architecture

- `sprachen/<code>/` is a language pack and the only place that knows its language: `units/*.yaml` (ordered by filename), `exams.yaml` (one exam per stage, optional), `figures.yaml`, `pictures/`, `public/` (icons and clips), `audio.json`, `voices/`, `app.json` (name, address, storage prefix), `language.ts` (texts, answer rules), `theme.css`, `motifs.tsx` (ornament tiles), `looks.tsx` (faces) and `cast.mjs` (who speaks what). The alias `#sprache` points to the selected pack. YAML names the language by its code (`it:`, `en:`), `tools/pack.mjs` turns that key into `text`, and the code only knows `text`. A Vite plugin in `vite.config.ts` turns YAML into modules, another provides a checksum per clip (`virtual:audio-versions`), `src/content/schema.ts` validates it.
- `src/core/` is pure logic without DOM or clock access. Day and random generator are passed in.
- `src/platform/` wraps browser APIs (audio, localStorage, share).
- `src/ui/` is React. Units and settings are hash routes; a running session is state in `App.tsx`.

A session flows through three modules. `session.ts` turns content and progress into a list of `Step`s, `run.ts` tracks the queue and requeues wrong answers, and `srs.ts` moves an item's review date. Only the first attempt per item and session counts. Dialogs, roleplays, stories, listening pieces, reading texts and free speaking tasks are ungraded scenes, stored under `lessons` as `unit/dialog`, `unit/roleplay`, `unit/story`, `unit/listening`, `unit/reading` and `unit/tell`. A reading text introduces ten more words, which become cards. In the daily session it takes the place of the next lesson (`nextUp`), and only the unit just finished offers it. The exam of a stage (`exam.ts`) opens after its last lesson and never requeues. Its sentences are graded like reviews, its questions and checklist points only count for the result (`examResultId`), and skipped tasks count as wrong. Passing is stored under `exams`. Roleplays are the dialog again, with your own part spoken, three days later. The skip test runs without requeueing and only changes review dates when passed (`skipUnit`), and only for tested items. Words from level 3 on are recalled one by one (typed or spoken) instead of matched. Every lesson has a `discover` question that is shown before its rule. From stage 3 on, listening pieces are retold in Italian. The listening mode (`ListenView`, `#/hoeren`) joins the clips of a scene into one file (`mp3.ts`), so playback does not depend on scripts while the screen is locked. The pairs sprint (`sprint.ts`, `SprintView`) is a separate game that only stores `sprintBest`. Adding an exercise means a new `Step` variant, a case in `sentenceSteps`, and a component in `src/ui/steps/`.

## Constraints

- Both apps share one origin, so everything stored in the browser carries the prefix from `app.json`. The Italian service worker must leave `/MioLingo/en/` alone.
- English short and long forms count as the same answer (`unify`), a missing apostrophe is only a hint.
- Each lesson teaches exactly one grammar rule in plain German, short enough to read in about 20 seconds, and rules build on each other. Sentences may only link to rules already taught; the content test enforces this. Every gap needs a `why`.
- In gaps, dialogs, story and listening questions the first option is the right one. Dialog and story clips are named by position (`unit.dialog-3`). Units from stage 3 on need a `tell` task. `literal` translates dialog, story, listening and reading word for word for transcripts and the listening mode: one entry per line, with exactly as many words as the Italian. A hyphen joins two German words that stand for one Italian word.
- Reading texts and exams use no grammar beyond their unit or stage. Words of a reading text must not appear in any lesson.
- Sentences with *sono andato* and the like also accept the feminine form in `alt`, and dialog answers do not assume the learner's gender.
- Item ids (`unit.item`) are keys in the user's saved progress and names of audio files. Never rename or reuse them; editing the text is fine.
- The saved format is `version: 1` in `src/core/progress.ts`. Changing it needs a migration, because backups and devices hold old data.
- The voices are synthetic, `sprachen/<code>/voices/` holds their reference clips. Marco and Giulia are recurring characters, Giulia also narrates. Sofia speaks younger women who are not Giulia. Leo, Marco's nephew, has the child's voice. `cast.mjs` picks the voice of words and sentences from the item id. In English, Ruby, Ben, Mr Khan and grandma Rose speak, Rose narrates. After replacing a reference clip, remove that voice's entries from the pack's `audio.json` and run `npm run audio`.
- The answer area in `WordTiles` reserves space for all words, so the pool below never moves.
- Clips are not precached. `keepAudio` stores started units and the next two in Cache Storage.
- New versions load by themselves, but only on the home view (`useUpdates`), so a running session is never interrupted.
- `audio.json` records text and voice of each clip. The content test fails when it is out of date.
- iOS only plays audio from an element unlocked by a tap, so everything goes through the single player in `src/platform/audio.ts`. Recordings (`recorder.ts`) release the microphone after each take, because playback is quiet while it is open. iOS forgets the permission of installed web apps on every launch (WebKit bug 327237) and some time after the microphone was last on, so an optional setting keeps it on until the session ends.
- Pronunciation rating is optional and switched on in the settings. Whisper base (`pronunciation.worker.ts`) runs on the device and is loaded from Hugging Face. It does not transcribe: the target sentence is given to the decoder, and each word is scored by how far its tokens fall behind the most likely ones. Free transcription got only 27 of 40 clean sentences right. Safari's speech recognition never returns a result in installed apps. The rating is only a hint and never changes review dates. The worker is terminated after a session to free memory.
- `src/ui/Figure.tsx` draws the characters from the pack's `looks.tsx`, `figures.yaml` lets them introduce themselves on the home view. A face appears only where the character really speaks: dialog partners, Giulia as narrator, and listening pieces with `figure`. Strangers get no face. The mouth moves while `useClip` reports the character's clip.
- Spacing and shared colours come from `src/styles/tokens.css`, brand colours and the font of the learned language from the pack's `theme.css`. Italian looks like maiolica, English like Victorian floor tiles with one country per stage (Great Britain, Ireland, USA, Australia). The language itself stays British English. Each unit has a picture of 6 x 4 tiles (`pictures/<unit>.svg`, 600 x 400, literal colours from the palette). `src/core/picture.ts` maps one tile to each scene and the rest to the lessons, so a picture is only finished with the last exercise and progress needs no extra storage. Ornament tiles are drawn by `src/ui/Tile.tsx`. Text in the learned language uses `.foreign` or `.display`, German uses Manrope.
