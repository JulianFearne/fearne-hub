import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { CATEGORIES, fetchRecipes, fetchRecipe, addRecipe, deleteRecipe } from './recipesData'
import RecipeModal from '../components/RecipeModal.jsx'
import RecipeForm from '../components/RecipeForm.jsx'
import CookMode from '../components/CookMode.jsx'
import Card, { CardTitle, CardMeta } from '../components/ds/Card.jsx'
import Button from '../components/ds/Button.jsx'
import Icon from '../components/ds/Icon.jsx'
import SearchField from '../components/ds/SearchField.jsx'
import { Chip, ChipRow } from '../components/ds/Chip.jsx'

// With thousands of recipes, rendering every card at once makes the page
// slow to open and to filter, so the grid shows this many and adds more as
// the end of the list scrolls into view.
const RENDER_STEP = 60

function recipeMeta(r) {
  return [r.time, r.serves ? `serves ${r.serves}` : null, r.difficulty].filter(Boolean).join(', ')
}

export default function Recipes() {
  const { user } = useAuth()
  const [recipes, setRecipes] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)
  const [category, setCategory] = useState('all')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [cooking, setCooking] = useState(null)
  const [selectedError, setSelectedError] = useState(null)
  const [shown, setShown] = useState(RENDER_STEP)
  const sentinelRef = useRef(null)
  // Keeps typing responsive: filtering thousands of recipes runs at a lower
  // priority than the keystroke itself.
  const deferredSearch = useDeferredValue(search)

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
    return () => {
      cancelled = true
    }
  }, [])

  const counts = useMemo(() => {
    const c = { all: recipes.length }
    for (const cat of CATEGORIES) if (cat.id !== 'all') c[cat.id] = 0
    for (const r of recipes) if (r.category in c) c[r.category] += 1
    return c
  }, [recipes])

  // Lower-cased title and tags, worked out once per load rather than on
  // every keystroke.
  const searchText = useMemo(() => {
    const m = new Map()
    for (const r of recipes) m.set(r.id, [r.title, ...(r.tags || [])].join('\n').toLowerCase())
    return m
  }, [recipes])

  const visible = useMemo(() => {
    let list = recipes
    if (category !== 'all') list = list.filter((r) => r.category === category)
    const q = deferredSearch.trim().toLowerCase()
    if (q) list = list.filter((r) => searchText.get(r.id)?.includes(q))
    return list
  }, [recipes, category, deferredSearch, searchText])

  // Back to the first screenful whenever the filter changes.
  useEffect(() => {
    setShown(RENDER_STEP)
  }, [category, deferredSearch])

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

  async function handleAddRecipe(recipe) {
    const saved = await addRecipe(recipe)
    setRecipes((prev) => [saved, ...prev])
  }

  async function handleDelete(id) {
    await deleteRecipe(id)
    setRecipes((prev) => prev.filter((r) => r.id !== id))
    setSelected(null)
  }

  return (
    <div>
      <div className="fh-recipes__toolbar">
        <SearchField
          value={search}
          onChange={(v) => {
            setSearch(v)
            setCategory('all')
          }}
          placeholder="Search recipes…"
        />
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
            active={category === c.id}
            count={counts[c.id] ?? 0}
            onClick={() => {
              setCategory(c.id)
              setSearch('')
            }}
          >
            {c.label}
          </Chip>
        ))}
      </ChipRow>

      <div className="fh-recipes__section">
        <span />
        <span className="fh-recipes__count">
          {visible.length} recipe{visible.length === 1 ? '' : 's'}
        </span>
      </div>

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
          <p className="fh-empty__title">Nothing here yet</p>
          <p className="fh-empty__body">Add the first recipe for this category, or try a different search.</p>
        </div>
      )}

      {!loading && visible.length > 0 && (
        <div className="fh-recipes__grid">
          {visible.slice(0, shown).map((r) => {
            const cat = CATEGORIES.find((c) => c.id === r.category)
            return (
              <Card key={r.id} tile onClick={() => openRecipe(r)}>
                <span className="fh-recipes__mark">
                  <Icon name={cat?.icon ?? 'utensils'} size={18} />
                </span>
                <div>
                  <CardTitle>{r.title}</CardTitle>
                  <CardMeta>{recipeMeta(r) || cat?.label}</CardMeta>
                </div>
              </Card>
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
