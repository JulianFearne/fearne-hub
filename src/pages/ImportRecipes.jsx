import { useEffect, useRef, useState } from 'react'
import { CATEGORIES, RECIPE_CATEGORY_IDS, addRecipes, currentUserId, fetchRecipes, recipeKey } from './recipesData'
import Card from '../components/ds/Card.jsx'
import Button from '../components/ds/Button.jsx'
import Icon from '../components/ds/Icon.jsx'
import { checkRecipe } from '../lib/recipeImportCheck'

const VALID_CATEGORIES = RECIPE_CATEGORY_IDS
const VALID_DIFFICULTIES = ['Easy', 'Medium', 'Hard']
const CATEGORY_HELP = CATEGORIES.filter((c) => c.id !== 'all')
  .map((c) => `${c.id} (${c.label})`)
  .join(', ')

// Recipes go to the database this many at a time: one request per batch,
// and a batch either saves whole or not at all.
const BATCH_SIZE = 50
// How many validation problems to list before summarising the rest.
const MAX_PROBLEMS_SHOWN = 50
// How many "worth a look" warnings to list in the preview.
const MAX_WARNINGS_SHOWN = 20

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// Validates one recipe object; returns a list of problems (empty = valid).
function validateRecipe(r, index) {
  const problems = []
  const label = r?.title ? `"${r.title}"` : `Recipe ${index + 1}`

  if (typeof r !== 'object' || r === null || Array.isArray(r)) {
    return [`Recipe ${index + 1}: not a valid recipe object.`]
  }
  if (!r.title || typeof r.title !== 'string') problems.push(`${label}: missing a title.`)
  if (!VALID_CATEGORIES.includes(r.category))
    problems.push(`${label}: category "${r.category ?? ''}" is not one of ${VALID_CATEGORIES.join(', ')}.`)
  if (!Array.isArray(r.ingredients) || r.ingredients.length === 0)
    problems.push(`${label}: needs at least one ingredient.`)
  else {
    r.ingredients.forEach((i, idx) => {
      const isGroup = i && typeof i.group === 'string'
      const isIngredient = i && typeof i.name === 'string'
      if (!isGroup && !isIngredient)
        problems.push(`${label}: ingredient ${idx + 1} needs either a "name" or a "group".`)
    })
  }
  if (!Array.isArray(r.steps) || r.steps.length === 0)
    problems.push(`${label}: needs at least one step.`)
  else if (r.steps.some((s) => typeof s !== 'string'))
    problems.push(`${label}: every step must be text.`)
  if (r.difficulty != null && !VALID_DIFFICULTIES.includes(r.difficulty))
    problems.push(`${label}: difficulty must be Easy, Medium, or Hard.`)
  if (r.serves != null && typeof r.serves !== 'number')
    problems.push(`${label}: "serves" must be a number.`)
  if (r.tags != null && (!Array.isArray(r.tags) || r.tags.some((t) => typeof t !== 'string')))
    problems.push(`${label}: "tags" must be a list of text values.`)

  return problems
}

// Keeps only the fields the database knows about, dropping anything extra.
function cleanRecipe(r) {
  return {
    title: r.title.trim(),
    category: r.category,
    emoji: typeof r.emoji === 'string' && r.emoji.trim() ? r.emoji.trim() : '🍽️',
    serves: typeof r.serves === 'number' ? r.serves : null,
    time: typeof r.time === 'string' ? r.time : null,
    difficulty: VALID_DIFFICULTIES.includes(r.difficulty) ? r.difficulty : null,
    tags: Array.isArray(r.tags) ? r.tags : [],
    ingredients: r.ingredients.map((i) =>
      i.group ? { group: i.group } : { name: i.name, amount: i.amount || undefined }
    ),
    steps: r.steps,
    notes: typeof r.notes === 'string' && r.notes.trim() ? r.notes : null,
  }
}

