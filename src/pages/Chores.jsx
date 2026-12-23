import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../context/AuthContext.jsx'
import { displayName } from './accountData'
import { notify } from '../lib/notify'
import {
  FREQUENCIES,
  currentPeriodKey,
  fetchChores,
  createChore,
  updateChore,
  deleteChore,
  completeChore,
  uncompleteChore,
  fetchFamilyMembers,
} from './choresData'
import Button from '../components/ds/Button.jsx'
import IconButton from '../components/ds/IconButton.jsx'
import Icon from '../components/ds/Icon.jsx'
import Badge from '../components/ds/Badge.jsx'
import { Input, Select } from '../components/ds/Field.jsx'
import TickRow from '../components/ds/TickRow.jsx'
import { Chip, ChipRow } from '../components/ds/Chip.jsx'

const FREQUENCY_LABEL = Object.fromEntries(FREQUENCIES.map((f) => [f.id, f.label]))

export default function Chores() {
  const { user, isAdmin } = useAuth()
  const [chores, setChores] = useState([])
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [filter, setFilter] = useState('mine')
  const [showForm, setShowForm] = useState(false)
  const [title, setTitle] = useState('')
  const [assignedTo, setAssignedTo] = useState('')
  const [frequency, setFrequency] = useState('daily')
  const [editing, setEditing] = useState(null) // the chore being changed, or null when adding
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    load()
  }, [])

  function load() {
    setLoading(true)
    Promise.all([fetchChores(), fetchFamilyMembers()])
      .then(([c, m]) => {
        setChores(c)
        setMembers(m)
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }

  const memberName = useMemo(() => Object.fromEntries(members.map((m) => [m.id, displayName(m)])), [members])

  function closeForm() {
    setShowForm(false)
    setEditing(null)
    setTitle('')
    setAssignedTo('')
    setFrequency('daily')
  }

  function startEdit(chore) {
    setEditing(chore)
    setTitle(chore.title)
    setAssignedTo(chore.assigned_to ?? '')
    setFrequency(chore.frequency)
    setShowForm(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function handleSave(e) {
    e.preventDefault()
    if (!title.trim()) return
    setSaving(true)
    try {
      const fields = { title: title.trim(), assigned_to: assignedTo, frequency }
      const saved = editing ? await updateChore(editing.id, fields) : await createChore(fields)
      setChores((prev) => (editing ? prev.map((c) => (c.id === saved.id ? saved : c)) : [...prev, saved]))
      const newlyTheirs = saved.assigned_to && saved.assigned_to !== editing?.assigned_to
      if (newlyTheirs && saved.assigned_to !== user?.id) {
        notify({
          userId: saved.assigned_to,
          title: 'New chore',
          body: saved.title,
          url: '/chores',
        })
      }
      closeForm()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id) {
    const title = chores.find((c) => c.id === id)?.title
    if (!window.confirm(`Delete "${title}"?`)) return
    try {
      await deleteChore(id)
      setChores((prev) => prev.filter((c) => c.id !== id))
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleToggle(chore, done) {
    const period = currentPeriodKey(chore.frequency)
    setChores((prev) =>
      prev.map((c) => {
        if (c.id !== chore.id) return c
        const others = (c.chore_completions ?? []).filter((x) => x.period_key !== period)
        return {
          ...c,
          chore_completions: done
            ? [...others, { completed_by: user.id, period_key: period, completed_at: new Date().toISOString() }]
            : others,
        }
      })
    )
    try {
      if (done) await completeChore(chore.id, chore.frequency)
      else await uncompleteChore(chore.id, chore.frequency)
    } catch (err) {
      setError(err.message)
      load()
    }
  }

  const visible = chores.filter((c) => (filter === 'mine' ? !c.assigned_to || c.assigned_to === user?.id : true))

  const withStatus = visible.map((c) => {
    const period = currentPeriodKey(c.frequency)
    return { ...c, done: (c.chore_completions ?? []).some((x) => x.period_key === period) }
  })

  const toDo = withStatus.filter((c) => !c.done)
  const done = withStatus.filter((c) => c.done)

  return (
    <div>
      {error && (
        <div className="fh-notice fh-notice--danger">
          <Icon name="alert-circle" size={16} />
          {error}
        </div>
      )}

      <div className="fh-chores__toolbar">
        <ChipRow>
          <Chip active={filter === 'mine'} onClick={() => setFilter('mine')}>
            Mine
          </Chip>
          <Chip active={filter === 'all'} onClick={() => setFilter('all')}>
            Everyone
          </Chip>
        </ChipRow>
        <Button icon={showForm ? 'x' : 'plus'} variant={showForm ? 'quiet' : 'primary'} onClick={() => (showForm ? closeForm() : setShowForm(true))}>
          {showForm ? 'Cancel' : 'Add chore'}
        </Button>
      </div>

      {showForm && (
        <form onSubmit={handleSave} className="fh-chores__form">
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="What needs doing?"
            autoFocus
          />
          <Select value={assignedTo} onChange={(e) => setAssignedTo(e.target.value)}>
            <option value="">Anyone</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {displayName(m)}
              </option>
            ))}
          </Select>
          <Select value={frequency} onChange={(e) => setFrequency(e.target.value)}>
            {FREQUENCIES.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label}
              </option>
            ))}
          </Select>
          <Button type="submit" loading={saving}>
            {editing ? 'Save changes' : 'Save'}
          </Button>
        </form>
      )}

      {loading && <p className="fh-loading">Loading…</p>}

      {!loading && withStatus.length === 0 && (
        <div className="fh-empty">
          <span className="fh-empty__mark">
            <Icon name="list-checks" size={22} />
          </span>
          <p className="fh-empty__title">Nothing here</p>
          <p className="fh-empty__body">Add a chore above to get started.</p>
        </div>
      )}

      {!loading && toDo.length > 0 && (
        <div className="fh-rows">
          {toDo.map((chore) => (
            <ChoreRow
              key={chore.id}
              chore={chore}
              memberName={memberName}
              user={user}
              isAdmin={isAdmin}
              onToggle={handleToggle}
              onEdit={startEdit}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      {!loading && done.length > 0 && (
        <>
          <div className="fh-lists__group">
            <p className="fh-lists__grouplabel">Done ({done.length})</p>
          </div>
          <div className="fh-rows">
            {done.map((chore) => (
              <ChoreRow
                key={chore.id}
                chore={chore}
                memberName={memberName}
                user={user}
                isAdmin={isAdmin}
                onToggle={handleToggle}
                onEdit={startEdit}
              onDelete={handleDelete}
              />
            ))}
          </div>
        </>
      )}
    </div>
  )
}

function ChoreRow({ chore, memberName, user, isAdmin, onToggle, onEdit, onDelete }) {
  const canEdit = isAdmin || chore.created_by === user?.id
  const assigneeLabel = chore.assigned_to ? memberName[chore.assigned_to] ?? '…' : 'Anyone'

  return (
    <TickRow
      checked={chore.done}
      onToggle={() => onToggle(chore, !chore.done)}
      trail={
        canEdit ? (
          <>
            <IconButton icon="pencil" label={`Edit ${chore.title}`} onClick={() => onEdit(chore)} />
            <IconButton icon="trash-2" label={`Delete ${chore.title}`} onClick={() => onDelete(chore.id)} />
          </>
        ) : null
      }
    >
      {chore.title}
      <span className="fh-row__meta">
        {assigneeLabel} · <Badge>{FREQUENCY_LABEL[chore.frequency]}</Badge>
      </span>
    </TickRow>
  )
}
