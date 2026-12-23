// Dates as YYYY-MM-DD on the clock of the person using the hub.
// (Date.toISOString() is always UTC, so just after midnight in summer it
// still says yesterday.)
export function localISO(date = new Date()) {
  const two = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`
}

export function addDays(date, days) {
  const d = new Date(date)
  d.setDate(d.getDate() + days)
  return d
}

// Whole days since 1 January 2026, the same number for everyone on a given
// calendar date. Used to pick the puzzle of the day.
export function dayNumber(date = new Date()) {
  return Math.round((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - Date.UTC(2026, 0, 1)) / 86400000)
}
