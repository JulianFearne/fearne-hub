import { useDeferredValue, useEffect, useMemo, useState } from 'react'
import { CATEGORIES, fetchFavouriteIds, searchMethodIds } from '../pages/recipesData'
import { buildIndex, filterRecipes, sortRecipes, splitWords, topTags } from './recipeSearch'

const categoryLabel = (id) => CATEGORIES.find((c) => c.id === id)?.label || ''

// The signed-in person's starred recipes. favourites is a Set of ids;
// ready is false until they've loaded, or if the favourites table doesn't
// exist yet.
export function useFavourites() {
  const [favourites, setFavourites] = useState(null)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    let cancelled = false
    fetchFavouriteIds()
      .then((ids) => {
        if (cancelled) return
        setFavourites(ids ? new Set(ids) : null)
        setReady(ids != null)
      })
      .catch(() => {
        if (!cancelled) setReady(false)
      })
    return () => {
      cancelled = true
    }
  }, [])
  return { favourites, setFavourites, ready }
}

// Search, filters, category counts and sorting over the loaded recipe list,
// shared by the Recipes page and the meal planner's recipe picker.
//   filters / setFilters: the filter state (see EMPTY_FILTERS)
//   favourites / favouritesReady: from useFavourites
// Returns visible ([{ recipe, haveMatched }], sorted), counts per category,
// the top tags, and whether ingredient and method search are available.
export function useRecipeSearch(recipes, filters, setFilters, { favourites, favouritesReady }) {
  const [methodIds, setMethodIds] = useState(null)
  const [methodAvailable, setMethodAvailable] = useState(true)
  // Keeps typing responsive: filtering thousands of recipes runs at a lower
  // priority than the keystroke itself.
  const deferred = useDeferredValue(filters)

  // Without the search migration the list has no ingredient names.
  const hasIngredientNames = recipes.length === 0 || recipes.some((r) => typeof r.ingredient_names === 'string')

  // "Search the method too": ask the server for recipes whose steps contain
  // every word, a moment after typing stops.
  const queryWords = useMemo(() => splitWords(deferred.query), [deferred.query])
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
            setMethodAvailable(false)
            setMethodIds(null)
            setFilters((f) => ({ ...f, searchMethod: false }))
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
  }, [filters.searchMethod, queryWords, setFilters])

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
        { ...deferred, favouritesOnly: deferred.favouritesOnly && favouritesReady },
        { methodIds, favourites }
      ),
    [recipes, index, deferred, methodIds, favourites, favouritesReady]
  )

  const counts = useMemo(() => {
    const c = { all: matched.length }
    for (const cat of CATEGORIES) if (cat.id !== 'all') c[cat.id] = 0
    for (const { recipe } of matched) if (recipe.category in c) c[recipe.category] += 1
    return c
  }, [matched])

  const visible = useMemo(() => {
    const inCategory =
      deferred.category === 'all' ? matched : matched.filter((m) => m.recipe.category === deferred.category)
    return sortRecipes(inCategory, index, deferred.sort, { words, query: deferred.query })
  }, [matched, index, deferred.category, deferred.sort, deferred.query, words])

  return {
    visible,
    counts,
    tags,
    deferred,
    hasIngredientNames,
    methodReady: methodAvailable && hasIngredientNames,
  }
}
