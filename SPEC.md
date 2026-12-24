# Swalpa Adjust: build spec

24 December 2026

You tell it what's happening to you in Bengaluru. It gives you the one Kannada line to say, then a scene where saying it wrong is the best part. **Learn Kannada before the Ejipura flyover is complete.**

The page in `reference/page` is the design, working. Write all the code and models fresh, from 25 December. Keep its flow, timing, staging and jokes.

## Keep and change

| Part | Keep from the reference | Codex changes |
| --- | --- | --- |
| Landing | One question, "What's happening to you?", over the broken flyover. The book sits underneath | Film-quality set, light and characters |
| Look-up | The Kannada line comes first, the scene second | Any Indian language in, by voice |
| Play | They speak, you answer out loud, the city reacts. Tap answers are the fallback | Real acting, real voices, better cameras |
| Say it wrong | Always offered, never punished | Nothing |
| Progress | One plank across the gap per chapter, 20 in all. "Mark all as complete" at the top right skips straight to the ending | Planks that look nailed in by a bachelor |
| Jokes | Every line in `content/book.json` | Only fixes from a native speaker |
| Type | Anek Kannada, heavy and condensed, for both scripts | Nothing |

## The look

**Realistic materials, unrealistic people.** Picture an international animation studio that moved to Indiranagar for a year and let a local write every sign.

- **People stay cartoons.** Head about a third of the height, big eyes, short legs, simple hands. No realistic faces.
- **Surfaces turn real.** Cotton that creases, skin that glows a little at the ears, a combed moustache, scratched auto paint, cracked vinyl seats, steel tumblers that reflect the room.
- **Everything has been used.** Dust on windscreens, paan stains low on walls, a seat mended with tape. Clean plastic is what makes 3D look generic.
- **Every wide shot hides one joke in the background.** Someone who knows the city should find it on the second play.
- **All Kannada on signs is real text,** set in a real font and checked. Never let an image model paint letters.

### Light tells you where you are

| Place | Time | Light and air |
| --- | --- | --- |
| Flyover landing | Last ten minutes of sunset | Huge low sun, dust haze, one crane lamp already on |
| Street with autos | 6 pm | Warm side light, shop tube lights flickering on, wet patches on the road |
| Landlord's gate | 11 am | Hard sun, leaf shadows moving on a mint wall |
| Traffic jam | 7 pm | Red tail lights as the main light, exhaust in the beams, purple sky |
| Darshini | 8 am | Steam lit from behind, steel bouncing light on to faces |
| Room or PG | Night | One tube light that's slightly green, and a phone glow |
| Park | 6:30 am | Mist, long shadows, breath you can see at 19°C |

### Details that make it Bengaluru

- A branch stuck in a missing footpath slab as the official warning
- Pink tabebuia flowers on a parked car that hasn't moved in a month
- TO-LET sheets stapled over older TO-LET sheets
- A milk packet in a bag on the gate, a rangoli half driven over
- A knot of cables on every pole, with one pigeon that owns it
- Lemon and chillies on the auto, a garland, a god sticker, a cracked phone on the handle
- A dog asleep at the exact centre of the junction
- A water tanker dripping the whole way

## Acting and timing

The joke is in the pause. Cut an effect before you cut a hold.

1. **They hear you, 0.4 s.** Everything stops. Only the eyes move.
2. **The take, 0.3 s.** A small move in the opposite direction.
3. **The event, 0.6 to 1.2 s.** One thing happens, and it happens big.
4. **The hold, 0.5 s.** Nobody moves. Let it land.
5. **The headline slams in.** Punchline half a second later.

- Eyes move first, then the head, then the body.
- Someone in every scene doesn't react at all. That person is the funniest.
- The auto driver's slow head shake is our signature move. Give it the most time.
- Cloth, garlands, bellies and moustaches follow a beat late.
- Mouths move to the real Bulbul audio, not a loop.
- Cameras behave like a person is holding them: eye level, slight sway, a cut on the action. Go close only for the silent stare.

**Three shots decide whether this works.** Finish them first: four drivers shaking their heads together, the whole jam squeezing thin, and the auto crossing the sun.

## The ending

It plays once, when the 20th plank goes down, or when someone presses "Mark all as complete". About 25 seconds, and the Skip button jumps to the last beat. Skipped chapters are remembered as skipped, so it can be undone.

