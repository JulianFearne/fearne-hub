import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Fills in the two placeholders in public/sw.js once the bundle is known:
// a fingerprint of this build (so every deploy gets a fresh cache without
// anyone bumping a number) and the list of files to save for offline use.
// Pages and games load on demand, so without that list a game nobody had
// opened yet would be missing with no signal.
function serviceWorker() {
  let outDir
  let files = []
  return {
    name: 'fearne-service-worker',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir)
    },
    writeBundle(_options, bundle) {
      files = Object.keys(bundle)
        .filter((f) => /\.(js|css|svg|woff2?)$/.test(f))
        .map((f) => `/${f}`)
        .sort()
    },
    closeBundle() {
      if (!files.length) return // the build itself failed

      const path = resolve(outDir, 'sw.js')
      const source = readFileSync(path, 'utf8')
      const html = readFileSync(resolve(outDir, 'index.html'), 'utf8')
      const id = createHash('sha256').update(files.join()).update(html).update(source).digest('hex').slice(0, 10)
      const filled = source.replace("'__BUILD_ID__'", JSON.stringify(id)).replace("['__PRECACHE__']", JSON.stringify(files))
      if (filled.includes('__BUILD_ID__') || filled.includes('__PRECACHE__')) throw new Error('sw.js placeholders were not all filled in')
      writeFileSync(path, filled)
    },
  }
}

// Base is '/' because fearne.org is a custom domain served at the root
// (not a github.io/reponame/ subpath).
export default defineConfig({
  plugins: [react(), serviceWorker()],
  base: '/',
})
