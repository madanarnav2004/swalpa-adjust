import { defineConfig } from 'vite'
import speak from './api/speak.js'

// Use the same chapter-only route with npm run dev and npm run preview.
function serveSpeech(server) {
  server.middlewares.use((request, response, next) => {
    if (request.url.split('?')[0] === '/api/speak') return speak(request, response)
    next()
  })
}

// Cache the renderer independently of the book and the staging.
export default defineConfig({
  plugins: [{ name: 'speech', configureServer: serveSpeech, configurePreviewServer: serveSpeech }],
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