1. **Planks.** The missing ones fall in, faster and faster. Driver and bachelor look at each other.
2. **Takeoff.** Over the planks, past the landlord's "Gate closes at 10 pm". Wings made of spare planks unfold. The wipe says "OK THIS IS AIRPLANE".
3. **Sky.** Across the moon, then a close shot with the meter climbing from ₹300 to ₹9,500. A real airplane passes: "NOW BOARDING, SINCE 4 PM".
4. **Brigade Road.** Down from the M.G. Road end under arches of lights strung across the whole road. One barrel roll. Each arch flares as he passes, and the wet road shows it all upside down.
5. **"The End."** He dances on the roof with everyone he met: the landlord, the aunty, the cop, the barber.
6. **"Almost."** The music stops. Everyone freezes mid-jump. A bouncer walks into the shot with a sign: "Stag entry ₹3,000".

Then the bonus chapter, **Stag Basics**: how to get free stag entry. Outside a club called One O'Clock, because everything shuts at one. Its last line is the name of the game.

This is the shot people will post, so give it the same care as the three shots above. The lights are the hero: thousands of small bulbs with a soft glow, drawn as points so a phone can handle them.

## Where Sarvam goes

The reference uses Claude's mic, voice and writing as stand-ins. Every one of them has a Sarvam replacement.

| Moment | Sarvam product | How to use it |
| --- | --- | --- |
| You describe your problem | Saaras `saaras:v4` | Language `auto`, mode `translate`. Speak Hindi, Tamil or anything else it supports and get English to search with |
| Finding the page | Embeddings `embeddinggemma-2`, `POST /v2/embeddings` | Search the 60 moments by meaning. Keep the reference's keyword search as the fast first pass |
| You answer the character | Saaras `saaras:v4`, `POST /speech-to-text` | Record the answer, then send it whole: browser audio works, up to 30 seconds. `kn-IN`, mode `translit`. Send the right line and the wrong line as `keyterms`, so a funny mistake isn't corrected away. Live streaming can wait |
| Deciding what you meant | Sarvam Prism, `POST /v2/systemone` | Only when the spelling match is unsure. A `choice` question: right, wrong, English panic, something else |
| You say something unexpected | `sarvam-105b-conversations` | Reasoning is always off, so it suits a quick live joke |
| Writing a new page | `sarvam-105b`, `POST /v2/chat/completions` | `response_format` with a strict JSON schema, and a fixed list of gags. First moment now, the other two while you play |
| Checking a new page | Sarvam Prism | Two yes or no questions: is it kind, and is there exactly one right answer? Reject and retry once |
| Every voice | Bulbul `bulbul:v4-flash`, `kn-IN` | One persona per character. Record all 20 chapters in advance; stream only new pages. Use a pronunciation dictionary for place names |

- **Keys stay on a server.** Sarvam's realtime docs don't mention browser tokens, so relay the audio through your own small server.
- **No AI on the happy path.** If the spelling match is sure, play the scene at once.
- **Prism and embeddings need a Kannada test first.** Their docs don't list Kannada.

## Content format

A chapter is data. The engine never contains a joke. There are 20 chapters, 60 moments and 200 outcomes in `content/book.json`, plus the bonus chapter with 3 moments and 10 outcomes.

- **A moment** has their line, your line and three outcomes: right, one word wrong, and English panic. Each chapter also has one outcome for silence.
- **The wrong line** differs from the right one by a word that changes the meaning. The punchline says what you actually said, so the mistake teaches.
- **An outcome** is a gag, a headline of up to four words, a punchline of up to 18 words and a mark.
- **A gag** is a short command such as `rain:tomato`, `price:38000:36000` or `sign:GATE 7 OF 11`. There are 33 gags and 26 props in `content/gags.json`, and they work in all five places.
- **Three chapters have their own hand-made scenes:** Auto, Landlord and Traffic. They get the most care.

New pages can only pick from the gag list, so a bad answer from the model can't break a scene. Every gag Codex adds makes every future page better.

## Product decisions

### Must ship

1. **Help first, game second.** Someone standing in front of an auto needs the line in two seconds, in letters big enough to show the driver.
2. **The clip is the growth.** After any scene, offer an eight-second vertical video with your own voice, the scene and the headline. "I asked for ten coffees" is what people will post. Record the voice only when they ask for a clip.
3. **A native speaker signs off every line.** Each line carries `checked_by`. New pages say no human has checked them.
4. **Kannadigas should love it most.** The joke is on the newcomer or the city, never on an accent, a job or a language.
5. **It has to teach.** Every chapter ends with a final round: all three lines again, with the hints hidden.

