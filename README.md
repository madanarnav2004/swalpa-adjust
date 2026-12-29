# Swalpa Adjust

Learn Kannada before the Ejipura flyover is complete.

Swalpa Adjust teaches the Kannada you need in your first week in Bengaluru. Not a list of words. You finish knowing how to bargain with an auto driver, order one coffee at a darshini and get through a talk with your landlord.

You say each line out loud in a 3D scene. Say one word wrong and the city acts out what you actually said. Ask for *hattu* coffee instead of *ond* and ten of them arrive.

**[Play it](https://swalpa-adjust-alpha.vercel.app/)** in a phone browser, with sound on. No sign-up. If you can’t talk right now, you can tap the answers.

**[Watch the demo](https://youtube.com/shorts/QE9v50-XCHM)** (1 min 49 s). First why it exists, then the game being played.

## At a glance

**Ask in ten Indian languages:** Bengali, Gujarati, Hindi, Kannada, Malayalam, Marathi, Odia, Punjabi, Tamil and Telugu. Say or type your situation in any of them and you get the Kannada to say back. [See what we checked](#languages-checked).

**Seven Sarvam products, each doing a job in the app:**

| Product | Job | Code |
| --- | --- | --- |
| Saaras | Hears your Kannada in a scene, and your situation in ten languages | [api/hear.js](api/hear.js), [api/find.js](api/find.js) |
| Bulbul | Speaks for the characters, and says your line when you tap Hear it | [api/speak.js](api/speak.js), [api/line.js](api/line.js) |
| Sarvam 105B | Decides what happens when you say something unexpected, and sums up a board | [api/reply.js](api/reply.js), [api/board.js](api/board.js) |
| Mayura / Sarvam Translate | Turns your language into a search, and a board into English | [api/translate.js](api/translate.js), [api/board.js](api/board.js) |
| Sarvam Prism | Picks the best line when a few in the book are close | [api/choose.js](api/choose.js) |
| Token Factory | EmbeddingGemma 2 finds lines by meaning when the words don't match | [api/embed.js](api/embed.js) |
| Document AI | Reads a Kannada board from a photo | [api/board.js](api/board.js) |

## Find a line

[Play the game](https://swalpa-adjust-alpha.vercel.app/) or [use the lightweight version](https://swalpa-adjust-alpha.vercel.app/?lite).

Tap the yellow mic on the flyover and describe your situation. You can also type a few words, then press Enter or tap the arrow. Try “The auto driver wants 300”. Hold up the large Kannada text or tap **Hear it**. If you meant something else, try **Or maybe**.

The book has 60 lines in 20 chapters. **Practise it** opens the matching question for any of the 60 lines. Completing one practice takes you back to your line.

When no line fits, you’ll see **ಸ್ವಲ್ಪ ಹೆಲ್ಪ್ ಮಾಡಿ** (Swalpa help maadi, “Please help a little”). Tap **Hear it** to play the line or choose one of the two closest suggestions under **Or maybe**.

### Read a board

Tap the camera beside the mic, then **Take a photo** or **Choose a photo**. Fill the frame with a Kannada sign. The result shows the Kannada, a Roman reading and the English. When the translation matches one of the 60 situations, **What to say** gives the book reply and its audio.

The browser redraws the image as a JPEG with a maximum long edge of 2048 pixels, dropping the original filename and location metadata. The app processes it in memory and never saves it. **[Sarvam Document AI](https://docs.sarvam.ai/doc-ai/resources/data-retention) retains uploads and results for 45 days by default.** Zero retention requires a separate provider agreement. Keep private details out of the frame.

The answer comes first: the main line as a sign, what it says in a few English words and what it means for you. **Everything on the board** opens the full text line by line.

### Languages checked

In a Chromium browser we submitted one example per language in its own script, then played the same example into the browser recorder using synthetic speech. Both paths used the live Sarvam services. These are the languages where **both** tests reached the intended Kannada line. The checks cover these examples only. Real accents, phone microphones and street noise still need field testing.

| Language | Situation | Book match |
| --- | --- | --- |
| Bengali | Ten months of rent in advance | Landlord 2 |
| Gujarati | Price of a kilo of tomatoes | Vegetable 1 |
| Hindi | Driver asks for ₹300 | Auto 2 |
| Kannada | One coffee | Darshini 1 |
| Malayalam | Taxi driver asks me to cancel | Cab 3 |
| Marathi | Leaking tap | Plumber 1 |
| Odia | Cricket score | Cricket 2 |
| Punjabi | Traffic police ask for my licence | Traffic Cop 1 |
| Tamil | No space on the bus | Bus 1 |
| Telugu | No hot water | PG 2 |

## Play a chapter

Scroll down to the book and choose a chapter. Each has three questions, tap and voice answers, a silent outcome and a report card. Direct links also work, for example `/?play=darshini`, `/?play=pg` and `/?play=wedding`.

All 200 outcomes across 20 chapters play in 3D and Lite. Auto Basics has ten hand-made scenes. The other 19 chapters share five settings, the cast, 26 props and 38 reaction modules. All 190 shared outcomes play their scripted action, including the 11 that call for a stare.

[Landlord Basics](https://swalpa-adjust-alpha.vercel.app/?play=landlord) brings the Deposit landlord back to the gate. Try “Family beda” or say nothing. In [Traffic Basics](https://swalpa-adjust-alpha.vercel.app/?play=traffic), ask the driver to squeeze through the jam with “Swalpa adjust maadi”. Both chapters have all ten outcomes in 3D and Lite.

### Auto Basics

Tap **Say your first line** above the search box or [open Auto Basics directly](https://swalpa-adjust-alpha.vercel.app/?play=auto). It has three questions and ten outcomes. Tap the microphone and say the gold line. **Can’t talk right now** switches to tap answers, including **Say nothing**. **Use mic** brings back the microphone. Tap the speech bubble to hear the driver again. If your phone blocks autoplay, tap **Tap to hear** for the first line.

If Instagram has no microphone access or you decline permission, the game opens the tap answers. Use **Copy link** to take the chapter to Safari or Chrome.

After a correct answer, **Say it wrong** lets you explore while keeping the mark. Use **Try again** after a miss. The third question leads to a report card with an optional **Final round** without hints. **Send this to that friend** shares your score and the direct link through the phone’s share menu. If sharing is unavailable, the game copies the same message or selects it for manual copying. Your answers stay off the card you send.

**Skip to the party** at the top right plays the ending straight away. It also plays when you lay the last plank: the auto takes off, flies over the city and lands on Brigade Road, where everyone you argued with is dancing. Then a bouncer turns up with one [bonus lesson](https://swalpa-adjust-alpha.vercel.app/?play=stag), how to get free stag entry. [The film](web/finale/film.js) and [its music](web/finale/score.js) are made in code from the game's own models.

Completing a chapter adds one plank. **See the flyover** returns to the landing. This browser saves completed chapter IDs when local storage is available. Replays keep the same plank.

The auto driver speaks Kannada in Yashas’s voice from [Sarvam Bulbul v4 Flash](https://docs.sarvam.ai/api-reference/text-to-speech/convert). All 60 question recordings, including the 57 for the shared cast, work without a key or microphone. If a recording fails to load or decode, the game plays a short mumble made with Sound.

## Run locally

Install Git and Node.js 22.12 or newer with npm. The models and all 60 character recordings are included. You can finish all 20 chapters by tapping with no account or API key.

```sh
git clone https://github.com/madanarnav2004/swalpa-adjust.git
cd swalpa-adjust
npm ci
npm run dev
```

Open the localhost link Vite prints. Try a typed English lookup or tap **Say your first line**. Choose **Can’t talk right now**, then tap one of the answers. **Next** moves to the following question. Stop the server with Ctrl+C.

To try board reading, voice, translations, **Hear it** and semantic search, create a local file named `.env.local` beside `package.json`. Put `SARVAM_API_KEY=` followed by your own key on one line. Run `npm run dev:voice` instead of `npm run dev`. Only server code reads the key. Keep the file out of Git and never use a `VITE_` prefix for secrets. The mic needs localhost or HTTPS. For a phone, use a Vercel preview link.

Run `npm test` for the automated checks, including mic interruptions, timeouts and the API limit. Run `npm run build` and then `npm run preview` to try the built game, including offline reopening. Add `?perf` to see frame rate, peak draw calls and triangles. Use `?perf=low` to test the 30 fps settings on a faster device.

## Where Sarvam is used

| File | Sarvam product | What it does |
| --- | --- | --- |
| [api/board.js](api/board.js) | [Document AI Parse](https://docs.sarvam.ai/api-reference/doc-ai/job/parse) and [Sarvam Translate](https://docs.sarvam.ai/api-reference/text/translate-text) | Reads printed Kannada, polls the job, then translates the extracted text into English within a 20-second budget. [Sarvam 105B Conversations](https://docs.sarvam.ai/api/token-factory/chat-completions) picks the line that matters and sums the board up in at most eight words. The server drops a summary that contains a number missing from the board. If it is late or unusable, the translation is shown instead. [Roman letters](api/_lib/roman.js) come from the Kannada spelling. |
| [api/find.js](api/find.js) | [Saaras v4](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe) | Translates one complete situation recording into English with automatic language detection. |
| [api/translate.js](api/translate.js) | [Language Identification](https://docs.sarvam.ai/api-reference/text/identify-language) and [Sarvam Translate](https://docs.sarvam.ai/api-reference/text/translate-text) | Identifies ambiguous input and translates non-English descriptions into English. |
| [api/embed.js](api/embed.js) and [scripts/pack-search.js](scripts/pack-search.js) | [EmbeddingGemma 2](https://docs.sarvam.ai/api/token-factory/embeddings-api) | Embeds a weak keyword query and prepares the 60 book vectors in advance. |
| [api/choose.js](api/choose.js) | [Sarvam Prism](https://docs.sarvam.ai/api-reference/decisions/systemone) | Chooses between closely ranked situations from the book. |
| [api/line.js](api/line.js) | [Bulbul v4 Flash](https://docs.sarvam.ai/api-reference/text-to-speech/convert) | Speaks the learner’s Kannada reply. Accepts the 60 book lines and one fixed help line. |
| [api/speak.js](api/speak.js) | [Bulbul v4 Flash](https://docs.sarvam.ai/api-reference/text-to-speech/convert) | Speaks the Kannada questions with the voice assigned to each character. Only a missing saved take needs synthesis. |
| [api/hear.js](api/hear.js) | [Saaras v4](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe) | Transcribes one complete clip in Kannada transliteration mode twice at once: with the two expected lines as keyterms, and with no hint. |
| [api/reply.js](api/reply.js) | [Sarvam 105B Conversations](https://docs.sarvam.ai/api-reference/chat/chat-completions-v2) | Writes a short response to an unexpected line and picks a built scene from the book. |

[web/voice.js](web/voice.js) handles recording and playback. [web/match.js](web/match.js) checks known practice answers in the browser. [sarvam-notes.md](sarvam-notes.md) records surprises from live API calls.

[web/search.js](web/search.js) ranks all 60 questions locally. Typing shows local suggestions. A keyword score below 5.5 triggers a vector comparison. This second score is cosine similarity plus 0.025 times the keyword score. It must reach 0.80 to show a book answer. Only close candidates that clear the applicable minimum go to Prism. If the choice fails or takes longer than 1.45 seconds in the browser, the local winner stays first.

[Search tests](scripts/search.test.js) check the ten translated examples above and ten situations beyond the book using [saved query vectors](scripts/fixtures/lookup-vectors.json). After changing chapter titles, search terms or English lines, run `node --env-file=.env.local scripts/pack-search.js` and commit the rebuilt `content/search.json`. This command calls Sarvam. Normal builds reuse the saved index.

## Voice answers

The mic opens only when you tap it. You can talk straight away. It measures the background noise and waits up to five seconds for you to start speaking. Once you start, it stops after 1.4 seconds of quiet, so you can pause between words. You get up to eight seconds from your first word. Tap the mic again to finish early. Silence plays its own scene. Switching to tap answers cancels recording.

The browser sends one complete recording to `POST /api/hear?chapter=auto&question=1`. The server forwards the original WebM, MP4 or Ogg audio to [Sarvam Saaras v4](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe) twice in parallel. One request has the two Kannada replies as keyterms, which helps tell them apart but can bend any other sentence towards them. The other has no hint. [The server](web/match.js) believes a scripted answer only when both hearings support it. Otherwise it uses the unprompted one, so “mooru coffee” is never heard as ten. The app stores no clips and returns only the romanised transcript with caching disabled. The browser checks the distinguishing words before comparing spellings. If recording, transcription or the live reply fails, the game asks you to say it again, then opens the tap answers. Your score stays the same.

Ignoring the permission request for eight seconds, or refusing it, opens the tap answers. An empty clip or nine seconds without a transcription asks you to say it again, and a second miss opens the taps. Locking the screen stops recording and discards the unfinished answer. Unlock and tap an answer or choose **Use mic** to start again. A real pause in a working recording still plays the silent scene.

### How well it hears

The game chose the expected response for **140 of 140 clips** across all 20 chapters. We used **synthetic speech** from Sarvam Bulbul v4 Flash (Chaitra). We played the clips through Chromium’s virtual microphone. The game recorded each one, sent it to live Saaras v4 and matched the transcript against the book.

| What we said | What the game should do | Passed |
| --- | --- | ---: |
| One correct line per question | Give credit | 60/60 |
| One scripted mistake per question | Recognise that specific mistake | 60/60 |
| One unscripted mistake per chapter | Leave it open for improvisation | 20/20 |

Both earlier misses passed on fresh recordings. In Rent, “Elli ide?” earned credit. In Delivery, “Edagade tirugi” (turn left) stayed unscripted instead of scoring as a right turn. [The matcher test](scripts/hear.test.js) also checks the joined spelling “Ellide?”.

These results measure which answer the game chose. They don’t measure word-for-word transcription, the improvised joke or how well a phone hears different speakers in traffic.

## Unexpected answers

Only a reply the local matcher cannot place goes to `POST /api/reply`. The browser sends the chapter ID, question number and transcript. The server combines the book lines, the live instructions in `content/writer.md` and the allowed Auto and shared reactions, then requests a strict JSON reply from [Sarvam 105B Conversations](https://docs.sarvam.ai/api/token-factory/chat-completions).

If Sarvam recognizes an attempt at a known line, the original book outcome and score apply. Otherwise the game plays the selected scene with a new headline, punchline and mark. The server checks that the caption fits a small phone and accepts punchlines up to 16 words. It asks for one rewrite of a bad draft if there’s time. Both attempts share the same six-second window. A failed request, a second bad draft or a timeout plays that question’s English-panic scene. Tap answers and clear matches never call the writing model.

## Character audio

`GET /api/speak?chapter=auto&question=1` accepts the chapter ID followed by a question number from 1 to 3. The server takes the speaker and the Kannada line from `content/book.json`. It rejects extra parameters, including text or voice overrides.

The filename in `content/voices/` identifies the exact Bulbul request. The server can serve these recordings across deployments without another synthesis charge. If a line or speaker changes and the corresponding file is missing, the server requests a new take from Sarvam. Vercel caches successful audio for up to a year. Save new takes before release to keep a later cache miss from generating them again.

## Reaction sounds

All effects are original and generated in the browser. [The synthesizer](web/audio/foley.js) makes the horn, motor, steel cups, coins, crowd, confetti, cricket and other sounds from short tones and filtered noise. There are no external samples or audio downloads for effects. [The cue list](web/audio/reactions.js) uses the same event progress as the 3D and Lite scenes. Each scripted stare gets one cricket chirp.

The speaker button controls both dialogue and effects. Muting, leaving the game or switching apps stops active effects and drops the rest of that reaction’s cues. The mic and character lines have priority. Browsers without Web Audio keep the original speech player and silent reactions.

## On older phones

The street uses the lighter crowd models for both four-auto scenes. Lower-powered phones use those models throughout, with simpler lighting, fewer effects and a smaller drawing buffer. If the new models fail to load, the game tries the original 3D street first.

Only the selected chapter’s models and recordings load when you open it. A live reaction that needs a different prop can request it on demand. If a shared model fails, the game switches to Lite. Answering, muting or switching apps stops the current line.

Use `?lite` for still poses with mouth movement driven by the sound, the same timing, taps and report card. This mode skips the Three.js download. It starts automatically on a slow connection, when the browser signals Data Saver, reports 1 GB of memory or less, or cannot start WebGL 2. Losing the graphics context mid-game also switches to stills and keeps your answers.

## Offline play and API limits

If the connection drops, tap answers still work. Once the first online visit saves the landing and Lite question frames, a browser with service workers and available storage can reopen the game offline. Reloading starts a fresh playthrough. The shared chapter pictures are saved as you see them in Lite, unless Data Saver is on. An unseen scene offline may show just its caption. The offline cache excludes all API requests, transcripts and microphone recordings.

One shared limit of **60 requests per minute per IP** covers `/api/hear`, `/api/reply`, `/api/find`, `/api/translate`, `/api/embed`, `/api/choose` and `/api/line`. A lookup can involve more than one request. Phones on the same office or mobile network can share one IP. The cast’s recordings through `/api/speak` stay exempt.

Board reading has a separate limit of **10 photos per IP per fixed minute**. On Vercel, [the counter](api/_lib/board-limit.js) uses a private Blob store with conditional writes across function instances. Each record holds just a count under a keyed digest of the minute and IP, with a one-day expiry setting. No image, recognised text or raw IP goes into the store. If the counter is unavailable, the server declines the upload before calling Sarvam. Local Vite uses an in-memory counter.

On HTTP 429 during practice, the game says “Mic's busy. Tap an answer.” and opens the tap answers. **Use mic** returns after a minute. During lookup, English keyword search, chapter browsing and available local results still work.

Vercel Firewall counts the seven paths together within each region. [api/_lib/limit.js](api/_lib/limit.js) also checks requests on the local server and within each warm function. That counter resets on a cold start, so use the firewall rule on hosted deployments.

## Deploy on Vercel

The existing project builds production from `main` and previews from other branches. For a new deployment, import the repository as a Vite project, keep the repository root and use the default `dist` output.

1. In **Settings → Environment Variables**, add `SARVAM_API_KEY` for Preview and Production.
2. In **Firewall → New Rule**, create one rule with seven condition groups joined by **OR**. In each group use **Request Path → equals** for one of the seven paths listed above. Set [Rate Limit](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting) to 60 requests per 60 seconds in a fixed window by IP. Choose the rate-limit action (429) and publish the rule. Leave `/api/speak` outside the rule.
3. For board reading, connect a [private Vercel Blob store](https://vercel.com/docs/vercel-blob) to each environment that serves the feature. Use the default OIDC connection with `BLOB_STORE_ID` and set a random server-only `BOARD_LIMIT_SALT` in that environment. Keep the same salt across instances. Check the [Blob operation allowance](https://vercel.com/docs/vercel-blob/usage-and-pricing) before wider use.
4. Enable **Web Analytics** in the project for anonymous screen counts. Deploy or redeploy, then open the HTTPS preview on your phone. The local server needs no Vercel account.

### Counting plays

Open [Web Analytics](https://vercel.com/madanarnav2004s-projects/swalpa-adjust/analytics) and look at **Pages** by **Page Views**. Use the row for each screen instead of the combined total.

| Page | What counts once |
| --- | --- |
| `/` | Each site load, including direct Auto opens |
| `/auto` | Starting all three questions, including **Play again** |
| `/auto/report` | Reaching the report card for that run |

Single-question practice, retries and the optional **Final round** do not count as new starts or finishes. [The counter](web/visits.js) disables automatic tracking and sends only these fixed paths. The game never saves audio from players, typed searches or transcripts. Speech and lookups still use the Sarvam services listed above for processing. Offline visits and blocked analytics may go uncounted. See [Vercel’s privacy details](https://vercel.com/docs/analytics/privacy-policy) and [free Hobby allowance](https://vercel.com/docs/analytics/limits-and-pricing).

### Link previews

The initial HTML includes Open Graph and X card metadata. To update the picture, run `npm run dev`, open `/scripts/social.html` at 1200 × 630 with a device scale of 1 and wait for the flyover to render. Save the full frame as `public/flyover.jpg`. The social picture stays out of the game download.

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

### Shared chapters

To rebuild the 17 characters, five places, optional scenery and 26 props, install the dependencies with `npm ci` and run the following from the repository root.

```sh
blender --background --factory-startup --python-exit-code 1 --python scripts/shared/build.py
```

Add `-- people`, `-- places`, `-- extras`, `-- props` or a single model name such as `-- waiter` to export a subset. The files go into `web/models/shared/`. The auto, driver, flyover and bachelor come from the existing cast.

With `npm run dev` running, open `/scripts/shared/stills.html` in Chrome, choose **Render Lite frames**, then extract the archive into `public/frames/`, keeping the chapter folders. Add `?chapter=landlord&chapter=traffic` to the exporter URL to rebuild only those chapters. Run `npm test` to check the rigs, Lite frames and reaction list. Each reaction has its own module in `web/gags/shared/`. The timings in `web/catalog.js` are shared by 3D and Lite.

## Project map

- `web/` holds the browser app and its models.
- `api/` holds server functions, one file per route.
- `content/book.json` holds the script for 20 chapters and a bonus. The scene descriptions are in `content/gags.json` and the writing guide is in `content/writer.md`.
- `scripts/` holds tools for rebuilding assets and preparing content.
- `art/` holds art direction and source artwork.
- [SPEC.md](SPEC.md) describes the game. [AGENTS.md](AGENTS.md) covers the workflow.

## When we made it

We made the design, script and jokes in the week before 25 December 2026. All the code for this implementation was written fresh from 25 December 2026 onwards. The earlier interactive design was used as a reference for timing and staging. Its code and models stay outside this repository, along with `reference/` and local `.env` files.
