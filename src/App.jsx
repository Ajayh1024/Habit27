import { lazy, Suspense, useEffect, useId, useMemo, useRef, useState } from 'react'
import {
  Activity, ArrowDownRight, ArrowLeft, ArrowRight, ArrowUp, ArrowUpRight, BarChart3, Bell, BookOpen,
  CalendarDays, Check, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, CircleHelp, Clock3, Cloud,
  Droplets, Flame, Grid2X2, GripVertical, Leaf, Minus, Moon, MoonStar, MoreHorizontal, NotebookPen, Pencil, Plus, RotateCcw, Settings2, Sparkles, Star, Sun, Sunrise, Sunset, Target,
  Trash2, TrendingUp, Wallet, X, Zap,
} from 'lucide-react'
import {
  Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from 'recharts'
import { calcSleepMinutes, countHabitOpportunities, DATA_REPLACED_EVENT, dateKey, defaultNotifications, defaultPlanner, formatDuration, formatINR, formatTime12h, getStreak, habitHasStarted, isHabitScheduledOn, loadData, monthlyStats, normalizeData, NOTIFICATION_TYPES, palette, percent, saveData, SYNC_NOW_EVENT, SYNC_STATUS_EVENT } from './data.js'
import SectionSkeleton from './Skeletons.jsx'
import PushSettings from './PushSettings.jsx'
import { checkDueReminders, getNotificationSupport } from './notifications.js'
import EmptyState from './EmptyState.jsx'
import { useLenis } from './useLenis.js'

const SleepTrackerPage = lazy(() => import('./SleepTracker.jsx'))
const SleepModal = lazy(() => import('./SleepTracker.jsx').then((m) => ({ default: m.SleepModal })))
const MoneyTrackerPage = lazy(() => import('./MoneyTracker.jsx'))
const JournalPage = lazy(() => import('./Journal.jsx'))
const LifePlannerPage = lazy(() => import('./LifePlanner.jsx'))
const LONG_SCROLL_VIEWS = ['dashboard', 'library', 'sleep', 'money', 'statistics', 'year', 'habits', 'planner']

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const CATEGORIES = ['Wellness', 'Movement', 'Learning', 'Mindful living', 'Personal', 'Work']
const BOOK_STATUSES = [
  { id: 'want', label: 'Want to read' },
  { id: 'reading', label: 'Reading' },
  { id: 'finished', label: 'Finished' },
]
const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: Grid2X2 },
  { id: 'library', label: 'Library', icon: BookOpen },
  { id: 'sleep', label: 'Sleep Tracker', icon: MoonStar },
  { id: 'money', label: 'Money Tracker', icon: Wallet },
  { id: 'journal', label: 'Journal', icon: NotebookPen },
  { id: 'planner', label: 'Life Planner', icon: CalendarDays },
  { id: 'habits', label: 'My habits', icon: CheckCircle2 },
  { id: 'statistics', label: 'Statistics', icon: BarChart3 },
  { id: 'year', label: 'Year overview', icon: Activity },
]

const monthCount = (year, month) => new Date(year, month + 1, 0).getDate()
const weekday = (year, month, day) => new Date(year, month, day).toLocaleDateString('en-US', { weekday: 'short' })
const longWeekday = (year, month, day) => new Date(year, month, day).toLocaleDateString('en-US', { weekday: 'long' })
const monthCoverage = (data, month, today = new Date()) => {
  const prefix = `2027-${String(month + 1).padStart(2, '0')}-`
  const recorded = Object.entries(data.records).reduce((latest, [key, ids]) => key.startsWith(prefix) && ids.length ? Math.max(latest, Number(key.slice(-2))) : latest, 0)
  if (today.getFullYear() === 2027 && month === today.getMonth()) {
    return Math.max(today.getDate(), recorded)
  }
  return monthCount(2027, month)
}
const getInitialMonth = () => {
  const now = new Date()
  return now.getFullYear() === 2027 ? now.getMonth() : 0
}
const getStreakDay = (month, today = new Date()) => (
  today.getFullYear() === 2027 && month === today.getMonth() ? today.getDate() : monthCount(2027, month)
)
const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

function reorderById(list, fromId, toId, insertAfter = false) {
  if (!Array.isArray(list) || !fromId || !toId || fromId === toId) return list
  const fromIdx = list.findIndex((item) => item.id === fromId)
  const toIdx = list.findIndex((item) => item.id === toId)
  if (fromIdx === -1 || toIdx === -1) return list
  const next = [...list]
  const [moved] = next.splice(fromIdx, 1)
  let insertAt = next.findIndex((item) => item.id === toId)
  if (insertAfter) insertAt += 1
  if (insertAt < 0) insertAt = next.length
  next.splice(insertAt, 0, moved)
  return next
}

function moveItemByOffset(list, id, delta) {
  const idx = list.findIndex((item) => item.id === id)
  const nextIdx = idx + delta
  if (idx === -1 || nextIdx < 0 || nextIdx >= list.length) return list
  const next = [...list]
  const [moved] = next.splice(idx, 1)
  next.splice(nextIdx, 0, moved)
  return next
}

function useToday() {
  const [today, setToday] = useState(() => new Date())
  useEffect(() => {
    const syncToday = () => {
      const now = new Date()
      setToday((current) => current.toDateString() === now.toDateString() ? current : now)
    }
    const timer = window.setInterval(syncToday, 60_000)
    window.addEventListener('focus', syncToday)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', syncToday)
    }
  }, [])
  return today
}

function BrandMark({ className = '' }) {
  return <span className={`brand-mark ${className}`.trim()} aria-hidden="true"><span /><span /><span /><span /></span>
}

function Ring({ value, size = 58, stroke = 5, color = '#347858', track = '#edf0e9', children }) {
  const r = (size - stroke) / 2
  const circumference = 2 * Math.PI * r
  return <div className="ring-wrap" style={{ width: size, height: size }}>
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={circumference * (1 - Math.max(0, Math.min(100, value)) / 100)} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
    </svg>
    <span className="ring-label">{children ?? `${value}%`}</span>
  </div>
}

function Sidebar({ view, setView, onSettings, onProfileClick, habitCount, displayName, workspaceName }) {
  return <aside className="sidebar">
    <a className="brand" href="#dashboard" onClick={(event) => { event.preventDefault(); setView('dashboard') }}>
      <BrandMark />
      <span className="brand-name">habit<span>27</span></span>
    </a>
    <div className="side-year"><span className="year-dot" /> YOUR YEAR <span className="year-pill">2027</span></div>
    <div className="side-label">WORKSPACE</div>
    <nav className="side-nav" aria-label="Main navigation">
      {navItems.map(({ id, label, icon: Icon }) => <button key={id} className={`nav-link ${view === id ? 'active' : ''}`} onClick={() => setView(id)}>
        <Icon size={17} strokeWidth={view === id ? 2.1 : 1.8} /><span>{label}</span>{id === 'habits' && <span className="nav-count">{habitCount}</span>}
      </button>)}
    </nav>
    <div className="sidebar-spacer" />
    <div className="sidebar-quote">
      <div className="quote-icon"><Sparkles size={15} /></div>
      <p>Small steps, repeated daily, become remarkable things.</p>
      <span>YOUR 2027 REMINDER</span>
    </div>
    <button className="nav-link settings-link" onClick={onSettings}><Settings2 size={17} /><span>Settings</span></button>
    <button className="profile-row" onClick={onProfileClick} aria-label="Edit profile and workspace name">
      <div className="avatar">{displayName.trim().charAt(0).toUpperCase() || 'H'}</div><div className="profile-copy"><b>{displayName.trim() || 'Your profile'}</b><span>{workspaceName || 'My workspace'}</span></div><MoreHorizontal size={18} className="profile-more" />
    </button>
  </aside>
}

function Topbar({ view, month, setMonth, onSettings, today }) {
  const title = { dashboard: 'Dashboard', library: 'Library', sleep: 'Sleep Tracker', money: 'Money Tracker', journal: 'Journal', planner: 'Life Planner', habits: 'My habits', statistics: 'Statistics', year: 'Year overview' }[view]
  const currentYear = today.getFullYear()
  const currentMonth = today.getMonth()
  const currentDay = today.getDate()
  return <header className="topbar">
    <div className="mobile-brand"><BrandMark className="small" /><b>habit<span>27</span></b></div>
    <div className="crumb"><span>2027</span><ChevronRight size={14} /><b>{title}</b></div>
    <div className="topbar-actions">
      <div className="date-stamp"><span className="date-dot" /> {longWeekday(currentYear, currentMonth, currentDay).toUpperCase()}, {MONTHS[currentMonth].toUpperCase()} {currentDay}</div>
      <button className="icon-button mobile-settings" aria-label="Settings" onClick={onSettings}><Settings2 size={18} /></button>
      <div className="month-switcher">
        <button aria-label="Previous month" onClick={() => setMonth((value) => (value + 11) % 12)}><ChevronLeft size={16} /></button>
        <span>{MONTHS[month]} <b>2027</b></span>
        <button aria-label="Next month" onClick={() => setMonth((value) => (value + 1) % 12)}><ChevronRight size={16} /></button>
      </div>
    </div>
  </header>
}

const primaryMobileTabs = [
  { id: 'dashboard', label: 'Home', icon: Grid2X2 },
  { id: 'habits', label: 'Habits', icon: CheckCircle2 },
  { id: 'journal', label: 'Journal', icon: NotebookPen },
  { id: 'money', label: 'Money', icon: Wallet },
]

const moreMobileItems = [
  { id: 'library', label: 'Library', desc: 'Books & reading shelf', icon: BookOpen },
  { id: 'sleep', label: 'Sleep Tracker', desc: 'Sleep room & nightly logs', icon: MoonStar },
  { id: 'planner', label: 'Life Planner', desc: 'Schedule & daily plans', icon: CalendarDays },
  { id: 'statistics', label: 'Statistics', desc: 'Consistency & insights', icon: BarChart3 },
  { id: 'year', label: 'Year overview', desc: 'Your 2027 heatmap', icon: Activity },
]

