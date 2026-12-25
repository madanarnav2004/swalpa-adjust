# Swalpa Adjust

Learn Kannada before the Ejipura flyover is complete.

Swalpa Adjust is a voice-first comedy about everyday Bengaluru Kannada. You tell it what’s happening, learn a line, then practise in a 3D street scene. Say one word wrong and the city acts out what you actually said.

## Play Auto Basics

[Play the game](https://swalpa-adjust-alpha.vercel.app/) or [use the lightweight version](https://swalpa-adjust-alpha.vercel.app/?lite).

The first playable chapter has three questions and ten outcomes. Tap the microphone and say the gold line. **Can’t talk right now** switches to tap answers, including **Say nothing**. **Use mic** brings back the microphone. Tap the speech bubble to hear the driver again. If your phone blocks autoplay, tap **Tap to hear** for the first line.

After a correct answer, **Say it wrong** lets you explore while keeping the mark. Use **Try again** after a miss. The third question leads to a report card with an optional **Final round** without hints. Progress lasts for the current playthrough.

The driver speaks Kannada in Yashas’s voice from [Sarvam Bulbul v4 Flash](https://docs.sarvam.ai/api-reference/text-to-speech/convert). The three saved takes work without a key or microphone. If a recording fails to load or decode, the game plays a short mumble made with Sound.

## Run locally

Install Git and Node.js 22.12 or newer with npm. The models and driver recordings are included. You can finish the chapter by tapping with no account or API key.

```sh
git clone https://github.com/madanarnav2004/swalpa-adjust.git
cd swalpa-adjust
npm ci
npm run dev
```

Open the localhost link Vite prints. Choose **Can’t talk right now**, then tap one of the answers. **Next** moves to the following question. Stop the server with Ctrl+C.

To test spoken answers, create a local file named `.env.local` beside `package.json`. Put `SARVAM_API_KEY=` followed by your own key on one line. Run `npm run dev:voice` instead of `npm run dev`. Only server code reads the key. Keep the file out of Git and never use a `VITE_` prefix for secrets. The mic needs localhost or HTTPS. For a phone, use a Vercel preview link.

Run `npm test` for the automated checks, including mic interruptions, timeouts and the API limit. Run `npm run build` and then `npm run preview` to try the built game, including offline reopening. Add `?perf` to see frame rate, peak draw calls and triangles. Use `?perf=low` to test the 30 fps settings on a faster device.

## Where Sarvam is used

| File | Sarvam product | What it does |
| --- | --- | --- |
| [api/speak.js](api/speak.js) | [Bulbul v4 Flash](https://docs.sarvam.ai/api-reference/text-to-speech/convert) | Speaks the driver’s Kannada lines as Yashas. Only a missing saved take needs synthesis. |
| [api/hear.js](api/hear.js) | [Saaras v4](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe) | Transcribes one complete clip in Kannada transliteration mode using the two expected lines as keyterms. |
| [api/reply.js](api/reply.js) | [Sarvam 105B Conversations](https://docs.sarvam.ai/api-reference/chat/chat-completions-v2) | Writes a short response to an unexpected line and picks one of the ten scenes. |

[web/voice.js](web/voice.js) handles playback, recording and requests to these three routes. [web/match.js](web/match.js) checks known answers in the browser. [sarvam-notes.md](sarvam-notes.md) records the surprises we encountered with the live APIs.

## Voice answers

The mic opens only when you tap it. It measures the background noise and waits up to five seconds for you to start speaking. Once you start, it stops after 0.8 seconds of quiet. The whole recording is capped at eight seconds. Tap the mic again to finish early. Silence plays its own scene. Switching to tap answers cancels recording.

The browser sends one complete recording to `POST /api/hear?chapter=auto&question=1`. The server forwards the original WebM, MP4 or Ogg audio to [Sarvam Saaras v4](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe) with the two Kannada replies as keyterms. The app stores no clips and returns only the romanised transcript with caching disabled. The browser checks the distinguishing words before comparing spellings. If recording or transcription fails, the tap answers open without changing your score.

Ignoring the permission request for eight seconds, sending an empty clip or waiting six seconds for transcription opens the tap answers. Locking the screen stops recording and discards the unfinished answer. Unlock and tap an answer or choose **Use mic** to start again. A real pause in a working recording still plays the silent scene.

## Unexpected answers

Only a reply the local matcher cannot place goes to `POST /api/reply`. The browser sends the chapter ID, question number and transcript. The server combines the book lines, the live instructions in `content/writer.md` and the ten Auto Basics scenes, then requests a strict JSON reply from [Sarvam 105B Conversations](https://docs.sarvam.ai/api/token-factory/chat-completions).

If Sarvam recognizes an attempt at a known line, the original book outcome and score apply. Otherwise the game plays the selected scene with a new headline, punchline and mark. The server checks that the caption fits a small phone and accepts punchlines up to 16 words. It asks for one rewrite of a bad draft if there’s time. Both attempts share the same six-second window. A failed request, a second bad draft or a timeout plays that question’s English-panic scene. Tap answers and clear matches never call the writing model.

## Driver audio

`GET /api/speak?chapter=auto&question=1` accepts the chapter ID followed by a question number from 1 to 3. The server takes the speaker and the Kannada line from `content/book.json`. It rejects extra parameters, including text or voice overrides.

The filename in `content/voices/` identifies the exact Bulbul request. The server can serve these recordings across deployments without another synthesis charge. If a line or speaker changes and the corresponding file is missing, the server requests a new take from Sarvam. Vercel caches successful audio for up to a year. Save new takes before release to keep a later cache miss from generating them again.

## On older phones

The street uses the lighter crowd models for both four-auto scenes. Lower-powered phones use those models throughout, with simpler lighting, fewer effects and a smaller drawing buffer. If the new models fail to load, the game tries the original 3D street first.

The three short recordings load and decode once. Answering, muting or switching apps stops the current line.

Use `?lite` for still poses with mouth movement driven by the sound, the same timing, taps and report card. This mode skips the Three.js download. It starts automatically when the browser signals Data Saver, reports 1 GB of memory or less, or cannot start WebGL 2. Losing the graphics context mid-game also switches to stills and keeps your answers.

## Offline play and API limits

If the connection drops, tap answers still work. After the first online visit finishes saving the Lite game, a browser with service workers and available storage can reopen it offline. Reloading starts a fresh playthrough. Data Saver skips downloading extra scene pictures, so offline results may show just the caption over the street. The offline cache excludes all API requests, transcripts and microphone recordings.

Only `/api/hear` and `/api/reply` count toward a shared **60 requests per minute per IP**. Phones on the same office or mobile network can share one IP. Loading or replaying the driver’s saved recordings through `/api/speak` uses none of that allowance.

When either route returns HTTP 429, the game says “Mic's busy. Tap an answer.” and opens the tap answers. The driver’s recordings, tap answers and report card keep working. **Use mic** returns after a minute.

Vercel Firewall counts the two paths together within each region. [api/_lib/limit.js](api/_lib/limit.js) also checks requests on the local server and within each warm function. That counter resets on a cold start, so use the firewall rule on hosted deployments.

## Deploy on Vercel

The existing project builds production from `main` and previews from other branches. For a new deployment, import the repository as a Vite project, keep the repository root and use the default `dist` output.

1. In **Settings → Environment Variables**, add `SARVAM_API_KEY` for Preview and Production.
2. In **Firewall → New Rule**, create one rule with two condition groups joined by **OR**. Set **Request Path** to **equals** `/api/hear` in the first group and **equals** `/api/reply` in the second. Set [Rate Limit](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting) to 60 requests per 60 seconds in a fixed window by IP. Choose the rate-limit action (429) and publish the rule. Leave `/api/speak` outside the rule.
3. Deploy or redeploy, then open the HTTPS preview on your phone. The local server needs no Vercel account.

## Rebuild the street and Lite pictures

The GLBs and pictures ship with the app. After changing the [Blender models](art/README.md), regenerate the mobile copies from the repository root after `npm ci`.

```sh
node scripts/pack-cast.js
blender --background --factory-startup --python-exit-code 1 --python scripts/skyline.py
```

The first command packs `art/models/` into `web/models/cast/`. The second bakes the sky and distant buildings. The flyover, shops, autos and people stay in 3D. Commit the mobile copies with any changes, since Vercel excludes `art/`.

Keep the original models for fallback, the fare meter, the passenger and the phone. To regenerate those files with Blender 5.2, run this command from the repository root.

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

## When we made it

We made the design, script and jokes in the week before 25 December 2026. All the code for this implementation was written fresh from 25 December 2026 onwards. The earlier interactive design was used as a reference for timing and staging. Its code and models stay outside this repository, along with `reference/` and local `.env` files.
