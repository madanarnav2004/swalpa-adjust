import { defineConfig } from 'vite'

// Cache the renderer independently of the book and the staging.
export default defineConfig({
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
