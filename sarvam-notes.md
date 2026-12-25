Sent Kannada audio to Saaras v4 translit with `["Koramangala, barthira?", "Koramangala beda"]` in one multipart keyterms field.\
Expected both phrases to work as separate JSON array items.\
Got HTTP 400 for the embedded comma. Removing punctuation returned HTTP 200 and “Koramangala barteera?” for the same WebM clip.\
A note on punctuation inside individual phrases, with a before-and-after example, would have saved a retry.

Sent “But the app says ₹140” through Kannada Bulbul, then passed the clip to Saaras v4 translit.\
Expected a numeric fare or English number words.\
Bulbul read the fare in Kannada and Saaras returned “But the app says noora nalavattu rupees.”\
A mixed-language currency example would have helped us anticipate the spelling.
