Sent Kannada audio to Saaras v4 translit with `["Koramangala, barthira?", "Koramangala beda"]` in one multipart keyterms field.\
Expected both phrases to work as separate JSON array items.\
Got HTTP 400 for the embedded comma. Removing punctuation returned HTTP 200 and “Koramangala barteera?” for the same WebM clip.\
A note on punctuation inside individual phrases, with a before-and-after example, would have saved a retry.

Sent “But the app says ₹140” through Kannada Bulbul, then passed the clip to Saaras v4 translit.\
Expected a numeric fare or English number words.\
Bulbul read the fare in Kannada and Saaras returned “But the app says noora nalavattu rupees.”\
A mixed-language currency example would have helped us anticipate the spelling.

Sent “Please double the fare, my company is paying” with the ten allowed Auto Basics scenes.\
Expected `rise` because the passenger explicitly asked for a higher fare.\
Got a valid `drop` scene and a punchline about the meter falling.\
An example showing how to distinguish opposite actions in a scene enum would have helped.

Sent a strict five-field schema with the 18-word punchline limit in the writing instructions.\
Expected short lines like the supplied examples.\
Got HTTP 200 and valid JSON, including a 27-word wedding joke. The game rejected it.\
A short example showing how to constrain text length inside the schema would have helped.

Sent `pattern` and `maxLength` together on the headline and punchline in a strict JSON schema.\
Expected both the word and character limits to apply.\
Got HTTP 400 “Bad Request”. The same wedding prompt worked with patterns alone and with length limits alone.\
An error naming the conflicting fields and a list of supported combinations would have saved trial calls.

Sent five English transcripts with the Kannada exercise, asking for the driver's comeback in simple English.\
Expected five English captions for learners.\
Four of the five punchlines included Kannada script. The narrator version kept the captions in English.\
An example separating a character's spoken language from the caption language would have helped.

Sent the wedding dance transcript with ten scene descriptions and the exact ending fares.\
Expected any quoted meter reading to agree with the chosen action.\
One test picked `dance` but quoted ₹900 from `rise`. The dancing auto shows ₹290.\
An example for keeping two generated fields consistent with each other would have helped.

Sent a strict seven-field reply schema with an 11-word cap and punctuation allowed anywhere in a word.\
Expected a short English punchline.\
Got HTTP 200 and valid JSON, but the last word of the umbrella joke ended in `autos.','u003e`.\
A pattern example with punctuation only at word boundaries would have helped.

Sent five unexpected lines three times each, with meter settings in the prompt and the gag before the joke.\
Expected the passenger’s detail to drive the joke and scene.\
Twelve of fifteen picked `deal`. One reply named a payment app despite the no-brands instruction.\
An example showing how schema field order can affect later fields would have helped.

Sent a strict 4–11 word punchline pattern allowing letters, digits and % together.\
Expected a percentage to count as one word.\
Two driving jokes ended in `own40%now`, each filling the eleventh word.\
Separate patterns for normal words, acronyms and numbers would make a better length-limit example.

Sent “Can I drive?” three times after removing the equity example and separating words from numbers.\
Expected at most eleven ordinary words with spaces between them.\
The third reply ended in `thenextsignal`. It passes as word eleven. With spaces, the line has thirteen words.\
A short-copy example that avoids joining words at the schema limit would have helped.

Retested “Can I drive?” and “I'm late for my flight” five times each with plain string captions.\
Expected 4 to 11 words from the writing prompt alone.\
All ten replies kept their spaces. Two punchlines ran to 14 and 13 words and still fit the phone.\
A caption example that checks wrapping after generation would have saved the pattern experiments.

Sent Prism the translated Gujarati question “How many rupees for 1 kg of tomatoes?” with two possible book entries.\
Expected the price question to win within our one-second server budget.\
Our route timed out with HTTP 504. The browser kept its first match, the price question.\
Typical and tail response times for short choice questions would help us set a deadline.

Sent “food poisoning” through language identification and English translation.\
Expected those two English words back.\
Our route returned HTTP 502 once. On two retries the translation was a 197-character explanation.\
A confidence score for short text and an example of handling uncertain English would have helped.

