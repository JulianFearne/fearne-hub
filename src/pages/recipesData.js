import { supabase } from '../supabaseClient'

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
// when one is opened.
const SUMMARY_COLUMNS = 'id, title, category, serves, time, difficulty, tags, created_by, created_at'

// Supabase (PostgREST) caps each response at the project's max-rows setting,
// 1,000 by default, so a plain select silently drops the rest. This pages
// through with range() until a page comes back empty, which works whatever
// the cap is set to. id is a tie-breaker so rows sharing a created_at (a
// batch import) don't shift between pages.
const PAGE_SIZE = 1000

async function fetchAllPages(columns) {
  const rows = []
  for (let from = 0; ; ) {
    const { data, error } = await supabase
      .from('recipes')
      .select(columns)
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
export function fetchRecipes() {
  return fetchAllPages(SUMMARY_COLUMNS)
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
