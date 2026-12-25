# Swalpa Adjust

Learn Kannada before the Ejipura flyover is complete.

Swalpa Adjust is a voice-first comedy about everyday Bengaluru Kannada. You tell it what’s happening, learn a line, then practise in a 3D street scene. Say one word wrong and the city acts out what you actually said.

## Play Auto Basics

[Play the game](https://swalpa-adjust-alpha.vercel.app/) or [use the lightweight version](https://swalpa-adjust-alpha.vercel.app/?lite).

The first playable chapter has three questions and ten outcomes. Tap the microphone and say the gold line. **Can’t talk right now** switches to tap answers, including **Say nothing**. **Use mic** brings back the microphone. Tap the speech bubble to hear the driver again. If your phone blocks autoplay, tap **Tap to hear** for the first line.

After a correct answer, **Say it wrong** lets you explore while keeping the mark. Use **Try again** after a miss. The third question leads to a report card with an optional **Final round** without hints. Progress lasts for the current playthrough.

The driver speaks Kannada in Yashas’s voice from [Sarvam Bulbul v4 Flash](https://docs.sarvam.ai/api-reference/text-to-speech/convert). The three saved takes work without a key or microphone. If a recording fails to load or decode, the game plays a short mumble made with Sound.

## Voice answers

The mic opens only when you tap it. It measures the background noise and waits up to five seconds for you to start speaking. Once you start, it stops after 0.8 seconds of quiet. The whole recording is capped at eight seconds. Tap the mic again to finish early. Silence plays its own scene. Switching to tap answers cancels recording.

The browser sends one complete recording to `POST /api/hear?chapter=auto&question=1`. The server forwards the original WebM, MP4 or Ogg audio to [Sarvam Saaras v4](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe) with the two Kannada replies as keyterms. The app stores no clips and returns only the romanised transcript with caching disabled. The browser checks the distinguishing words before comparing spellings. If recording or transcription fails, the tap answers open without changing your score.

Use HTTPS or localhost for microphone access. For local transcription, supply `SARVAM_API_KEY` in the server process environment before starting Vite. Tap answers and saved driver takes also work without a key.

## Unexpected answers

Only a reply the local matcher cannot place goes to `POST /api/reply`. The browser sends the chapter ID, question number and transcript. The server combines the book lines, the live instructions in `content/writer.md` and the ten Auto Basics scenes, then requests a strict JSON reply from [Sarvam 105B Conversations](https://docs.sarvam.ai/api/token-factory/chat-completions).

If Sarvam recognizes an attempt at a known line, the original book outcome and score apply. Otherwise the game plays the selected scene with a new headline, punchline and mark. The server checks that the caption fits a small phone and accepts punchlines up to 16 words. It asks for one rewrite of a bad draft if there’s time. Both attempts share the same six-second window. A failed request, a second bad draft or a timeout plays that question’s English-panic scene. Tap answers and clear matches never call the writing model.

## Driver audio

`GET /api/speak?chapter=auto&question=1` accepts the chapter ID followed by a question number from 1 to 3. The server takes the speaker and the Kannada line from `content/book.json`. It rejects extra parameters, including text or voice overrides.

The filename in `content/voices/` identifies the exact Bulbul request. The server can serve these recordings across deployments without another synthesis charge. If a line or speaker changes and the corresponding file is missing, the server requests a new take from Sarvam. Vercel caches successful audio for up to a year. Save new takes before release to keep a later cache miss from generating them again.

## On older phones

The animated street caps rendering resolution and uses simpler lighting and fewer effects on lower-powered devices. The three short recordings load and decode once. Answering, muting or switching apps stops the current line.

Use `?lite` for still poses with mouth movement driven by the sound, the same timing, taps and report card. This mode loads each picture on demand and skips the Three.js download. It starts automatically when the browser signals Data Saver, reports 1 GB of memory or less, or cannot start WebGL 2. Losing the graphics context mid-game also switches to stills and keeps your answers.

## Run locally

Use Node.js 22.12+ and npm.

```sh
npm ci
npm run dev
```

Open the local URL Vite prints. Run `npm run build` to build the site into `dist/` and `npm run preview` to try that build.

Run `npm test` for the chapter, timing, voice fallback and packed rig checks. Append `?perf` to the game URL to see frame rate and peak draw calls and triangles during play. Use `?perf=low` to test the 30 fps settings on a faster device.

## Rebuild the temporary models

The GLBs ship with the app. To regenerate them after `npm ci`, use Blender 5.2 in background mode from the repository root.

```sh
blender --background --factory-startup --python-exit-code 1 --python scripts/preview/build.py
```

On macOS the Blender executable is usually `/Applications/Blender.app/Contents/MacOS/Blender`. Each export goes to `web/models/preview/`. The shared rig in `web/models/actor.js` uses named parts for the eyes, head, chest, arms and legs. Keep these names and local origins when replacing a character. Run `python3 scripts/envelopes.py` with FFmpeg installed to refresh the mouth tracks for older browsers after changing a recording. Web Audio browsers measure loudness directly from the decoded speech.

After changing a model or shot, run `npm run dev` and open `/scripts/stills.html` on that server in Chrome. Download the rendered archive and extract its WebP files into `web/stills/`. The renderer for these pictures lives outside the public build.

## Project map

- `web/` holds the browser app and its models.
- `api/` holds server functions, one file per route.
- `content/book.json` holds the script for 20 chapters and a bonus. The scene descriptions are in `content/gags.json` and the writing guide is in `content/writer.md`.
- `scripts/` holds tools for rebuilding assets and preparing content.
- `art/` holds art direction and source artwork.
- [SPEC.md](SPEC.md) describes the game. [AGENTS.md](AGENTS.md) covers the workflow.

Vercel builds production from `main` and previews from other branches. For voice features, set `SARVAM_API_KEY` as a secret in the Vercel project’s environment variables for Preview and Production. Only code in `api/` and `scripts/` may read it. Never give it a browser prefix.

## When we made it

We made the design, script and jokes in the week before 25 December 2026. All the code for this implementation was written fresh from 25 December 2026 onwards. The earlier interactive design was used as a reference for timing and staging. Its code and models stay outside this repository, along with `reference/` and local `.env` files.
