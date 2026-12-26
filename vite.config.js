import { defineConfig } from 'vite'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import book from './content/book.json' with { type: 'json' }
import hear from './api/hear.js'
import reply from './api/reply.js'
import speak from './api/speak.js'
import find from './api/find.js'
import translate from './api/translate.js'
import embed from './api/embed.js'
import choose from './api/choose.js'
import line from './api/line.js'
import board from './api/board.js'

// Use the same handlers in development, preview and production.
const routes = new Map(
  Object.entries({ speak, hear, reply, find, translate, embed, choose, line, board }).map(
    ([name, handler]) => ['/api/' + name, handler],
  ),
)
function serveSpeech(server) {
  server.middlewares.use((request, response, next) => {
    const route = routes.get(request.url.split('?')[0])
    if (route) return route(request, response)
    next()
  })
}

// Social crawlers read the initial HTML without running the game.
const origin =
  process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_URL
    ? 'https://' + process.env.VERCEL_URL
    : 'https://swalpa-adjust-alpha.vercel.app'
const attribute = (text) =>
  text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;')

// Only the static Lite game goes into the offline copy. Content hashes keep
// each deployment's HTML, script, CSS and pictures together.
const offlineGame = {
  name: 'offline-game',
  enforce: 'post',
  transformIndexHtml: {
    order: 'pre',
    handler(html) {
      return html
        .replaceAll('__TITLE__', attribute(book.ui.social.title))
        .replaceAll('__DESCRIPTION__', attribute(book.ui.social.description))
        .replaceAll('__IMAGE_ALT__', attribute(book.ui.social.alt))
        .replaceAll('__ORIGIN__', origin)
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
    // Lite chapter frames have stable paths. Version the cache by their bytes,
    // but leave them out of the install download until a chapter opens.
    const frameHash = createHash('sha256')
    for (const name of readdirSync('public/frames', { recursive: true }).sort()) {
      if (!name.endsWith('.webp')) continue
      const path = '/frames/' + name.replaceAll('\\', '/')
      assets.push(path)
      frameHash.update(readFileSync('public' + path))
    }
    const version = createHash('sha256')
      .update(frameHash.digest())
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
