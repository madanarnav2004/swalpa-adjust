import { defineConfig } from 'vite'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import book from './content/book.json' with { type: 'json' }
import hear from './api/hear.js'
import reply from './api/reply.js'
import speak from './api/speak.js'

// Use the same chapter-only routes with npm run dev and npm run preview.
function serveSpeech(server) {
  server.middlewares.use((request, response, next) => {
    if (request.url.split('?')[0] === '/api/speak') return speak(request, response)
    if (request.url.split('?')[0] === '/api/hear') return hear(request, response)
    if (request.url.split('?')[0] === '/api/reply') return reply(request, response)
    next()
  })
}

// Only the static Lite game goes into the offline copy. Content hashes keep
// each deployment's HTML, script, CSS and pictures together.
const offlineGame = {
  name: 'offline-game',
  enforce: 'post',
  transformIndexHtml: {
    order: 'pre',
    handler(html) {
      return html
        .replace('<!--load-error-->', book.ui.failed)
        .replace('<!--retry-->', book.ui.retry)
    },
  },
  generateBundle(_, bundle) {
    const assets = Object.keys(bundle)
      .filter(
        (name) =>
          name.startsWith('assets/') &&
          (/^assets\/index-.*\.js$/.test(name) || /\.(css|woff2|webp|mp3)$/.test(name)),
      )
      .map((name) => '/' + name)
      .sort()
    const worker = readFileSync(new URL('./web/offline.js', import.meta.url), 'utf8')
    const version = createHash('sha256')
      .update(bundle['index.html'].source)
      .update(JSON.stringify(assets))
      .update(worker)
      .digest('hex')
      .slice(0, 16)
    this.emitFile({
      type: 'asset',
      fileName: 'offline.js',
      source:
        'const version = ' +
        JSON.stringify(version) +
        '\nconst files = ' +
        JSON.stringify(assets) +
        '\n' +
        worker,
    })
  },
}

// Cache the renderer independently of the book and the staging.
export default defineConfig({
  plugins: [
    { name: 'speech', configureServer: serveSpeech, configurePreviewServer: serveSpeech },
    offlineGame,
  ],
  build: {
    target: ['chrome80', 'safari14', 'firefox79'],
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'geometry', test: /three\.core\.js$/ },
            { name: 'renderer', test: /three\.module\.js$/ },
          ],
        },
      },
    },
  },
})
