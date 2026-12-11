import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import {
  CATEGORIES,
  fetchRecipes,
  fetchRecipe,
  addRecipe,
  deleteRecipe,
  fetchFavouriteIds,
  addFavourite,
  removeFavourite,
  searchMethodIds,
} from './recipesData'
import {
  EMPTY_FILTERS,
  SORTS,
  activeFilterCount,
  buildIndex,
  filterRecipes,
  sortRecipes,
  splitWords,
  topTags,
} from '../lib/recipeSearch'
import RecipeModal from '../components/RecipeModal.jsx'
import RecipeForm from '../components/RecipeForm.jsx'
import RecipeFilters from '../components/RecipeFilters.jsx'
import CookMode from '../components/CookMode.jsx'
import Card, { CardTitle, CardMeta } from '../components/ds/Card.jsx'
import Button from '../components/ds/Button.jsx'
import Icon from '../components/ds/Icon.jsx'
import SearchField from '../components/ds/SearchField.jsx'
import { Select } from '../components/ds/Field.jsx'
import { Chip, ChipRow } from '../components/ds/Chip.jsx'

// With thousands of recipes, rendering every card at once makes the page
// slow to open and to filter, so the grid shows this many and adds more as
// the end of the list scrolls into view.
const RENDER_STEP = 60

// Filters survive leaving the page and coming back (for this browser tab).
const FILTERS_KEY = 'fh-recipe-filters'

function loadFilters() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(FILTERS_KEY))
    return saved ? { ...EMPTY_FILTERS, ...saved } : EMPTY_FILTERS
  } catch {
    return EMPTY_FILTERS
  }
}

const categoryLabel = (id) => CATEGORIES.find((c) => c.id === id)?.label || ''

function recipeMeta(r) {
  return [r.time, r.serves ? `serves ${r.serves}` : null, r.difficulty].filter(Boolean).join(', ')
}

