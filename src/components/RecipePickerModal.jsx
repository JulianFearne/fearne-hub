import { useDeferredValue, useEffect, useMemo, useState } from 'react'
import { CATEGORIES, fetchRecipes } from '../pages/recipesData'
import Sheet from './ds/Sheet.jsx'
import SearchField from './ds/SearchField.jsx'
import Icon from './ds/Icon.jsx'

// The cookbook can hold thousands of recipes; list this many at most and let
// the search narrow it down.
const MAX_SHOWN = 100

export default function RecipePickerModal({ onClose, onPick }) {
  const [recipes, setRecipes] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)
  const [search, setSearch] = useState('')
  const deferredSearch = useDeferredValue(search)

  useEffect(() => {
    let cancelled = false
    fetchRecipes()
      .then((data) => {
        if (!cancelled) setRecipes(data)
      })
      .catch((err) => {
        if (!cancelled) setLoadError(err.message || 'Recipes did not load.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const matches = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase()
    return q ? recipes.filter((r) => r.title.toLowerCase().includes(q)) : recipes
  }, [recipes, deferredSearch])
  const visible = matches.slice(0, MAX_SHOWN)

  return (
    <Sheet title="Pick a recipe" onClose={onClose}>
      <SearchField value={search} onChange={setSearch} placeholder="Search recipes…" />

      {loading && <p className="fh-loading" style={{ marginTop: 'var(--sp-6)' }}>Loading…</p>}
      {loadError && (
        <div className="fh-notice fh-notice--danger" style={{ marginTop: 'var(--sp-6)' }}>
          <Icon name="alert-circle" size={16} />
          {loadError}
        </div>
      )}
      {!loading && !loadError && visible.length === 0 && (
        <p className="fh-loading" style={{ marginTop: 'var(--sp-6)' }}>No recipes match that search.</p>
      )}

      <div className="fh-rows" style={{ marginTop: 'var(--sp-6)', maxHeight: 360, overflowY: 'auto' }}>
        {visible.map((r) => (
          <button key={r.id} className="fh-row" onClick={() => onPick(r)}>
            <span className="fh-row__lead">
              <Icon name={CATEGORIES.find((c) => c.id === r.category)?.icon ?? 'soup'} size={18} />
            </span>
            <span className="fh-row__body">
              <span className="fh-row__label">{r.title}</span>
            </span>
          </button>
        ))}
      </div>

      {matches.length > MAX_SHOWN && (
        <p className="fh-loading" style={{ marginTop: 'var(--sp-5)' }}>
          Showing {MAX_SHOWN} of {matches.length}. Search to narrow it down.
        </p>
      )}
    </Sheet>
  )
}