function MobileNav({ view, setView, onSettings }) {
  const [moreOpen, setMoreOpen] = useState(false)
  const isMoreActive = moreMobileItems.some((item) => item.id === view)

  useEffect(() => {
    if (!moreOpen) return undefined
    const onKey = (event) => {
      if (event.key === 'Escape') setMoreOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [moreOpen])

  const pick = (id) => {
    setMoreOpen(false)
    setView(id)
  }

  return (
    <>
      <nav className="mobile-nav" aria-label="Primary mobile navigation">
        {primaryMobileTabs.map(({ id, label, icon: Icon }) => (
          <button
            type="button"
            key={id}
            className={`mobile-tab ${view === id ? 'active' : ''}`}
            aria-current={view === id ? 'page' : undefined}
            onClick={() => { setMoreOpen(false); setView(id) }}
          >
            <span className="mobile-tab-icon"><Icon size={20} strokeWidth={view === id ? 2.2 : 1.8} /></span>
            <span className="mobile-tab-label">{label}</span>
          </button>
        ))}
        <button
          type="button"
          className={`mobile-tab ${isMoreActive || moreOpen ? 'active' : ''}`}
          aria-expanded={moreOpen}
          aria-haspopup="dialog"
          onClick={() => setMoreOpen((open) => !open)}
        >
          <span className="mobile-tab-icon"><MoreHorizontal size={20} strokeWidth={isMoreActive || moreOpen ? 2.2 : 1.8} /></span>
          <span className="mobile-tab-label">More</span>
        </button>
      </nav>

      {moreOpen && (
        <div
          className="mobile-sheet-backdrop"
          onMouseDown={(event) => event.target === event.currentTarget && setMoreOpen(false)}
        >
          <div className="mobile-sheet" data-lenis-prevent role="dialog" aria-modal="true" aria-label="More pages">
            <div className="mobile-sheet-handle" aria-hidden="true" />
            <div className="mobile-sheet-header">
              <b>More</b>
              <button type="button" className="mobile-sheet-close" aria-label="Close menu" onClick={() => setMoreOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="mobile-sheet-list">
              {moreMobileItems.map(({ id, label, desc, icon: Icon }) => (
                <button
                  type="button"
                  key={id}
                  className={`mobile-sheet-item ${view === id ? 'active' : ''}`}
                  onClick={() => pick(id)}
                >
                  <span className="mobile-sheet-icon"><Icon size={18} /></span>
                  <span className="mobile-sheet-copy">
                    <b>{label}</b>
                    <small>{desc}</small>
                  </span>
                  <ChevronRight size={16} className="mobile-sheet-chev" />
                </button>
              ))}
              <button
                type="button"
                className="mobile-sheet-item"
                onClick={() => { setMoreOpen(false); onSettings?.() }}
              >
                <span className="mobile-sheet-icon"><Settings2 size={18} /></span>
                <span className="mobile-sheet-copy">
                  <b>Settings</b>
                  <small>Theme, profile, sync &amp; reminders</small>
                </span>
                <ChevronRight size={16} className="mobile-sheet-chev" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

function Intro({ view, month, stats, onAddHabit, onAddSleep }) {
  const copy = {
    dashboard: ['A little better, every day.', 'Your habits are the quiet architecture of your life.'],
    habits: ['Make room for what matters.', 'Choose the routines you want to make part of your year.'],
    statistics: ['Your consistency, in focus.', 'Every check-in tells a story of showing up.'],
    year: ['A year of small wins.', 'Look back at the patterns you’re building, one day at a time.'],
    library: ['Make room for good books.', 'Track the stories and ideas shaping your year, one page at a time.'],
    sleep: ['Rest well, rise steady.', 'Track your nightly rhythm and give your mind room to recover.'],
    money: ['Every rupee, accounted for.', 'A calm student money tracker for pocket money, UPI spends, and goals.'],
    journal: ['Write it down, keep it close.', 'A quiet hardcover space for your thoughts, gratitude, and 2027 story.'],
    planner: ['Plan your days with calm.', 'Monthly, weekly, and daily schedule linked with your habits and goals.'],
  }[view]
  return <div className="page-intro">
    <div><div className="eyebrow"><span className="eyebrow-line" /> {view === 'year' ? 'YOUR 2027 IN REVIEW' : `${MONTHS[month].toUpperCase()} · 2027`}</div><h1>{copy[0]}</h1><p>{copy[1]}</p></div>
    {view === 'habits' && <button className="button-primary" onClick={onAddHabit}><Plus size={16} /> New habit</button>}
    {view === 'sleep' && <button className="button-primary" onClick={onAddSleep}><Plus size={16} /> Log sleep</button>}
  </div>
}

function OverviewStrip({ data, month, stats }) {
  const goals = data.goals[`2027-${String(month + 1).padStart(2, '0')}`] || []
  const checkedGoals = goals.filter((goal) => goal.done).length
  const cards = [
    { label: 'MONTHLY PROGRESS', value: `${stats.rate}%`, detail: `${stats.completed} of ${stats.possible} check-ins`, icon: TrendingUp, color: 'sage', trend: '+4.2%' },
    { label: 'ACTIVE HABITS', value: stats.activeHabits, detail: `${data.habits.length} total in your list`, icon: Target, color: 'green', trend: 'this month' },
    { label: 'DAYS IN MOTION', value: stats.activeDays, detail: `out of ${monthCount(2027, month)} days`, icon: Zap, color: 'amber', trend: `${percent(stats.activeDays, monthCount(2027, month))}%` },
    { label: 'MONTHLY GOALS', value: goals.length ? `${checkedGoals}/${goals.length}` : '0', detail: goals.length ? `${percent(checkedGoals, goals.length)}% complete` : 'No goals added yet', icon: CheckCircle2, color: 'blue', trend: 'view goals' },
  ]
  return <section className="overview-strip">
    {cards.map(({ label, value, detail, icon: Icon, color, trend }, index) => <div className={`metric-card metric-${color}`} key={label}>
      <div className="metric-top"><span>{label}</span><span className="metric-icon"><Icon size={16} /></span></div>
      <div className="metric-value-row"><strong>{value}</strong>{index === 0 && <Ring value={stats.rate} size={27} stroke={3} color="#6c9871" track="#edf1e9"><span /></Ring>}<span className={`metric-trend ${index === 0 ? 'positive' : ''}`}>{index === 0 && <ArrowUpRight size={12} />}{trend}</span></div>
      <div className="metric-detail">{detail}</div>
    </div>)}
  </section>
}

function TrackingGrid({ data, month, todayDay, toggleCell, onEditHabit, onReorderHabits }) {
  const habits = data.habits.filter((habit) => habit.active)
  const [dragState, setDragState] = useState({ fromId: null, overId: null, after: false })
  const clearDrag = () => setDragState({ fromId: null, overId: null, after: false })
  const days = monthCount(2027, month)
  const dayTotals = Array.from({ length: days }, (_, index) => {
    const key = dateKey(2027, month, index + 1)
    return (data.records[key] || []).filter((id) => habits.some((habit) => habit.id === id && habitHasStarted(habit, key))).length
  })
  const weekGroups = []
  for (let start = 1; start <= days; start += 7) weekGroups.push({ start, end: Math.min(start + 6, days) })
  return <section className="card tracker-card">
    <div className="card-heading tracker-heading">
      <div><div className="section-kicker"><BrandMark className="tiny-mark" /> YOUR ROUTINE</div><h2>Daily rhythm</h2><p>A month of showing up, one square at a time.</p></div>
      <div className="tracker-heading-right"><div className="tracker-legend"><span className="legend-complete" /> Complete<span className="legend-empty" /> To do</div><span className="more-button" aria-hidden="true"><MoreHorizontal size={19} /></span></div>
    </div>
    <div className="tracker-scroll" data-lenis-prevent>
      <div className="tracker-grid" style={{ '--days': days }}>
        <div className="grid-corner"><span>HABIT</span><small>DAILY CHECK-IN</small></div>
        {Array.from({ length: days }, (_, index) => <div className={`day-head ${index + 1 === todayDay ? 'today' : ''}`} key={index}>
          <span>{weekday(2027, month, index + 1)}</span><b>{index + 1}</b>
        </div>)}
        {habits.map((habit) => <HabitGridRow
          key={habit.id}
          habit={habit}
          month={month}
          days={days}
          todayDay={todayDay}
          data={data}
          toggleCell={toggleCell}
          onEditHabit={onEditHabit}
          dragState={dragState}
          onDragStartHabit={(id) => setDragState({ fromId: id, overId: null, after: false })}
          onDragOverHabit={(id, after) => setDragState((cur) => (cur.fromId && (cur.overId !== id || cur.after !== after) ? { ...cur, overId: id, after } : cur))}
          onDropHabit={(targetId, after) => {
            if (dragState.fromId && targetId && dragState.fromId !== targetId) onReorderHabits?.(dragState.fromId, targetId, after)
            clearDrag()
          }}
          onDragEndHabit={clearDrag}
        />)}
        <div className="total-label"><span>TOTAL DONE</span><b>of {habits.length}</b></div>
        {dayTotals.map((total, index) => <div className={`day-total ${total === habits.length && total > 0 ? 'all-done' : ''}`} key={index}>{total}</div>)}
      </div>
    </div>
    <div className="tracker-footer">
      <div className="week-summary"><span className="week-summary-label">WEEKLY PACE</span>{weekGroups.map((week, index) => {
        const completed = dayTotals.slice(week.start - 1, week.end).reduce((sum, count) => sum + count, 0)
        const possible = Math.max(habits.length * (week.end - week.start + 1), 1)
        return <div key={index} className="week-item"><div className="week-track"><span style={{ width: `${percent(completed, possible)}%` }} /></div><span>W{index + 1}</span></div>
      })}</div>
      <div className="grid-note"><span className="note-check"><Check size={11} /></span> Every mark is progress.</div>
    </div>
  </section>
}

function HabitGridRow({ habit, month, days, todayDay, data, toggleCell, onEditHabit, dragState, onDragStartHabit, onDragOverHabit, onDropHabit, onDragEndHabit }) {
  const isDragging = dragState?.fromId === habit.id
  const isOver = dragState?.overId === habit.id && dragState?.fromId && dragState.fromId !== habit.id
  const dropClass = isOver ? (dragState.after ? 'habit-grid-drop-after' : 'habit-grid-drop-before') : ''
  return <>
    <button
      className={`habit-grid-name ${isDragging ? 'is-dragging' : ''} ${dropClass}`}
      draggable
      onDragStart={(event) => {
        event.dataTransfer.effectAllowed = 'move'
        event.dataTransfer.setData('text/plain', habit.id)
        onDragStartHabit?.(habit.id)
      }}
      onDragOver={(event) => {
        if (!dragState?.fromId || dragState.fromId === habit.id) return
        event.preventDefault()
        event.dataTransfer.dropEffect = 'move'
        const rect = event.currentTarget.getBoundingClientRect()
        onDragOverHabit?.(habit.id, event.clientY > rect.top + rect.height / 2)
      }}
      onDrop={(event) => {
        event.preventDefault()
        const rect = event.currentTarget.getBoundingClientRect()
        onDropHabit?.(habit.id, event.clientY > rect.top + rect.height / 2)
      }}
      onDragEnd={onDragEndHabit}
      onClick={() => onEditHabit(habit)}
      title="Click to edit or drag to reorder"
    >
      <span className="habit-dot" style={{ background: habit.color }} /><span className="habit-name-text"><b>{habit.name}</b><small>{habit.category}</small></span><ChevronDown size={12} className="habit-chevron" />
    </button>
    {Array.from({ length: days }, (_, index) => {
      const key = dateKey(2027, month, index + 1)
      const available = habitHasStarted(habit, key)
      const complete = available && (data.records[key] || []).includes(habit.id)
      return <button key={key} disabled={!available} className={`check-cell ${complete ? 'checked' : ''} ${!available ? 'not-started' : ''} ${index + 1 === todayDay ? 'today-cell' : ''}`} aria-label={`${habit.name}, ${MONTHS[month]} ${index + 1}, ${available ? complete ? 'complete' : 'incomplete' : 'not started'}`} onClick={() => toggleCell(key, habit.id)}>
        {complete && <Check size={11} strokeWidth={2.8} />}
      </button>
    })}
  </>
}

function GoalsCard({ goals, month, onAdd, onEdit, onToggle, onDelete }) {
  const completed = goals.filter((goal) => goal.done).length
  return <section className="card goals-card">
    <div className="card-heading compact-heading"><div><div className="section-kicker">INTENTIONS</div><h2>Monthly goals</h2></div><button className="round-add" aria-label="Add monthly goal" onClick={onAdd}><Plus size={16} /></button></div>
    <div className="goal-progress"><div className="goal-progress-copy"><b>{completed} of {goals.length}</b><span>intentions complete</span></div><Ring value={percent(completed, goals.length)} size={43} stroke={4}><Check size={14} /></Ring></div>
    <div className="goal-list">
      {goals.map((goal, index) => <div className={`goal-row ${goal.done ? 'done' : ''}`} key={goal.id}>
        <button className="goal-check" onClick={() => onToggle(goal.id)} aria-label={goal.done ? 'Mark goal incomplete' : 'Complete goal'}>{goal.done && <Check size={12} />}</button>
        <button className="goal-title" onClick={() => onEdit(goal)}>{goal.title}</button>
        <button className="goal-menu" onClick={() => onDelete(goal)} aria-label="Delete goal"><MoreHorizontal size={15} /></button>
      </div>)}
      {!goals.length && <div className="empty-goals"><Target size={19} /><span>No goals for {MONTHS[month]} yet.</span><button onClick={onAdd}>Add your first goal</button></div>}
    </div>
    <button className="text-action" onClick={onAdd}><Plus size={14} /> Add an intention</button>
  </section>
}

function WeekChart({ data, month }) {
  const [range, setRange] = useState('This month')
  const habits = data.habits.filter((habit) => habit.active)
  const days = range === 'This month' ? monthCoverage(data, month) : monthCount(2027, month)
  const chart = range === 'This month'
    ? Array.from({ length: Math.ceil(days / 7) }, (_, index) => {
      const start = index * 7 + 1; const end = Math.min(start + 6, days)
      const completed = Array.from({ length: end - start + 1 }, (_, offset) => { const key = dateKey(2027, month, start + offset); return (data.records[key] || []).filter((id) => habits.some((habit) => habit.id === id && habitHasStarted(habit, key))).length }).reduce((a, b) => a + b, 0)
      const possible = countHabitOpportunities(habits, 2027, month, end) - countHabitOpportunities(habits, 2027, month, start - 1)
      return { name: `W${index + 1}`, value: percent(completed, possible) }
    })
    : Array.from({ length: month + 1 }, (_, index) => {
      const throughDay = index === month ? monthCoverage(data, index) : monthCount(2027, index)
      const completed = Array.from({ length: throughDay }, (_, offset) => { const key = dateKey(2027, index, offset + 1); return (data.records[key] || []).filter((id) => habits.some((habit) => habit.id === id && habitHasStarted(habit, key))).length }).reduce((a, b) => a + b, 0)
      return { name: SHORT_MONTHS[index], value: percent(completed, countHabitOpportunities(habits, 2027, index, throughDay)) }
    })
  const average = chart.length ? Math.round(chart.reduce((a, b) => a + b.value, 0) / chart.length) : 0
  return <section className="card week-chart-card">
    <div className="card-heading compact-heading"><div><div className="section-kicker">STEADY OVER TIME</div><h2>{range === 'This month' ? 'Weekly progress' : 'Monthly progress'}</h2></div><label className="range-select"><select aria-label="Progress chart range" value={range} onChange={(event) => setRange(event.target.value)}><option>This month</option><option>Year to date</option></select><ChevronDown size={13} /></label></div>
    <div className="chart-area weekly-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={chart} margin={{ top: 12, right: 4, left: -26, bottom: 0 }} barSize={20}>
      <CartesianGrid vertical={false} stroke="#edf0eb" strokeDasharray="3 5" />
      <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill: '#99a097', fontSize: 10, fontFamily: 'DM Sans' }} dy={8} />
      <YAxis domain={[0, 100]} ticks={[0, 50, 100]} tickLine={false} axisLine={false} tick={{ fill: '#a5aaa2', fontSize: 9 }} tickFormatter={(v) => `${v}%`} />
      <Tooltip cursor={{ fill: 'rgba(116, 150, 120, 0.12)' }} content={<ChartTip suffix="% complete" />} />
      <Bar dataKey="value" radius={[5, 5, 2, 2]}>{chart.map((entry, index) => <Cell key={index} fill={index === chart.length - 1 ? '#347858' : '#b5c9ae'} />)}</Bar>
    </BarChart></ResponsiveContainer></div>
    <div className="chart-caption"><span className="caption-dot" /> Average completion per {range === 'This month' ? 'week' : 'month'} <b>{average}%</b></div>
  </section>
}

function ChartTip({ active, payload, label, suffix = '' }) {
  if (!active || !payload?.length) return null
  return <div className="chart-tooltip"><span>{label}</span><b>{payload[0].value}{suffix.includes('%') ? '%' : ''}</b>{suffix && <small>{suffix.replace('%', '').trim()}</small>}</div>
}

function dashSkyPeriod(date = new Date()) {
  const h = date.getHours()
  if (h >= 5 && h < 11) return 'morning'
  if (h >= 11 && h < 17) return 'afternoon'
  if (h >= 17 && h < 20) return 'evening'
  return 'night'
}

function dashCountWords(text) {
  const t = String(text || '').trim()
  return t ? t.split(/\s+/).length : 0
}

function dashJournalStreak(entries) {
  const filled = Object.keys(entries || {}).filter((k) => {
    const e = entries[k]
    return e && (e.title?.trim() || e.body?.trim() || (e.gratitude || []).some((g) => g.trim()) || (e.tags || []).length || (e.photoIds || []).length || e.bookmark || e.favorite)
  }).sort()
  if (!filled.length) return 0
  const set = new Set(filled)
  let streak = 0
  let cursor = filled[filled.length - 1]
  while (set.has(cursor)) {
    streak += 1
    const [y, m, d] = cursor.split('-').map(Number)
    const prev = new Date(y, m - 1, d - 1)
    cursor = dateKey(prev.getFullYear(), prev.getMonth(), prev.getDate())
  }
  return streak
}

function DashboardShowcase({ data, today, setView }) {
  const books = data.books || []
  const readingBooks = books.filter((b) => b.status === 'reading')
  const finishedBooks = books.filter((b) => b.status === 'finished')
  const pagesRead = books.reduce((sum, b) => sum + (Number(b.currentPage) || 0), 0)
  const spotlightBook = readingBooks[0] || books[0] || null
  const spotlightProgress = spotlightBook ? bookProgress(spotlightBook) : 0
  const shelfSpines = (books.length ? books.slice(0, 6) : palette.slice(0, 5).map((c, idx) => ({ id: `p-${idx}`, color: c, totalPages: 220 + idx * 35 })))

  const sleepLogs = data.sleepLogs || []
  const latestSleep = [...sleepLogs].sort((a, b) => (b.date || '').localeCompare(a.date || ''))[0] || null
  const sleepGoalHours = Number(data.settings?.sleepGoalHours) || 8
  const latestMins = latestSleep ? (Number(latestSleep.durationMinutes) || calcSleepMinutes(latestSleep.bedtime, latestSleep.wakeTime)) : 0
  const sleepPct = latestSleep ? Math.min(100, Math.round((latestMins / Math.max(sleepGoalHours * 60, 1)) * 100)) : 0
  const skyPeriod = dashSkyPeriod(today)

  const entries = data.journal?.entries || {}
  const notesCount = Array.isArray(data.journal?.notes) ? data.journal.notes.length : 0
  const filledKeys = Object.keys(entries).filter((k) => {
    const e = entries[k]
    return e && (e.title?.trim() || e.body?.trim() || (e.gratitude || []).some((g) => g.trim()) || (e.tags || []).length || (e.photoIds || []).length || e.bookmark || e.favorite)
  }).sort()
  const totalWords = filledKeys.reduce((sum, k) => {
    const e = entries[k]
    return sum + dashCountWords(e.title) + dashCountWords(e.body) + (e.gratitude || []).reduce((s, g) => s + dashCountWords(g), 0)
  }, 0)
  const jStreak = dashJournalStreak(entries)
  const todayKey = dateKey(today.getFullYear(), today.getMonth(), today.getDate())
  const latestEntry = entries[todayKey] || (filledKeys.length ? entries[filledKeys[filledKeys.length - 1]] : null)
  const entrySnippet = latestEntry?.title?.trim() || latestEntry?.body?.trim().slice(0, 44) || ''

  const money = data.money || {}
  const mTx = Array.isArray(money.transactions) ? money.transactions : []
  const mGoals = Array.isArray(money.savingsGoals) ? money.savingsGoals : []
  const mLoans = Array.isArray(money.loans) ? money.loans : []
  const monthPrefix = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`
  const mReceived = mTx.filter((t) => t.type === 'income').reduce((s, t) => s + (Number(t.amount) || 0), 0)
  const mSpent = mTx.filter((t) => t.type === 'expense').reduce((s, t) => s + (Number(t.amount) || 0), 0)
  const mMonthSpent = mTx.filter((t) => t.type === 'expense' && t.date?.startsWith(monthPrefix)).reduce((s, t) => s + (Number(t.amount) || 0), 0)
  const mSaved = mGoals.reduce((s, g) => s + (Number(g.savedAmount) || 0), 0)
  let mLent = 0
  let mBorrowed = 0
  let mActiveLoans = 0
  mLoans.forEach((loan) => {
    const rem = loan.settled ? 0 : Math.max(0, (Number(loan.amount) || 0) - (Number(loan.paidAmount) || 0))
    if (rem > 0.004) {
      mActiveLoans += 1
      if (loan.direction === 'lent') mLent += rem
      else mBorrowed += rem
    }
  })
  const mBalance = mReceived - mSpent - mSaved + mBorrowed - mLent
  const mMonthlyLimit = Number(money.budgets?.monthlyLimit) || 0
  const mBudgetPct = mMonthlyLimit > 0 ? Math.min(100, percent(mMonthSpent, mMonthlyLimit)) : 0
  const mBarPct = mMonthlyLimit > 0 ? mBudgetPct : (mReceived > 0 ? Math.min(100, percent(mSpent + mSaved, mReceived)) : 0)

  return <section className="dash-quick-row" aria-label="Library, Sleep Tracker, Money Tracker, and Journal">
    {/* 1. LIBRARY */}
    <button type="button" className="card dash-qcard dash-q-library" onClick={() => setView('library')}>
      <div className="dash-q-top">
        <div className="dash-q-label">
          <span className="dash-spot-icon lib"><BookOpen size={14} /></span>
          <div>
            <b>Library</b>
            <span>{readingBooks.length} reading · {finishedBooks.length} finished</span>
          </div>
        </div>
        <div className="dash-q-art-shelf" aria-hidden="true">
          <div className="dash-q-spines">
            {shelfSpines.map((book, idx) => (
              <i
                key={book.id}
                style={{
                  '--sp-color': book.color || palette[idx % palette.length],
                  '--sp-h': `${20 + ((Number(book.totalPages) || 220) + idx * 13) % 16}px`,
                  '--s': idx,
                }}
              />
            ))}
          </div>
          <span className="dash-q-plank" />
        </div>
      </div>

      <div className="dash-q-stat">
        <strong>{pagesRead.toLocaleString()}</strong>
        <small>pages read</small>
      </div>

      <div className="dash-q-meta">
        <span>{spotlightBook ? `${spotlightBook.title} · ${spotlightProgress}%` : 'Add a book to begin your shelf'}</span>
        <div className="dash-mini-track"><i className="lib-bar" style={{ width: `${spotlightProgress}%` }} /></div>
      </div>

      <div className="dash-q-foot">
        <span>Open library</span>
        <ArrowRight size={13} />
      </div>
    </button>

    {/* 2. SLEEP TRACKER */}
    <button type="button" className="card dash-qcard dash-q-sleep" onClick={() => setView('sleep')}>
      <div className="dash-q-top">
        <div className="dash-q-label">
          <span className="dash-spot-icon slp"><MoonStar size={14} /></span>
          <div>
            <b>Sleep Tracker</b>
            <span>{sleepGoalHours}h daily goal</span>
          </div>
        </div>
        <div className={`dash-q-art-sky tod-${skyPeriod}`} aria-hidden="true">
          {skyPeriod === 'night' ? (
            <>
              <i className="dash-q-star s1" />
              <i className="dash-q-star s2" />
              <span className="dash-q-moon" />
            </>
          ) : (
            <span className="dash-q-sun" />
          )}
          <span className="dash-q-cloud" />
        </div>
      </div>

      <div className="dash-q-stat">
        <strong>{latestSleep ? formatDuration(latestMins) : 'No log'}</strong>
        <small>{latestSleep ? `${sleepPct}% of goal` : 'ready for tonight'}</small>
      </div>

      <div className="dash-q-meta">
        <span>
          {latestSleep
            ? `${formatTime12h(latestSleep.bedtime)} → ${formatTime12h(latestSleep.wakeTime)}`
            : 'Track nightly rest & bedside room'}
        </span>
        <div className="dash-mini-track"><i className="slp-bar" style={{ width: `${sleepPct}%` }} /></div>
      </div>

      <div className="dash-q-foot">
        <span>Open sleep tracker</span>
        <ArrowRight size={13} />
      </div>
    </button>

    {/* 3. JOURNAL */}
    <button type="button" className="card dash-qcard dash-q-journal" onClick={() => setView('journal')}>
      <div className="dash-q-top">
        <div className="dash-q-label">
          <span className="dash-spot-icon jrn"><NotebookPen size={14} /></span>
          <div>
            <b>Journal</b>
            <span>{jStreak}d streak · {notesCount} {notesCount === 1 ? 'note' : 'notes'}</span>
          </div>
        </div>
        <div className={`dash-q-art-book tod-${skyPeriod}`} aria-hidden="true">
          <span className="dash-q-pages" />
          <span className="dash-q-cover">
            <i className="dash-q-spine" />
            <i className="dash-q-dot" />
          </span>
        </div>
      </div>

      <div className="dash-q-stat">
        <strong>{filledKeys.length}</strong>
        <small>{filledKeys.length === 1 ? 'entry' : 'entries'} · {totalWords.toLocaleString()} words</small>
      </div>

      <div className="dash-q-meta">
        <span>{entrySnippet || 'Write your thoughts & sticky notes'}</span>
        <div className="dash-mini-track"><i className="jrn-bar" style={{ width: `${filledKeys.length ? Math.min(100, filledKeys.length * 14) : 0}%` }} /></div>
      </div>

      <div className="dash-q-foot">
        <span>Open journal</span>
        <ArrowRight size={13} />
      </div>
    </button>

    {/* 4. MONEY TRACKER */}
    <button type="button" className="card dash-qcard dash-q-money" onClick={() => setView('money')}>
      <div className="dash-q-top">
        <div className="dash-q-label">
          <span className="dash-spot-icon mon"><Wallet size={14} /></span>
          <div>
            <b>Money Tracker</b>
            <span>
              {mActiveLoans > 0
                ? `${mActiveLoans} active ${mActiveLoans === 1 ? 'loan' : 'loans'}`
                : mGoals.length > 0
                  ? `${mGoals.length} savings ${mGoals.length === 1 ? 'goal' : 'goals'}`
                  : `${formatINR(mMonthSpent)} this month`}
            </span>
          </div>
        </div>
        <div className="dash-q-art-wallet" aria-hidden="true">
          <span className="dash-q-wcard" />
          <span className="dash-q-wbody">
            <i className="dash-q-wclasp" />
          </span>
          <span className="dash-q-coin">₹</span>
        </div>
      </div>

      <div className="dash-q-stat">
        <strong>{formatINR(mBalance)}</strong>
        <small>balance</small>
      </div>

      <div className="dash-q-meta">
        <span>
          {mMonthlyLimit > 0
            ? `Spent ${formatINR(mMonthSpent)} of ${formatINR(mMonthlyLimit)}`
            : mActiveLoans > 0
              ? `Lent ${formatINR(mLent)} · Borrowed ${formatINR(mBorrowed)}`
              : `Received ${formatINR(mReceived)} · Saved ${formatINR(mSaved)}`}
        </span>
        <div className="dash-mini-track">
          <i
            className={`mon-bar ${mMonthlyLimit > 0 && mMonthSpent > mMonthlyLimit ? 'over' : ''}`}
            style={{ width: `${mBarPct}%` }}
          />
        </div>
      </div>

      <div className="dash-q-foot">
        <span>Open money tracker</span>
        <ArrowRight size={13} />
      </div>
    </button>
  </section>
}

function AquaFish({ y, scale = 1, body, fin, stripe, dir = 'rtl', swimClass = 's1', tailClass = 't1', delay = '0s', opacity = 0.94 }) {
  return (
    <g className={`wa-fish ${dir === 'ltr' ? 'is-ltr' : 'is-rtl'} ${swimClass}`} style={{ animationDelay: delay }} opacity={opacity}>
      <g transform={`translate(0 ${y}) scale(${dir === 'ltr' ? scale : -scale} ${scale})`}>
        {/* Articulated wagging tail fin */}
        <g className={`wa-tail ${tailClass}`} style={{ animationDelay: delay }}>
          <path d="M -21 0 C -29 -7, -36 -11, -39 -10 C -35 -4, -34 0, -39 10 C -36 11, -29 7, -21 0 Z" fill={fin} opacity="0.88" />
        </g>
        {/* Dorsal & pelvic translucent fins */}
        <path d="M -10 -7 C -5 -16, 6 -16, 11 -6 Z" fill={fin} opacity="0.72" />
        <path d="M -6 7 C -3 13, 3 13, 6 7 Z" fill={fin} opacity="0.68" />
        {/* Streamlined fish body */}
        <path d="M -23 0 C -17 -10, 4 -12, 19 -3 C 23 -1, 24 0.5, 22 2.5 C 12 11, -13 11, -23 0 Z" fill={body} />
        {/* Subtle dorsal shading / stripe marking */}
        {stripe && <path d="M -12 -6 C -4 -9, 6 -8, 12 -4 C 5 -2, -3 -2, -12 -6 Z" fill={stripe} opacity="0.45" />}
        {/* Belly highlight */}
        <path d="M -12 5 C -4 8, 7 7, 15 3 C 6 5, -3 5, -12 5 Z" fill="rgba(255,255,255,0.42)" />
        {/* Tiny fluttering pectoral fin */}
        <path className="wa-pec" d="M 3 2 C -2 4, -5 8, -3 10 C 1 8, 4 5, 5 2 Z" fill={fin} opacity="0.78" />
        {/* Gill arc & eye */}
        <path d="M 10 -4 C 8 -1, 8 2, 10 5" stroke="rgba(25, 40, 50, 0.25)" strokeWidth="1" fill="none" strokeLinecap="round" />
        <circle cx="15.5" cy="-1.6" r="2.1" fill="#13222b" />
        <circle cx="16.2" cy="-2.2" r="0.75" fill="#ffffff" />
      </g>
    </g>
  )
}

function AquaGrass({ x, y, height = 96, width = 10, color, swayClass = 'p1', delay = '0s', opacity = 0.85 }) {
  return (
    <g transform={`translate(${x} ${y})`} opacity={opacity}>
      <path
        className={`wa-plant ${swayClass}`}
        style={{ animationDelay: delay }}
        d={`M ${-width * 0.5} 6 C ${-width * 0.8} ${-height * 0.35}, ${width * 0.9} ${-height * 0.68}, ${-width * 0.15} ${-height} C ${width * 0.35} ${-height * 0.65}, ${width * 1.4} ${-height * 0.32}, ${width * 0.5} 6 Z`}
        fill={color}
      />
    </g>
  )
}

function AquaKelp({ x, y, scale = 1, stemColor, leafColor, swayClass = 'p2', delay = '0s', opacity = 0.9 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} opacity={opacity}>
      <g className={`wa-plant ${swayClass}`} style={{ animationDelay: delay }}>
        <path d="M 0 6 C -4 -22, 6 -48, -2 -76 C -5 -88, 2 -102, 0 -114" stroke={stemColor} strokeWidth="2.4" strokeLinecap="round" fill="none" />
        <ellipse cx="-8" cy="-24" rx="10" ry="4.5" transform="rotate(-26 -8 -24)" fill={leafColor} />
        <ellipse cx="9" cy="-42" rx="11" ry="4.8" transform="rotate(24 9 -42)" fill={leafColor} />
        <ellipse cx="-7" cy="-60" rx="10.5" ry="4.4" transform="rotate(-28 -7 -60)" fill={leafColor} />
        <ellipse cx="7" cy="-78" rx="9.5" ry="4" transform="rotate(22 7 -78)" fill={leafColor} />
        <ellipse cx="-5" cy="-94" rx="8" ry="3.5" transform="rotate(-24 -5 -94)" fill={leafColor} />
        <ellipse cx="1" cy="-112" rx="6" ry="3" transform="rotate(-6 1 -112)" fill={leafColor} />
      </g>
    </g>
  )
}

function WaterAquariumBackdrop({ goalMet }) {
  const uid = useId().replace(/:/g, '')
  const bubbles = [
    { cx: 52, cy: 292, r: 3.2, d: '-0.8s', t: '5.2s' },
    { cx: 66, cy: 280, r: 2.0, d: '-2.9s', t: '4.4s' },
    { cx: 142, cy: 300, r: 2.5, d: '-1.5s', t: '6.0s' },
    { cx: 290, cy: 298, r: 2.8, d: '-3.7s', t: '5.6s' },
    { cx: 368, cy: 286, r: 3.5, d: '-2.1s', t: '4.8s' },
    { cx: 452, cy: 294, r: 2.2, d: '-4.2s', t: '5.1s' },
    { cx: 486, cy: 280, r: 4.0, d: '-0.3s', t: '6.4s' },
    { cx: 504, cy: 298, r: 2.4, d: '-3.1s', t: '4.6s' },
    { cx: 522, cy: 274, r: 3.0, d: '-1.9s', t: '5.8s' },
  ]

  return (
    <div className={`wa-backdrop ${goalMet ? 'is-met' : ''}`} aria-hidden="true">
      <svg className="wa-svg" viewBox="0 0 560 340" preserveAspectRatio="xMidYMid slice" fill="none">
        <defs>
          <linearGradient id={`wa-bg-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" style={{ stopColor: 'var(--wa-top)' }} />
            <stop offset="52%" style={{ stopColor: 'var(--wa-mid)' }} />
            <stop offset="100%" style={{ stopColor: 'var(--wa-bot)' }} />
          </linearGradient>
          <linearGradient id={`wa-ray-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" style={{ stopColor: 'var(--wa-ray)' }} stopOpacity="0.45" />
            <stop offset="100%" style={{ stopColor: 'var(--wa-ray)' }} stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`wa-sand-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" style={{ stopColor: 'var(--wa-sand-top)' }} />
            <stop offset="100%" style={{ stopColor: 'var(--wa-sand-bot)' }} />
          </linearGradient>
        </defs>

        {/* Full water body fill */}
        <rect width="560" height="340" fill={`url(#wa-bg-${uid})`} />

        {/* Sunlight caustic god rays */}
        <g className="wa-rays">
          <polygon points="72,0 132,0 245,340 120,340" fill={`url(#wa-ray-${uid})`} />
          <polygon points="210,0 262,0 382,340 288,340" fill={`url(#wa-ray-${uid})`} />
          <polygon points="348,0 412,0 532,340 422,340" fill={`url(#wa-ray-${uid})`} />
          <polygon points="468,0 512,0 585,340 505,340" fill={`url(#wa-ray-${uid})`} />
        </g>

        {/* Undulating top water surface shimmer */}
        <path
          className="wa-surface s1"
          d="M -120 12 Q -60 2, 0 12 T 120 12 T 240 12 T 360 12 T 480 12 T 600 12 T 720 12 V 0 H -120 Z"
          fill="rgba(255,255,255,0.28)"
        />
        <path
          className="wa-surface s2"
          d="M -120 20 Q -60 10, 0 20 T 120 20 T 240 20 T 360 20 T 480 20 T 600 20 T 720 20 V 0 H -120 Z"
          fill="rgba(255,255,255,0.14)"
        />

        {/* Back layer distant sandbar & muted plants for depth */}
        <path d="M -10 290 C 120 272, 240 296, 368 276 C 454 264, 514 282, 570 268 L 570 345 L -10 345 Z" style={{ fill: 'var(--wa-sand-far)' }} opacity="0.52" />
        <g opacity="0.55">
          <AquaGrass x={48} y={306} height={116} width={11} color="var(--wa-plant-far)" swayClass="p3" delay="-1.2s" />
          <AquaGrass x={198} y={308} height={82} width={9} color="var(--wa-plant-far)" swayClass="p2" delay="-2.8s" />
          <AquaGrass x={350} y={300} height={106} width={10} color="var(--wa-plant-far)" swayClass="p1" delay="-0.9s" />
          <AquaGrass x={476} y={292} height={134} width={12} color="var(--wa-plant-far)" swayClass="p3" delay="-3.4s" />
          <AquaGrass x={528} y={288} height={122} width={11} color="var(--wa-plant-far)" swayClass="p2" delay="-1.8s" />
        </g>

        {/* Distant small swimming fish */}
        <AquaFish y={108} scale={0.62} body="#91d3e6" fin="#c5edf7" stripe="#327c99" dir="ltr" swimClass="sw3" tailClass="t2" delay="-11s" opacity="0.72" />
        <AquaFish y={122} scale={0.54} body="#a3dcee" fin="#d4f3fa" stripe="#3d8ca8" dir="ltr" swimClass="sw3" tailClass="t1" delay="-12.2s" opacity="0.65" />

        {/* Main swimming realistic fish across open water lanes */}
        <AquaFish y={142} scale={0.96} body="#f2894f" fin="#ffc28d" stripe="#c94c24" dir="rtl" swimClass="sw1" tailClass="t1" delay="-6.5s" />
        <AquaFish y={214} scale={0.78} body="#f4be55" fin="#ffe6a1" stripe="#cc7a1f" dir="ltr" swimClass="sw2" tailClass="t2" delay="-14.5s" />
        <AquaFish y={78} scale={0.72} body="#59bce0" fin="#a4e3f7" stripe="#1f668c" dir="rtl" swimClass="sw2" tailClass="t1" delay="-21s" opacity="0.88" />
        <AquaFish y={248} scale={0.66} body="#eb7a7a" fin="#ffc2be" stripe="#b53f49" dir="ltr" swimClass="sw1" tailClass="t2" delay="-3.2s" opacity="0.9" />

        {/* Foreground river sandbed & smooth pebbles */}
        <path d="M -10 318 C 95 298, 224 326, 354 304 C 446 289, 510 306, 570 294 L 570 345 L -10 345 Z" fill={`url(#wa-sand-${uid})`} />
        <ellipse cx="96" cy="316" rx="18" ry="6.5" style={{ fill: 'var(--wa-stone)' }} opacity="0.72" />
        <ellipse cx="118" cy="321" rx="11" ry="4.5" style={{ fill: 'var(--wa-stone)' }} opacity="0.58" />
        <ellipse cx="422" cy="314" rx="22" ry="7" style={{ fill: 'var(--wa-stone)' }} opacity="0.7" />
        <ellipse cx="450" cy="320" rx="13" ry="5" style={{ fill: 'var(--wa-stone)' }} opacity="0.55" />
        <ellipse cx="268" cy="323" rx="15" ry="4.8" style={{ fill: 'var(--wa-stone)' }} opacity="0.5" />

        {/* Foreground swaying kelp & lush ribbon grass */}
        <AquaKelp x={24} y={322} scale={1.12} stemColor="var(--wa-plant-stem)" leafColor="var(--wa-plant-near)" swayClass="p1" delay="-0.6s" />
        <AquaGrass x={44} y={324} height={92} width={10} color="var(--wa-plant-mid)" swayClass="p2" delay="-2.1s" />
        <AquaGrass x={62} y={322} height={70} width={8.5} color="var(--wa-plant-near)" swayClass="p3" delay="-1.0s" />
        <AquaGrass x={338} y={318} height={76} width={8} color="var(--wa-plant-mid)" swayClass="p1" delay="-3.0s" opacity="0.82" />
        <AquaKelp x={486} y={314} scale={1.22} stemColor="var(--wa-plant-stem)" leafColor="var(--wa-plant-near)" swayClass="p2" delay="-1.7s" />
        <AquaGrass x={512} y={316} height={114} width={11} color="var(--wa-plant-mid)" swayClass="p1" delay="-0.4s" />
        <AquaKelp x={542} y={312} scale={0.94} stemColor="var(--wa-plant-stem)" leafColor="var(--wa-plant-mid)" swayClass="p3" delay="-2.6s" />

        {/* Rising micro-bubbles from plants */}
        <g className="wa-bubbles">
          {bubbles.map((b, idx) => (
            <g key={idx} className="wa-bubble" style={{ animationDelay: b.d, animationDuration: b.t }}>
              <circle cx={b.cx} cy={b.cy} r={b.r} fill="rgba(255,255,255,0.22)" stroke="rgba(255,255,255,0.68)" strokeWidth="0.8" />
              <circle cx={b.cx - b.r * 0.3} cy={b.cy - b.r * 0.3} r={b.r * 0.28} fill="#ffffff" />
            </g>
          ))}
        </g>
      </svg>
      <div className="wa-scrim" />
    </div>
  )
}

function WaterTrackerCard({ waterLogs = {}, waterGoalMl = 3000, today, onAdjustWater, onSetWater, onSaveWaterGoal }) {
  const [customMl, setCustomMl] = useState('')
  const uid = useId().replace(/:/g, '')
  const clipId = `dw-bottle-clip-${uid}`
  const gradId = `dw-bottle-fill-${uid}`
  const todayKey = dateKey(today.getFullYear(), today.getMonth(), today.getDate())
  const todayMl = Math.max(0, Number(waterLogs[todayKey]) || 0)
  const goalMl = Math.max(1000, Math.min(6000, Number(waterGoalMl) || 3000))
  const waterPct = Math.min(100, Math.round((todayMl / goalMl) * 100))
  const remainingMl = Math.max(0, goalMl - todayMl)
  const goalMet = todayMl >= goalMl
  const glassesDone = Math.round(todayMl / 250)
  const fillPct = todayMl > 0 ? Math.max(waterPct, 8) : 0
  const fillY = 120 - (fillPct / 100) * 96

  const last7 = useMemo(() => Array.from({ length: 7 }, (_, i) => {
    const dt = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (6 - i))
    const key = dateKey(dt.getFullYear(), dt.getMonth(), dt.getDate())
    const ml = Math.max(0, Number(waterLogs[key]) || 0)
    const pct = Math.min(100, Math.round((ml / goalMl) * 100))
    return {
      key,
      label: dt.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 2),
      ml,
      pct,
      isToday: i === 6,
      hit: ml >= goalMl,
    }
  }), [today, waterLogs, goalMl])

  const submitCustom = (event) => {
    event.preventDefault()
    const amount = Math.round(Number(customMl))
    if (!Number.isFinite(amount) || amount <= 0) return
    onAdjustWater(todayKey, Math.min(5000, amount))
    setCustomMl('')
  }

  return <section className={`card dash-water-card ${goalMet ? 'goal-met' : ''}`} aria-label="Daily water drinking record">
    <WaterAquariumBackdrop goalMet={goalMet} />
    <div className="dash-water-head">
      <div>
        <div className="section-kicker dash-water-kicker"><Droplets size={12} /> WATER RECORD</div>
        <h3>Stay hydrated today</h3>
      </div>
      <div className="dash-water-goal-ctrl" aria-label="Daily water goal">
        <button type="button" aria-label="Decrease daily water goal" disabled={goalMl <= 1000} onClick={() => onSaveWaterGoal(Math.max(1000, goalMl - 250))}><Minus size={11} /></button>
        <span>{(goalMl / 1000).toFixed(goalMl % 1000 === 0 ? 0 : 2)}L</span>
        <button type="button" aria-label="Increase daily water goal" disabled={goalMl >= 6000} onClick={() => onSaveWaterGoal(Math.min(6000, goalMl + 250))}><Plus size={11} /></button>
      </div>
    </div>

    <div className="dash-water-main">
      <div className="dash-water-vessel" aria-hidden="true">
        <svg className="dash-water-bottle" viewBox="0 0 80 128" fill="none">
          <defs>
            <clipPath id={clipId}>
              <path d="M 32 18 L 48 18 L 48 27 C 48 35, 62 39, 62 49 L 62 109 C 62 116, 57 120, 50 120 L 30 120 C 23 120, 18 116, 18 109 L 18 49 C 18 39, 32 35, 32 27 Z" />
            </clipPath>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" className="dwb-stop-top" />
              <stop offset="100%" className="dwb-stop-bot" />
            </linearGradient>
          </defs>

          <path
            className="dwb-glass"
            d="M 30 15 L 50 15 L 50 26 C 50 34, 65 37, 65 48 L 65 110 C 65 118, 59 123, 51 123 L 29 123 C 21 123, 15 118, 15 110 L 15 48 C 15 37, 30 34, 30 26 Z"
          />

          <g clipPath={`url(#${clipId})`}>
            <g className="dwb-fill-group" style={{ transform: `translateY(${fillY}px)` }}>
              <path
                className="dwb-wave"
                d="M -28 0 Q -21 -3.5 -14 0 T 0 0 T 14 0 T 28 0 T 42 0 T 56 0 T 70 0 T 84 0 T 98 0 V 10 H -28 Z"
              />
              <rect x="12" y="0" width="56" height="126" fill={`url(#${gradId})`} />
            </g>
            {todayMl > 0 && (
              <>
                <circle className="wb b1" cx="30" cy="112" r="2.2" />
                <circle className="wb b2" cx="48" cy="116" r="1.8" />
                <circle className="wb b3" cx="39" cy="114" r="1.5" />
              </>
            )}
            <path className="dwb-glint" d="M 24 50 L 24 106" />
            <g className="dwb-ticks">
              <line x1="54" y1="96" x2="60" y2="96" />
              <line x1="52" y1="72" x2="60" y2="72" />
              <line x1="54" y1="48" x2="60" y2="48" />
            </g>
          </g>

          <path
            className="dwb-outline"
            d="M 30 15 L 50 15 L 50 26 C 50 34, 65 37, 65 48 L 65 110 C 65 118, 59 123, 51 123 L 29 123 C 21 123, 15 118, 15 110 L 15 48 C 15 37, 30 34, 30 26 Z"
          />
          <rect className="dwb-collar" x="27" y="14" width="26" height="3.5" rx="1.75" />
          <rect className="dwb-cap" x="28" y="4" width="24" height="9.5" rx="3" />
          <line className="dwb-cap-grip" x1="32" y1="8.8" x2="48" y2="8.8" />
        </svg>
        <span className="dash-water-pct">{waterPct}%</span>
      </div>

      <div className="dash-water-info">
        <div className="dash-water-readout">
          <strong>{todayMl.toLocaleString()}</strong>
          <span>ml / {goalMl.toLocaleString()} ml</span>
        </div>
        <p className="dash-water-status">
          {goalMet
            ? `Goal reached! ${glassesDone} glasses logged.`
            : `${remainingMl.toLocaleString()} ml left · ${glassesDone} ${glassesDone === 1 ? 'glass' : 'glasses'} logged`}
        </p>

        <div className="dash-water-quick">
          <button type="button" className="dw-add" onClick={() => onAdjustWater(todayKey, 250)}>+250 ml</button>
          <button type="button" className="dw-add" onClick={() => onAdjustWater(todayKey, 500)}>+500 ml</button>
          <button type="button" className="dw-add" onClick={() => onAdjustWater(todayKey, 750)}>+750 ml</button>
          <button type="button" className="dw-sub" disabled={todayMl <= 0} aria-label="Remove 250 ml" onClick={() => onAdjustWater(todayKey, -250)}>-250</button>
          <button type="button" className="dw-reset" disabled={todayMl <= 0} aria-label="Reset today's water" title="Reset today" onClick={() => onSetWater(todayKey, 0)}><RotateCcw size={12} /></button>
        </div>

        <form className="dash-water-custom" onSubmit={submitCustom}>
          <input
            type="number"
            min="1"
            max="5000"
            step="50"
            value={customMl}
            onChange={(e) => setCustomMl(e.target.value)}
            placeholder="Custom ml…"
            aria-label="Custom water amount in ml"
          />
          <button type="submit">Add</button>
        </form>
      </div>
    </div>

    <div className="dash-water-week" aria-label="Last 7 days water intake">
      {last7.map((day) => (
        <div className={`dw-day ${day.isToday ? 'is-today' : ''} ${day.hit ? 'hit' : ''}`} key={day.key} title={`${day.key}: ${day.ml.toLocaleString()} ml`}>
          <div className="dw-bar-track"><i style={{ height: `${day.pct}%` }} /></div>
          <span>{day.label}</span>
        </div>
      ))}
    </div>
  </section>
}

function getHeroDayPeriod(date = new Date()) {
  const h = date.getHours()
  if (h >= 5 && h < 11) return 'morning'
  if (h >= 11 && h < 17) return 'afternoon'
  if (h >= 17 && h < 20) return 'evening'
  return 'night'
}

const HERO_PERIOD_PALETTES = {
  morning: {
    sky: ['#6ea0cf', '#a8cbe0', '#eed4b4', '#fce7c4'],
    sun: '#fff6d6',
    sunCore: '#ffd98e',
    glow: 'rgba(255, 224, 154, 0.72)',
    cloud: '#fff7ee',
    cloudShade: '#e8d0be',
    hillFar: '#8aa5b8',
    hillMid: '#5f877e',
    hillNear: '#3b644e',
    treeFar: '#4c756c',
    treeMid: '#2d5742',
    treeNear: '#1d402f',
    treeRim: 'rgba(255, 226, 168, 0.34)',
    bird: '#384654',
    particle: '#fff3c4',
    trunk: '#3b2f24',
  },
  afternoon: {
    sky: ['#4b92cf', '#85c0e8', '#c6e3f0', '#e3efe4'],
    sun: '#fffdf0',
    sunCore: '#ffe89c',
    glow: 'rgba(255, 244, 196, 0.7)',
    cloud: '#ffffff',
    cloudShade: '#d4e6f2',
    hillFar: '#7fa8ad',
    hillMid: '#558a6d',
    hillNear: '#336746',
    treeFar: '#45765c',
    treeMid: '#2a5a3d',
    treeNear: '#1a422b',
    treeRim: 'rgba(232, 250, 210, 0.3)',
    bird: '#2f4558',
    particle: '#ffffff',
    trunk: '#433528',
  },
  evening: {
    sky: ['#23264c', '#5f3b64', '#b95a5a', '#f2a766'],
    sun: '#fff0be',
    sunCore: '#ff9652',
    glow: 'rgba(255, 148, 86, 0.72)',
    cloud: '#ffd8ba',
    cloudShade: '#9e4c5e',
    hillFar: '#66435e',
    hillMid: '#432d48',
    hillNear: '#221b30',
    treeFar: '#39253e',
    treeMid: '#20182b',
    treeNear: '#110e1c',
    treeRim: 'rgba(255, 166, 102, 0.42)',
    bird: '#1d1424',
    particle: '#ffd285',
    trunk: '#18111c',
  },
  night: {
    sky: ['#070f21', '#0e1d36', '#142d45', '#1b3b47'],
    sun: '#f4f8ff',
    sunCore: '#dce8f8',
    glow: 'rgba(176, 216, 255, 0.38)',
    cloud: '#354f6b',
    cloudShade: '#192a40',
    hillFar: '#162d42',
    hillMid: '#102533',
    hillNear: '#091822',
    treeFar: '#122634',
    treeMid: '#0b1b24',
    treeNear: '#061117',
    treeRim: 'rgba(170, 212, 255, 0.24)',
    bird: '#060c14',
    particle: '#d7f79b',
    trunk: '#060e14',
  },
}

const HERO_STARS = [
  { x: 64, y: 34, r: 1.0, d: '0s', t: '3.2s' }, { x: 126, y: 66, r: 1.4, d: '0.8s', t: '4.1s' },
  { x: 184, y: 26, r: 0.9, d: '1.5s', t: '3.6s' }, { x: 242, y: 58, r: 1.2, d: '0.3s', t: '2.9s' },
  { x: 298, y: 32, r: 1.5, d: '1.9s', t: '4.5s' }, { x: 356, y: 74, r: 0.9, d: '0.6s', t: '3.4s' },
  { x: 404, y: 22, r: 1.2, d: '1.2s', t: '3.8s' }, { x: 446, y: 64, r: 1.0, d: '2.1s', t: '2.7s' },
  { x: 488, y: 36, r: 1.6, d: '0.4s', t: '4.2s' }, { x: 526, y: 88, r: 1.1, d: '1.4s', t: '3.3s' },
  { x: 558, y: 28, r: 1.3, d: '0.9s', t: '3.9s' }, { x: 594, y: 112, r: 0.9, d: '1.8s', t: '2.8s' },
  { x: 616, y: 42, r: 1.0, d: '0.2s', t: '3.5s' }, { x: 716, y: 34, r: 1.4, d: '1.1s', t: '4.0s' },
  { x: 752, y: 68, r: 1.1, d: '0.5s', t: '3.1s' }, { x: 778, y: 118, r: 0.85, d: '2.3s', t: '3.7s' },
  { x: 468, y: 114, r: 0.9, d: '1.7s', t: '4.4s' }, { x: 374, y: 118, r: 1.1, d: '0.7s', t: '3.0s' },
  { x: 504, y: 146, r: 0.8, d: '1.3s', t: '3.6s' }, { x: 724, y: 138, r: 1.0, d: '2.0s', t: '3.9s' },
  { x: 266, y: 104, r: 0.85, d: '0.1s', t: '4.3s' }, { x: 96, y: 108, r: 0.9, d: '1.6s', t: '3.2s' },
]

function HeroPine({ x, y, scale = 1, fill, rim, trunk, swayClass = 's1' }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className={`hn-tree ${swayClass}`}>
        <rect x="-3" y="-22" width="6" height="26" rx="1.5" fill={trunk} />
        <path
          d="M 0 -98 C -6 -84, -14 -74, -22 -68 C -16 -67, -12 -68, -10 -69 C -18 -56, -26 -47, -33 -42 C -26 -41, -20 -42, -16 -44 C -26 -30, -35 -21, -42 -17 L 42 -17 C 35 -21, 26 -30, 16 -44 C 20 -42, 26 -41, 33 -42 C 26 -47, 18 -56, 10 -69 C 12 -68, 16 -67, 22 -68 C 14 -74, 6 -84, 0 -98 Z"
          fill={fill}
        />
        <path
          d="M 0 -98 C 6 -84, 14 -74, 22 -68 C 16 -67, 12 -68, 10 -69 C 18 -56, 26 -47, 33 -42 C 26 -41, 20 -42, 16 -44 C 26 -30, 35 -21, 42 -17 L 28 -17 C 20 -26, 12 -36, 6 -46 C 12 -45, 17 -45, 22 -46 C 14 -55, 7 -64, 2 -74 C 6 -72, 10 -72, 14 -72 C 8 -80, 3 -89, 0 -98 Z"
          fill={rim}
        />
      </g>
    </g>
  )
}

function HeroCanopyTree({ x, y, scale = 1, fill, rim, trunk, swayClass = 's2' }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className={`hn-tree ${swayClass}`}>
        <path d="M -5 4 C -4 -18, -3 -38, -2 -58 L 3 -58 C 4 -38, 5 -18, 6 4 Z" fill={trunk} />
        <path d="M -1 -38 C -10 -46, -18 -51, -26 -54" stroke={trunk} strokeWidth="2.8" strokeLinecap="round" fill="none" />
        <path d="M 2 -42 C 11 -50, 19 -56, 26 -58" stroke={trunk} strokeWidth="2.6" strokeLinecap="round" fill="none" />
        <path
          d="M -42 -62 C -46 -78, -32 -90, -18 -88 C -14 -105, 10 -112, 22 -96 C 39 -98, 50 -82, 42 -67 C 50 -52, 36 -38, 22 -42 C 12 -34, -8 -34, -18 -42 C -34 -38, -46 -49, -42 -62 Z"
          fill={fill}
        />
        <path
          d="M -14 -102 C 2 -110, 16 -104, 22 -94 C 36 -96, 46 -84, 41 -70 C 38 -82, 26 -88, 15 -84 C 10 -95, -2 -100, -14 -102 Z"
          fill={rim}
        />
      </g>
    </g>
  )
}

function HeroCloud({ y, scale = 1, opacity = 0.85, fill, shade, glideClass = 'c1', delay = '0s' }) {
  return (
    <g className={`hn-cloud ${glideClass}`} style={{ animationDelay: delay }} opacity={opacity}>
      <g transform={`translate(0 ${y}) scale(${scale})`}>
        <path
          d="M -64 16 C -64 4, -52 -4, -38 -2 C -30 -18, -8 -24, 10 -12 C 22 -24, 46 -20, 52 -4 C 66 -4, 76 6, 74 16 C 72 22, 62 24, 52 24 L -48 24 C -58 24, -64 21, -64 16 Z"
          fill={fill}
        />
        <path
          d="M -56 19 C -42 16, -24 20, -6 17 C 14 14, 34 19, 54 17 C 62 16, 68 17, 71 19 C 68 23, 60 24, 52 24 L -48 24 C -55 24, -60 22, -56 19 Z"
          fill={shade}
          opacity="0.52"
        />
      </g>
    </g>
  )
}

function HeroBird({ y, scale = 1, color, glideClass = 'b1', flapClass = 'f1', delay = '0s' }) {
  return (
    <g className={`hn-bird ${glideClass}`} style={{ animationDelay: delay }}>
      <g transform={`translate(0 ${y}) scale(${scale})`}>
        <g className={`hn-bird-wing ${flapClass}`} style={{ animationDelay: delay }}>
          <path
            d="M -14 2 C -9 -6, -3 -5, 0 0 C 3 -5, 9 -6, 14 2 C 8 -2, 3 -1, 0 2.5 C -3 -1, -8 -2, -14 2 Z"
            fill={color}
          />
        </g>
      </g>
    </g>
  )
}

function HeroNatureBackdrop({ period }) {
  const uid = useId().replace(/:/g, '')
  const p = HERO_PERIOD_PALETTES[period] || HERO_PERIOD_PALETTES.morning
  const isNight = period === 'night'
  const isEvening = period === 'evening'
  const sunX = period === 'morning' ? 528 : period === 'afternoon' ? 526 : period === 'evening' ? 524 : 528
  const sunY = period === 'morning' ? 168 : period === 'afternoon' ? 76 : period === 'evening' ? 174 : 78

  return (
    <div className={`hn-backdrop is-${period}`} aria-hidden="true">
      <svg className="hn-svg" viewBox="0 0 800 340" preserveAspectRatio="xMidYMid slice" fill="none">
        <defs>
          <linearGradient id={`hn-sky-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={p.sky[0]} />
            <stop offset="38%" stopColor={p.sky[1]} />
            <stop offset="72%" stopColor={p.sky[2]} />
            <stop offset="100%" stopColor={p.sky[3]} />
          </linearGradient>
          <radialGradient id={`hn-glow-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={p.glow} stopOpacity="1" />
            <stop offset="42%" stopColor={p.glow} stopOpacity="0.34" />
            <stop offset="100%" stopColor={p.glow} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`hn-ray-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fff4cf" stopOpacity={period === 'morning' ? '0.28' : '0.18'} />
            <stop offset="100%" stopColor="#fff4cf" stopOpacity="0" />
          </linearGradient>
          <radialGradient id={`hn-moon-${uid}`} cx="38%" cy="34%" r="68%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="68%" stopColor="#e4edf8" />
            <stop offset="100%" stopColor="#bccce3" />
          </radialGradient>
          <linearGradient id={`hn-shoot-${uid}`} x1="0" y1="0" x2="1" y2="0.33">
            <stop offset="0%" stopColor="#dcecff" stopOpacity="0" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.92" />
          </linearGradient>
        </defs>

        {/* Sky */}
        <rect width="800" height="340" fill={`url(#hn-sky-${uid})`} />

        {/* Stars + occasional shooting star at night */}
        {isNight && (
          <g className="hn-stars">
            {HERO_STARS.map((s, idx) => (
              <circle
                key={idx}
                className="hn-star"
                cx={s.x}
                cy={s.y}
                r={s.r}
                fill="#eef5ff"
                style={{ animationDelay: s.d, animationDuration: s.t }}
              />
            ))}
            <g className="hn-shooting-star">
              <line x1="0" y1="0" x2="68" y2="22" stroke={`url(#hn-shoot-${uid})`} strokeWidth="1.6" strokeLinecap="round" />
              <circle cx="68" cy="22" r="2" fill="#fff" />
            </g>
          </g>
        )}

        {/* Celestial Glow & Rays */}
        <circle className="hn-celestial-glow" cx={sunX} cy={sunY} r={isNight ? 96 : 136} fill={`url(#hn-glow-${uid})`} />
        {(period === 'morning' || period === 'afternoon') && (
          <g className="hn-rays" opacity="0.88">
            <polygon points={`${sunX - 10},${sunY} ${sunX + 26},${sunY} ${sunX - 240},340 ${sunX - 310},340`} fill={`url(#hn-ray-${uid})`} />
            <polygon points={`${sunX + 4},${sunY} ${sunX + 34},${sunY} ${sunX - 60},340 ${sunX - 135},340`} fill={`url(#hn-ray-${uid})`} />
            <polygon points={`${sunX + 18},${sunY} ${sunX + 42},${sunY} ${sunX + 130},340 ${sunX + 55},340`} fill={`url(#hn-ray-${uid})`} />
          </g>
        )}

        {/* Sun or Moon (positioned cleanly in open sky between headline and Monthly rate ring) */}
        {isNight ? (
          <g transform={`translate(${sunX} ${sunY})`}>
            <circle r="24" fill={`url(#hn-moon-${uid})`} />
            <circle cx="-7" cy="-5" r="4.5" fill="rgba(148, 168, 198, 0.28)" />
            <circle cx="6" cy="8" r="5.5" fill="rgba(148, 168, 198, 0.22)" />
            <circle cx="9" cy="-7" r="2.6" fill="rgba(148, 168, 198, 0.24)" />
          </g>
        ) : (
          <g transform={`translate(${sunX} ${sunY})`}>
            <circle r={isEvening ? 35 : 27} fill={p.sunCore} opacity="0.52" />
            <circle r={isEvening ? 28 : 21} fill={p.sun} />
          </g>
        )}

        {/* Soft layered drifting clouds framed across upper open sky */}
        <HeroCloud y={74} scale={0.78} opacity={isNight ? 0.34 : 0.78} fill={p.cloud} shade={p.cloudShade} glideClass="c1" delay="-38s" />
        <HeroCloud y={126} scale={0.62} opacity={isNight ? 0.28 : 0.66} fill={p.cloud} shade={p.cloudShade} glideClass="c2" delay="-58s" />
        <HeroCloud y={46} scale={0.86} opacity={isNight ? 0.24 : 0.74} fill={p.cloud} shade={p.cloudShade} glideClass="c3" delay="-22s" />

        {/* Flying birds clearly visible gliding across the open sky pocket */}
        {isNight ? (
          <>
            <HeroBird y={108} scale={1.08} color="#060c14" glideClass="b2" flapClass="f2" delay="-18s" />
            <HeroBird y={132} scale={0.86} color="#0a1626" glideClass="b3" flapClass="f1" delay="-27s" />
          </>
        ) : (
          <>
            <HeroBird y={92} scale={1.16} color={p.bird} glideClass="b1" flapClass="f1" delay="-10.8s" />
            <HeroBird y={108} scale={0.96} color={p.bird} glideClass="b1" flapClass="f2" delay="-11.7s" />
            <HeroBird y={78} scale={0.88} color={p.bird} glideClass="b2" flapClass="f1" delay="-20.5s" />
            <HeroBird y={122} scale={1.02} color={p.bird} glideClass="b2" flapClass="f2" delay="-22.2s" />
            <HeroBird y={66} scale={0.72} color={p.bird} glideClass="b3" flapClass="f2" delay="-26.5s" />
            <HeroBird y={136} scale={0.82} color={p.bird} glideClass="b3" flapClass="f1" delay="-31s" />
          </>
        )}

        {/* Distant misty ridge (lifted slightly so hills read cleanly behind mid-canvas) */}
        <path
          d="M -20 220 C 95 196, 200 212, 310 192 C 420 172, 512 204, 618 184 C 700 169, 756 184, 820 172 L 820 340 L -20 340 Z"
          fill={p.hillFar}
          opacity={isNight ? 0.88 : 0.8}
        />

        {/* Midground distant pines */}
        <g opacity={isNight ? 0.92 : 0.86}>
          <HeroPine x={464} y={224} scale={0.5} fill={p.treeFar} rim={p.treeRim} trunk={p.trunk} swayClass="s3" />
          <HeroPine x={498} y={226} scale={0.62} fill={p.treeFar} rim={p.treeRim} trunk={p.trunk} swayClass="s2" />
          <HeroPine x={556} y={222} scale={0.48} fill={p.treeFar} rim={p.treeRim} trunk={p.trunk} swayClass="s1" />
          <HeroPine x={604} y={220} scale={0.58} fill={p.treeFar} rim={p.treeRim} trunk={p.trunk} swayClass="s3" />
          <HeroPine x={754} y={214} scale={0.66} fill={p.treeFar} rim={p.treeRim} trunk={p.trunk} swayClass="s2" />
        </g>

        {/* Midground rolling hill */}
        <path
          d="M -20 264 C 110 238, 240 264, 372 242 C 482 222, 578 248, 682 224 C 742 212, 782 222, 820 212 L 820 340 L -20 340 Z"
          fill={p.hillMid}
        />

        {/* Midground hero pines + leafy oak canopy framed cleanly right across the open zone */}
        <HeroPine x={446} y={266} scale={0.86} fill={p.treeMid} rim={p.treeRim} trunk={p.trunk} swayClass="s2" />
        <HeroPine x={582} y={268} scale={0.94} fill={p.treeMid} rim={p.treeRim} trunk={p.trunk} swayClass="s1" />
        <HeroCanopyTree x={636} y={266} scale={0.96} fill={p.treeMid} rim={p.treeRim} trunk={p.trunk} swayClass="s2" />
        <HeroPine x={772} y={268} scale={1.08} fill={p.treeMid} rim={p.treeRim} trunk={p.trunk} swayClass="s3" />

        {/* Near foreground ridge */}
        <path
          d="M -20 314 C 120 292, 285 316, 435 298 C 575 282, 690 286, 820 268 L 820 345 L -20 345 Z"
          fill={p.hillNear}
        />

        {/* Foreground framing silhouettes */}
        <HeroPine x={26} y={340} scale={0.68} fill={p.treeNear} rim={p.treeRim} trunk={p.trunk} swayClass="s3" />
        <HeroPine x={72} y={344} scale={0.5} fill={p.treeNear} rim={p.treeRim} trunk={p.trunk} swayClass="s1" />
        <HeroPine x={788} y={338} scale={1.16} fill={p.treeNear} rim={p.treeRim} trunk={p.trunk} swayClass="s1" />
        <HeroPine x={734} y={340} scale={0.84} fill={p.treeNear} rim={p.treeRim} trunk={p.trunk} swayClass="s2" />

        {/* Atmospheric particles / fireflies */}
        <g className={isNight ? 'hn-fireflies' : 'hn-motes'}>
          <circle className="hn-mote m1" cx="468" cy="196" r={isNight ? 2.5 : 1.7} fill={p.particle} />
          <circle className="hn-mote m2" cx="556" cy="204" r={isNight ? 2.2 : 1.5} fill={p.particle} />
          <circle className="hn-mote m3" cx="614" cy="184" r={isNight ? 2.8 : 1.8} fill={p.particle} />
          <circle className="hn-mote m4" cx="732" cy="208" r={isNight ? 2.1 : 1.5} fill={p.particle} />
          <circle className="hn-mote m5" cx="424" cy="212" r={isNight ? 2.2 : 1.4} fill={p.particle} />
          <circle className="hn-mote m6" cx="592" cy="176" r={isNight ? 1.8 : 1.3} fill={p.particle} />
          <circle className="hn-mote m7" cx="764" cy="192" r={isNight ? 2.3 : 1.6} fill={p.particle} />
          {isNight && (
            <>
              <circle className="hn-mote m8" cx="44" cy="296" r="2.2" fill={p.particle} />
              <circle className="hn-mote m9" cx="118" cy="308" r="1.9" fill={p.particle} />
            </>
          )}
        </g>
      </svg>
      <div className="hn-scrim" />
    </div>
  )
}

function TodayTickList({ data, today, todayKey, toggleCell, onAddHabit, onEditHabit }) {
  const activeHabits = (data.habits || []).filter((h) => h.active && isHabitScheduledOn(h, todayKey))
  const todayRecords = data.records[todayKey] || []
  const doneCount = activeHabits.filter((h) => todayRecords.includes(h.id)).length
  const pct = activeHabits.length ? Math.round((doneCount / activeHabits.length) * 100) : 0
  const dateLabel = today.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }).toUpperCase()

  return (
    <section className="card today-tick-card" aria-label="Today's habits checklist">
      <div className="today-tick-head">
        <div>
          <span className="section-kicker">TODAY · {dateLabel}</span>
          <h2>Today&apos;s habits</h2>
        </div>
        <div className="today-tick-meta">
          <span className="today-tick-pill">{doneCount} / {activeHabits.length} done</span>
        </div>
      </div>

      {activeHabits.length > 0 && (
        <div className="today-tick-progress" aria-hidden="true">
          <span style={{ width: `${pct}%` }} />
        </div>
      )}

      {activeHabits.length === 0 ? (
        <EmptyState
          variant="habits"
          compact
          title="No habits for today yet"
          description="Add a small daily habit to start your 2027 streak."
          actionLabel="+ New habit"
          onAction={onAddHabit}
        />
      ) : (
        <ul className="today-tick-list">
          {activeHabits.map((habit) => {
            const checked = todayRecords.includes(habit.id)
            const streak = getStreak(data, habit.id, today.getFullYear(), today.getMonth(), today.getDate()).current
            return (
              <li key={habit.id} className={`today-tick-row ${checked ? 'is-done' : ''}`}>
                <button
                  type="button"
                  className={`today-tick-check ${checked ? 'checked' : ''}`}
                  aria-label={checked ? `Mark ${habit.name} as not done` : `Mark ${habit.name} as done`}
                  aria-pressed={checked}
                  style={checked && habit.color ? { background: habit.color, borderColor: habit.color } : undefined}
                  onClick={() => toggleCell(todayKey, habit.id)}
                >
                  {checked && <Check size={16} strokeWidth={2.8} />}
                </button>
                <button type="button" className="today-tick-body" onClick={() => onEditHabit?.(habit)}>
                  <span className="today-tick-name">{habit.name}</span>
                  <span className="today-tick-sub">
                    <i style={{ background: habit.color || 'var(--ds-accent)' }} aria-hidden="true" />
                    {habit.category || 'Habit'}
                    {streak > 0 && <b className="today-tick-streak">{streak}d streak</b>}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

function Dashboard({ data, month, today, stats, toggleCell, onEditHabit, onReorderHabits, goals, goalHandlers, onAddHabit, onAdjustWater, onSetWater, onSaveWaterGoal, setView }) {
  const [heroPeriod, setHeroPeriod] = useState(() => getHeroDayPeriod())
  useEffect(() => {
    const syncPeriod = () => setHeroPeriod(getHeroDayPeriod())
    const id = window.setInterval(syncPeriod, 60000)
    window.addEventListener('focus', syncPeriod)
    return () => {
      window.clearInterval(id)
      window.removeEventListener('focus', syncPeriod)
    }
  }, [])
  const PeriodIcon = heroPeriod === 'morning' ? Sunrise : heroPeriod === 'afternoon' ? Sun : heroPeriod === 'evening' ? Sunset : Moon
  const todayKey = dateKey(today.getFullYear(), today.getMonth(), today.getDate())
  const todayDay = today.getFullYear() === 2027 && today.getMonth() === month ? today.getDate() : null
  const greeting = heroPeriod === 'morning' ? 'Good morning' : heroPeriod === 'afternoon' ? 'Good afternoon' : heroPeriod === 'evening' ? 'Good evening' : 'Good night'
  const firstName = (data.settings?.displayName || '').trim().split(/\s+/)[0] || ''
  const waterGoalMl = Number(data.settings?.waterGoalMl) || 3000
  const waterLogs = data.waterLogs || {}
  const checkedGoals = goals.filter((g) => g.done).length
  const plannerEvents = data.planner?.events || []
  const todayPlannedCount = plannerEvents.filter((e) => e.date === todayKey || (e.recurrence === 'daily' && e.date <= todayKey)).length
  const todayPlannedDone = plannerEvents.filter((e) => (e.date === todayKey && e.completed) || (e.recurrence && e.recurrence !== 'none' && (e.completedDates || []).includes(todayKey))).length

  const sections = {
    hero: (
      <section key="hero" className="dash-top-bento" aria-label="Dashboard overview and water tracker">
        <div className={`dash-hero-card is-period-${heroPeriod}`}>
          <HeroNatureBackdrop period={heroPeriod} />
          <div className="dash-hero-top">
            <span className="dash-hero-eyebrow"><span className="eyebrow-line" /> {MONTHS[month].toUpperCase()} · 2027</span>
            <span className="dash-hero-greet"><PeriodIcon size={12} /> {firstName ? `${greeting}, ${firstName}` : greeting}</span>
          </div>

          <div className="dash-hero-mid">
            <div className="dash-hero-copy">
              <h1>A little better, every day.</h1>
              <p>Your habits are the quiet architecture of your life.</p>
            </div>
            <div className="dash-hero-ring">
              <Ring value={stats.rate} size={78} stroke={6} color="var(--dash-ring-fg, #347858)" track="var(--dash-ring-track, rgba(52, 120, 88, 0.14))">
                <span className="dash-hero-ring-val">{stats.rate}%</span>
              </Ring>
              <small>Monthly rate</small>
            </div>
          </div>

          <div className="dash-hero-stats">
            <div className="dash-hstat"><b>{stats.completed}<span>/{stats.possible}</span></b><small>Check-ins</small></div>
            <div className="dash-hstat"><b>{stats.activeHabits}</b><small>Active habits</small></div>
            <div className="dash-hstat"><b>{stats.activeDays}<span>/{monthCount(2027, month)}</span></b><small>Days in motion</small></div>
            <div className="dash-hstat"><b>{goals.length ? `${checkedGoals}/${goals.length}` : '0'}</b><small>Monthly goals</small></div>
          </div>

          <div className="dash-hero-actions">
            <button type="button" className="button-primary dash-cta-main" onClick={onAddHabit}><Plus size={15} /> New habit</button>
            <button type="button" className="dash-cta-ghost" onClick={() => setView('planner')}><CalendarDays size={14} /> Planner</button>
            <button type="button" className="dash-cta-ghost" onClick={() => setView('journal')}><NotebookPen size={14} /> Journal</button>
            <button type="button" className="dash-cta-ghost" onClick={() => setView('sleep')}><MoonStar size={14} /> Sleep</button>
          </div>
        </div>

        <WaterTrackerCard
          waterLogs={waterLogs}
          waterGoalMl={waterGoalMl}
          today={today}
          onAdjustWater={onAdjustWater}
          onSetWater={onSetWater}
          onSaveWaterGoal={onSaveWaterGoal}
        />
      </section>
    ),
    routine: (
      <div key="routine" className="dashboard-columns">
        <div className="dashboard-main-column">
          <TrackingGrid data={data} month={month} todayDay={todayDay} toggleCell={toggleCell} onEditHabit={onEditHabit} onReorderHabits={onReorderHabits} />
        </div>
        <div className="dashboard-side-column">
          <GoalsCard goals={goals} month={month} {...goalHandlers} />
          <WeekChart data={data} month={month} />
        </div>
      </div>
    ),
    showcase: (
      <div key="showcase" className="dash-showcase-stack">
        <DashboardShowcase data={data} today={today} setView={setView} />
        <div className="dash-extra-duo is-single">
          <button type="button" className="card dash-duo-card" onClick={() => setView('planner')}>
            <span className="dash-spot-icon pln"><CalendarDays size={15} /></span>
            <div className="dash-duo-body">
              <b>Life Planner</b>
              <small>{todayPlannedCount ? `${todayPlannedDone}/${todayPlannedCount} scheduled today` : 'No items scheduled today — plan your week'}</small>
            </div>
            <ArrowRight size={14} />
          </button>
        </div>
      </div>
    ),
  }

  return <div className="dash-bento-page">
    <TodayTickList data={data} today={today} todayKey={todayKey} toggleCell={toggleCell} onAddHabit={onAddHabit} onEditHabit={onEditHabit} />
    {sections.hero}
    {sections.routine}
    {sections.showcase}
  </div>
}

function HabitsPage({ habits, onAdd, onEdit, onDelete, onReorder, onMove, onRecover, data, month, today }) {
  const [filter, setFilter] = useState('All habits')
  const [query, setQuery] = useState('')
  const [dragState, setDragState] = useState({ fromId: null, overId: null, after: false })
  const dragRef = useRef({ fromId: null, overId: null, after: false })
  const setDrag = (next) => {
    dragRef.current = next
    setDragState(next)
  }
  const clearDrag = () => setDrag({ fromId: null, overId: null, after: false })
  const DAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
  const yestDt = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1)
  const yestKey = dateKey(yestDt.getFullYear(), yestDt.getMonth(), yestDt.getDate())

  const startHandlePointerDrag = (event, habitId) => {
    if (event.pointerType === 'mouse') return
    event.preventDefault()
    event.stopPropagation()
    setDrag({ fromId: habitId, overId: null, after: false })
    const onMovePtr = (moveEv) => {
      const el = document.elementFromPoint(moveEv.clientX, moveEv.clientY)?.closest?.('[data-habit-id]')
      const targetId = el?.getAttribute('data-habit-id') || null
      if (!targetId || targetId === habitId) {
        setDrag({ fromId: habitId, overId: null, after: false })
        return
      }
      const rect = el.getBoundingClientRect()
      const after = moveEv.clientY > rect.top + rect.height / 2
      if (dragRef.current.overId !== targetId || dragRef.current.after !== after) {
        setDrag({ fromId: habitId, overId: targetId, after })
      }
    }
    const finishPtr = () => {
      window.removeEventListener('pointermove', onMovePtr)
      window.removeEventListener('pointerup', finishPtr)
      window.removeEventListener('pointercancel', finishPtr)
      const { fromId, overId, after } = dragRef.current
      if (fromId && overId && fromId !== overId) onReorder?.(fromId, overId, after)
      clearDrag()
    }
    window.addEventListener('pointermove', onMovePtr)
    window.addEventListener('pointerup', finishPtr)
    window.addEventListener('pointercancel', finishPtr)
  }

  const categories = ['All habits', 'Active', 'Paused']
  const shown = habits.filter((habit) => (filter === 'Active' ? habit.active : filter === 'Paused' ? !habit.active : true) && `${habit.name} ${habit.category}`.toLowerCase().includes(query.toLowerCase()))
  return <section className="card habits-page-card">
    <div className="habit-controls"><div className="filter-tabs">{categories.map((item) => <button key={item} className={filter === item ? 'selected' : ''} onClick={() => setFilter(item)}>{item}<span>{item === 'All habits' ? habits.length : item === 'Active' ? habits.filter((h) => h.active).length : habits.filter((h) => !h.active).length}</span></button>)}</div>
      <label className="search-box"><span>⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a habit..." /></label></div>
    <div className="habits-list">
      {shown.map((habit) => {
        const doneCount = Object.entries(data.records).filter(([key, ids]) => key.startsWith(`2027-${String(month + 1).padStart(2, '0')}`) && key >= (habit.startDate || '0000-00-00') && ids.includes(habit.id)).length
        const opp = Math.max(1, countHabitOpportunities([habit], 2027, month, monthCoverage(data, month)))
        const monthPct = Math.min(100, percent(doneCount, opp))
        const weekDone = Array.from({ length: 7 }, (_, i) => {
          const dt = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i)
          return (data.records[dateKey(dt.getFullYear(), dt.getMonth(), dt.getDate())] || []).includes(habit.id)
        }).filter(Boolean).length
        const streak = getStreak(data, habit.id, 2027, month, getStreakDay(month, today)).current
        const missedYesterday = habit.active && isHabitScheduledOn(habit, yestKey) && !(data.records[yestKey] || []).includes(habit.id) && !(habit.recoveryDates || []).includes(yestKey)
        const isDragging = dragState.fromId === habit.id
        const isOver = dragState.overId === habit.id && dragState.fromId && dragState.fromId !== habit.id
        const dropClass = isOver ? (dragState.after ? 'drop-after' : 'drop-before') : ''
        const scheduleLabel = Array.isArray(habit.scheduleDays) && habit.scheduleDays.length > 0 && habit.scheduleDays.length < 7
          ? habit.scheduleDays.map((d) => DAY_LETTERS[d]).join('·')
          : habit.frequency === 'daily' ? 'Every day' : `${habit.targetPerWeek} days / week`
        return <article
          data-habit-id={habit.id}
          draggable
          onDragStart={(event) => {
            event.dataTransfer.effectAllowed = 'move'
            event.dataTransfer.setData('text/plain', habit.id)
            setDrag({ fromId: habit.id, overId: null, after: false })
          }}
          onDragOver={(event) => {
            if (!dragRef.current.fromId || dragRef.current.fromId === habit.id) return
            event.preventDefault()
            event.dataTransfer.dropEffect = 'move'
            const rect = event.currentTarget.getBoundingClientRect()
            const after = event.clientY > rect.top + rect.height / 2
            if (dragRef.current.overId !== habit.id || dragRef.current.after !== after) {
              setDrag({ fromId: dragRef.current.fromId, overId: habit.id, after })
            }
          }}
          onDrop={(event) => {
            event.preventDefault()
            const fromId = dragRef.current.fromId || event.dataTransfer.getData('text/plain')
            const rect = event.currentTarget.getBoundingClientRect()
            const after = event.clientY > rect.top + rect.height / 2
            if (fromId && fromId !== habit.id) onReorder?.(fromId, habit.id, after)
            clearDrag()
          }}
          onDragEnd={clearDrag}
          className={`habit-card-row ${!habit.active ? 'paused' : ''} ${isDragging ? 'is-dragging' : ''} ${dropClass}`}
          key={habit.id}
        >
          <button
            type="button"
            className="drag-handle habit-drag-handle"
            aria-label={`Reorder ${habit.name}. Drag or press Alt + Up/Down arrow`}
            title="Drag to reorder (or Alt + ↑ / ↓)"
            onPointerDown={(event) => startHandlePointerDrag(event, habit.id)}
            onKeyDown={(event) => {
              if (event.altKey && event.key === 'ArrowUp') { event.preventDefault(); onMove?.(habit.id, -1) }
              if (event.altKey && event.key === 'ArrowDown') { event.preventDefault(); onMove?.(habit.id, 1) }
            }}
          >
            <GripVertical size={15} />
          </button>
          <div className="habit-card-mark" style={{ background: `${habit.color}19`, color: habit.color }}><HabitIcon category={habit.category} /></div>
          <div className="habit-details">
            <div className="habit-title-line"><h3>{habit.name}</h3><span className={`status-tag ${habit.active ? 'active' : 'paused-tag'}`}>{habit.active ? 'Active' : 'Paused'}</span></div>
            <p>{habit.description || 'A small commitment to your future self.'}</p>
            <div className="habit-metadata">
              <span><i style={{ background: habit.color }} />{habit.category}</span>
              <span><Clock3 size={13} />{scheduleLabel}</span>
              {habit.reminderTime && <span><Bell size={12} />{formatTime12h(habit.reminderTime)}</span>}
              <span><Flame size={13} />{streak} day streak</span>
              <span>{weekDone}/7 this week</span>
            </div>
            <div className="habit-mini-prog"><i style={{ width: `${monthPct}%`, background: habit.color }} /></div>
          </div>
          <div className="habit-month-count">
            <b>{doneCount}</b><span>this month</span>
            {missedYesterday && onRecover && (
              <button type="button" className="habit-recover-btn" title="Protect your streak for yesterday" onClick={() => onRecover(habit.id, yestKey)}>Recover</button>
            )}
          </div>
          <div className="habit-actions"><button onClick={() => onEdit(habit)} aria-label="Edit habit"><Settings2 size={16} /></button><button onClick={() => onDelete(habit)} aria-label="Delete habit"><Trash2 size={15} /></button></div>
        </article>
      })}
      {!shown.length && <div className="empty-state"><CircleHelp size={22} /><b>No habits found</b><span>Try a different search or add a new habit.</span></div>}
    </div>
    <button className="add-habit-row" onClick={onAdd}><span><Plus size={16} /></span> Add another habit</button>
    <div className="habit-list-footnote"><span className="soft-lock">✦</span> Drag the grip handle to reorder habits — updates your Dashboard too.</div>
  </section>
}

function HabitIcon({ category }) {
  if (category === 'Wellness') return <Droplets size={17} />
  if (category === 'Learning') return <BookOpen size={17} />
  if (category === 'Movement') return <Activity size={17} />
  return <Leaf size={17} />
}

function StatisticsPage({ data, stats, month }) {
  const [insightTab, setInsightTab] = useState('overview')
  const habits = data.habits.filter((habit) => habit.active)
  const days = monthCount(2027, month)
  const daily = Array.from({ length: days }, (_, index) => {
    const key = dateKey(2027, month, index + 1)
    const done = (data.records[key] || []).filter((id) => habits.some((habit) => habit.id === id && habitHasStarted(habit, key))).length
    const possible = habits.filter((habit) => habitHasStarted(habit, key)).length
    return { day: index + 1, value: percent(done, possible), done }
  })
  const byHabit = habits.map((habit) => {
    const done = Object.entries(data.records).filter(([key, ids]) => key.startsWith(`2027-${String(month + 1).padStart(2, '0')}`) && key >= (habit.startDate || '0000-00-00') && ids.includes(habit.id)).length
    return { ...habit, done, rate: percent(done, countHabitOpportunities([habit], 2027, month, monthCoverage(data, month))) }
  }).sort((a, b) => b.rate - a.rate)
  const yearly = Array.from({ length: 12 }, (_, index) => {
    const monthDays = monthCount(2027, index)
    const possible = countHabitOpportunities(habits, 2027, index, monthCoverage(data, index))
    const done = Array.from({ length: monthDays }, (_, d) => { const key = dateKey(2027, index, d + 1); return (data.records[key] || []).filter((id) => habits.some((habit) => habit.id === id && habitHasStarted(habit, key))).length }).reduce((a, b) => a + b, 0)
    return { name: SHORT_MONTHS[index], rate: percent(done, possible) }
  })
  const bestMonthIndex = yearly.reduce((best, item, i) => item.rate > yearly[best].rate ? i : best, 0)
  const dailyCount = monthCoverage(data, month)
  const dailyAverage = daily.slice(0, dailyCount).length ? Math.round(daily.slice(0, dailyCount).reduce((sum, item) => sum + item.value, 0) / dailyCount) : 0
  const top = byHabit[0]
  const strongestStreak = habits.reduce((best, habit) => Math.max(best, getStreak(data, habit.id, 2027, month, getStreakDay(month)).current), 0)
  const longestStreak = habits.reduce((best, habit) => Math.max(best, getStreak(data, habit.id, 2027, month, getStreakDay(month)).longest), 0)

  // Cross-domain insights
  const books = data.books || []
  const pagesRead = books.reduce((s, b) => s + (Number(b.currentPage) || 0), 0)
  const finishedBooks = books.filter((b) => b.status === 'finished').length
  const sleepLogs = data.sleepLogs || []
  const avgSleepMin = sleepLogs.length ? Math.round(sleepLogs.reduce((s, l) => s + (Number(l.durationMinutes) || calcSleepMinutes(l.bedtime, l.wakeTime)), 0) / sleepLogs.length) : 0
  const moneyTx = data.money?.transactions || []
  const moneyIn = moneyTx.filter((t) => t.type === 'income').reduce((s, t) => s + (Number(t.amount) || 0), 0)
  const moneyOut = moneyTx.filter((t) => t.type === 'expense').reduce((s, t) => s + (Number(t.amount) || 0), 0)
  const moneySaved = (data.money?.savingsGoals || []).reduce((s, g) => s + (Number(g.savedAmount) || 0), 0)
  const journalEntries = Object.keys(data.journal?.entries || {}).length
  const achievements = [
    { label: '7-Day Streak', earned: longestStreak >= 7, detail: `Best: ${longestStreak}d` },
    { label: 'Book Finisher', earned: finishedBooks >= 1, detail: `${finishedBooks} finished` },
    { label: 'Sleep Logged', earned: sleepLogs.length >= 3, detail: `${sleepLogs.length} nights` },
    { label: 'Money Saver', earned: moneySaved > 0, detail: formatINR(moneySaved) },
    { label: 'Storyteller', earned: journalEntries >= 3, detail: `${journalEntries} entries` },
  ]
  const comparisonData = [
    { name: 'Habits', value: stats.rate, fill: '#347858' },
    { name: 'Sleep', value: Math.min(100, percent(avgSleepMin, (Number(data.settings?.sleepGoalHours) || 8) * 60)), fill: '#5b7db8' },
    { name: 'Reading', value: Math.min(100, percent(finishedBooks, Number(data.libraryMeta?.monthlyBooksGoal) || 2)), fill: '#c98e57' },
  ]

  return <div className="stats-page">
    <div className="stats-summary-row">
      <div className="stats-highlight"><div className="highlight-orbit orbit-one" /><div className="highlight-orbit orbit-two" /><div className="highlight-content"><span className="section-kicker light-kicker">YOUR COMPLETION RATE</span><div className="highlight-rate">{stats.rate}<sup>%</sup></div><p>You’re building a rhythm that lasts.</p><div className="highlight-compare"><ArrowUpRight size={13} /> <b>4.2%</b><span>from last month</span></div></div><Ring value={stats.rate} size={96} stroke={7} color="#b9d3a9" track="#ffffff20"><span className="light-ring">{stats.rate}%</span></Ring></div>
      <div className="stat-small-card"><span className="small-stat-icon"><Flame size={17} /></span><span className="small-stat-label">CURRENT STREAK</span><b>{strongestStreak}<small> days</small></b><span className="small-stat-note">Longest streak: {longestStreak} days</span><div className="streak-dots">{Array.from({ length: 7 }, (_, i) => <i className={i < Math.min(strongestStreak, 7) ? 'lit' : ''} key={i} />)}</div></div>
      <div className="stat-small-card"><span className="small-stat-icon mint"><CheckCircle2 size={17} /></span><span className="small-stat-label">CHECK-INS LOGGED</span><b>{stats.completed}<small> / {stats.possible}</small></b><span className="small-stat-note">Every mark counts</span><div className="mini-progress"><i style={{ width: `${stats.rate}%` }} /></div></div>
      <div className="stat-small-card"><span className="small-stat-icon peach"><TrendingUp size={17} /></span><span className="small-stat-label">DAILY AVERAGE</span><b>{dailyAverage}<small>%</small></b><span className="small-stat-note">{top ? `Best: ${top.name}` : 'No check-ins yet'}</span><div className="mini-sparkline">{daily.slice(0, 14).map((item, i) => <i key={i} style={{ height: `${Math.max(5, item.value * .33)}px` }} />)}</div></div>
    </div>

    <div className="stats-domain-tabs" role="tablist" aria-label="Life insight domain">
      {['overview', 'life-balance', 'achievements'].map((id) => (
        <button key={id} type="button" role="tab" aria-selected={insightTab === id} className={insightTab === id ? 'selected' : ''} onClick={() => setInsightTab(id)}>
          {id === 'overview' ? 'Habits Overview' : id === 'life-balance' ? 'Reading, Sleep & Money' : 'Achievements'}
        </button>
      ))}
    </div>

    {insightTab === 'life-balance' && <section className="card stats-balance-card">
      <div className="stats-life-kpis">
        <div><small>READING</small><b>{pagesRead.toLocaleString()} pg</b><span>{finishedBooks} finished</span></div>
        <div><small>SLEEP AVG</small><b>{avgSleepMin ? formatDuration(avgSleepMin) : '—'}</b><span>{sleepLogs.length} nights</span></div>
        <div><small>MONEY</small><b>{formatINR(moneyIn - moneyOut)}</b><span>Saved {formatINR(moneySaved)}</span></div>
      </div>
      <div className="chart-area" style={{ height: 220 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={comparisonData} margin={{ top: 10, right: 12, left: 0, bottom: 2 }}>
            <CartesianGrid vertical={false} stroke="#edf0eb" strokeDasharray="3 5" />
            <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill: '#8e9890', fontSize: 10 }} />
            <YAxis width={36} domain={[0, 100]} tickLine={false} axisLine={false} tick={{ fill: '#8e9890', fontSize: 9.5 }} tickFormatter={(v) => `${v}%`} />
            <Tooltip content={<ChartTip suffix="% of goal" />} cursor={{ fill: 'rgba(52, 120, 88, 0.08)', radius: 6 }} />
            <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={42}>
              {comparisonData.map((entry) => <Cell key={entry.name} fill={entry.fill} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>}

    {insightTab === 'achievements' && <section className="card stats-ach-card">
      <div className="stats-ach-grid">
        {achievements.map((a) => (
          <div key={a.label} className={`stats-ach-badge ${a.earned ? 'earned' : ''}`}>
            <Sparkles size={16} />
            <b>{a.label}</b>
            <small>{a.detail}</small>
          </div>
        ))}
      </div>
    </section>}

    <div className="stats-chart-grid">
      <section className="card stats-chart-card daily-chart-card"><div className="card-heading compact-heading"><div><div className="section-kicker">THE DAILY DETAIL</div><h2>Completion by day</h2></div><span className="chart-chip"><i /> {MONTHS[month]} 2027</span></div>
        <div className="chart-area daily-chart"><ResponsiveContainer width="100%" height="100%"><LineChart data={daily} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="#edf0eb" strokeDasharray="3 5" />
          <XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fill: '#a0a69c', fontSize: 9 }} interval={4} />
          <YAxis domain={[0, 100]} ticks={[0, 50, 100]} tickLine={false} axisLine={false} tick={{ fill: '#a0a69c', fontSize: 9 }} tickFormatter={(v) => `${v}%`} />
          <Tooltip content={<ChartTip suffix="% complete" />} />
          <Line dataKey="value" type="monotone" stroke="#377a59" strokeWidth={2.5} dot={false} activeDot={{ r: 4, fill: '#377a59', stroke: '#fff', strokeWidth: 2 }} />
        </LineChart></ResponsiveContainer></div>
      </section>
      <section className="card stats-chart-card monthly-chart-card"><div className="card-heading compact-heading"><div><div className="section-kicker">THE BIG PICTURE</div><h2>Month by month</h2></div><span className="year-mini-pill">2027</span></div>
        <div className="chart-area month-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={yearly} margin={{ top: 12, right: 2, left: -24, bottom: 0 }} barSize={13}>
          <CartesianGrid vertical={false} stroke="#edf0eb" strokeDasharray="3 5" /><XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill: '#9ba298', fontSize: 9 }} interval={1} /><YAxis domain={[0, 100]} hide /><Tooltip content={<ChartTip suffix="% complete" />} /><Bar dataKey="rate" radius={[4, 4, 2, 2]}>{yearly.map((item, index) => <Cell key={index} fill={index === month ? '#347858' : item.rate ? '#aac29e' : '#e7ebe3'} />)}</Bar>
        </BarChart></ResponsiveContainer></div><div className="monthly-foot"><span><i className="deep-dot" /> Selected month</span><span>Best month <b>{SHORT_MONTHS[bestMonthIndex]}</b></span></div>
      </section>
      <section className="card performance-card"><div className="card-heading compact-heading"><div><div className="section-kicker">A CLOSER LOOK</div><h2>Habit performance</h2></div><span className="soft-count">{habits.length} habits</span></div>
        <div className="performance-list">{byHabit.map((habit, index) => <div className="performance-row" key={habit.id}><span className="performance-index">0{index + 1}</span><span className="performance-dot" style={{ background: habit.color }} /><b>{habit.name}</b><div className="performance-track"><i style={{ width: `${habit.rate}%`, background: habit.color }} /></div><span className="performance-rate">{habit.rate}%</span></div>)}</div>
      </section>
      <section className="card insight-card"><BrandMark className="insight-watermark" /><div className="section-kicker">A NOTE FOR YOU</div><h2>Progress has a rhythm.</h2><p>Not every day needs to be perfect. The goal is simply to keep returning to the things that make you feel like you.</p><div className="insight-rule" /><div className="insight-bottom"><span>YOUR {MONTHS[month].toUpperCase()} REFLECTION</span><ArrowDownRight size={16} /></div></section>
    </div>
  </div>
}

function YearOverview({ data }) {
  const habits = data.habits.filter((h) => h.active)
  const monthly = Array.from({ length: 12 }, (_, month) => {
    const days = monthCount(2027, month)
    const completed = Array.from({ length: days }, (_, d) => (data.records[dateKey(2027, month, d + 1)] || []).filter((id) => habits.some((h) => h.id === id)).length).reduce((a, b) => a + b, 0)
    const possible = countHabitOpportunities(habits, 2027, month, monthCoverage(data, month))
    return { month, completed, rate: percent(completed, possible) }
  })
  const total = monthly.reduce((sum, item) => sum + item.completed, 0)
  const annualPossible = Array.from({ length: 12 }, (_, month) => countHabitOpportunities(habits, 2027, month, monthCount(2027, month))).reduce((sum, opportunities) => sum + opportunities, 0)
  const best = monthly.reduce((prev, current) => current.rate > prev.rate ? current : prev, monthly[0])
  const heatMonths = MONTHS.map((fullName, monthIndex) => {
    const days = monthCount(2027, monthIndex)
    const offset = (new Date(2027, monthIndex, 1).getDay() + 6) % 7
    const cells = Array.from({ length: offset }, () => null)
    for (let day = 1; day <= days; day += 1) {
      const key = dateKey(2027, monthIndex, day)
      const done = (data.records[key] || []).filter((id) => habits.some((habit) => habit.id === id && habitHasStarted(habit, key))).length
      cells.push({ key, done, rate: percent(done, habits.length) })
    }
    while (cells.length % 7) cells.push(null)
    const columns = Array.from({ length: cells.length / 7 }, (_, week) => cells.slice(week * 7, (week + 1) * 7))
    return { label: SHORT_MONTHS[monthIndex], fullName, columns }
  })
  const monthsByQuarter = [monthly.slice(0, 4), monthly.slice(4, 8), monthly.slice(8, 12)]
  return <div className="year-page">
    <div className="year-summary-grid">
      <div className="year-progress-card"><div className="year-progress-top"><div><span className="section-kicker light-kicker">ONE DAY AT A TIME</span><h2>Your year in progress</h2><p>Every small promise kept is part of the picture.</p></div><Ring value={percent(total, annualPossible)} size={92} stroke={7} color="#b9d3a9" track="#ffffff20"><span className="light-ring">{percent(total, annualPossible)}%</span></Ring></div><div className="year-long-progress"><div><span>Annual check-ins</span><b>{total.toLocaleString()} <small>of {annualPossible.toLocaleString()}</small></b></div><div className="year-track"><i style={{ width: `${percent(total, annualPossible)}%` }} /></div></div></div>
      <div className="year-fact-card"><div className="fact-icon"><Sparkles size={16} /></div><span className="section-kicker">YOUR BEST MONTH</span><b>{best.rate ? MONTHS[best.month] : 'Still unfolding'}</b><span>{best.rate ? `${best.rate}% of your habits completed` : 'There’s so much year ahead.'}</span><div className="fact-bottom"><span>2027 SO FAR</span><ArrowUpRight size={14} /></div></div>
      <div className="year-fact-card warm"><div className="fact-icon"><Target size={16} /></div><span className="section-kicker">YEARLY CONSISTENCY</span><b>{percent(total, annualPossible)}%</b><span>of all possible check-ins</span><div className="fact-bottom"><span>KEEP YOUR OWN PACE</span><TrendingUp size={14} /></div></div>
    </div>
    <section className="card year-months-card"><div className="card-heading compact-heading"><div><div className="section-kicker">TWELVE CHAPTERS</div><h2>Monthly overview</h2></div><span className="year-mini-pill">2027</span></div><div className="months-grid">{monthsByQuarter.flat().map((item) => <div className={`month-tile ${item.month === 0 ? 'active-month' : ''}`} key={item.month}><div className="month-tile-head"><b>{MONTHS[item.month]}</b><span>{item.rate}%</span></div><div className="month-tile-progress"><i style={{ width: `${item.rate}%` }} /></div><div className="month-tile-foot"><span>{item.completed} check-ins</span><Ring value={item.rate} size={24} stroke={3}><span className="tiny-ring">{item.rate}</span></Ring></div></div>)}</div></section>
    <section className="card heatmap-card"><div className="card-heading compact-heading"><div><div className="section-kicker">SHOWING UP ADDS UP</div><h2>Your consistency map</h2><p>Each tile is one day in your 2027 story.</p></div><div className="heat-legend"><span>Less</span><i className="heat-level-0" /><i className="heat-level-1" /><i className="heat-level-2" /><i className="heat-level-3" /><i className="heat-level-4" /><span>More</span></div></div>
      <div className="heatmap-scroll"><div className="heatmap"><div className="heat-day-labels"><span>Mon</span><span /><span>Wed</span><span /><span>Fri</span><span /><span>Sun</span></div><div className="heat-months">{heatMonths.map((monthBlock) => <div className="heat-month" key={monthBlock.label}><div className="heat-month-grid" style={{ '--cols': monthBlock.columns.length }}>{monthBlock.columns.map((column, colIndex) => <div className="heat-column" key={colIndex}>{Array.from({ length: 7 }, (_, rowIndex) => { const entry = column[rowIndex]; const level = !entry ? -1 : entry.done === 0 ? 0 : entry.rate < 34 ? 1 : entry.rate < 67 ? 2 : entry.rate < 100 ? 3 : 4; return <div className={`heat-cell ${entry ? `heat-level-${level}` : 'heat-blank'}`} title={entry ? `${entry.key}: ${entry.done} of ${habits.length} habits completed` : ''} key={rowIndex} /> })}</div>)}</div><span className="heat-month-label">{monthBlock.label}</span></div>)}</div></div></div>
      <div className="heat-foot"><span><span className="heat-foot-mark"><Check size={10} /></span> {total} habits completed so far</span><span className="heat-foot-right">A little done is still done.</span></div>
    </section>
  </div>
}

const safePage = (value, max) => {
  const num = Math.max(0, Math.round(Number(value) || 0))
  return max > 0 ? Math.min(num, max) : num
}
const bookProgress = (book) => {
  if (book.status === 'finished') return 100
  return book.totalPages > 0 ? percent(Math.min(book.currentPage || 0, book.totalPages), book.totalPages) : 0
}
const bookPagesRead = (book) => {
  const total = Math.max(0, Number(book.totalPages) || 0)
  const current = Math.max(0, Number(book.currentPage) || 0)
  if (book.status === 'finished') return total > 0 ? Math.max(current, total) : current
  return total > 0 ? Math.min(current, total) : current
}
const bookStatusLabel = (status) => BOOK_STATUSES.find((item) => item.id === status)?.label || 'Want to read'
const safeBookDate = (today) => dateKey(today.getFullYear(), today.getMonth(), today.getDate())

function WebCornerSvg({ className = '', variant = 'corner' }) {
  if (variant === 'drape') {
    return <svg className={className} viewBox="0 0 280 72" fill="none" aria-hidden="true">
      <g stroke="currentColor" strokeWidth="1" strokeLinecap="round">
        <path d="M0 0 Q70 38 140 10 Q210 42 280 0" />
        <path d="M18 0 Q72 28 140 6 Q208 32 262 0" strokeOpacity=".75" />
        <path d="M44 0 Q82 48 140 28 Q198 52 236 0" strokeOpacity=".6" />
        <line x1="70" y1="0" x2="72" y2="28" strokeOpacity=".7" />
        <line x1="140" y1="0" x2="140" y2="30" strokeOpacity=".7" />
        <line x1="210" y1="0" x2="208" y2="34" strokeOpacity=".7" />
        <line x1="40" y1="0" x2="54" y2="24" strokeOpacity=".55" />
        <line x1="240" y1="0" x2="226" y2="24" strokeOpacity=".55" />
      </g>
    </svg>
  }
  if (variant === 'mid') {
    return <svg className={className} viewBox="0 0 110 220" fill="none" aria-hidden="true">
      <g stroke="currentColor" strokeWidth="1" strokeLinecap="round">
        <line x1="0" y1="110" x2="96" y2="26" />
        <line x1="0" y1="110" x2="104" y2="74" />
        <line x1="0" y1="110" x2="104" y2="146" />
        <line x1="0" y1="110" x2="96" y2="194" />
        <path d="M30 82 Q36 96 36 110 Q36 124 30 138" />
        <path d="M58 58 Q68 82 68 110 Q68 138 58 162" strokeOpacity=".8" />
        <path d="M84 36 Q96 72 96 110 Q96 148 84 184" strokeOpacity=".62" />
      </g>
    </svg>
  }
  return <svg className={className} viewBox="0 0 240 240" fill="none" aria-hidden="true">
    <g stroke="currentColor" strokeWidth="1.05" strokeLinecap="round">
      <line x1="0" y1="0" x2="232" y2="18" />
      <line x1="0" y1="0" x2="210" y2="86" />
      <line x1="0" y1="0" x2="174" y2="150" />
      <line x1="0" y1="0" x2="122" y2="198" />
      <line x1="0" y1="0" x2="62" y2="226" />
      <line x1="0" y1="0" x2="14" y2="236" />
      <path d="M46 0 Q44 18 36 32 Q24 44 0 48" />
      <path d="M90 0 Q88 32 72 58 Q56 80 34 88 Q18 94 0 96" />
      <path d="M138 0 Q134 48 112 88 Q88 126 52 138 Q26 146 0 148" />
      <path d="M186 0 Q182 68 152 120 Q118 168 68 186 Q34 198 0 202" strokeOpacity=".78" />
      <path d="M226 0 Q220 82 186 146 Q146 206 86 226" strokeOpacity=".5" />
    </g>
  </svg>
}

const COVER_PATTERNS = ['waves', 'sun', 'arch', 'horizon']
function bookPatternFor(book) {
  const seed = `${book.id || ''}${book.title || ''}`
  let hash = 0
  for (let i = 0; i < seed.length; i += 1) hash = (hash * 31 + seed.charCodeAt(i)) % 997
  return COVER_PATTERNS[hash % COVER_PATTERNS.length]
}

function BookCover({ book, size = 'md', showRibbon = false }) {
  const [imgFailed, setImgFailed] = useState(false)
  useEffect(() => setImgFailed(false), [book.coverUrl])
  const showImage = Boolean(book.coverUrl) && !imgFailed
  const pattern = bookPatternFor(book)
  return <div className={`book-cover book-cover-${size} cover-art-${pattern}`} style={{ '--book-color': book.color || palette[0] }}>
    {showRibbon && <span className="book-ribbon" aria-hidden="true" />}
    <div className="book-cover-face">
      {showImage
        ? <img src={book.coverUrl} alt="" loading="lazy" onError={() => setImgFailed(true)} />
        : <div className="book-cover-fallback">
          <span className="book-cover-crease" aria-hidden="true" />
          <div className="book-cover-copy">
            <b>{book.title}</b>
            {book.author && <small>{book.author}</small>}
          </div>
          <div className="book-cover-motif" aria-hidden="true"><i /><i /><i /></div>
        </div>}
    </div>
    <span className="book-paper-edge" aria-hidden="true" />
  </div>
}

function StarRating({ value = 0, onChange, readOnly = false }) {
  return <div className={`star-rating ${readOnly ? 'read-only' : ''}`} role={readOnly ? 'img' : 'group'} aria-label={readOnly ? `${value} out of 5 stars` : 'Book rating'}>
    {[1, 2, 3, 4, 5].map((star) => {
      const filled = star <= value
      if (readOnly) return <Star key={star} size={11} className={filled ? 'lit' : ''} fill={filled ? 'currentColor' : 'none'} strokeWidth={1.8} />
      return <button key={star} type="button" className={`star-btn ${filled ? 'lit' : ''}`} aria-label={`Rate ${star} of 5 stars`} aria-pressed={filled} onClick={() => onChange(star === value ? 0 : star)}>
        <Star size={15} fill={filled ? 'currentColor' : 'none'} strokeWidth={1.8} />
      </button>
    })}
  </div>
}

function ShelfPlant() {
  return <div className="shelf-plant" aria-hidden="true">
    <div className="plant-leaves">
      <i className="leaf l1" /><i className="leaf l2" /><i className="leaf l3" /><i className="leaf l4" /><i className="leaf l5" />
    </div>
    <span className="plant-pot"><i className="pot-rim" /></span>
  </div>
}

function ShelfCandle() {
  return <div className="shelf-candle" aria-hidden="true">
    <span className="candle-halo" />
    <span className="candle-flame" />
    <span className="candle-wick" />
    <span className="candle-body"><i className="candle-band" /></span>
  </div>
}

function ShelfCat() {
  return <div className="shelf-cat" aria-hidden="true">
    <span className="cat-tail" />
    <span className="cat-body" />
    <span className="cat-head">
      <i className="cat-ear left" />
      <i className="cat-ear right" />
      <i className="cat-eye left" />
      <i className="cat-eye right" />
    </span>
  </div>
}

function RealisticSpine({ book, index, pulled, onSelect, isDragging, dropSide, onDragStartSpine, onDragOverSpine, onDropSpine, onDragEndSpine, onTouchHoldStart, onMoveBook }) {
  const pages = Math.max(120, Number(book.totalPages) || 240)
  const height = 114 + ((pages * 13 + index * 29) % 34)
  const width = 28 + ((pages + index * 11) % 12)
  const progress = bookProgress(book)
  const dropClass = dropSide ? `spine-drop-${dropSide}` : ''
  return <button
    type="button"
    role="listitem"
    data-book-id={book.id}
    draggable
    className={`shelf-spine ${pulled ? 'is-pulled' : ''} spine-${book.status} ${isDragging ? 'is-dragging' : ''} ${dropClass}`}
    style={{ '--spine-color': book.color || palette[index % palette.length], '--spine-h': `${height}px`, '--spine-w': `${width}px`, '--i': index }}
    aria-label={`${book.title}${book.author ? ` by ${book.author}` : ''}, ${bookStatusLabel(book.status)}, ${progress}% read. Drag to reorder or press Alt + Left/Right arrow`}
    aria-pressed={pulled}
    onDragStart={(event) => {
      event.dataTransfer.effectAllowed = 'move'
      event.dataTransfer.setData('text/plain', book.id)
      onDragStartSpine?.(book.id)
    }}
    onDragOver={(event) => {
      event.preventDefault()
      event.stopPropagation()
      event.dataTransfer.dropEffect = 'move'
      const rect = event.currentTarget.getBoundingClientRect()
      onDragOverSpine?.(book.id, event.clientX > rect.left + rect.width / 2)
    }}
    onDrop={(event) => {
      event.preventDefault()
      event.stopPropagation()
      const rect = event.currentTarget.getBoundingClientRect()
      onDropSpine?.(book.id, event.clientX > rect.left + rect.width / 2, event.dataTransfer.getData('text/plain'))
    }}
    onDragEnd={onDragEndSpine}
    onTouchStart={(event) => onTouchHoldStart?.(event, book.id)}
    onKeyDown={(event) => {
      if (event.altKey && event.key === 'ArrowLeft') { event.preventDefault(); onMoveBook?.(book.id, -1) }
      if (event.altKey && event.key === 'ArrowRight') { event.preventDefault(); onMoveBook?.(book.id, 1) }
    }}
    onClick={() => onSelect(book)}
  >
    <span className="spine-tip" aria-hidden="true">{book.title}</span>
    <span className="spine-band top" aria-hidden="true" />
    <span className="shelf-spine-title">{book.title}</span>
    {book.status === 'finished' && <span className="spine-status-dot finished" aria-hidden="true" title="Finished" />}
    {book.status === 'reading' && <span className="spine-progress-pip" style={{ '--p': `${progress}%` }} aria-hidden="true" />}
    <span className="spine-band bottom" aria-hidden="true" />
  </button>
}

const BOOKS_PER_SHELF = 14

function LibraryPage({ books, theme, selectedBookId, onSelectBook, onAdd, onEdit, onDelete, onPatch, onReorderBooks, onMoveBook }) {
  const [filter, setFilter] = useState('all')
  const [pulseBookId, setPulseBookId] = useState(null)
  const [dragState, setDragState] = useState({ fromId: null, overId: null, after: false })
  const dragRef = useRef({ fromId: null, overId: null, after: false })
  const didDragRef = useRef(false)
  const touchTimerRef = useRef(null)
  const listSectionRef = useRef(null)

  const setDrag = (next) => {
    dragRef.current = next
    setDragState(next)
  }
  const clearDrag = () => {
    setDrag({ fromId: null, overId: null, after: false })
    window.setTimeout(() => { didDragRef.current = false }, 80)
  }
  useEffect(() => () => window.clearTimeout(touchTimerRef.current), [])

  const startTouchBookDrag = (event, bookId) => {
    const touch = event.touches?.[0]
    if (!touch) return
    const startX = touch.clientX
    const startY = touch.clientY
    let active = false
    window.clearTimeout(touchTimerRef.current)
    touchTimerRef.current = window.setTimeout(() => {
      active = true
      didDragRef.current = true
      if (navigator.vibrate) navigator.vibrate(12)
      setDrag({ fromId: bookId, overId: null, after: false })
    }, 180)
    const onMove = (moveEv) => {
      const pt = moveEv.touches?.[0]
      if (!pt) return
      if (!active) {
        if (Math.hypot(pt.clientX - startX, pt.clientY - startY) > 10) {
          window.clearTimeout(touchTimerRef.current)
          cleanup()
        }
        return
      }
      moveEv.preventDefault()
      const hit = document.elementFromPoint(pt.clientX, pt.clientY)?.closest?.('[data-book-id]')
      const targetId = hit?.getAttribute('data-book-id') || null
      if (!targetId || targetId === bookId) {
        setDrag({ fromId: bookId, overId: null, after: false })
        return
      }
      const rect = hit.getBoundingClientRect()
      const after = pt.clientX > rect.left + rect.width / 2
      if (dragRef.current.overId !== targetId || dragRef.current.after !== after) {
        setDrag({ fromId: bookId, overId: targetId, after })
      }
    }
    const cleanup = () => {
      window.clearTimeout(touchTimerRef.current)
      window.removeEventListener('touchmove', onMove)
      window.removeEventListener('touchend', onEnd)
      window.removeEventListener('touchcancel', onEnd)
    }
    const onEnd = () => {
      cleanup()
      if (!active) return
      const { fromId, overId, after } = dragRef.current
      if (fromId && overId && fromId !== overId) onReorderBooks?.(fromId, overId, after)
      clearDrag()
    }
    window.addEventListener('touchmove', onMove, { passive: false })
    window.addEventListener('touchend', onEnd)
    window.addEventListener('touchcancel', onEnd)
  }

  const handleSpineSelect = (book) => {
    if (didDragRef.current) return
    onSelectBook(book)
  }

  const handleDropAtShelfEnd = (event, shelfBooks) => {
    event.preventDefault()
    const fromId = dragRef.current.fromId || event.dataTransfer.getData('text/plain')
    const anchor = shelfBooks[shelfBooks.length - 1]
    if (fromId && anchor && fromId !== anchor.id) {
      onReorderBooks?.(fromId, anchor.id, true)
    }
    clearDrag()
  }

  const finishedBooks = books.filter((book) => book.status === 'finished')
  const finished2027 = finishedBooks.filter((book) => !book.finishedDate || book.finishedDate.startsWith('2027-')).length
  const totalPagesRead = books.reduce((sum, book) => sum + bookPagesRead(book), 0)
  const readingNow = books.filter((book) => book.status === 'reading')
  const wantBooks = books.filter((book) => book.status === 'want')
  const topShelfBooks = books.slice(0, BOOKS_PER_SHELF)
  const bottomShelfBooks = books.slice(BOOKS_PER_SHELF)
  const counts = {
    all: books.length,
    want: wantBooks.length,
    reading: readingNow.length,
    finished: finishedBooks.length,
  }
  const filtered = filter === 'all' ? books : books.filter((book) => book.status === filter)
  const showReadingNow = (filter === 'all' || filter === 'reading') && readingNow.length > 0
  const collectionBooks = filter === 'reading' ? [] : filtered
  const isSpidey = theme === 'spiderman'

  const bumpPages = (book, current, total) => {
    const next = safePage(current + 10, total)
    const patch = { currentPage: next }
    if (total > 0 && next >= total && book.status !== 'finished') patch.status = 'finished'
    onPatch(book.id, patch)
    setPulseBookId(book.id)
    window.setTimeout(() => setPulseBookId((cur) => cur === book.id ? null : cur), 520)
  }

  return <div className="library-page">
    <section className="bookcase-cabinet" aria-label="Realistic wooden library bookcase">
      {isSpidey && <div className="bookcase-webs" aria-hidden="true">
        <WebCornerSvg className="bc-web bc-web-tl" />
        <WebCornerSvg className="bc-web bc-web-tr" />
        <WebCornerSvg className="bc-web bc-web-bl" />
        <WebCornerSvg className="bc-web bc-web-br" />
        <WebCornerSvg className="bc-web bc-web-drape" variant="drape" />
        <span className="bc-web-strand" />
      </div>}

      <div className="shelf-motes" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /><i /></div>

      <header className="bookcase-header">
        <div className="bookcase-title">
          <h2>Library</h2>
          <span>{finished2027} finished in 2027 · {totalPagesRead.toLocaleString()} pages read{books.length > 1 ? ' · Drag books to reorder' : ''}</span>
        </div>
        <div className="bookcase-actions">
          <button type="button" className="bookcase-circle-btn" aria-label="Add a book" title="Add a book" onClick={onAdd}><Plus size={15} /></button>
          <button type="button" className="bookcase-circle-btn" aria-label="Jump to reading list" title="View full list" onClick={() => listSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}><ArrowUpRight size={15} /></button>
        </div>
      </header>

      <div className="bookcase-tier bookcase-tier-top">
        <div className="bookcase-row bookcase-row-top">
          <div
            className={`spine-cluster ${dragState.fromId ? 'drag-active' : ''}`}
            role="list"
            aria-label="Bookshelf row 1"
            onDragOver={(event) => { if (dragRef.current.fromId) event.preventDefault() }}
            onDrop={(event) => handleDropAtShelfEnd(event, topShelfBooks)}
          >
            {topShelfBooks.length > 0
              ? topShelfBooks.map((book, index) => <RealisticSpine
                key={book.id}
                book={book}
                index={index}
                pulled={selectedBookId === book.id}
                isDragging={dragState.fromId === book.id}
                dropSide={dragState.overId === book.id && dragState.fromId !== book.id ? (dragState.after ? 'after' : 'before') : null}
                onSelect={handleSpineSelect}
                onDragStartSpine={(id) => { didDragRef.current = true; setDrag({ fromId: id, overId: null, after: false }) }}
                onDragOverSpine={(id, after) => { if (dragRef.current.fromId && dragRef.current.fromId !== id && (dragRef.current.overId !== id || dragRef.current.after !== after)) setDrag({ fromId: dragRef.current.fromId, overId: id, after }) }}
                onDropSpine={(targetId, after, rawId) => {
                  const fromId = dragRef.current.fromId || rawId
                  if (fromId && targetId && fromId !== targetId) onReorderBooks?.(fromId, targetId, after)
                  clearDrag()
                }}
                onDragEndSpine={clearDrag}
                onTouchHoldStart={startTouchBookDrag}
                onMoveBook={onMoveBook}
              />)
              : <span className="shelf-empty-hint">Add your first book to place it here</span>}
          </div>
          <ShelfPlant />
        </div>
        <div className="bookcase-plank" aria-hidden="true"><span className="plank-bevel" /></div>
      </div>

      <div className="bookcase-tier bookcase-tier-bottom">
        <div className="bookcase-row bookcase-row-bottom">
          <div
            className={`spine-cluster ${dragState.fromId ? 'drag-active' : ''}`}
            role="list"
            aria-label="Bookshelf row 2"
            onDragOver={(event) => { if (dragRef.current.fromId) event.preventDefault() }}
            onDrop={(event) => handleDropAtShelfEnd(event, bottomShelfBooks.length ? bottomShelfBooks : topShelfBooks)}
          >
            {bottomShelfBooks.map((book, index) => <RealisticSpine
              key={book.id}
              book={book}
              index={index + BOOKS_PER_SHELF}
              pulled={selectedBookId === book.id}
              isDragging={dragState.fromId === book.id}
              dropSide={dragState.overId === book.id && dragState.fromId !== book.id ? (dragState.after ? 'after' : 'before') : null}
              onSelect={handleSpineSelect}
              onDragStartSpine={(id) => { didDragRef.current = true; setDrag({ fromId: id, overId: null, after: false }) }}
              onDragOverSpine={(id, after) => { if (dragRef.current.fromId && dragRef.current.fromId !== id && (dragRef.current.overId !== id || dragRef.current.after !== after)) setDrag({ fromId: dragRef.current.fromId, overId: id, after }) }}
              onDropSpine={(targetId, after, rawId) => {
                const fromId = dragRef.current.fromId || rawId
                if (fromId && targetId && fromId !== targetId) onReorderBooks?.(fromId, targetId, after)
                clearDrag()
              }}
              onDragEndSpine={clearDrag}
              onTouchHoldStart={startTouchBookDrag}
              onMoveBook={onMoveBook}
            />)}
          </div>
          <div className="bookcase-decor">
            <ShelfCandle />
            <ShelfCat />
          </div>
        </div>
        <div className="bookcase-plank bottom" aria-hidden="true"><span className="plank-bevel" /></div>
      </div>
    </section>

    <div className="library-section-head" ref={listSectionRef}>
      <div className="filter-tabs library-filters" role="tablist" aria-label="Filter books by status">
        {[{ id: 'all', label: 'All' }, ...BOOK_STATUSES].map((item) => <button key={item.id} type="button" role="tab" aria-selected={filter === item.id} className={filter === item.id ? 'selected' : ''} onClick={() => setFilter(item.id)}>{item.label}<span>{counts[item.id]}</span></button>)}
      </div>
      <button type="button" className="button-primary" onClick={onAdd}><Plus size={15} /> Add a book</button>
    </div>

    {books.length === 0 ? <div className="library-empty">
      <span><BookOpen size={21} /></span>
      <h3>Start your 2027 bookshelf.</h3>
      <p>Add the first book you’re reading, planning to read, or recently finished.</p>
      <button type="button" className="button-primary" onClick={onAdd}><Plus size={15} /> Add your first book</button>
    </div> : filtered.length === 0 ? <div className="library-empty compact">
      <span><BookOpen size={20} /></span>
      <h3>No books in “{bookStatusLabel(filter)}” yet.</h3>
      <p>Try another shelf or add a new book to this list.</p>
      <button type="button" className="button-quiet outlined" onClick={() => setFilter('all')}>Show all books</button>
    </div> : <>
      {showReadingNow && <section className="library-group" aria-label="Reading now">
        <div className="library-group-head">
          <div><span className="section-kicker">IN PROGRESS</span><h2>Reading now</h2></div>
          <span className="soft-count">{readingNow.length} {readingNow.length === 1 ? 'book' : 'books'}</span>
        </div>
        <div className="reading-grid">
          {readingNow.map((book, index) => {
            const pct = bookProgress(book)
            const total = Math.max(0, Number(book.totalPages) || 0)
            const current = total > 0 ? Math.min(Math.max(0, Number(book.currentPage) || 0), total) : Math.max(0, Number(book.currentPage) || 0)
            return <article key={book.id} className={`card reading-card ${pulseBookId === book.id ? 'page-bumped' : ''}`} style={{ '--i': index }}>
              <button type="button" className="reading-card-open" onClick={() => onSelectBook(book)} aria-label={`Open ${book.title} details`}>
                <BookCover book={book} size="lg" />
                <div className="reading-card-body">
                  <span className="book-status-badge status-reading">Reading</span>
                  <h3>{book.title}</h3>
                  {book.author && <p className="book-author">{book.author}</p>}
                  <div className="reading-progress-meta">
                    <span>{total > 0 ? `Page ${current} of ${total}` : `${current} pages read`}</span>
                    <b>{pct}%</b>
                  </div>
                  <div className="reading-progress-track"><i style={{ width: `${pct}%`, background: book.color || 'var(--green)' }} /></div>
                </div>
                <Ring value={pct} size={50} stroke={4.5} color={book.color || '#347858'} />
              </button>
              <div className="reading-card-foot">
                <div className="reading-quick-btns">
                  <button type="button" className="button-quiet outlined" onClick={() => bumpPages(book, current, total)}>+10 pages</button>
                  <button type="button" className="button-quiet" onClick={() => onSelectBook(book)}>Update notes</button>
                </div>
                <div className="library-card-actions">
                  <button type="button" aria-label={`Edit ${book.title}`} title="Edit book" onClick={() => onEdit(book)}><Pencil size={13} /></button>
                  <button type="button" aria-label={`Delete ${book.title}`} title="Delete book" onClick={() => onDelete(book)}><Trash2 size={13} /></button>
                </div>
              </div>
            </article>
          })}
        </div>
      </section>}

      {collectionBooks.length > 0 && <section className="library-group" aria-label={filter === 'all' ? 'All books' : bookStatusLabel(filter)}>
        {filter === 'all' && <div className="library-group-head">
          <div><span className="section-kicker">ALL TITLES</span><h2>Your reading list</h2></div>
          <span className="soft-count">{collectionBooks.length} total</span>
        </div>}
        <div className="books-grid">
          {collectionBooks.map((book, index) => {
            const pct = bookProgress(book)
            const pagesRead = bookPagesRead(book)
            return <article key={book.id} className="card book-list-card" style={{ '--i': index }}>
              <button type="button" className="book-list-main" onClick={() => onSelectBook(book)} aria-label={`Open ${book.title} details`}>
                <BookCover book={book} size="sm" />
                <div className="book-list-info">
                  <div className="book-list-top">
                    <span className={`book-status-badge status-${book.status}`}>{bookStatusLabel(book.status)}</span>
                    {book.rating > 0 && <StarRating value={book.rating} readOnly />}
                  </div>
                  <h3>{book.title}</h3>
                  {book.author && <p className="book-author">{book.author}</p>}
                  <div className="book-list-meta">
                    <span>{book.totalPages > 0 ? `${pagesRead} / ${book.totalPages} pages` : `${pagesRead} pages`}</span>
                    {book.status !== 'want' && <b>{pct}%</b>}
                  </div>
                </div>
              </button>
              <div className="library-card-actions book-list-actions">
                <button type="button" aria-label={`Edit ${book.title}`} title="Edit book" onClick={() => onEdit(book)}><Pencil size={13} /></button>
                <button type="button" aria-label={`Delete ${book.title}`} title="Delete book" onClick={() => onDelete(book)}><Trash2 size={13} /></button>
              </div>
            </article>
          })}
        </div>
      </section>}
    </>}

    <section className="library-footer-card">
      <span className="library-footer-icon"><BookOpen size={16} /></span>
      <div>
        <span className="section-kicker">EVENING NOTE</span>
        <h3>Ten quiet pages before sleep beats waiting for a free weekend.</h3>
        <p>Keep the candle warm, pick one chapter, and let the year add up.</p>
      </div>
      <BrandMark className="library-footer-mark" />
    </section>
  </div>
}

function BookDetailModal({ book, today, onClose, onPatch, onSaveBook, onDelete }) {
  const [editing, setEditing] = useState(false)
  const [notes, setNotes] = useState(book.notes || '')
  const [pageInput, setPageInput] = useState(String(book.currentPage || 0))
  const notesRef = useRef(notes)
  const bookNotesRef = useRef(book.notes || '')
  const bookIdRef = useRef(book.id)
  notesRef.current = notes
  bookNotesRef.current = book.notes || ''
  bookIdRef.current = book.id
  const [form, setForm] = useState(() => ({
    title: book.title || '',
    author: book.author || '',
    status: book.status || 'want',
    currentPage: book.currentPage || 0,
    totalPages: book.totalPages || 0,
    rating: book.rating || 0,
    color: book.color || palette[0],
    coverUrl: book.coverUrl || '',
    notes: book.notes || '',
    finishedDate: book.finishedDate || '',
  }))

  // Only reset form when switching to a different book so background sync never wipes edits.
  useEffect(() => {
    setNotes(book.notes || '')
    setPageInput(String(book.currentPage || 0))
    setEditing(false)
    setForm({
      title: book.title || '',
      author: book.author || '',
      status: book.status || 'want',
      currentPage: book.currentPage || 0,
      totalPages: book.totalPages || 0,
      rating: book.rating || 0,
      color: book.color || palette[0],
      coverUrl: book.coverUrl || '',
      notes: book.notes || '',
      finishedDate: book.finishedDate || '',
    })
  }, [book.id])

  // Keep page input aligned when cloud sync or quick buttons update progress.
  useEffect(() => { setPageInput(String(book.currentPage || 0)) }, [book.currentPage])

  // Auto-save margin notes shortly after typing stops (and on hide/unmount) so phone edits sync reliably.
  useEffect(() => {
    if (editing || notes === (book.notes || '')) return undefined
    const timer = window.setTimeout(() => onPatch(book.id, { notes }), 400)
    return () => window.clearTimeout(timer)
  }, [notes, editing, book.id, book.notes])

  useEffect(() => {
    const flushNotes = () => {
      if (!editing && notesRef.current !== bookNotesRef.current) onPatch(bookIdRef.current, { notes: notesRef.current })
    }
    const onVis = () => { if (document.visibilityState === 'hidden') flushNotes() }
    document.addEventListener('visibilitychange', onVis)
    window.addEventListener('pagehide', flushNotes)
    return () => {
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener('pagehide', flushNotes)
      flushNotes()
    }
  }, [editing])

  const openEditor = () => {
    setForm({
      title: book.title || '',
      author: book.author || '',
      status: book.status || 'want',
      currentPage: book.currentPage || 0,
      totalPages: book.totalPages || 0,
      rating: book.rating || 0,
      color: book.color || palette[0],
      coverUrl: book.coverUrl || '',
      notes,
      finishedDate: book.finishedDate || '',
    })
    setEditing(true)
  }

  const flushNotesAndClose = () => {
    if (!editing && notes !== (book.notes || '')) onPatch(book.id, { notes })
    onClose()
  }

  useEffect(() => {
    const onKey = (event) => {
      if (event.key !== 'Escape') return
      if (editing) setEditing(false)
      else flushNotesAndClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const total = Math.max(0, Number(book.totalPages) || 0)
  const pct = bookProgress(book)
  const pattern = bookPatternFor(book)
  const setField = (key, value) => setForm((current) => ({ ...current, [key]: value }))

  const commitPage = (next) => {
    const clamped = safePage(next, total)
    setPageInput(String(clamped))
    const patch = { currentPage: clamped }
    if (total > 0 && clamped >= total && book.status !== 'finished') {
      patch.status = 'finished'
      patch.finishedDate = book.finishedDate || safeBookDate(today)
    } else if (clamped > 0 && book.status === 'want') {
      patch.status = 'reading'
    }
    onPatch(book.id, patch)
  }

  const changeStatus = (status) => {
    const patch = { status }
    if (status === 'finished') {
      patch.finishedDate = book.finishedDate || safeBookDate(today)
      if (total > 0) patch.currentPage = total
    } else {
      patch.finishedDate = ''
    }
    onPatch(book.id, patch)
  }

  const submitEdit = (event) => {
    event.preventDefault()
    if (!form.title.trim()) return
    const nextTotal = Math.max(0, Math.round(Number(form.totalPages) || 0))
    const nextCurrent = form.status === 'finished' && nextTotal > 0 ? nextTotal : safePage(form.currentPage, nextTotal)
    const nextFinished = form.status === 'finished' ? (form.finishedDate || safeBookDate(today)) : ''
    onSaveBook({
      ...book,
      ...form,
      title: form.title.trim(),
      author: form.author.trim(),
      coverUrl: form.coverUrl.trim(),
      notes: form.notes.trim(),
      totalPages: nextTotal,
      currentPage: nextCurrent,
      rating: Math.max(0, Math.min(5, Number(form.rating) || 0)),
      finishedDate: nextFinished,
    })
    setEditing(false)
  }

  return <div className="open-book-backdrop" onMouseDown={(event) => event.target === event.currentTarget && flushNotesAndClose()}>
    <div className={`open-book-stage ${editing ? 'is-editing' : ''}`} role="dialog" aria-modal="true" aria-label={book.title} style={{ '--book-color': book.color || palette[0] }}>
      <div className="open-book-3d">
        {/* Hardcover front flap that flips open in 3D when the book comes forward */}
        <div className={`open-book-cover-flap cover-art-${pattern}`} aria-hidden="true">
          <div className="flap-front">
            {book.coverUrl
              ? <img src={book.coverUrl} alt="" />
              : <div className="book-cover-fallback">
                <span className="book-cover-crease" />
                <div className="book-cover-copy">
                  <b>{book.title}</b>
                  {book.author && <small>{book.author}</small>}
                </div>
                <div className="book-cover-motif"><i /><i /><i /></div>
              </div>}
          </div>
          <div className="flap-back" />
        </div>

        {/* Open hardcover binding housing two cream paper pages */}
        <div className="open-book-shell">
          <span className="open-book-ribbon" aria-hidden="true" />
          <span className="open-book-spine-shadow" aria-hidden="true" />
          <button type="button" className="open-book-close" aria-label="Close book" onClick={flushNotesAndClose}><X size={16} /></button>

          {!editing ? <>
            <div className="open-page open-page-left">
              <div className="open-page-top">
                <span className="open-page-kicker">{bookStatusLabel(book.status)}</span>
                <h2>{book.title}</h2>
                {book.author && <p className="open-page-author">by {book.author}</p>}
              </div>

              <div className="open-page-divider" aria-hidden="true"><i /><span>✦</span><i /></div>

              <div className="open-page-block">
                <span className="open-page-label">Reading status</span>
                <div className="open-status-pills" role="group" aria-label="Reading status">
                  {BOOK_STATUSES.map((item) => <button key={item.id} type="button" className={book.status === item.id ? 'active' : ''} aria-pressed={book.status === item.id} onClick={() => changeStatus(item.id)}>{item.label}</button>)}
                </div>
              </div>

              <div className="open-progress-panel">
                <div className="open-progress-left">
                  <span className="open-page-label">Current page</span>
                  <div className="open-page-stepper">
                    <button type="button" aria-label="Go back 10 pages" onClick={() => commitPage((Number(pageInput) || 0) - 10)}>−10</button>
                    <input type="number" min="0" max={total || undefined} aria-label="Current page number" value={pageInput} onChange={(event) => setPageInput(event.target.value)} onBlur={() => commitPage(pageInput)} onKeyDown={(event) => { if (event.key === 'Enter') commitPage(pageInput) }} />
                    <span>{total > 0 ? `/ ${total}` : 'pg'}</span>
                    <button type="button" aria-label="Advance 10 pages" onClick={() => commitPage((Number(pageInput) || 0) + 10)}>+10</button>
                  </div>
                </div>
                <Ring value={pct} size={52} stroke={4.5} color={book.color || '#347858'} track="#e4dac8"><span className="open-ring-label">{pct}%</span></Ring>
              </div>

              <div className="open-page-block">
                <div className="open-label-row"><span className="open-page-label">Your rating</span>{book.rating > 0 && <small>{book.rating} of 5</small>}</div>
                <StarRating value={book.rating || 0} onChange={(rating) => onPatch(book.id, { rating })} />
              </div>

              <span className="open-page-num">1</span>
            </div>

            <div className="open-page open-page-right">
              <div className="open-page-top">
                <span className="open-page-kicker">NOTES &amp; HIGHLIGHTS</span>
                <h3>From the margins</h3>
              </div>

              <label className="open-notes-wrap" aria-label="Book notes and takeaways">
                <textarea
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  onBlur={() => { if (notes !== (book.notes || '')) onPatch(book.id, { notes }) }}
                  placeholder="Write down quotes, thoughts, or what stayed with you…"
                  maxLength={800}
                />
              </label>

              <div className="open-page-actions">
                <button type="button" className="open-btn open-btn-danger" onClick={() => onDelete(book)}><Trash2 size={13} /> Delete</button>
                <div className="open-page-actions-right">
                  <button type="button" className="open-btn open-btn-edit" onClick={openEditor}><Pencil size={13} /> Edit book</button>
                  <button type="button" className="open-btn open-btn-save" onClick={flushNotesAndClose}>Close <Check size={13} /></button>
                </div>
              </div>

              <span className="open-page-num">2</span>
            </div>
          </> : <form className="open-book-edit-form" onSubmit={submitEdit}>
            <div className="open-page open-page-left">
              <div className="open-page-top">
                <span className="open-page-kicker">EDIT DETAILS</span>
                <h3>Update this book</h3>
              </div>

              <label className="open-field">Title
                <input autoFocus required maxLength={100} value={form.title} onChange={(e) => setField('title', e.target.value)} placeholder="Book title" />
              </label>
              <label className="open-field">Author
                <input maxLength={80} value={form.author} onChange={(e) => setField('author', e.target.value)} placeholder="Author name" />
              </label>
              <div className="open-field-two">
                <label className="open-field">Status
                  <select value={form.status} onChange={(e) => setField('status', e.target.value)}>{BOOK_STATUSES.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select>
                </label>
                <label className="open-field">Total pages
                  <input type="number" min="0" max="10000" value={form.totalPages} onChange={(e) => setField('totalPages', e.target.value)} />
                </label>
              </div>
              <div className="open-field-two">
                <label className="open-field">Current page
                  <input type="number" min="0" max={Number(form.totalPages) > 0 ? Number(form.totalPages) : 10000} value={form.currentPage} onChange={(e) => setField('currentPage', e.target.value)} />
                </label>
                {form.status === 'finished' && <label className="open-field">Finished date
                  <input type="date" value={form.finishedDate || safeBookDate(today)} onChange={(e) => setField('finishedDate', e.target.value)} />
                </label>}
              </div>

              <span className="open-page-num">1</span>
            </div>

            <div className="open-page open-page-right">
              <div className="open-page-top">
                <span className="open-page-kicker">STYLE &amp; NOTES</span>
                <h3>Cover &amp; notes</h3>
              </div>

              <div className="open-field">Cover &amp; spine color
                <div className="color-choices open-color-choices">{palette.map((color) => <button type="button" className={`color-choice ${form.color === color ? 'chosen' : ''}`} key={color} style={{ background: color }} onClick={() => setField('color', color)} aria-label={`Choose ${color}`}>{form.color === color && <Check size={12} />}</button>)}</div>
              </div>
              <label className="open-field">Cover image link
                <input type="url" value={form.coverUrl} onChange={(e) => setField('coverUrl', e.target.value)} placeholder="https://example.com/book-cover.jpg" />
              </label>
              <label className="open-field open-field-grow">Notes
                <textarea rows="3" maxLength={800} value={form.notes} onChange={(e) => setField('notes', e.target.value)} placeholder="Why you picked this book or key ideas…" />
              </label>

              <div className="open-page-actions">
                <button type="button" className="open-btn open-btn-danger" onClick={() => onDelete(book)}><Trash2 size={13} /> Delete</button>
                <div className="open-page-actions-right">
                  <button type="button" className="open-btn open-btn-edit" onClick={() => setEditing(false)}>Cancel</button>
                  <button type="submit" className="open-btn open-btn-save">Save changes <Check size={13} /></button>
                </div>
              </div>

              <span className="open-page-num">2</span>
            </div>
          </form>}
        </div>
      </div>
    </div>
  </div>
}

function BookModal({ book, today, onClose, onSave, onDelete }) {
  const [form, setForm] = useState(() => ({
    title: '',
    author: '',
    status: 'want',
    currentPage: 0,
    totalPages: 250,
    rating: 0,
    color: palette[0],
    coverUrl: '',
    notes: '',
    finishedDate: '',
    ...(book || {}),
  }))
  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }))
  function submit(event) {
    event.preventDefault()
    if (!form.title.trim()) return
    const totalPages = Math.max(0, Math.round(Number(form.totalPages) || 0))
    const currentPage = form.status === 'finished' && totalPages > 0 ? totalPages : safePage(form.currentPage, totalPages)
    const finishedDate = form.status === 'finished' ? (form.finishedDate || safeBookDate(today)) : ''
    onSave({
      ...form,
      id: book?.id || uid(),
      title: form.title.trim(),
      author: form.author.trim(),
      coverUrl: form.coverUrl.trim(),
      notes: form.notes.trim(),
      totalPages,
      currentPage,
      rating: Math.max(0, Math.min(5, Number(form.rating) || 0)),
      finishedDate,
      addedDate: book?.addedDate || safeBookDate(today),
    })
  }
  return <ModalShell onClose={onClose}><form className="modal-content" onSubmit={submit}>
    <div className="modal-header"><div><span className="section-kicker">YOUR LIBRARY</span><h2>{book ? 'Edit book' : 'Add a book'}</h2></div><button type="button" className="modal-close" aria-label="Close modal" onClick={onClose}><X size={17} /></button></div>
    <p className="modal-intro">Place a new title on your 2027 shelf and track your reading at your own pace.</p>
    <label className="form-label">Book title<input autoFocus value={form.title} onChange={(event) => set('title', event.target.value)} placeholder="e.g. Atomic Habits" required maxLength={100} /></label>
    <label className="form-label">Author <span className="optional">OPTIONAL</span><input value={form.author} onChange={(event) => set('author', event.target.value)} placeholder="e.g. James Clear" maxLength={80} /></label>
    <div className="form-two">
      <label className="form-label">Status<select value={form.status} onChange={(event) => set('status', event.target.value)}>{BOOK_STATUSES.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
      <label className="form-label">Total pages<input type="number" min="0" max="10000" value={form.totalPages} onChange={(event) => set('totalPages', event.target.value)} /></label>
    </div>
    <div className="form-two">
      <label className="form-label">Current page<input type="number" min="0" max={Number(form.totalPages) > 0 ? Number(form.totalPages) : 10000} value={form.currentPage} onChange={(event) => set('currentPage', event.target.value)} /></label>
      {form.status === 'finished' && <label className="form-label">Finished date<input type="date" value={form.finishedDate || safeBookDate(today)} onChange={(event) => set('finishedDate', event.target.value)} /></label>}
    </div>
    <div className="form-color-label">Rating</div>
    <div className="book-modal-rating"><StarRating value={form.rating || 0} onChange={(rating) => set('rating', rating)} /></div>
    <div className="form-color-label">Spine & cover color</div>
    <div className="color-choices">{palette.map((color) => <button type="button" className={`color-choice ${form.color === color ? 'chosen' : ''}`} key={color} style={{ background: color }} onClick={() => set('color', color)} aria-label={`Choose ${color}`}>{form.color === color && <Check size={12} />}</button>)}</div>
    <label className="form-label">Cover image link <span className="optional">OPTIONAL</span><input type="url" value={form.coverUrl} onChange={(event) => set('coverUrl', event.target.value)} placeholder="https://example.com/book-cover.jpg" /></label>
    <label className="form-label">Notes <span className="optional">OPTIONAL</span><textarea value={form.notes} onChange={(event) => set('notes', event.target.value)} placeholder="Why you picked this book or key ideas to remember…" rows="2" maxLength={800} /></label>
    <div className={`modal-actions ${book ? 'modal-actions-split' : ''}`}>
      {book && <button type="button" className="button-danger" onClick={() => onDelete(book)}><Trash2 size={14} /> Delete</button>}
      <div className="book-detail-actions-right"><button type="button" className="button-quiet" onClick={onClose}>Cancel</button><button className="button-primary" type="submit">{book ? 'Save book' : 'Add book'} <ArrowRight size={15} /></button></div>
    </div>
  </form></ModalShell>
}

function HabitModal({ habit, onClose, onSave }) {
  const DAYS = [{ d: 1, l: 'M' }, { d: 2, l: 'T' }, { d: 3, l: 'W' }, { d: 4, l: 'T' }, { d: 5, l: 'F' }, { d: 6, l: 'S' }, { d: 0, l: 'S' }]
  const [form, setForm] = useState(() => ({
    name: '', category: 'Wellness', description: '', startDate: '2027-01-01', frequency: 'daily',
    targetPerWeek: 5, color: palette[0], active: true, reminderTime: '', scheduleDays: [], recoveryDates: [],
    ...(habit || {}),
  }))
  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }))
  const toggleDay = (d) => {
    const cur = Array.isArray(form.scheduleDays) ? form.scheduleDays : []
    set('scheduleDays', cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d])
  }
  function submit(event) { event.preventDefault(); if (!form.name.trim()) return; onSave({ ...form, name: form.name.trim(), id: habit?.id || uid(), targetPerWeek: Number(form.targetPerWeek) || 1 }) }
  return <ModalShell onClose={onClose}>
    <form className="modal-content" onSubmit={submit}>
      <div className="modal-header"><div><span className="section-kicker">YOUR ROUTINE</span><h2>{habit ? 'Edit habit' : 'Create a habit'}</h2></div><button type="button" className="modal-close" onClick={onClose}><X size={17} /></button></div>
      <p className="modal-intro">Make it simple, make it yours, and let the small wins stack up.</p>
      <label className="form-label">Habit name<input autoFocus value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Take a morning walk" required maxLength={60} /></label>
      <div className="form-two"><label className="form-label">Category<select value={form.category} onChange={(e) => set('category', e.target.value)}>{CATEGORIES.map((category) => <option key={category}>{category}</option>)}</select></label><label className="form-label">Start date<input type="date" value={form.startDate || '2027-01-01'} onChange={(e) => set('startDate', e.target.value)} /></label></div>
      <div className="form-two">
        <label className="form-label">Target frequency<select value={form.frequency} onChange={(e) => set('frequency', e.target.value)}><option value="daily">Daily</option><option value="weekly">Weekly target</option><option value="custom">Selected weekdays</option></select></label>
        <label className="form-label">Reminder time <span className="optional">OPTIONAL</span><input type="time" value={form.reminderTime || ''} onChange={(e) => set('reminderTime', e.target.value)} /></label>
      </div>
      {form.frequency === 'weekly' && <label className="form-label">Days per week<input type="number" min="1" max="7" value={form.targetPerWeek} onChange={(e) => set('targetPerWeek', e.target.value)} /></label>}
      {form.frequency === 'custom' && <div className="habit-day-picker">{DAYS.map((it) => <button key={it.d} type="button" className={(form.scheduleDays || []).includes(it.d) ? 'selected' : ''} onClick={() => toggleDay(it.d)}>{it.l}</button>)}</div>}
      <label className="form-label">A little context <span className="optional">OPTIONAL</span><textarea value={form.description} onChange={(e) => set('description', e.target.value)} placeholder="Why does this matter to you?" rows="2" maxLength={140} /></label>
      <div className="form-color-label">Choose a color</div><div className="color-choices">{palette.map((color) => <button type="button" className={`color-choice ${form.color === color ? 'chosen' : ''}`} key={color} style={{ background: color }} onClick={() => set('color', color)} aria-label={`Choose ${color}`}>{form.color === color && <Check size={12} />}</button>)}</div>
      {habit && <label className="active-toggle"><span><b>Keep this habit active</b><small>Paused habits won’t appear in your daily tracker.</small></span><input type="checkbox" checked={form.active} onChange={(e) => set('active', e.target.checked)} /><i /></label>}
      <div className="modal-actions"><button type="button" className="button-quiet" onClick={onClose}>Cancel</button><button className="button-primary" type="submit">{habit ? 'Save changes' : 'Create habit'} <ArrowRight size={15} /></button></div>
    </form>
  </ModalShell>
}

function GoalModal({ goal, month, onClose, onSave }) {
  const [title, setTitle] = useState(goal?.title || '')
  function submit(event) { event.preventDefault(); if (title.trim()) onSave({ id: goal?.id || uid(), title: title.trim(), done: goal?.done || false }) }
  return <ModalShell onClose={onClose}><form className="modal-content" onSubmit={submit}><div className="modal-header"><div><span className="section-kicker">MONTHLY INTENTION</span><h2>{goal ? 'Edit goal' : 'Set an intention'}</h2></div><button type="button" className="modal-close" onClick={onClose}><X size={17} /></button></div><p className="modal-intro">What would make {MONTHS[month]} feel meaningful?</p><label className="form-label">Your intention<input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Finish one book" required maxLength={90} /></label><div className="modal-actions"><button type="button" className="button-quiet" onClick={onClose}>Cancel</button><button type="submit" className="button-primary">{goal ? 'Save changes' : 'Add intention'} <ArrowRight size={15} /></button></div></form></ModalShell>
}

function SpiderIcon({ size = 16 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <ellipse cx="12" cy="13.5" rx="3.2" ry="4.5" fill="currentColor" stroke="none" />
    <circle cx="12" cy="7.5" r="2" fill="currentColor" stroke="none" />
    <path d="M9.5 10.5 5 7.5 3.5 4.5" /><path d="M14.5 10.5 19 7.5 20.5 4.5" />
    <path d="M8.8 12.2 4.5 11.2 2.5 9.5" /><path d="M15.2 12.2 19.5 11.2 21.5 9.5" />
    <path d="M8.8 14.5 4.5 16 3 19" /><path d="M15.2 14.5 19.5 16 21 19" />
    <path d="M10 16.8 7 19.5 6.5 21.5" /><path d="M14 16.8 17 19.5 17.5 21.5" />
  </svg>
}

function SpidermanFx({ burstKey }) {
  return <div className="spidey-fx" aria-hidden="true">
    <WebCornerSvg className="spidey-web spidey-web-tl" />
    <WebCornerSvg className="spidey-web spidey-web-tr" />
    <WebCornerSvg className="spidey-web spidey-web-bl" />
    <WebCornerSvg className="spidey-web spidey-web-br" />
    <WebCornerSvg className="spidey-web spidey-web-drape-top" variant="drape" />
    <WebCornerSvg className="spidey-web spidey-web-drape-bottom" variant="drape" />
    <WebCornerSvg className="spidey-web spidey-web-mid-l" variant="mid" />
    <WebCornerSvg className="spidey-web spidey-web-mid-r" variant="mid" />
    <div className="spidey-swing">
      <span className="spidey-thread" />
      <span className="spidey-drop-spider"><SpiderIcon size={20} /></span>
    </div>
    <div key={burstKey} className="spidey-burst">
      <svg viewBox="0 0 240 240" fill="none">
        <g stroke="currentColor" strokeWidth="1.6">
          <line x1="120" y1="120" x2="120" y2="10" />
          <line x1="120" y1="120" x2="200" y2="40" />
          <line x1="120" y1="120" x2="230" y2="120" />
          <line x1="120" y1="120" x2="200" y2="200" />
          <line x1="120" y1="120" x2="120" y2="230" />
          <line x1="120" y1="120" x2="40" y2="200" />
          <line x1="120" y1="120" x2="10" y2="120" />
          <line x1="120" y1="120" x2="40" y2="40" />
          <circle cx="120" cy="120" r="32" />
          <circle cx="120" cy="120" r="64" />
          <circle cx="120" cy="120" r="96" />
        </g>
      </svg>
    </div>
  </div>
}

const THEME_OPTIONS = [
  { id: 'light', label: 'Light', hint: 'Warm cream', icon: Sun },
  { id: 'dark', label: 'Dark', hint: 'Neutral slate', icon: Moon },
  { id: 'spiderman', label: 'Spider-Man', hint: 'Web & crimson', icon: SpiderIcon },
]

function formatSyncTime(iso) {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
}

function SettingsModal({ settings, notifications, onChangeNotifications, onClose, onSaveProfile, onThemeChange }) {
  const [displayName, setDisplayName] = useState(settings.displayName || '')
  const [workspaceName, setWorkspaceName] = useState(settings.workspaceName || 'Personal workspace')
  const [saved, setSaved] = useState(false)
  const [panel, setPanel] = useState('main') // 'main' | 'notifications'
  const [syncStatus, setSyncStatus] = useState(() => (typeof window !== 'undefined' && window.__habit27SyncStatus) || { state: 'local', email: '', lastSyncedAt: null, error: '' })
  useEffect(() => {
    const onStatus = (event) => setSyncStatus(event.detail)
    window.addEventListener(SYNC_STATUS_EVENT, onStatus)
    return () => window.removeEventListener(SYNC_STATUS_EVENT, onStatus)
  }, [])
  const syncLabel = {
    synced: 'SYNCED',
    syncing: 'SYNCING…',
    offline: 'OFFLINE',
    error: 'RETRYING',
    local: 'LOCAL',
  }[syncStatus.state] || 'LOCAL'
  const syncDetail = syncStatus.state === 'synced'
    ? `${syncStatus.email || 'Cloud account'}${syncStatus.lastSyncedAt ? ` · ${formatSyncTime(syncStatus.lastSyncedAt)}` : ''}`
    : syncStatus.state === 'syncing'
      ? 'Saving changes across your devices…'
      : syncStatus.state === 'offline'
        ? 'Offline — changes stay saved and sync when back online.'
        : syncStatus.state === 'error'
          ? (syncStatus.error || 'Will retry automatically.')
          : 'Saved automatically on this device'
  const activeTheme = ['dark', 'spiderman'].includes(settings.theme) ? settings.theme : 'light'
  const safeNotif = notifications || defaultNotifications
  const notifSupport = getNotificationSupport()
  const activeNotifCount = NOTIFICATION_TYPES.filter((t) => safeNotif.categories?.[t.id]?.enabled).length + (safeNotif.custom?.enabled ? 1 : 0)
  const notifBadge = !notifSupport.supported
    ? 'UNSUPPORTED'
    : notifSupport.permission === 'denied'
      ? 'BLOCKED'
      : safeNotif.enabled && notifSupport.permission === 'granted'
        ? 'ACTIVE'
        : 'OFF'
  const notifSummary = notifBadge === 'ACTIVE'
    ? `${activeNotifCount} ${activeNotifCount === 1 ? 'reminder' : 'reminders'} on`
    : notifBadge === 'BLOCKED'
      ? 'Blocked in browser settings'
      : notifBadge === 'UNSUPPORTED'
        ? 'Not supported on this browser'
        : 'Tap to configure reminders & custom alert'
  function saveProfile() {
    onSaveProfile({ displayName: displayName.trim(), workspaceName: workspaceName.trim() || 'My workspace' })
    setSaved(true)
  }
  if (panel === 'notifications') {
    return <ModalShell onClose={onClose}><div className="modal-content">
      <div className="modal-header">
        <div>
          <button type="button" className="settings-back-btn" onClick={() => setPanel('main')}><ArrowLeft size={13} /> Back to settings</button>
          <h2>Notifications</h2>
        </div>
        <button className="modal-close" aria-label="Close modal" onClick={onClose}><X size={17} /></button>
      </div>
      <p className="modal-intro">Manage browser &amp; push reminders or set your own custom daily notification.</p>
      <PushSettings notifications={notifications} onChange={onChangeNotifications} />
      <div className="settings-notif-footer">
        <button type="button" className="button-quiet outlined" onClick={() => setPanel('main')}><ArrowLeft size={13} /> Back</button>
        <button type="button" className="modal-done" onClick={onClose}>Done</button>
      </div>
    </div></ModalShell>
  }
  return <ModalShell onClose={onClose}><div className="modal-content"><div className="modal-header"><div><span className="section-kicker">HABIT27</span><h2>Your settings</h2></div><button className="modal-close" onClick={onClose}><X size={17} /></button></div><p className="modal-intro">Manage your personal workspace and the account that keeps your progress in sync.</p>
    <div className="profile-editor"><div className="profile-editor-heading"><span className="section-kicker">PROFILE</span>{saved && <span className="profile-saved"><Check size={11} /> Saved</span>}</div><label className="form-label">Your name<input value={displayName} onChange={(event) => { setDisplayName(event.target.value); setSaved(false) }} placeholder="Your name" maxLength={40} /></label><label className="form-label">Workspace name<input value={workspaceName} onChange={(event) => { setWorkspaceName(event.target.value); setSaved(false) }} placeholder="Workspace name" maxLength={40} /></label><button className="button-primary profile-save" onClick={saveProfile}>Save profile <Check size={14} /></button></div>
    <div className="theme-picker-card">
      <div className="theme-picker-head">
        <span className="section-kicker">APPEARANCE</span>
        <small>{activeTheme === 'spiderman' ? 'With great habits comes great consistency.' : activeTheme === 'dark' ? 'Neutral low-light palette.' : 'Calm daylight palette.'}</small>
      </div>
      <div className="theme-options" role="radiogroup" aria-label="Color theme">
        {THEME_OPTIONS.map(({ id, label, hint, icon: Icon }) => <button key={id} type="button" role="radio" aria-checked={activeTheme === id} className={`theme-option theme-opt-${id} ${activeTheme === id ? 'selected' : ''}`} onClick={() => onThemeChange(id)}>
          <span className="theme-option-icon"><Icon size={15} /></span>
          <b>{label}</b>
          <small>{hint}</small>
          {activeTheme === id && <span className="theme-option-check" aria-hidden="true"><Check size={10} /></span>}
        </button>)}
      </div>
    </div>
    <button type="button" className="settings-info account-settings-link settings-notif-btn" onClick={() => setPanel('notifications')}>
      <span><Bell size={17} /></span>
      <div><b>Notifications</b><small>{notifSummary}</small></div>
      <div className="settings-notif-right">
        <span className={`push-status-pill s-${notifBadge.toLowerCase()}`}>{notifBadge}</span>
        <span className="account-link-label">OPEN <ArrowRight size={12} /></span>
      </div>
    </button>
    <a className="settings-info account-settings-link" href="/account"><span><Cloud size={17} /></span><div><b>Email account</b><small>{syncStatus.email || 'View the email linked to your tracker or sign out.'}</small></div><span className="account-link-label">OPEN <ArrowRight size={12} /></span></a>
    <div className={`settings-info sync-status-row sync-${syncStatus.state}`}><span><Settings2 size={17} /></span><div><b>Cloud &amp; local sync</b><small>{syncDetail}</small></div><div className="sync-status-actions"><span className="saved-pill"><i /> {syncLabel}</span>{syncStatus.state !== 'local' && <button type="button" className="sync-now-btn" disabled={syncStatus.state === 'syncing'} onClick={() => window.dispatchEvent(new CustomEvent(SYNC_NOW_EVENT))}>Sync now</button>}</div></div><button className="modal-done" onClick={onClose}>Done</button></div></ModalShell>
}

function ModalShell({ children, onClose }) {
  useEffect(() => { const onKey = (event) => event.key === 'Escape' && onClose(); window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey) }, [onClose])
  return <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><div className="modal-shell" data-lenis-prevent role="dialog" aria-modal="true">{children}</div></div>
}

export default function App() {
  const [data, setData] = useState(loadData)
  const [view, setViewState] = useState(() => {
    const hash = typeof window !== 'undefined' ? window.location.hash.replace('#', '') : ''
    return navItems.some((item) => item.id === hash) ? hash : 'dashboard'
  })
  const setView = (nextView, { replace = false } = {}) => {
    const valid = navItems.some((item) => item.id === nextView) ? nextView : 'dashboard'
    setViewState(valid)
    if (typeof window !== 'undefined') {
      const targetHash = `#${valid}`
      if (window.location.hash !== targetHash) {
        if (replace) window.history.replaceState(null, '', targetHash)
        else window.location.hash = targetHash
      }
    }
  }
  useEffect(() => {
    if (typeof window === 'undefined') return undefined
    const raw = window.location.hash.replace('#', '')
    if (!navItems.some((item) => item.id === raw)) {
      window.history.replaceState(null, '', `#${view}`)
    }
    const onHashChange = () => {
      const next = window.location.hash.replace('#', '')
      if (navItems.some((item) => item.id === next)) {
        setViewState(next)
      } else {
        setViewState('dashboard')
        window.history.replaceState(null, '', '#dashboard')
      }
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])
  const [hydrating, setHydrating] = useState(false)
  const [month, setMonth] = useState(getInitialMonth)
  const [modal, setModal] = useState(null)
  useLenis({ enabled: LONG_SCROLL_VIEWS.includes(view), paused: Boolean(modal), resetKey: view })
  const [sleepNotice, setSleepNotice] = useState('')
  const sleepNoticeTimerRef = useRef(null)
  const today = useToday()
  const showSleepNotice = (message) => {
    setSleepNotice(message)
    window.clearTimeout(sleepNoticeTimerRef.current)
    sleepNoticeTimerRef.current = window.setTimeout(() => setSleepNotice(''), 3200)
  }
  useEffect(() => () => window.clearTimeout(sleepNoticeTimerRef.current), [])
  // Handle Service Worker notification click routing & periodic real browser reminders
  useEffect(() => {
    const onSwMessage = (event) => {
      if (event.data?.type === 'NAVIGATE_VIEW' && navItems.some((n) => n.id === event.data.hash)) {
        setView(event.data.hash)
      }
    }
    navigator.serviceWorker?.addEventListener?.('message', onSwMessage)
    const onSyncStatus = (event) => {
      if (event.detail?.state === 'syncing' && !window.__habit27HydratedOnce) setHydrating(true)
      else if (event.detail?.state && event.detail.state !== 'syncing') {
        window.__habit27HydratedOnce = true
        setHydrating(false)
      }
    }
    window.addEventListener(SYNC_STATUS_EVENT, onSyncStatus)
    return () => {
      navigator.serviceWorker?.removeEventListener?.('message', onSwMessage)
      window.removeEventListener(SYNC_STATUS_EVENT, onSyncStatus)
    }
  }, [])
  useEffect(() => {
    checkDueReminders(lastDataRef.current)
    const id = window.setInterval(() => checkDueReminders(lastDataRef.current), 30_000)
    return () => window.clearInterval(id)
  }, [])
  const lastDataRef = useRef(data)
  const journalDirtyDateRef = useRef(null)
  useEffect(() => {
    if (lastDataRef.current === data) return
    lastDataRef.current = data
    saveData(data)
  }, [data])
  useEffect(() => {
    const restoreCloudData = (event) => {
      const normalized = normalizeData(event.detail)
      setData((current) => {
        const dirtyDate = journalDirtyDateRef.current
        if (dirtyDate && current.journal?.entries) {
          const next = {
            ...normalized,
            journal: {
              ...normalized.journal,
              entries: { ...(normalized.journal?.entries || {}) },
            },
          }
          if (current.journal.entries[dirtyDate]) next.journal.entries[dirtyDate] = current.journal.entries[dirtyDate]
          else delete next.journal.entries[dirtyDate]
          lastDataRef.current = next
          return next
        }
        lastDataRef.current = normalized
        return normalized
      })
    }
    window.addEventListener(DATA_REPLACED_EVENT, restoreCloudData)
    return () => window.removeEventListener(DATA_REPLACED_EVENT, restoreCloudData)
  }, [])
  const saveJournal = (updater) => {
    const current = lastDataRef.current
    const nextJournal = typeof updater === 'function' ? updater(current.journal) : updater
    const nextData = { ...current, journal: nextJournal }
    const result = saveData(nextData)
    lastDataRef.current = nextData
    setData(nextData)
    return result
  }
  const [spideyBurst, setSpideyBurst] = useState(0)
  const theme = ['dark', 'spiderman'].includes(data.settings.theme) ? data.settings.theme : 'light'
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.style.colorScheme = theme === 'light' ? 'light' : 'dark'
    const themeColor = theme === 'spiderman' ? '#0b1021' : theme === 'dark' ? '#0d0e0e' : '#f7f8f4'
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', themeColor)
  }, [theme])
  const stats = useMemo(() => monthlyStats(data, 2027, month, today), [data, month, today])
  const monthKey = `2027-${String(month + 1).padStart(2, '0')}`
  const goals = data.goals[monthKey] || []
  const saveProfile = (profile) => setData((current) => ({ ...current, settings: { ...current.settings, ...profile } }))
  const saveSleepLog = (record) => {
    let isEdit = false
    setData((current) => {
      const existing = current.sleepLogs || []
      isEdit = existing.some((item) => item.id === record.id)
      return { ...current, sleepLogs: isEdit ? existing.map((item) => item.id === record.id ? record : item) : [...existing, record] }
    })
    setModal(null)
    showSleepNotice(isEdit ? 'Sleep record updated.' : 'Sleep record saved to your tracker.')
  }
  const deleteSleepLog = (record) => {
    if (window.confirm(`Delete your sleep record for ${record.date}?`)) {
      setData((current) => ({ ...current, sleepLogs: (current.sleepLogs || []).filter((item) => item.id !== record.id) }))
      showSleepNotice('Sleep record deleted.')
    }
  }
  const saveSleepGoal = (sleepGoalHours) => {
    setData((current) => ({ ...current, settings: { ...current.settings, sleepGoalHours } }))
    showSleepNotice(`Daily sleep goal updated to ${sleepGoalHours}h.`)
  }
  const adjustWater = (key, deltaMl) => {
    setData((current) => {
      const prev = Math.max(0, Number(current.waterLogs?.[key]) || 0)
      const next = Math.max(0, Math.min(20000, prev + Math.round(deltaMl)))
      const waterLogs = { ...(current.waterLogs || {}) }
      if (next === 0) delete waterLogs[key]
      else waterLogs[key] = next
      return { ...current, waterLogs }
    })
  }
  const setWater = (key, ml) => {
    setData((current) => {
      const next = Math.max(0, Math.min(20000, Math.round(Number(ml) || 0)))
      const waterLogs = { ...(current.waterLogs || {}) }
      if (next === 0) delete waterLogs[key]
      else waterLogs[key] = next
      return { ...current, waterLogs }
    })
  }
  const saveWaterGoal = (waterGoalMl) => {
    setData((current) => ({ ...current, settings: { ...current.settings, waterGoalMl } }))
  }
  const saveBook = (book) => setData((current) => {
    const books = current.books || []
    return { ...current, books: books.some((item) => item.id === book.id) ? books.map((item) => item.id === book.id ? book : item) : [...books, book] }
  })
  const patchBook = (id, patch) => setData((current) => ({
    ...current,
    books: (current.books || []).map((book) => book.id === id ? { ...book, ...patch } : book),
  }))
  const deleteBook = (book) => {
    if (window.confirm(`Remove “${book.title}” from your library?`)) {
      setData((current) => ({ ...current, books: (current.books || []).filter((item) => item.id !== book.id) }))
      setModal((current) => (current?.bookId === book.id || current?.book?.id === book.id) ? null : current)
    }
  }
  const reorderBooks = (fromId, toId, insertAfter = false) => setData((current) => ({
    ...current,
    books: reorderById(current.books || [], fromId, toId, insertAfter),
  }))
  const moveBook = (bookId, delta) => setData((current) => ({
    ...current,
    books: moveItemByOffset(current.books || [], bookId, delta),
  }))
  const activeBook = modal?.type === 'bookDetail' ? (data.books || []).find((item) => item.id === modal.bookId) : null
  const changeHabit = (habit) => setData((current) => ({ ...current, habits: current.habits.some((item) => item.id === habit.id) ? current.habits.map((item) => item.id === habit.id ? habit : item) : [...current.habits, habit] }))
  const reorderHabits = (fromId, toId, insertAfter = false) => setData((current) => ({
    ...current,
    habits: reorderById(current.habits || [], fromId, toId, insertAfter),
  }))
  const moveHabit = (habitId, delta) => setData((current) => ({
    ...current,
    habits: moveItemByOffset(current.habits || [], habitId, delta),
  }))
  const deleteHabit = (habit) => { if (window.confirm(`Delete “${habit.name}”? Its check-in history will also be removed.`)) setData((current) => ({ ...current, habits: current.habits.filter((item) => item.id !== habit.id), records: Object.fromEntries(Object.entries(current.records).map(([key, ids]) => [key, ids.filter((id) => id !== habit.id)])) })) }
  const recoverHabitStreak = (habitId, dateIso) => setData((current) => ({
    ...current,
    habits: current.habits.map((h) => h.id === habitId
      ? { ...h, recoveryDates: [...new Set([...(h.recoveryDates || []), dateIso])] }
      : h),
  }))
  const toggleCell = (key, id) => setData((current) => ({ ...current, records: { ...current.records, [key]: (current.records[key] || []).includes(id) ? current.records[key].filter((item) => item !== id) : [...(current.records[key] || []), id] } }))
  const updateGoals = (next) => setData((current) => ({ ...current, goals: { ...current.goals, [monthKey]: next } }))
  const saveGoal = (goal) => { updateGoals(goals.some((item) => item.id === goal.id) ? goals.map((item) => item.id === goal.id ? goal : item) : [...goals, goal]); setModal(null) }
  const goalHandlers = {
    onAdd: () => setModal({ type: 'goal' }),
    onEdit: (goal) => setModal({ type: 'goal', goal }),
    onToggle: (id) => updateGoals(goals.map((goal) => goal.id === id ? { ...goal, done: !goal.done } : goal)),
    onDelete: (goal) => { if (window.confirm(`Remove “${goal.title}” from your monthly goals?`)) updateGoals(goals.filter((item) => item.id !== goal.id)) },
  }
  return <div className="app-shell">
    {theme === 'spiderman' && <SpidermanFx burstKey={spideyBurst} />}
    <Sidebar view={view} setView={setView} habitCount={data.habits.filter((habit) => habit.active).length} displayName={data.settings.displayName} workspaceName={data.settings.workspaceName} onProfileClick={() => setModal({ type: 'settings' })} onSettings={() => setModal({ type: 'settings' })} />
    <main className="main-shell"><Topbar view={view} month={month} setMonth={setMonth} onSettings={() => setModal({ type: 'settings' })} today={today} /><MobileNav view={view} setView={setView} onSettings={() => setModal({ type: 'settings' })} />
      <div className="page-content">{view !== 'dashboard' && <Intro view={view} month={month} stats={stats} onAddHabit={() => setModal({ type: 'habit' })} onAddSleep={() => setModal({ type: 'sleep' })} />}
        {hydrating ? <SectionSkeleton view={view} /> : <div key={view} className="page-section-reveal">
        {view === 'dashboard' && <Dashboard data={data} month={month} today={today} stats={stats} toggleCell={toggleCell} onEditHabit={(habit) => setModal({ type: 'habit', habit })} onReorderHabits={reorderHabits} goals={goals} goalHandlers={goalHandlers} onAddHabit={() => setModal({ type: 'habit' })} onAdjustWater={adjustWater} onSetWater={setWater} onSaveWaterGoal={saveWaterGoal} setView={setView} />}
        {view === 'habits' && <HabitsPage habits={data.habits} data={data} month={month} today={today} onAdd={() => setModal({ type: 'habit' })} onEdit={(habit) => setModal({ type: 'habit', habit })} onDelete={deleteHabit} onReorder={reorderHabits} onMove={moveHabit} onRecover={recoverHabitStreak} />}
        {view === 'statistics' && <StatisticsPage data={data} stats={stats} month={month} />}
        {view === 'year' && <YearOverview data={data} />}
        {view === 'library' && <LibraryPage books={data.books || []} theme={theme} selectedBookId={modal?.type === 'bookDetail' ? modal.bookId : null} onSelectBook={(book) => setModal({ type: 'bookDetail', bookId: book.id })} onAdd={() => setModal({ type: 'book' })} onEdit={(book) => setModal({ type: 'book', book })} onDelete={deleteBook} onPatch={patchBook} onReorderBooks={reorderBooks} onMoveBook={moveBook} />}
        {view === 'sleep' && <Suspense fallback={<SectionSkeleton view="sleep" />}><SleepTrackerPage logs={data.sleepLogs || []} sleepGoalHours={Number(data.settings.sleepGoalHours) || 8} onSaveGoal={saveSleepGoal} sleepRoom={data.settings.sleepRoom} onSaveSleepRoom={(sleepRoom) => setData((current) => ({ ...current, settings: { ...current.settings, sleepRoom } }))} onAdd={() => setModal({ type: 'sleep' })} onEdit={(record) => setModal({ type: 'sleep', record })} onDelete={deleteSleepLog} notice={sleepNotice} onDismissNotice={() => setSleepNotice('')} Ring={Ring} today={today} month={month} /></Suspense>}
        {view === 'money' && <Suspense fallback={<SectionSkeleton view="money" />}><MoneyTrackerPage money={data.money} onChangeMoney={(updater) => setData((current) => ({ ...current, money: typeof updater === 'function' ? updater(current.money) : updater }))} Ring={Ring} ModalShell={ModalShell} uid={uid} today={today} theme={theme} /></Suspense>}
        {view === 'journal' && <Suspense fallback={<SectionSkeleton view="journal" />}><JournalPage journal={data.journal} onSaveJournal={saveJournal} onDirtyChange={(date) => { journalDirtyDateRef.current = date }} habits={data.habits} records={data.records} sleepLogs={data.sleepLogs || []} toggleCell={toggleCell} displayName={data.settings.displayName} appTheme={theme} today={today} /></Suspense>}
        {view === 'planner' && <Suspense fallback={<SectionSkeleton view="planner" />}><LifePlannerPage planner={data.planner} onChangePlanner={(updater) => setData((current) => ({ ...current, planner: typeof updater === 'function' ? updater(current.planner || defaultPlanner) : updater }))} habits={data.habits} goals={goals} toggleHabitOnDate={toggleCell} today={today} ModalShell={ModalShell} uid={uid} /></Suspense>}
        </div>}
        <footer className="page-footer"><span>© 2027 HABIT27</span><span className="footer-mark">BUILT FOR YOUR BECOMING <BrandMark className="footer-brand-mark" /></span></footer>
      </div>
    </main>
    {modal?.type === 'habit' && <HabitModal habit={modal.habit} onClose={() => setModal(null)} onSave={(habit) => { changeHabit(habit); setModal(null) }} />}
    {modal?.type === 'goal' && <GoalModal goal={modal.goal} month={month} onClose={() => setModal(null)} onSave={saveGoal} />}
    {modal?.type === 'book' && <BookModal book={modal.book} today={today} onClose={() => setModal(null)} onSave={(book) => { saveBook(book); setModal(null) }} onDelete={deleteBook} />}
    {activeBook && <BookDetailModal book={activeBook} today={today} onClose={() => setModal(null)} onPatch={patchBook} onSaveBook={saveBook} onDelete={deleteBook} />}
    {modal?.type === 'settings' && <SettingsModal settings={data.settings} notifications={data.notifications || defaultNotifications} onChangeNotifications={(notifications) => setData((current) => ({ ...current, notifications }))} onClose={() => setModal(null)} onSaveProfile={saveProfile} onThemeChange={(nextTheme) => { if (nextTheme === 'spiderman') setSpideyBurst((n) => n + 1); setData((current) => ({ ...current, settings: { ...current.settings, theme: nextTheme } })) }} />}
    {modal?.type === 'sleep' && <Suspense fallback={null}><SleepModal record={modal.record} today={today} onClose={() => setModal(null)} onSave={saveSleepLog} ModalShell={ModalShell} uid={uid} /></Suspense>}
  </div>
}
