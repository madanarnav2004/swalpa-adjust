# Swalpa Adjust

Learn Kannada before the Ejipura flyover is complete.

Swalpa Adjust is a voice-first comedy about everyday Bengaluru Kannada. You tell it what’s happening, learn a line, then practise in a 3D street scene. Say one word wrong and the city acts out what you actually said.

## Run locally

Use Node.js 22.12+ and npm.

```sh
npm ci
npm run dev
```

Open the local URL Vite prints. Run `npm run build` to build the site into `dist/` and `npm run preview` to try that build. This first commit is the project scaffold.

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
