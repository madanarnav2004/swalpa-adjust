# Swalpa Adjust

Learn Kannada before the Ejipura flyover is complete.

Swalpa Adjust is a voice-first comedy about everyday Bengaluru Kannada. You tell it what’s happening, learn a line, then practise in a 3D street scene. Say one word wrong and the city acts out what you actually said.

## Play Auto Basics

[Play the game](https://swalpa-adjust-alpha.vercel.app/) or [use the lightweight version](https://swalpa-adjust-alpha.vercel.app/?lite).

The first playable chapter has three questions and ten outcomes. Tap a line, or choose **Say nothing**. **Show hint** gives the Kannada reply in Roman letters with its English meaning. Tap the driver’s speech bubble to replay his mumble if your phone blocks autoplay.

After a correct answer, **Say it wrong** lets you explore while keeping the mark. Use **Try again** after a miss. The third question leads to a report card with an optional **Final round** without hints. Progress lasts for the current playthrough.

The tap version works without credentials or a microphone. The three short, nonverbal sounds were made with Sound. The voice functions in `web/voice.js` are placeholders. This version makes no Sarvam calls.

## On older phones

The animated street caps rendering resolution and uses simpler lighting and fewer effects on lower-powered devices. The three short recordings load and decode once. Answering, muting or switching apps stops the current line.

Use `?lite` for still poses from the same scenes, with the same timing, sound, taps and report card. This mode loads each picture on demand and skips the Three.js download. It starts automatically when the browser signals Data Saver, reports 1 GB of memory or less, or cannot start WebGL 2. Losing the graphics context mid-game also switches to stills and keeps your answers.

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

On macOS the Blender executable is usually `/Applications/Blender.app/Contents/MacOS/Blender`. Each export goes to `web/models/preview/`. The shared rig in `web/models/actor.js` uses named parts for the eyes, head, chest, arms and legs. Keep these names and local origins when replacing a character. Run `python3 scripts/envelopes.py` with FFmpeg installed to refresh mouth movement if the preview recordings change.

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