Sent “ಮೆಜೆಸ್ಟಿಕ್ ಬಸ್ ನಿಲ್ದಾಣ” to Transliterate from Kannada to English letters.\
Expected a reading of “ನಿಲ್ದಾಣ” as “nildaana”.\
Got “Majestic Bus Nikaasan” even though Parse read the Kannada correctly.\
A Kannada place-name example covering joined consonants would have helped.

Sent “ಬೆಳಕು ಪುಸ್ತಕ ಮಳಿಗೆ” to Transliterate with the same language pair.\
Expected the last word to sound like “malige”.\
Got “Belaku pustaka mallu”.\
A character-preserving option for signboards would have helped.

Sent “ವಾಹನ ನಿಲುಗಡೆ ನಿಷೇಧ” to Transliterate from Kannada to English letters.\
Expected the word for prohibition to keep its Kannada sound.\
Got “Vahan niluagde pratibandh”, substituting a Hindi word.\
A way to preserve the source language while changing scripts would have helped.

Sent Bulbul’s recording of “ಒಂದ್ ಕಾಫಿ ಕೊಡಿ” through Saaras with “Ond coffee kodi” and “Hattu coffee kodi” as keyterms.\
Expected the book’s spelling for one coffee.\
Saaras returned “Ondu coffee kodi.” Our matcher missed the extra vowel and the improvised reply selected ten coffees.\
A Kannada example showing how transliteration handles clipped vowels with keyterms would have helped.

Sent “ಇನ್ನು ಹಾಕಿ” through the browser recorder to Saaras v4 translit with “Swalpa haaki” and “Innu haaki” as keyterms.\
Expected “Innu haaki” for the second helping at the wedding.\
Got “Innu hockey.” The game improvised “Extra Hockey” instead of playing “More”.\
A Kannada example of biasing a word that sounds like an English noun would help.

Sent the Bagepalli–Bengaluru bus board, including “LIMITED STOP”, to Document AI, Translate and 105B.\
Expected two endpoints and the service type.\
Parse kept “ಬಾಗೇಪಲ್ಲಿ ನಿಗದಿತ ನಿಲುಗಡೆ ಬೆಂಗಳೂರು”. Translate gave “Limited Stop at Bagapalli, Bangalore” and 105B gave “Bagalapalli fixed stop Bangalore”.\
A bilingual route example preserving names and the English service label would help.

Sent a photo of Brahmin’s Coffee Bar’s rate list to Document AI.\
Expected each price to stay with its item.\
Some prices came back on separate lines between two dishes. The summary called it a shop selling South Indian food.\
An example of linking price columns to items on photographed menus would help.

Sent the same bilingual bus board to 105B again with a guide to reading service types.\
Expected a short route description and an empty tip.\
One tip repeated the instruction to preserve the route number and service type. Other runs changed “LIMITED STOP” to “fixed stop” or “scheduled stop”.\
A way to preserve quoted labels exactly in a structured answer would help.

Sent a bilingual park notice with separate vaccination, muzzle and leash rules to 105B.\
Expected the owner to carry the certificate and the dog to wear the muzzle.\
One summary said the visitors must wear a mouth pad. The sign said it was for their dogs.\
An example keeping each instruction with the right subject on a crowded sign would help.

Sent 105B the three lines read from a bakery sign, including the name in Kannada and English.\
Expected the shop name, J. B. Bakery.\
Got “Sri Lakshmi Narada is pleased” from the small line above the name.\
An example of passing text size and placement from Parse to 105B would help.

Sent the same lake rules photo to Document AI twice, first as shot and then framed around the sign.\
Expected a list of restrictions in Kannada and English.\
Our reader returned no text first. The closer read kept only the appeal to keep the area clean.\
A way to tell when the reader missed most of a sign would help.

Sent 105B the Kannada place names from a passenger train board, including Hubli on its own line.\
Expected the destination names without a claim about the journey.\
It described one train route through five places and left out Hubli. The translation only listed the names.\
An example showing when to return just the source text for an ambiguous list would help.