export default function Recipes() {
  const { user } = useAuth()
  const [recipes, setRecipes] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)
  const [filters, setFilters] = useState(loadFilters)
  const [showFilters, setShowFilters] = useState(() => activeFilterCount(loadFilters()) > 0)
  const [favourites, setFavourites] = useState(null) // Set of ids, or null if not available
  const [favouritesReady, setFavouritesReady] = useState(false)
  const [favError, setFavError] = useState(null)
  const [methodIds, setMethodIds] = useState(null)
  const [methodReady, setMethodReady] = useState(true)
  const [selected, setSelected] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [cooking, setCooking] = useState(null)
  const [selectedError, setSelectedError] = useState(null)
  const [shown, setShown] = useState(RENDER_STEP)
  const sentinelRef = useRef(null)
  // Keeps typing responsive: filtering thousands of recipes runs at a lower
  // priority than the keystroke itself.
  const deferredFilters = useDeferredValue(filters)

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
        if (!cancelled) setLoadError(err.message)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    fetchFavouriteIds()
      .then((ids) => {
        if (cancelled) return
        setFavourites(ids ? new Set(ids) : null)
        setFavouritesReady(ids != null)
      })
      .catch(() => {
        if (!cancelled) setFavouritesReady(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  // Without the search migration the list has no ingredient names.
  const hasIngredientNames = recipes.length === 0 || recipes.some((r) => typeof r.ingredient_names === 'string')

  // "Search the method too": ask the server for recipes whose steps contain
  // every word, a moment after typing stops.
  const queryWords = useMemo(() => splitWords(deferredFilters.query), [deferredFilters.query])
  useEffect(() => {
    if (!filters.searchMethod || queryWords.length === 0) {
      setMethodIds(null)
      return
    }
    let cancelled = false
    const timer = setTimeout(() => {
      searchMethodIds(queryWords)
        .then((ids) => {
          if (cancelled) return
          if (ids == null) {
            setMethodReady(false)
            setMethodIds(null)
            setFilter({ searchMethod: false })
          } else setMethodIds(new Set(ids))
        })
        .catch(() => {
          if (!cancelled) setMethodIds(null)
        })
    }, 400)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [filters.searchMethod, queryWords])

  const index = useMemo(() => buildIndex(recipes, categoryLabel), [recipes])
  const tags = useMemo(() => topTags(recipes), [recipes])

  // Everything but the category first, so each category chip can show how
  // many recipes it would give with the other filters as they are.
  const { matched, words } = useMemo(
    () =>
      filterRecipes(
        recipes,
        index,
        // "Favourites only" can't apply until favourites have loaded.
        { ...deferredFilters, favouritesOnly: deferredFilters.favouritesOnly && favouritesReady },
        { methodIds, favourites }
      ),
    [recipes, index, deferredFilters, methodIds, favourites, favouritesReady]
  )

  const counts = useMemo(() => {
    const c = { all: matched.length }
    for (const cat of CATEGORIES) if (cat.id !== 'all') c[cat.id] = 0
    for (const { recipe } of matched) if (recipe.category in c) c[recipe.category] += 1
    return c
  }, [matched])

  const visible = useMemo(() => {
    const inCategory =
      deferredFilters.category === 'all' ? matched : matched.filter((m) => m.recipe.category === deferredFilters.category)
    return sortRecipes(inCategory, index, deferredFilters.sort, { words, query: deferredFilters.query })
  }, [matched, index, deferredFilters.category, deferredFilters.sort, deferredFilters.query, words])

  // Back to the first screenful whenever the results change.
  useEffect(() => {
    setShown(RENDER_STEP)
  }, [deferredFilters])

  // Render the next screenful as the end of the grid comes into view.
  useEffect(() => {
    const el = sentinelRef.current
    if (!el || shown >= visible.length) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) setShown((n) => n + RENDER_STEP)
      },
      { rootMargin: '600px 0px' }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [shown, visible.length])

  async function openRecipe(r) {
    setSelected(r)
    setSelectedError(null)
    if (Array.isArray(r.steps)) return
    try {
      const full = await fetchRecipe(r.id)
      setSelected((cur) => (cur?.id === full.id ? full : cur))
    } catch (err) {
      setSelectedError(err.message || 'That recipe did not load. Try again.')
    }
  }

  function surpriseMe() {
    if (visible.length === 0) return
    openRecipe(visible[Math.floor(Math.random() * visible.length)].recipe)
  }

  async function toggleFavourite(id) {
    if (!favouritesReady) return
    const on = favourites?.has(id)
    const flip = (add) =>
      setFavourites((prev) => {
        const next = new Set(prev)
        if (add) next.add(id)
        else next.delete(id)
        return next
      })
    flip(!on)
    setFavError(null)
    try {
      if (on) await removeFavourite(id)
      else await addFavourite(id)
    } catch (err) {
      flip(on)
      setFavError(`That favourite didn't save: ${err.message || 'unknown error'}.`)
    }
  }

  async function handleAddRecipe(recipe) {
    const saved = await addRecipe(recipe)
    setRecipes((prev) => [saved, ...prev])
  }

  async function handleDelete(id) {
    await deleteRecipe(id)
    setRecipes((prev) => prev.filter((r) => r.id !== id))
    setSelected(null)
  }

  const filterCount = activeFilterCount(filters)
  const anythingSet = filterCount > 0 || filters.query.trim() || filters.category !== 'all'
  const haveCount = deferredFilters.have.length

  return (
    <div>
      <div className="fh-recipes__toolbar">
        <SearchField
          value={filters.query}
          onChange={(query) => setFilter({ query })}
          placeholder="Search recipes…"
        />
        <Button
          variant={showFilters ? 'secondary' : 'quiet'}
          icon="sliders-horizontal"
          aria-expanded={showFilters}
          onClick={() => setShowFilters((v) => !v)}
        >
          Filters{filterCount ? ` (${filterCount})` : ''}
        </Button>
        <Button icon="plus" onClick={() => setShowForm(true)}>
          Add a recipe
        </Button>
        <Button as={Link} to="/import" variant="quiet" icon="share-2">
          Import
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
          methodReady={methodReady && hasIngredientNames}
        />
      )}

      <div className="fh-recipes__section fh-recipes__resultbar">
        <span className="fh-recipes__count">
          {visible.length} recipe{visible.length === 1 ? '' : 's'}
          {anythingSet && (
            <button type="button" className="fh-recipes__clear" onClick={() => setFilters({ ...EMPTY_FILTERS, sort: filters.sort })}>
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
          <Button variant="quiet" size="sm" icon="shuffle" onClick={surpriseMe} disabled={visible.length === 0}>
            Surprise me
          </Button>
        </span>
      </div>

      {favError && (
        <div className="fh-notice fh-notice--danger">
          <Icon name="alert-circle" size={16} />
          {favError}
        </div>
      )}

      {loading && <p className="fh-loading">Loading recipes…</p>}
      {loadError && (
        <div className="fh-notice fh-notice--danger">
          <Icon name="alert-circle" size={16} />
          {loadError}
        </div>
      )}

      {!loading && !loadError && visible.length === 0 && (
        <div className="fh-empty">
          <span className="fh-empty__mark">
            <Icon name="search-x" size={22} />
          </span>
          <p className="fh-empty__title">{recipes.length ? 'No recipes match' : 'Nothing here yet'}</p>
          <p className="fh-empty__body">
            {recipes.length
              ? 'Try fewer filters, a different category or another search.'
              : 'Add the first recipe, or import a file.'}
          </p>
        </div>
      )}

      {!loading && visible.length > 0 && (
        <div className="fh-recipes__grid">
          {visible.slice(0, shown).map(({ recipe: r, haveMatched }) => {
            const cat = CATEGORIES.find((c) => c.id === r.category)
            const starred = favourites?.has(r.id)
            const meta = [haveCount && hasIngredientNames ? `Uses ${haveMatched} of ${haveCount}` : null, recipeMeta(r) || cat?.label]
              .filter(Boolean)
              .join(' · ')
            return (
              <div key={r.id} className="fh-recipes__cell">
                <Card tile onClick={() => openRecipe(r)}>
                  <span className="fh-recipes__mark">
                    <Icon name={cat?.icon ?? 'utensils'} size={18} />
                  </span>
                  <div>
                    <CardTitle>{r.title}</CardTitle>
                    <CardMeta>{meta}</CardMeta>
                  </div>
                </Card>
                {favouritesReady && (
                  <button
                    type="button"
                    className={`fh-recipes__star${starred ? ' fh-recipes__star--on' : ''}`}
                    aria-pressed={starred ? 'true' : 'false'}
                    aria-label={starred ? `Remove ${r.title} from favourites` : `Add ${r.title} to favourites`}
                    onClick={() => toggleFavourite(r.id)}
                  >
                    <Icon name="star" size={18} fill={starred ? 'currentColor' : 'none'} />
                  </button>
                )}
              </div>
            )
          })}
        </div>
      )}

      {!loading && shown < visible.length && (
        <div ref={sentinelRef} style={{ textAlign: 'center', padding: 'var(--sp-7) 0' }}>
          <Button variant="quiet" onClick={() => setShown((n) => n + RENDER_STEP)}>
            Show more ({visible.length - shown} left)
          </Button>
        </div>
      )}

      {selected && (
        <RecipeModal
          key={selected.id}
          recipe={selected}
          canDelete={selected.created_by === user?.id}
          loadError={selectedError}
          favourite={favouritesReady ? !!favourites?.has(selected.id) : null}
          onToggleFavourite={() => toggleFavourite(selected.id)}
          onClose={() => setSelected(null)}
          onDelete={() => handleDelete(selected.id)}
          onCook={(serves) => {
            setCooking({ recipe: selected, serves })
            setSelected(null)
          }}
        />
      )}

      {showForm && <RecipeForm onClose={() => setShowForm(false)} onSubmit={handleAddRecipe} />}

      {cooking && <CookMode recipe={cooking.recipe} serves={cooking.serves} onExit={() => setCooking(null)} />}
    </div>
  )
}
