// Lets `node --test` load the app's modules, which are written for Vite:
// './engine' without its .js, and JSON files imported as plain modules.
import { registerHooks } from 'node:module'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

registerHooks({
  resolve(specifier, context, next) {
    try {
      return next(specifier, context)
    } catch (error) {
      if (!specifier.startsWith('.')) throw error
      return next(`${specifier}.js`, context)
    }
  },
  load(url, context, next) {
    if (!url.endsWith('.json')) return next(url, context)
    return { format: 'module', shortCircuit: true, source: `export default ${readFileSync(fileURLToPath(url), 'utf8')}` }
  },
})
