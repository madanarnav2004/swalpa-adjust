// Bake the 60 public situations once. Only the query needs embedding at play time.
import { writeFile } from 'node:fs/promises'
import book from '../content/book.json' with { type: 'json' }

const documents = book.chapters.flatMap((c) =>
  c.moments.map((q, i) => ({
    id: c.id + '-' + (i + 1),
    text:
      'title: ' +
      c.title +
      ' | text: ' +
      [c.search, q.search, q.they.english, q.you.english].join('. '),
  })),
)
const key = process.env.SARVAM_API_KEY
if (!key) throw new Error('Set SARVAM_API_KEY to rebuild the search index')
const vectors = {}
for (let i = 0; i < documents.length; i += 12) {
  const batch = documents.slice(i, i + 12)
  const response = await fetch('https://api.sarvam.ai/v2/embeddings', {
    method: 'POST',
    headers: { 'api-subscription-key': key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: 'embeddinggemma-2', input: batch.map((d) => d.text) }),
    signal: AbortSignal.timeout(20000),
  })
  if (!response.ok) throw new Error('Embedding batch ' + i + ' returned ' + response.status)
  const { data } = await response.json()
  for (const { index, embedding } of data) {
    if (!batch[index] || embedding.length !== 768 || !embedding.every(Number.isFinite))
      throw new Error('Invalid embedding')
    // Per-vector scaling cancels out when normalising in the browser.
    const scale = 127 / Math.max(...embedding.map(Math.abs))
    vectors[batch[index].id] = Buffer.from(
      embedding.map((x) => Math.round(x * scale) + 128),
    ).toString('base64')
  }
}
if (Object.keys(vectors).length !== documents.length) throw new Error('Incomplete index')
await writeFile('content/search.json', JSON.stringify(vectors, null, 1) + '\n')
