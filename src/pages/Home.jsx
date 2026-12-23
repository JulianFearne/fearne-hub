import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { displayName } from './accountData'
import { fetchEvents, formatEventDate, formatEventTime, nextOccurrence } from './calendarData'
import { completeChore, currentPeriodKey, fetchChores, uncompleteChore } from './choresData'
import { fetchMealPlanEntries } from './mealPlanData'
import { localISO } from '../lib/dates'
import { getActiveEnrollment } from '../lib/workoutApi'
import { loadLive } from '../lib/workoutLive'
import MyGames, { useMyGames } from './games/online/MyGames'
import Button from '../components/ds/Button.jsx'
import Card from '../components/ds/Card.jsx'
import Icon from '../components/ds/Icon.jsx'
import TickRow from '../components/ds/TickRow.jsx'

// Today, on one screen: dinner, whose go it is, chores, what's coming up and
// your workout. Every part loads by itself and simply stays away if it has
// nothing to show or can't be reached, so one slow answer never holds up the
// rest.

const SHORTCUTS = [
  { to: '/planner', title: 'Meal plan', icon: 'utensils' },
  { to: '/lists/shopping', title: 'Shopping', icon: 'shopping-basket' },
  { to: '/calendar', title: 'Calendar', icon: 'calendar-days' },
  { to: '/chores', title: 'Chores', icon: 'list-checks' },
  // A standalone build in public/wardrobe/, outside the router, so a plain link.
  // Each person's wardrobe is private to them.
  { href: '/wardrobe/', title: 'Wardrobe', icon: 'shirt' },
  { to: '/games/scores', title: 'High scores', icon: 'trophy' },
]
const MAX_GAMES = 3
const MAX_EVENTS = 3

// Loads once, and again whenever you come back to the page.
function useLoaded(load) {
  const [value, setValue] = useState(null)
  useEffect(() => {
    let live = true
    const run = () =>
      load()
        .then((v) => live && setValue(v))
        .catch(() => {})
    const wake = () => document.visibilityState === 'visible' && run()
    run()
    document.addEventListener('visibilitychange', wake)
    return () => {
      live = false
      document.removeEventListener('visibilitychange', wake)
    }
  }, [load])
  return [value, setValue]
}

const todaysMeals = () => fetchMealPlanEntries(new Date(), new Date())

function greeting() {
  const hour = new Date().getHours()
  if (hour < 5) return 'Still up'
  if (hour < 12) return 'Good morning'
  return hour < 18 ? 'Good afternoon' : 'Good evening'
}

