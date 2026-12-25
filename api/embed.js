import { lookup } from './_lib/lookup.js'

// Only one query at a time. The 60 comparison vectors stay in the browser.
export default lookup(
  async ({ text }, post) => {
    const result = await post('v2/embeddings', {
      model: 'embeddinggemma-2',
      input: ['task: search result | query: ' + text],
    })
    const vector = result.data?.[0]?.embedding
    if (!Array.isArray(vector) || vector.length !== 768 || !vector.every(Number.isFinite))
      throw new Error('Invalid query vector')
    return { vector }
  },
  { timeout: 1100 },
)
