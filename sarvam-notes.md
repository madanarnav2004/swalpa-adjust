Sent Kannada audio to Saaras v4 translit with `["Koramangala, barthira?", "Koramangala beda"]` in one multipart keyterms field.\
Expected both phrases to work as separate JSON array items.\
Got HTTP 400 for the embedded comma. Removing punctuation returned HTTP 200 and “Koramangala barteera?” for the same WebM clip.\
A note on punctuation inside individual phrases, with a before-and-after example, would have saved a retry.
