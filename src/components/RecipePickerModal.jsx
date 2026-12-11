import { useEffect, useState } from 'react'
import { CATEGORIES, fetchRecipes } from '../pages/recipesData'
import { EMPTY_FILTERS, SORTS, activeFilterCount } from '../lib/recipeSearch'
import { useFavourites, useRecipeSearch } from '../lib/useRecipeSearch'
import Sheet from './ds/Sheet.jsx'
import SearchField from './ds/SearchField.jsx'
import Button from './ds/Button.jsx'
import Icon from './ds/Icon.jsx'
import { Select } from './ds/Field.jsx'
import { Chip, ChipRow } from './ds/Chip.jsx'
import RecipeFilters from './RecipeFilters.jsx'

// The cookbook can hold thousands of recipes; list this many at a time.
const PAGE = 100

// The picker keeps its own filters (separate from the Recipes page), and
// remembers them for this browser tab, so planning a week doesn't mean
// setting them up again for every meal.
const FILTERS_KEY = 'fh-picker-filters'

function loadFilters() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(FILTERS_KEY))
    return saved ? { ...EMPTY_FILTERS, ...saved } : EMPTY_FILTERS
  } catch {
    return EMPTY_FILTERS
  }
}

export default function RecipePickerModal({ onClose, onPick }) {
  const [recipes, setRecipes] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)
  const [filters, setFilters] = useState(loadFilters)
  const [showFilters, setShowFilters] = useState(false)
  const [shown, setShown] = useState(PAGE)
  const { favourites, ready: favouritesReady } = useFavourites()

  const setFilter = (patch) => setFilters((f) => ({ ...f, ...patch }))

  useEffect(() => {
    sessionStorage.setItem(FILTERS_KEY, JSON.stringify(filters))
  }, [filters])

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

  const { visible, counts, tags, deferred, hasIngredientNames, methodReady } = useRecipeSearch(
    recipes,
    filters,
    setFilters,
    { favourites, favouritesReady }
  )

  useEffect(() => {
    setShown(PAGE)
  }, [deferred])

  const filterCount = activeFilterCount(filters)
  const anythingSet = filterCount > 0 || filters.query.trim() || filters.category !== 'all'
  const haveCount = deferred.have.length

  return (
    <Sheet title="Pick a recipe" onClose={onClose} wide>
      <div className="fh-picker__toolbar">
        <SearchField value={filters.query} onChange={(query) => setFilter({ query })} placeholder="Search recipes…" />
        <Button
          variant={showFilters ? 'secondary' : 'quiet'}
          icon="sliders-horizontal"
          aria-expanded={showFilters}
          onClick={() => setShowFilters((v) => !v)}
        >
          Filters{filterCount ? ` (${filterCount})` : ''}
        </Button>
      </div>

      <ChipRow>
        {CATEGORIES.map((c) => (
          <Chip
            key={c.id}
            active={filters.category === c.id}
            count={counts[c.id] ?? 0}
            onClick={() => setFilter({ category: c.id })}
          >
            {c.label}
          </Chip>
        ))}
      </ChipRow>

      {showFilters && (
        <RecipeFilters
          filters={filters}
          onChange={setFilters}
          tags={tags}
          hasIngredientNames={hasIngredientNames}
          favouritesReady={favouritesReady}
          methodReady={methodReady}
        />
      )}

      <div className="fh-recipes__section fh-recipes__resultbar">
        <span className="fh-recipes__count">
          {visible.length} recipe{visible.length === 1 ? '' : 's'}
          {anythingSet && (
            <button
              type="button"
              className="fh-recipes__clear"
              onClick={() => setFilters({ ...EMPTY_FILTERS, sort: filters.sort })}
            >
              Clear all
            </button>
          )}
        </span>
        <span className="fh-recipes__tools">
          <Select aria-label="Sort recipes" value={filters.sort} onChange={(e) => setFilter({ sort: e.target.value })}>
            {SORTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </Select>
        </span>
      </div>

      {loading && <p className="fh-loading">Loading…</p>}
      {loadError && (
        <div className="fh-notice fh-notice--danger">
          <Icon name="alert-circle" size={16} />
          {loadError}
        </div>
      )}
      {!loading && !loadError && visible.length === 0 && (
        <p className="fh-loading">No recipes match. Try fewer filters or another search.</p>
      )}

      <div className="fh-rows">
        {visible.slice(0, shown).map(({ recipe: r, haveMatched }) => {
          const meta = [
            haveCount && hasIngredientNames ? `Uses ${haveMatched} of ${haveCount}` : null,
            r.time,
            r.difficulty,
          ]
            .filter(Boolean)
            .join(' · ')
          return (
            <button key={r.id} className="fh-row" onClick={() => onPick(r)}>
              <span className="fh-row__lead">
                <Icon name={CATEGORIES.find((c) => c.id === r.category)?.icon ?? 'soup'} size={18} />
              </span>
              <span className="fh-row__body">
                <span className="fh-row__label">
                  {r.title}
                  {favourites?.has(r.id) && (
                    <Icon name="star" size={14} fill="currentColor" className="fh-picker__fav" label="Favourite" />
                  )}
                </span>
                {meta && <span className="fh-row__meta">{meta}</span>}
              </span>
            </button>
          )
        })}
      </div>

      {shown < visible.length && (
        <div style={{ textAlign: 'center', marginTop: 'var(--sp-5)' }}>
          <Button variant="quiet" onClick={() => setShown((n) => n + PAGE)}>
            Show more ({visible.length - shown} left)
          </Button>
        </div>
      )}
    </Sheet>
  )
}
