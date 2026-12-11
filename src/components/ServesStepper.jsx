import Icon from './ds/Icon.jsx'
import IconButton from './ds/IconButton.jsx'

const MIN = 1
const MAX = 50

// "– Serves 4 +", for scaling a recipe's ingredients while it's open.
export default function ServesStepper({ value, original, onChange }) {
  const changed = value !== original
  return (
    <span className="fh-recipedetail__fact fh-serves">
      <Icon name="users" size={14} />
      <IconButton
        icon="minus"
        label="Fewer servings"
        onClick={() => onChange(Math.max(MIN, value - 1))}
        disabled={value <= MIN}
      />
      <span className={`fh-serves__value${changed ? ' fh-serves__value--changed' : ''}`} aria-live="polite">
        Serves {value}
      </span>
      <IconButton
        icon="plus"
        label="More servings"
        onClick={() => onChange(Math.min(MAX, value + 1))}
        disabled={value >= MAX}
      />
      {changed && (
        <button type="button" className="fh-serves__reset" onClick={() => onChange(original)}>
          Reset to {original}
        </button>
      )}
    </span>
  )
}