export default function Home() {
  const { user, profile } = useAuth()
  const { games } = useMyGames(user?.id)

  return (
    <div className="fh-home">
      <p className="fh-home__greet">
        {greeting()}, {displayName(profile, user?.email)}.
      </p>
      <p className="fh-home__sub">{new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p>

      <div className="fh-home__cols">
        <div>
          <Dinner />
          {games.length > 0 && (
            <Section title="Your games" to="/games" link="All games">
              <MyGames games={games.slice(0, MAX_GAMES)} />
            </Section>
          )}
          <ChoresToday userId={user?.id} />
        </div>
        <div>
          <ComingUp />
          <Workout />
          <Section title="Go to">
            <div className="fh-home__links">
              {SHORTCUTS.map((s) => {
                const Tag = s.to ? Link : 'a'
                return (
                  <Tag key={s.title} className="fh-home__link" {...(s.to ? { to: s.to } : { href: s.href })}>
                    <span className="fh-home__mark">
                      <Icon name={s.icon} size={20} />
                    </span>
                    {s.title}
                  </Tag>
                )
              })}
            </div>
          </Section>
        </div>
      </div>
    </div>
  )
}

function Section({ title, to, link, children }) {
  return (
    <section>
      <div className="fh-home__head">
        <h2 className="fh-home__section">{title}</h2>
        {to && (
          <Link to={to} className="fh-home__more">
            {link}
          </Link>
        )}
      </div>
      {children}
    </section>
  )
}

function Dinner() {
  const [entries] = useLoaded(todaysMeals)
  const of = (type) => (entries ?? []).filter((e) => e.meal_type === type && e.recipes).map((e) => e.recipes)
  const dinner = of('dinner')
  const earlier = [...of('breakfast'), ...of('lunch')]

  return (
    <Card variant="feature" className="fh-home__feature">
      <p className="fh-home__eyebrow">Tonight's dinner</p>
      <p className="fh-home__dish">
        {dinner.length ? dinner.map((r) => `${r.emoji ? `${r.emoji} ` : ''}${r.title}`).join(' and ') : entries ? 'Nothing planned yet' : "What's for dinner?"}
      </p>
      {earlier.length > 0 && <p className="fh-home__earlier">Also today: {earlier.map((r) => r.title).join(', ')}</p>}
      <div className="fh-home__actions">
        {dinner.length > 0 && (
          <Button as={Link} to={`/recipes?open=${dinner[0].id}`} variant="secondary" icon="chef-hat">
            Open recipe
          </Button>
        )}
        <Button as={Link} to="/planner" variant="onFeature" icon="calendar-days">
          {dinner.length ? "This week's meals" : 'Plan something'}
        </Button>
      </div>
    </Card>
  )
}

function ChoresToday({ userId }) {
  const [chores, setChores] = useLoaded(fetchChores)
  // Ticking one keeps it on the list, struck through, until you come back.
  const [ticked, setTicked] = useState([])

  const isDone = (c) => (c.chore_completions ?? []).some((x) => x.period_key === currentPeriodKey(c.frequency))
  const mine = (chores ?? []).filter((c) => !c.assigned_to || c.assigned_to === userId)
  const shown = mine.filter((c) => !isDone(c) || ticked.includes(c.id))
  if (!mine.length) return null

  async function toggle(chore) {
    const done = !isDone(chore)
    const period_key = currentPeriodKey(chore.frequency)
    const others = (chore.chore_completions ?? []).filter((x) => x.period_key !== period_key)
    const put = (completions) => setChores((all) => all.map((c) => (c.id === chore.id ? { ...c, chore_completions: completions } : c)))
    setTicked((ids) => [...ids, chore.id])
    put(done ? [...others, { period_key, completed_by: userId }] : others)
    try {
      await (done ? completeChore : uncompleteChore)(chore.id, chore.frequency)
    } catch {
      put(chore.chore_completions)
    }
  }

  return (
    <Section title="To do" to="/chores" link="All chores">
      {shown.length ? (
        <div className="fh-rows">
          {shown.map((c) => (
            <TickRow key={c.id} checked={isDone(c)} onToggle={() => toggle(c)}>
              {c.title}
            </TickRow>
          ))}
        </div>
      ) : (
        <p className="fh-home__clear">
          <Icon name="check-circle" size={18} /> All your chores are done.
        </p>
      )}
    </Section>
  )
}

function ComingUp() {
  const [events] = useLoaded(fetchEvents)
  const next = useMemo(() => {
    const today = localISO()
    return (events ?? [])
      .map((e) => ({ ...e, nextDate: nextOccurrence(e, today) }))
      .filter((e) => e.nextDate)
      .sort((a, b) => a.nextDate.localeCompare(b.nextDate) || (a.event_time || '').localeCompare(b.event_time || ''))
      .slice(0, MAX_EVENTS)
  }, [events])
  if (!next.length) return null

  return (
    <Section title="Coming up" to="/calendar" link="Calendar">
      <div className="fh-rows">
        {next.map((ev) => (
          <Link key={ev.id} to="/calendar" className="fh-row">
            <span className="fh-row__lead">
              <Icon name={ev.recurrence === 'yearly' ? 'sparkles' : 'calendar-days'} size={18} />
            </span>
            <span className="fh-row__body">
              <span className="fh-row__label">{ev.title}</span>
              <span className="fh-row__meta">
                {formatEventDate(ev.nextDate)}
                {ev.event_time && ` at ${formatEventTime(ev.event_time)}`}
              </span>
            </span>
          </Link>
        ))}
      </div>
    </Section>
  )
}

function Workout() {
  const [enrollment] = useLoaded(getActiveEnrollment)
  if (!enrollment?.workout_programs) return null
  const underWay = !!loadLive(enrollment.program_id).sessionId

  return (
    <Section title="Workout" to="/workouts/history" link="History">
      <div className="fh-rows">
        <Link to="/workouts/tracker" className="fh-row">
          <span className="fh-row__lead">
            <Icon name="dumbbell" size={18} />
          </span>
          <span className="fh-row__body">
            <span className="fh-row__label">{enrollment.workout_programs.name}</span>
            <span className="fh-row__meta">{underWay ? 'You have a session under way' : 'Start your next session'}</span>
          </span>
          <Icon name="chevron-right" size={18} />
        </Link>
      </div>
    </Section>
  )
}
