import { useMemo, useState } from 'react'
import { CATEGORIES } from '../pages/recipesData'
import { scaleIngredients } from '../lib/scaleRecipe'
import Sheet from './ds/Sheet.jsx'
import Button from './ds/Button.jsx'
import Icon from './ds/Icon.jsx'
import ServesStepper from './ServesStepper.jsx'

function catLabel(id) {
  return CATEGORIES.find((c) => c.id === id)?.label || id
}
function catIcon(id) {
  return CATEGORIES.find((c) => c.id === id)?.icon ?? 'utensils'
}

export default function RecipeModal({
  recipe,
  canEdit,
  onClose,
  onDelete,
  onEdit,
  onCook,
  loadError,
  favourite, // true / false, or null when favourites aren't available
  onToggleFavourite,
}) {
  // The recipe list loads summary rows only; the full recipe (ingredients,
  // steps, notes) arrives a moment after the sheet opens.
  const isFull = Array.isArray(recipe.steps)
  // Servings for this visit only: nothing is saved back to the recipe.
  const [serves, setServes] = useState(recipe.serves || null)
  const scaled = serves && recipe.serves && serves !== recipe.serves
  const ingredients = useMemo(
    () => scaleIngredients(recipe.ingredients, recipe.serves, serves),
    [recipe.ingredients, recipe.serves, serves]
  )
  return (
    <Sheet title={recipe.title} onClose={onClose} wide>
      <span className="fh-recipedetail__mark">
        <Icon name={catIcon(recipe.category)} size={26} />
      </span>
      <p className="fh-recipedetail__cat">{catLabel(recipe.category)}</p>
      <p className="fh-recipedetail__title">{recipe.title}</p>
      {favourite != null && (
        <Button
          variant="quiet"
          size="sm"
          className={`fh-recipedetail__fav${favourite ? ' fh-recipedetail__fav--on' : ''}`}
          aria-pressed={favourite ? 'true' : 'false'}
          onClick={onToggleFavourite}
        >
          <Icon name="star" size={16} fill={favourite ? 'currentColor' : 'none'} />
          {favourite ? 'Favourite' : 'Add to favourites'}
        </Button>
      )}

      <div className="fh-recipedetail__facts">
        {recipe.time && (
          <span className="fh-recipedetail__fact">
            <Icon name="clock" size={14} />
            {recipe.time}
          </span>
        )}
        {recipe.serves && <ServesStepper value={serves} original={recipe.serves} onChange={setServes} />}
        {recipe.difficulty && (
          <span className="fh-recipedetail__fact">
            <Icon name="sparkles" size={14} />
            {recipe.difficulty}
          </span>
        )}
      </div>

      {(recipe.tags || []).length > 0 && (
        <div className="fh-recipedetail__tags">
          {recipe.tags.map((t) => (
            <span className="fh-badge" key={t}>
              {t}
            </span>
          ))}
        </div>
      )}

      {recipe.steps?.length > 0 && (
        <Button variant="primary" icon="chef-hat" block onClick={() => onCook(serves)}>
          Start cooking
        </Button>
      )}

      {loadError && (
        <div className="fh-notice fh-notice--danger" style={{ marginTop: 'var(--sp-8)' }}>
          <Icon name="alert-circle" size={16} />
          {loadError}
        </div>
      )}

      {!isFull && !loadError && (
        <p className="fh-loading" style={{ marginTop: 'var(--sp-8)' }}>
          Loading recipe…
        </p>
      )}

      {isFull && (
        <div className="fh-recipedetail__cols" style={{ marginTop: 'var(--sp-8)' }}>
          <div>
            <p className="fh-recipedetail__h">Ingredients</p>
            {scaled && (
              <p className="fh-recipedetail__scalenote">
                Scaled from serves {recipe.serves} to serves {serves}, rounded to amounts you can measure. Check any
                amounts mentioned in the method.
              </p>
            )}
            {ingredients.map((i, idx) =>
              i.group ? (
                <p key={idx} className="fh-recipedetail__group">
                  {i.group}
                </p>
              ) : (
                <div key={idx} className="fh-recipedetail__ing">
                  <span>{i.name}</span>
                  {i.amount && (
                    <span>
                      {i.amount}
                      {i.scaled?.rounded && (
                        <span className="fh-recipedetail__rounded" title={`Exact amount: ${i.scaled.exact}`}>
                          rounded from {i.scaled.exact}
                        </span>
                      )}
                    </span>
                  )}
                </div>
              )
            )}
          </div>
          <div>
            <p className="fh-recipedetail__h">Method</p>
            {(recipe.steps || []).map((s, i) => (
              <div key={i} className="fh-recipedetail__step">
                <span className="fh-recipedetail__num">{i + 1}</span>
                <span>{s}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {recipe.notes && (
        <div className="fh-recipedetail__notes">
          <strong>Notes and tips</strong>
          {recipe.notes}
        </div>
      )}

      {canEdit && isFull && (
        <div className="fh-recipedetail__own">
          <Button variant="quiet" icon="pencil" onClick={onEdit}>
            Edit
          </Button>
          <Button
            variant="ghost"
            icon="trash-2"
            style={{ color: 'var(--danger)' }}
            onClick={() => window.confirm(`Delete "${recipe.title}"? This can't be undone.`) && onDelete()}
          >
            Delete
          </Button>
        </div>
      )}
    </Sheet>
  )
}