export default function ImportRecipes() {
  const fileRef = useRef(null)
  const [parsed, setParsed] = useState(null) // every valid recipe in the file
  const [toImport, setToImport] = useState([]) // the ones not already in the cookbook
  const [skipped, setSkipped] = useState([]) // titles already in the cookbook
  const [checkFailed, setCheckFailed] = useState(false)
  const [problems, setProblems] = useState([])
  const [report, setReport] = useState(null) // { fixed, fixCount, warnings } from the import check
  const [status, setStatus] = useState('idle') // idle | checking | previewing | importing | done | error
  const [savedCount, setSavedCount] = useState(0)
  const [error, setError] = useState(null)

  // Leaving the page mid-import stops it, so ask first.
  useEffect(() => {
    if (status !== 'importing') return
    const warn = (e) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [status])

  async function handleFile(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setError(null)
    setProblems([])
    setReport(null)
    setParsed(null)
    setToImport([])
    setSkipped([])
    setCheckFailed(false)
    setSavedCount(0)
    setStatus('idle')

    let data
    try {
      data = JSON.parse(await file.text())
    } catch (err) {
      setError("That file isn't valid JSON. Make sure you're uploading the .json file exactly as Claude produced it.")
      return
    }

    if (!Array.isArray(data)) {
      setError('The file should contain a list of recipes (a top-level JSON array), even for a single recipe.')
      return
    }
    if (data.length === 0) {
      setError('The file contains no recipes.')
      return
    }

    const allProblems = data.flatMap((r, i) => validateRecipe(r, i))
    if (allProblems.length > 0) {
      setProblems(allProblems)
      return
    }

    // Tidy common import damage and flag anything that looks wrong
    // (src/lib/recipeImportCheck.js).
    const checked = data.map(cleanRecipe).map(checkRecipe)
    const cleaned = checked.map((c) => c.recipe)
    setReport({
      fixed: checked.filter((c) => c.fixes.length > 0).length,
      fixCount: checked.reduce((n, c) => n + c.fixes.length, 0),
      warnings: checked.flatMap((c) => c.warnings.map((w) => `${c.recipe.title}: ${w}`)),
    })
    setStatus('checking')

    // Recipes already in the cookbook (same title and category) are skipped,
    // so uploading the same file again after a failed import only adds what
    // is missing. fetchRecipes pages through every row, not just the first
    // 1,000.
    try {
      const existing = await fetchRecipes()
      const existingKeys = new Set(existing.map(recipeKey))
      const fresh = []
      const already = []
      for (const r of cleaned) (existingKeys.has(recipeKey(r)) ? already : fresh).push(r)
      setToImport(fresh)
      setSkipped(already.map((r) => r.title))
    } catch (err) {
      // Without the check we can't tell what's already there; allow the
      // import but say so, since it may add duplicates.
      setToImport(cleaned)
      setCheckFailed(true)
    }

    setParsed(cleaned)
    setStatus('previewing')
  }

  async function runImport() {
    setStatus('importing')
    setSavedCount(0)
    setError(null)

    let userId
    try {
      userId = await currentUserId()
    } catch (err) {
      setError(`Could not confirm you're signed in: ${err.message || 'unknown error'}. Nothing was saved.`)
      setStatus('error')
      return
    }

    let saved = 0
    for (let start = 0; start < toImport.length; start += BATCH_SIZE) {
      const batch = toImport.slice(start, start + BATCH_SIZE)
      let lastError = null
      // One retry, for a dropped connection or a brief hiccup.
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          await addRecipes(batch, userId)
          lastError = null
          break
        } catch (err) {
          lastError = err
          if (attempt === 0) await wait(1500)
        }
      }
      if (lastError) {
        const first = start + 1
        const last = start + batch.length
        setError(
          `Recipes ${first} to ${last} of ${toImport.length} did not save: ${lastError.message || 'unknown error'}. ` +
            `None of that batch was saved.`
        )
        setStatus('error')
        return
      }
      saved += batch.length
      setSavedCount(saved)
    }
    setStatus('done')
  }

  function reset() {
    setParsed(null)
    setToImport([])
    setSkipped([])
    setCheckFailed(false)
    setProblems([])
    setReport(null)
    setSavedCount(0)
    setError(null)
    setStatus('idle')
    if (fileRef.current) fileRef.current.value = ''
  }

  return (
    <div style={{ maxWidth: 560, margin: '0 auto' }}>
      <p style={{ font: 'var(--type-body)', color: 'var(--ink-2)', marginBottom: 'var(--sp-6)' }}>
        Upload a recipe <strong>.json</strong> file in the Fearne Hub format. Ask Claude to create
        recipes using the format spec, download the file it produces, and drop it here.
      </p>
      <p style={{ font: 'var(--type-meta)', color: 'var(--ink-3)', marginBottom: 'var(--sp-6)' }}>
        Categories: {CATEGORY_HELP}. Recipes already in the cookbook (same title and category) are
        skipped, so a file can safely be uploaded again.
      </p>

      <Card style={{ marginBottom: 'var(--sp-6)' }}>
        <input ref={fileRef} type="file" accept=".json,application/json" onChange={handleFile} />
      </Card>

      {error && status !== 'error' && (
        <div className="fh-notice fh-notice--danger" style={{ display: 'block' }}>
          <p style={{ font: 'var(--type-label)', marginBottom: 'var(--sp-2)' }}>
            <Icon name="alert-circle" size={16} /> That file has a problem
          </p>
          {error}
        </div>
      )}

      {problems.length > 0 && (
        <div className="fh-notice fh-notice--danger" style={{ display: 'block' }}>
          <strong>The file has some problems, so nothing was imported:</strong>
          <ul style={{ margin: 'var(--sp-4) 0 0 1.1rem' }}>
            {problems.slice(0, MAX_PROBLEMS_SHOWN).map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ul>
          {problems.length > MAX_PROBLEMS_SHOWN && (
            <p style={{ marginTop: 'var(--sp-4)' }}>…and {problems.length - MAX_PROBLEMS_SHOWN} more.</p>
          )}
        </div>
      )}

      {status === 'checking' && <p className="fh-loading">Checking the cookbook for recipes you already have…</p>}

      {status === 'previewing' && parsed && (
        <div>
          <p className="fh-recipedetail__h">
            {toImport.length === 0
              ? 'Nothing new to import'
              : `Ready to import ${toImport.length} recipe${toImport.length === 1 ? '' : 's'}`}
          </p>

          {skipped.length > 0 && (
            <div className="fh-notice" style={{ background: 'var(--warning-soft)', color: 'var(--warning-soft-ink)', display: 'block' }}>
              {skipped.length} of {parsed.length} {skipped.length === 1 ? 'is' : 'are'} already in the cookbook and
              will be skipped
              {skipped.length <= 20 ? `: ${skipped.join(', ')}` : '.'}
            </div>
          )}

          {report && report.fixCount > 0 && (
            <div className="fh-notice" style={{ display: 'block' }}>
              Tidied {report.fixed} recipe{report.fixed === 1 ? '' : 's'} automatically ({report.fixCount} fix
              {report.fixCount === 1 ? '' : 'es'}: wording such as "tin" for "can", °F, split ingredient lines,
              serves from the notes, and Vegetarian, Vegan or Gluten-Free tags where the ingredients show it).
            </div>
          )}

          {report && report.warnings.length > 0 && (
            <div className="fh-notice" style={{ background: 'var(--warning-soft)', color: 'var(--warning-soft-ink)', display: 'block' }}>
              <strong>
                {report.warnings.length} thing{report.warnings.length === 1 ? '' : 's'} worth a look (you can still import):
              </strong>
              <ul style={{ margin: 'var(--sp-3) 0 0 1.1rem' }}>
                {report.warnings.slice(0, MAX_WARNINGS_SHOWN).map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
              {report.warnings.length > MAX_WARNINGS_SHOWN && (
                <p style={{ marginTop: 'var(--sp-3)' }}>…and {report.warnings.length - MAX_WARNINGS_SHOWN} more.</p>
              )}
            </div>
          )}

          {checkFailed && (
            <div className="fh-notice" style={{ background: 'var(--warning-soft)', color: 'var(--warning-soft-ink)', display: 'block' }}>
              Couldn't check the cookbook for recipes you already have, so any that are already there will be added
              again. Cancel and try the file again if you'd rather check first.
            </div>
          )}

          {toImport.length > 0 && (
            <div className="fh-rows" style={{ marginBottom: 'var(--sp-6)', maxHeight: 420, overflowY: 'auto' }}>
              {toImport.map((r, idx) => (
                <div key={idx} className="fh-row fh-row--static">
                  <span className="fh-row__lead">
                    <Icon name={CATEGORIES.find((c) => c.id === r.category)?.icon ?? 'utensils'} size={18} />
                  </span>
                  <span className="fh-row__body">
                    <span className="fh-row__label">{r.title}</span>
                    <span className="fh-row__meta">
                      {CATEGORIES.find((c) => c.id === r.category)?.label}, {r.ingredients.filter((i) => i.name).length}{' '}
                      ingredients, {r.steps.length} steps
                    </span>
                  </span>
                </div>
              ))}
            </div>
          )}

          {toImport.length > 0 && (
            <Button block onClick={runImport} style={{ marginBottom: 'var(--sp-5)' }}>
              Import {toImport.length} recipe{toImport.length === 1 ? '' : 's'}
            </Button>
          )}
          <Button variant="quiet" block onClick={reset}>
            {toImport.length > 0 ? 'Cancel' : 'Choose another file'}
          </Button>
        </div>
      )}

      {status === 'importing' && (
        <div>
          <p className="fh-loading">
            Importing… {savedCount} of {toImport.length} saved. Keep this page open until it finishes.
          </p>
          <progress value={savedCount} max={toImport.length} style={{ width: '100%' }} />
        </div>
      )}

      {status === 'done' && (
        <div>
          <div className="fh-notice fh-notice--success">
            <Icon name="check-circle" size={16} />
            Done: added {savedCount} recipe{savedCount === 1 ? '' : 's'} to the cookbook
            {skipped.length > 0 ? `, skipped ${skipped.length} already there` : ''}.
          </div>
          <Button block onClick={reset}>
            Import another file
          </Button>
        </div>
      )}

      {status === 'error' && (
        <div>
          <div className="fh-notice fh-notice--danger" style={{ display: 'block' }}>
            {error}
            <div style={{ marginTop: 'var(--sp-4)' }}>
              {savedCount > 0
                ? `${savedCount} of ${toImport.length} were saved before that. `
                : 'Nothing from this file was saved. '}
              Upload the same file again to finish: recipes already in the cookbook are skipped, so nothing is
              added twice.
            </div>
          </div>
          <Button block onClick={reset}>
            Start over
          </Button>
        </div>
      )}
    </div>
  )
}
