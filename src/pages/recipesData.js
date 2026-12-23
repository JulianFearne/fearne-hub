import { supabase } from '../supabaseClient'
import { oneSaved } from '../lib/saved'

// No emoji per the design system's content rules — categories carry a
// Lucide icon name instead, rendered through the Icon component.
// The order here is the display order (filter chips, the add-recipe form).
export const CATEGORIES = [
  { id: 'all',       label: 'All',             icon: 'utensils' },
  { id: 'breakfast', label: 'Breakfast',       icon: 'egg-fried' },
  { id: 'starter',   label: 'Starters',        icon: 'soup' },
  { id: 'main',      label: 'Mains',           icon: 'chef-hat' },
  { id: 'side',      label: 'Sides & Salads',  icon: 'salad' },
  { id: 'bread',     label: 'Breads',          icon: 'croissant' },
  { id: 'dessert',   label: 'Desserts',        icon: 'sparkles' },
  { id: 'snack',     label: 'Snacks',          icon: 'cookie' },
  { id: 'drink',     label: 'Drinks',          icon: 'cup-soda' },
  { id: 'basic',     label: 'Sauces & Basics', icon: 'cooking-pot' },
]

// Every id a recipe row may carry (`all` is only a UI filter).
export const RECIPE_CATEGORY_IDS = CATEGORIES.filter((c) => c.id !== 'all').map((c) => c.id)

// Columns the recipe list, the meal-planner picker and the import duplicate
// check need. The heavy columns (ingredients, steps, notes) are left out so
// loading thousands of recipes stays light; fetchRecipe() gets the full row
// when one is opened. ingredient_names is a generated column (lower-case
// names, one per line) added by _reference/recipe-search-migration.sql.
const BASE_COLUMNS = 'id, title, category, serves, time, difficulty, tags, created_by, created_at'
const SUMMARY_COLUMNS = `${BASE_COLUMNS}, ingredient_names`

// Postgres "undefined column" / "undefined table", or PostgREST not knowing
// about them yet: the search migration hasn't been run.
function isMissingSchema(error) {
  return ['42703', '42P01', 'PGRST204', 'PGRST205'].includes(error?.code)
}

// Supabase (PostgREST) caps each response at the project's max-rows setting,
// 1,000 by default, so a plain select silently drops the rest. This pages
// through with range() until a page comes back empty, which works whatever
// the cap is set to. id is a tie-breaker so rows sharing a created_at (a
// batch import) don't shift between pages.
const PAGE_SIZE = 1000

// `build` adds filters to each page's query.
async function fetchAllPages(columns, build = (q) => q) {
  const rows = []
  for (let from = 0; ; ) {
    const { data, error } = await build(supabase.from('recipes').select(columns))
      .order('created_at', { ascending: false })
      .order('id', { ascending: true })
      .range(from, from + PAGE_SIZE - 1)
    if (error) throw error
    if (!data || data.length === 0) break
    rows.push(...data)
    from += data.length
  }
  return rows
}

// Every recipe, summary columns only (no ingredients, steps or notes).
// Before the search migration has been run, ingredient_names doesn't exist:
// load without it, and the ingredient search says it needs the SQL.
export async function fetchRecipes() {
  try {
    return await fetchAllPages(SUMMARY_COLUMNS)
  } catch (err) {
    if (!isMissingSchema(err)) throw err
    const rows = await fetchAllPages(BASE_COLUMNS)
    return rows.map((r) => ({ ...r, ingredient_names: undefined }))
  }
}

// Ids of recipes whose method contains every word, searched on the server
// (method_text is a generated column from the search migration).
// Returns null if that column doesn't exist yet.
export async function searchMethodIds(words) {
  const clean = words.map((w) => w.replace(/[%_\\,()]/g, '')).filter(Boolean)
  if (clean.length === 0) return []
  try {
    const rows = await fetchAllPages('id', (q) =>
      clean.reduce((acc, w) => acc.ilike('method_text', `%${w}%`), q)
    )
    return rows.map((r) => r.id)
  } catch (err) {
    if (isMissingSchema(err)) return null
    throw err
  }
}

// ---------- favourites ----------

// The signed-in person's starred recipe ids, or null if the favourites table
// doesn't exist yet.
export async function fetchFavouriteIds() {
  const ids = []
  for (let from = 0; ; ) {
    const { data, error } = await supabase
      .from('recipe_favourites')
      .select('recipe_id')
      .order('recipe_id', { ascending: true })
      .range(from, from + PAGE_SIZE - 1)
    if (error) {
      if (isMissingSchema(error)) return null
      throw error
    }
    if (!data || data.length === 0) break
    ids.push(...data.map((r) => r.recipe_id))
    from += data.length
  }
  return ids
}

export async function addFavourite(recipeId) {
  const { error } = await supabase.from('recipe_favourites').insert([{ recipe_id: recipeId }])
  // Already starred (a double tap): fine.
  if (error && error.code !== '23505') throw error
}

export async function removeFavourite(recipeId) {
  const { error } = await supabase.from('recipe_favourites').delete().eq('recipe_id', recipeId)
  if (error) throw error
}

// One full recipe, for the detail sheet and Cook Mode.
export async function fetchRecipe(id) {
  const { data, error } = await supabase.from('recipes').select('*').eq('id', id).single()
  if (error) throw error
  return data
}

export async function addRecipe(recipe) {
  const { data: userData } = await supabase.auth.getUser()
  const { data, error } = await supabase
    .from('recipes')
    // The design system dropped emoji from the add-recipe form (no emoji,
    // per its content rules), but the `emoji` column still backs the meal
    // planner's embed until that page is migrated too — keep it filled in.
    .insert([{ emoji: '🍽️', ...recipe, created_by: userData.user.id }])
    .select()
    .single()
  if (error) throw error
  return data
}

// Needs the update policy from _reference/editing-migration.sql.
export async function updateRecipe(id, recipe) {
  const { data, error } = await supabase.from('recipes').update(recipe).eq('id', id).select()
  return oneSaved(data, error)
}

// Inserts many recipes in one request. A single insert statement is atomic,
// so a failed batch saves none of its rows.
export async function addRecipes(recipes, userId) {
  const rows = recipes.map((r) => ({ emoji: '🍽️', ...r, created_by: userId }))
  const { error } = await supabase.from('recipes').insert(rows)
  if (error) throw error
}

export async function currentUserId() {
  const { data, error } = await supabase.auth.getUser()
  if (error) throw error
  return data.user.id
}

// The key the import uses to spot a recipe that is already in the cookbook:
// title and category, trimmed and case-insensitive.
export function recipeKey(r) {
  return `${r.category}::${(r.title || '').trim().toLowerCase()}`
}

export async function deleteRecipe(id) {
  const { error } = await supabase.from('recipes').delete().eq('id', id)
  if (error) throw error
}

// Parses the friendly textarea format into ingredient objects.
// A line starting with "## " becomes a group header.
// Otherwise "Name | amount" (amount optional) becomes an ingredient.
export function parseIngredients(text) {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      if (line.startsWith('## ')) {
        return { group: line.slice(3).trim() }
      }
      const [name, amount] = line.split('|').map((s) => s?.trim())
      return { name, amount: amount || undefined }
    })
}

// The other way round, for editing a saved recipe.
export function ingredientsToText(ingredients) {
  return (ingredients || [])
    .map((i) => (i.group ? `## ${i.group}` : i.amount ? `${i.name} | ${i.amount}` : i.name))
    .join('\n')
}

export function parseSteps(text) {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
}

export function parseTags(text) {
  return text
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean)
}
