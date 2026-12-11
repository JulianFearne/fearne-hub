import { useState } from 'react'
import Icon from './ds/Icon.jsx'

// A text box that turns what you type into removable chips: type an
// ingredient, then Enter or a comma. Backspace in an empty box removes the
// last one.
export default function TermInput({ id, terms, onChange, placeholder, disabled }) {
  const [text, setText] = useState('')

  function add(raw) {
    const next = raw
      .split(',')
      .map((t) => t.trim().toLowerCase())
      .filter((t) => t && !terms.includes(t))
    if (next.length) onChange([...terms, ...next])
    setText('')
  }

  return (
    <div className={`fh-terms${disabled ? ' fh-terms--disabled' : ''}`}>
      {terms.map((t) => (
        <span key={t} className="fh-terms__chip">
          {t}
          <button type="button" aria-label={`Remove ${t}`} onClick={() => onChange(terms.filter((x) => x !== t))}>
            <Icon name="x" size={14} />
          </button>
        </span>
      ))}
      <input
        id={id}
        value={text}
        disabled={disabled}
        placeholder={terms.length ? '' : placeholder}
        onChange={(e) => {
          const v = e.target.value
          if (v.includes(',')) add(v)
          else setText(v)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            add(text)
          } else if (e.key === 'Backspace' && !text && terms.length) {
            onChange(terms.slice(0, -1))
          }
        }}
        onBlur={() => text.trim() && add(text)}
      />
    </div>
  )
}
