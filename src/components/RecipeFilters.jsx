import { useState } from 'react'
import { DIFFICULTIES, TIME_LIMITS } from '../lib/recipeSearch'
import { Chip } from './ds/Chip.jsx'
import Icon from './ds/Icon.jsx'
import TermInput from './TermInput.jsx'

const TAGS_SHORT = 16
const TAGS_LONG = 80

// The "Filters" panel under the recipe search box. Every filter combines
// with the others and with the category chips.
export default function RecipeFilters({ filters, onChange, tags, hasIngredientNames, favouritesReady, methodReady }) {
  const [allTags, setAllTags] = useState(false)
  const set = (patch) => onChange({ ...filters, ...patch })
  const toggleTag = (key) =>
    set({ tags: filters.tags.includes(key) ? filters.tags.filter((t) => t !== key) : [...filters.tags, key] })

  // Selected tags stay visible even if they're outside the top list.
  const shownTags = tags.slice(0, allTags ? TAGS_LONG : TAGS_SHORT)
  for (const key of filters.tags) {
    if (!shownTags.some((t) => t.key === key)) shownTags.push({ key, label: key, count: 0 })
  }

  return (
    <div className="fh-filters">
      {!hasIngredientNames && (
        <p className="fh-filters__notice">
          <Icon name="info" size={14} />
          Ingredient search needs a one-off database update (recipe-search-migration.sql).
        </p>
      )}

      <div className="fh-filters__row">
        <label className="fh-filters__label" htmlFor="ff-have">
          Ingredients I have
        </label>
        <TermInput
          id="ff-have"
          terms={filters.have}
          onChange={(have) => set({ have })}
          placeholder="e.g. chicken, leek, cream"
          disabled={!hasIngredientNames}
        />
        <span className="fh-filters__hint">
          Press Enter or type a comma after each. Recipes using all of them come first, then ones missing one.
        </span>
      </div>

      <div className="fh-filters__row">
        <label className="fh-filters__label" htmlFor="ff-avoid">
          Leave out
        </label>
        <TermInput
          id="ff-avoid"
          terms={filters.avoid}
          onChange={(avoid) => set({ avoid })}
          placeholder="e.g. mushroom, nut"
          disabled={!hasIngredientNames}
        />
        <span className="fh-filters__hint">
          Hides any recipe with an ingredient containing these words. Always check the full list for allergies.
        </span>
      </div>

      <div className="fh-filters__row">
        <span className="fh-filters__label">Ready in</span>
        <div className="fh-filters__chips">
          <Chip active={!filters.time} onClick={() => set({ time: null })}>
            Any time
          </Chip>
          {TIME_LIMITS.map((t) => (
            <Chip key={t.id} active={filters.time === t.id} onClick={() => set({ time: filters.time === t.id ? null : t.id })}>
              {t.label}
            </Chip>
          ))}
        </div>
      </div>

      <div className="fh-filters__row">
        <span className="fh-filters__label">Difficulty</span>
        <div className="fh-filters__chips">
          <Chip active={!filters.difficulty} onClick={() => set({ difficulty: null })}>
            Any
          </Chip>
          {DIFFICULTIES.map((d) => (
            <Chip key={d} active={filters.difficulty === d} onClick={() => set({ difficulty: filters.difficulty === d ? null : d })}>
              {d}
            </Chip>
          ))}
        </div>
      </div>

      {shownTags.length > 0 && (
        <div className="fh-filters__row">
          <span className="fh-filters__label">Tags</span>
          <div className="fh-filters__chips">
            {shownTags.map((t) => (
              <Chip key={t.key} active={filters.tags.includes(t.key)} count={t.count || undefined} onClick={() => toggleTag(t.key)}>
                {t.label}
              </Chip>
            ))}
            {tags.length > TAGS_SHORT && (
              <button type="button" className="fh-filters__more" onClick={() => setAllTags((v) => !v)}>
                {allTags ? 'Fewer tags' : 'More tags'}
              </button>
            )}
          </div>
        </div>
      )}

      <div className="fh-filters__row">
        <span className="fh-filters__label">Also</span>
        <div className="fh-filters__chips">
          <Chip
            active={filters.favouritesOnly}
            disabled={!favouritesReady}
            onClick={() => set({ favouritesOnly: !filters.favouritesOnly })}
          >
            <Icon name="star" size={14} />
            Favourites only
          </Chip>
          <Chip
            active={filters.searchMethod}
            disabled={!methodReady}
            onClick={() => set({ searchMethod: !filters.searchMethod })}
          >
            Search the method too
          </Chip>
        </div>
        {(!favouritesReady || !methodReady) && (
          <span className="fh-filters__hint">
            {!favouritesReady && !methodReady
              ? 'Favourites and method search need'
              : !favouritesReady
                ? 'Favourites need'
                : 'Method search needs'}{' '}
            the same database update.
          </span>
        )}
        {methodReady && (
          <span className="fh-filters__hint">Finds words like "slow cooker" or "air fryer" in the steps.</span>
        )}
      </div>
    </div>
  )
}
