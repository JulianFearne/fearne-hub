// The row a Supabase update().select() came back with. When the database's
// rules don't let you change a row, Supabase reports no error, it just
// changes nothing and returns no rows, so say so rather than look saved.
export function oneSaved(rows, error) {
  if (error) throw error
  if (!rows?.length) throw new Error("That change wasn't saved: you don't have permission to edit this.")
  return rows[0]
}
