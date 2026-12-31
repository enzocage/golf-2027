import { defineConfig } from 'vite'

// Use live TypeScript during development and leave the checked-in, portable
// index.html untouched until the release build has succeeded.
export default defineConfig({
  base: './',
  plugins: [{
    name: 'marea-entry',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        req.url = req.url?.replace(/^\/(?:index\.html)?(?=\?|$)/, '/app.html')
        next()
      })
    },
  }],
  build: {
    target: 'es2022',
    modulePreload: false,
    copyPublicDir: false,
    assetsInlineLimit: 10_000_000,
    chunkSizeWarningLimit: 1600,
    rolldownOptions: { input: 'app.html', output: { codeSplitting: false } },
  },
})