### Should ship

6. **A link to any moment.** "Send this to someone who just moved" opens that exact scene, with no sign-up.
7. **Planks work loose.** Two days later one wobbles, and saying the line again fixes it. That's revision without the word.
8. **The flyover switch.** The main carriageway is about 82% finished and targeted for the end of December. If it opens, one setting changes the subtitle to "The Ejipura flyover is complete. Your Kannada isn't." In the reference it's `FLYOVER` in `book.js`.

### Watch these numbers

- How many people speak instead of tapping
- How many choose "Say it wrong" after getting it right
- Clips shared per finished chapter
- Lines still remembered two days later

## Assets and speed

It has to run on a phone in a moving auto. If a scene looks great and stutters, it fails.

| Thing | Limit |
| --- | --- |
| First screen | Under 4 MB, usable in 3 s on 4G |
| Each place | Under 5 MB, loaded when needed |
| Main character | Up to 30,000 triangles, with a lighter version for crowds |
| Whole scene | Up to 300,000 triangles and 150 draw calls. The reference jam uses about 950,000 and 430 |
| Frame rate | 60 on a recent phone, 30 on a budget Android |

- **One skeleton for the whole cast,** so every gag works on every character.
- **Models come from Blender scripts kept in the repo,** run without the app open and exported as GLB. Anything can be rebuilt.
- **Bake what doesn't move.** Shadows and bounce light on buildings go into textures; only people and vehicles are lit live.
- **Someone who prefers reduced motion** gets the poses and headlines without the shaking.

## Build order, submit by 29 December

Luma ends the event at 12:00 am IST on 30 December, so the last working day is the 29th.

| Day | Work | Done when |
| --- | --- | --- |
| 24 Dec | Three style frames of "Rejected ×4". Ask on Discord about the deadline and earlier work | You've picked one frame |
| 25 Dec | New public repo. Auto Basics built fresh, running on Bulbul, Saaras and Sarvam 105B, on a live link. First social post | You can play it by voice on your phone |
| 26 Dec | The four-autos scene in the new look. The landing with look-up by voice, and the other 19 chapters playable | It beats the simple version side by side. If it doesn't, keep the simple models and improve only light, materials and faces |
| 27 Dec | Native-speaker fixes, then all voices recorded. New pages written by Sarvam 105B | Ten odd requests give ten playable pages |
| 28 Dec | Clips and moment links. Landlord and Traffic in the new look. Five strangers. Second social post | A stranger laughs with no explanation |
| 29 Dec | Fixes, README, demo video. **Submit by 6 pm** | It's in |

The other 17 chapters use the shared places and cast, so they improve as those do. Commit every day: the leaderboard counts it.

## Open checks

- [ ] A native speaker reads all 20 chapters and the bonus, wrong lines included
- [ ] Does Saaras keep mistakes like *nimde* for *namde*, or fix them?
- [ ] Which Bulbul v4 personas speak Kannada, and can we get v4 Pro?
- [ ] Do Prism and the embeddings handle Kannada and romanised Kannada?
- [ ] The README says the design, script and jokes were made before 25 December
- [ ] The app on a real microphone and a budget phone

## Sources

- Sarvam docs: [Saaras](https://docs.sarvam.ai/api/getting-started/models/saaras.md), [realtime speech](https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/realtime-streaming), [Bulbul](https://docs.sarvam.ai/api/getting-started/models/bulbul.md), [Sarvam 105B](https://docs.sarvam.ai/api/getting-started/models/sarvam-105b.md), [structured output](https://docs.sarvam.ai/api/api-guides-tutorials/chat-completion/overview.md), [Prism decisions](https://docs.sarvam.ai/api/token-factory/decisions-api.md), [embeddings and the model list](https://docs.sarvam.ai/api/token-factory/llms.txt)
- [Sarvam's Year-End Hackathon](https://www.sarvam.ai/year-end-hackathon)
- [The Federal on the Ejipura flyover, 21 December 2026](https://thefederal.com/category/states/south/karnataka/ejipura-flyover-bengaluru-delay-missed-deadlines-december-266954)
