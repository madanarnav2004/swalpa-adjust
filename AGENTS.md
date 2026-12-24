# Swalpa Adjust

A voice-first comedy that teaches everyday Bengaluru Kannada. You say what's happening to you, get the line to say, and practise it in a 3D scene that acts out what you actually said.

Read `SPEC.md` before any work. `reference/page` is the design, working: run it with `npx serve reference/page` and play the matching part before you build it. `reference/stills` shows the moments that matter.

**Write all code and models fresh.** Don't copy code or models from `reference/page`. Look, play, then build your own. The text in `content/` is ours to use as it is.

`reference/` stays out of git. If you work in a separate worktree, read it from the original folder.

## How we work

1. I paste one numbered prompt at a time. Do that prompt and nothing more.
2. Work on a branch. When it's ready, give me a preview link and tell me in three lines or fewer how to try it on my phone.
3. Wait. When I reply `ship it`, put it on `main` as one commit with the message from the prompt, and push. If I describe a problem instead, fix it first.
4. Two chats run at once. The App chat owns the engine, `web/gags/`, `api/`, `content/` and `scripts/`. The Look chat owns `art/`, `web/models/`, light and cameras. If you need the other's files, say so.
5. Only real commits. No empty ones, no padding, no changed dates.

## Rules

- The reference decides flow, timing, staging and jokes. `SPEC.md` decides look, acting, limits and Sarvam. If they disagree, the spec wins. Ask if it's still unclear.
- Text lives in `content/book.json`. Don't rewrite Kannada or jokes. Flag them instead.
- Realistic materials, unrealistic people.
- Don't draw any existing character, brand or team logo. No generated lettering: signs use real text.
- The Sarvam key is `SARVAM_API_KEY`, read only inside `api/` and `scripts/`. Never print it, commit it or ask me to paste it here.
- Check every Sarvam call against the live docs at `https://docs.sarvam.ai/llms.txt` before writing it.
- It must run well on a budget Android phone and on an iPhone. Check frame rate before calling a scene done.

## Keep `sarvam-notes.md`

Each time a Sarvam call surprises you, add four short lines: what we sent, what we expected, what came back, and what would have saved us time. Real ones only. I use it for their feedback form.
