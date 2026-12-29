import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity, ArrowDownRight, ArrowLeft, ArrowRight, ArrowUpRight, BarChart3, BookOpen,
  Check, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, CircleHelp, Clock3, Cloud,
  Droplets, Flame, Grid2X2, Leaf, Moon, MoreHorizontal, Pencil, Plus, Settings2, Sparkles, Star, Sun, Target,
  Trash2, TrendingUp, X, Zap,
} from 'lucide-react'
import {
  Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from 'recharts'
import { countHabitOpportunities, DATA_REPLACED_EVENT, dateKey, freshDemoData, getStreak, habitHasStarted, loadData, monthlyStats, normalizeData, palette, percent, saveData } from './data.js'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const CATEGORIES = ['Wellness', 'Movement', 'Learning', 'Mindful living', 'Personal', 'Work']
const VISION_AREAS = [
  { name: 'Career', icon: Activity, theme: 'career' },
  { name: 'Wellbeing', icon: Leaf, theme: 'wellbeing' },
  { name: 'Learning', icon: BookOpen, theme: 'learning' },
  { name: 'Travel', icon: ArrowUpRight, theme: 'travel' },
  { name: 'Home', icon: Grid2X2, theme: 'home' },
  { name: 'Relationships', icon: CheckCircle2, theme: 'relationships' },
  { name: 'Personal', icon: Sparkles, theme: 'personal' },
]
const BOOK_STATUSES = [
  { id: 'want', label: 'Want to read' },
  { id: 'reading', label: 'Reading' },
  { id: 'finished', label: 'Finished' },
]
const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: Grid2X2 },
  { id: 'habits', label: 'My habits', icon: CheckCircle2 },
  { id: 'statistics', label: 'Statistics', icon: BarChart3 },
  { id: 'year', label: 'Year overview', icon: Activity },
  { id: 'vision', label: 'Vision board', icon: Sparkles },
  { id: 'library', label: 'Library', icon: BookOpen },
]

const monthCount = (year, month) => new Date(year, month + 1, 0).getDate()
const weekday = (year, month, day) => new Date(year, month, day).toLocaleDateString('en-US', { weekday: 'short' })
const longWeekday = (year, month, day) => new Date(year, month, day).toLocaleDateString('en-US', { weekday: 'long' })
const monthCoverage = (data, month) => {
  const prefix = `2027-${String(month + 1).padStart(2, '0')}-`
  const recorded = Object.entries(data.records).reduce((latest, [key, ids]) => key.startsWith(prefix) && ids.length ? Math.max(latest, Number(key.slice(-2))) : latest, 0)
  return month === 0 ? Math.max(21, recorded) : monthCount(2027, month)
}
const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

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
      <div className="avatar">{displayName.trim().charAt(0).toUpperCase() || 'A'}</div><div className="profile-copy"><b>{displayName}</b><span>{workspaceName}</span></div><MoreHorizontal size={18} className="profile-more" />
    </button>
  </aside>
}

function Topbar({ view, month, setMonth, onSettings, today }) {
  const title = { dashboard: 'Dashboard', habits: 'My habits', statistics: 'Statistics', year: 'Year overview', vision: 'Vision board', library: 'Library' }[view]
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

function MobileNav({ view, setView }) {
  return <nav className="mobile-nav" aria-label="Main navigation">{navItems.map(({ id, label, icon: Icon }) => <button className={view === id ? 'active' : ''} key={id} onClick={() => setView(id)}><Icon size={14} />{label}</button>)}</nav>
}

function Intro({ view, month, stats, onAddHabit }) {
  const copy = {
    dashboard: ['A little better, every day.', 'Your habits are the quiet architecture of your life.'],
    habits: ['Make room for what matters.', 'Choose the routines you want to make part of your year.'],
    statistics: ['Your consistency, in focus.', 'Every check-in tells a story of showing up.'],
    year: ['A year of small wins.', 'Look back at the patterns you’re building, one day at a time.'],
    vision: ['Picture what’s possible.', 'Keep your 2027 intentions close and give them room to grow.'],
    library: ['Make room for good books.', 'Track the stories and ideas shaping your year, one page at a time.'],
  }[view]
  return <div className="page-intro">
    <div><div className="eyebrow"><span className="eyebrow-line" /> {view === 'year' ? 'YOUR 2027 IN REVIEW' : `${MONTHS[month].toUpperCase()} · 2027`}</div><h1>{copy[0]}</h1><p>{copy[1]}</p></div>
    {view === 'habits' && <button className="button-primary" onClick={onAddHabit}><Plus size={16} /> New habit</button>}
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

function TrackingGrid({ data, month, todayDay, toggleCell, onEditHabit }) {
  const habits = data.habits.filter((habit) => habit.active)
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
    <div className="tracker-scroll">
      <div className="tracker-grid" style={{ '--days': days }}>
        <div className="grid-corner"><span>HABIT</span><small>DAILY CHECK-IN</small></div>
        {Array.from({ length: days }, (_, index) => <div className={`day-head ${index + 1 === todayDay ? 'today' : ''}`} key={index}>
          <span>{weekday(2027, month, index + 1)}</span><b>{index + 1}</b>
        </div>)}
        {habits.map((habit) => <HabitGridRow key={habit.id} habit={habit} month={month} days={days} todayDay={todayDay} data={data} toggleCell={toggleCell} onEditHabit={onEditHabit} />)}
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

function HabitGridRow({ habit, month, days, todayDay, data, toggleCell, onEditHabit }) {
  return <>
    <button className="habit-grid-name" onClick={() => onEditHabit(habit)} title="Edit habit">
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
      <Tooltip cursor={{ fill: '#f2f4ee' }} content={<ChartTip suffix="% complete" />} />
      <Bar dataKey="value" radius={[5, 5, 2, 2]}>{chart.map((entry, index) => <Cell key={index} fill={index === chart.length - 1 ? '#347858' : '#b5c9ae'} />)}</Bar>
    </BarChart></ResponsiveContainer></div>
    <div className="chart-caption"><span className="caption-dot" /> Average completion per {range === 'This month' ? 'week' : 'month'} <b>{average}%</b></div>
  </section>
}

function ChartTip({ active, payload, label, suffix = '' }) {
  if (!active || !payload?.length) return null
  return <div className="chart-tooltip"><span>{label}</span><b>{payload[0].value}{suffix.includes('%') ? '%' : ''}</b>{suffix && <small>{suffix.replace('%', '').trim()}</small>}</div>
}

function Dashboard({ data, month, today, stats, toggleCell, onEditHabit, goals, goalHandlers, onAddHabit, setView }) {
  const todayDay = today.getFullYear() === 2027 && today.getMonth() === month ? today.getDate() : null
  const todayDone = (data.records[dateKey(today.getFullYear(), today.getMonth(), today.getDate())] || []).filter((id) => data.habits.some((h) => h.id === id && h.active)).length
  const todayTarget = data.habits.filter((h) => h.active).length
  return <>
    <OverviewStrip data={data} month={month} stats={stats} />
    <div className="dashboard-columns">
      <div className="dashboard-main-column"><TrackingGrid data={data} month={month} todayDay={todayDay} toggleCell={toggleCell} onEditHabit={onEditHabit} />
        <section className="today-note"><div className="today-note-icon"><Sparkles size={17} /></div><div><b>Today is yours to shape.</b><span>You’ve checked in on {todayDone} of {todayTarget} habits so far. Keep your rhythm going.</span></div><button onClick={() => setView('habits')}>See your habits <ArrowRight size={14} /></button></section>
      </div>
      <div className="dashboard-side-column"><GoalsCard goals={goals} month={month} {...goalHandlers} /><WeekChart data={data} month={month} />
        <div className="tiny-quote-card"><span className="quote-leaf"><Leaf size={16} /></span><div><b>Consistency over intensity.</b><span>Come back tomorrow. That’s the whole secret.</span></div></div>
      </div>
    </div>
  </>
}

function HabitsPage({ habits, onAdd, onEdit, onDelete, data, month }) {
  const [filter, setFilter] = useState('All habits')
  const [query, setQuery] = useState('')
  const categories = ['All habits', 'Active', 'Paused']
  const shown = habits.filter((habit) => (filter === 'Active' ? habit.active : filter === 'Paused' ? !habit.active : true) && `${habit.name} ${habit.category}`.toLowerCase().includes(query.toLowerCase()))
  return <section className="card habits-page-card">
    <div className="habit-controls"><div className="filter-tabs">{categories.map((item) => <button key={item} className={filter === item ? 'selected' : ''} onClick={() => setFilter(item)}>{item}<span>{item === 'All habits' ? habits.length : item === 'Active' ? habits.filter((h) => h.active).length : habits.filter((h) => !h.active).length}</span></button>)}</div>
      <label className="search-box"><span>⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a habit..." /></label></div>
    <div className="habits-list">
      {shown.map((habit, index) => {
        const doneCount = Object.entries(data.records).filter(([key, ids]) => key.startsWith(`2027-${String(month + 1).padStart(2, '0')}`) && key >= (habit.startDate || '0000-00-00') && ids.includes(habit.id)).length
        const streak = getStreak(data, habit.id, 2027, month, month === 0 ? 21 : 1).current
        return <article className={`habit-card-row ${!habit.active ? 'paused' : ''}`} key={habit.id}>
          <div className="habit-card-mark" style={{ background: `${habit.color}19`, color: habit.color }}><HabitIcon category={habit.category} /></div>
          <div className="habit-details"><div className="habit-title-line"><h3>{habit.name}</h3><span className={`status-tag ${habit.active ? 'active' : 'paused-tag'}`}>{habit.active ? 'Active' : 'Paused'}</span></div><p>{habit.description || 'A small commitment to your future self.'}</p><div className="habit-metadata"><span><i style={{ background: habit.color }} />{habit.category}</span><span><Clock3 size={13} />{habit.frequency === 'daily' ? 'Every day' : `${habit.targetPerWeek} days / week`}</span><span><Flame size={13} />{streak} day streak</span></div></div>
          <div className="habit-month-count"><b>{doneCount}</b><span>this month</span></div><div className="habit-actions"><button onClick={() => onEdit(habit)} aria-label="Edit habit"><Settings2 size={16} /></button><button onClick={() => onDelete(habit)} aria-label="Delete habit"><Trash2 size={15} /></button></div>
        </article>
      })}
      {!shown.length && <div className="empty-state"><CircleHelp size={22} /><b>No habits found</b><span>Try a different search or add a new habit.</span></div>}
    </div>
    <button className="add-habit-row" onClick={onAdd}><span><Plus size={16} /></span> Add another habit</button>
    <div className="habit-list-footnote"><span className="soft-lock">✦</span> A habit is a vote for the person you want to become.</div>
  </section>
}

function HabitIcon({ category }) {
  if (category === 'Wellness') return <Droplets size={17} />
  if (category === 'Learning') return <BookOpen size={17} />
  if (category === 'Movement') return <Activity size={17} />
  return <Leaf size={17} />
}

function StatisticsPage({ data, stats, month }) {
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
  const strongestStreak = habits.reduce((best, habit) => Math.max(best, getStreak(data, habit.id, 2027, month, month === 0 ? 21 : 1).current), 0)
  const longestStreak = habits.reduce((best, habit) => Math.max(best, getStreak(data, habit.id, 2027, month, month === 0 ? 21 : 1).longest), 0)
  return <div className="stats-page">
    <div className="stats-summary-row">
      <div className="stats-highlight"><div className="highlight-orbit orbit-one" /><div className="highlight-orbit orbit-two" /><div className="highlight-content"><span className="section-kicker light-kicker">YOUR COMPLETION RATE</span><div className="highlight-rate">{stats.rate}<sup>%</sup></div><p>You’re building a rhythm that lasts.</p><div className="highlight-compare"><ArrowUpRight size={13} /> <b>4.2%</b><span>from last month</span></div></div><Ring value={stats.rate} size={96} stroke={7} color="#b9d3a9" track="#ffffff20"><span className="light-ring">{stats.rate}%</span></Ring></div>
      <div className="stat-small-card"><span className="small-stat-icon"><Flame size={17} /></span><span className="small-stat-label">CURRENT STREAK</span><b>{strongestStreak}<small> days</small></b><span className="small-stat-note">Longest streak: {longestStreak} days</span><div className="streak-dots">{Array.from({ length: 7 }, (_, i) => <i className={i < Math.min(strongestStreak, 7) ? 'lit' : ''} key={i} />)}</div></div>
      <div className="stat-small-card"><span className="small-stat-icon mint"><CheckCircle2 size={17} /></span><span className="small-stat-label">CHECK-INS LOGGED</span><b>{stats.completed}<small> / {stats.possible}</small></b><span className="small-stat-note">Every mark counts</span><div className="mini-progress"><i style={{ width: `${stats.rate}%` }} /></div></div>
      <div className="stat-small-card"><span className="small-stat-icon peach"><TrendingUp size={17} /></span><span className="small-stat-label">DAILY AVERAGE</span><b>{dailyAverage}<small>%</small></b><span className="small-stat-note">{top ? `Best: ${top.name}` : 'No check-ins yet'}</span><div className="mini-sparkline">{daily.slice(0, 14).map((item, i) => <i key={i} style={{ height: `${Math.max(5, item.value * .33)}px` }} />)}</div></div>
    </div>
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

function VisionBoardPage({ visions, onAdd, onEdit, onDelete, onToggle }) {
  const achieved = visions.filter((vision) => vision.done).length
  return <div className="vision-page">
    <section className="vision-hero">
      <div className="vision-hero-copy">
        <span className="section-kicker">A YEAR WITH INTENTION</span>
        <h2>Make room for what matters.</h2>
        <p>A few clear reminders can turn a faraway dream into the next small step.</p>
        <div className="vision-hero-note"><span><Sparkles size={15} /></span> YOUR 2027, YOUR DIRECTION</div>
      </div>
      <div className="vision-hero-art" aria-hidden="true">
        <div className="vision-art-sun" />
        <div className="vision-art-path"><i /><i /><i /></div>
        <div className="vision-art-caption">DREAM<br />WITH<br />INTENTION</div>
        <BrandMark className="vision-art-mark" />
      </div>
    </section>

    <div className="vision-section-head">
      <div><span className="section-kicker">YOUR NORTH STAR</span><h2>Your vision board</h2><p>{visions.length} {visions.length === 1 ? 'intention' : 'intentions'} · {achieved} achieved this year.</p></div>
      <button className="button-primary" onClick={onAdd}><Plus size={15} /> Add a vision</button>
    </div>

    {visions.length ? <div className="vision-grid">{visions.map((vision) => {
      const area = VISION_AREAS.find((item) => item.name === vision.area) || VISION_AREAS[6]
      const Icon = area.icon
      return <article className={`vision-card ${vision.done ? 'vision-card-done' : ''}`} key={vision.id}>
        <div className={`vision-card-art vision-art-${area.theme}`}>
          {vision.imageUrl ? <img src={vision.imageUrl} alt="" loading="lazy" onError={(event) => { event.currentTarget.style.display = 'none' }} /> : <div className="vision-illustration"><span className="vision-orbit" /><span className="vision-orbit second" /><Icon size={34} strokeWidth={1.25} /></div>}
          <span className="vision-area-tag"><Icon size={12} />{vision.area}</span>
          <div className="vision-card-actions"><button aria-label={`Edit ${vision.title}`} title="Edit vision" onClick={() => onEdit(vision)}><Pencil size={13} /></button><button aria-label={`Remove ${vision.title}`} title="Remove vision" onClick={() => onDelete(vision)}><Trash2 size={13} /></button></div>
        </div>
        <div className="vision-card-body"><h3>{vision.title}</h3>{vision.description && <p>{vision.description}</p>}{vision.affirmation && <blockquote>{vision.affirmation}</blockquote>}<button className={`vision-check ${vision.done ? 'done' : ''}`} aria-pressed={Boolean(vision.done)} aria-label={vision.done ? `Mark ${vision.title} as in progress` : `Mark ${vision.title} as achieved`} onClick={() => onToggle(vision.id)}><span className="vision-check-mark"><Check size={11} /></span>{vision.done ? 'Achieved' : 'Mark as achieved'}</button></div>
      </article>
    })}</div> : <div className="vision-empty"><span><Sparkles size={21} /></span><h3>Start with what matters to you.</h3><p>Add a first vision for the year ahead.</p><button className="button-primary" onClick={onAdd}><Plus size={15} /> Add your first vision</button></div>}

    <section className="vision-footer-card"><span className="vision-footer-icon"><Target size={17} /></span><div><span className="section-kicker">A GENTLE REMINDER</span><h3>You don’t have to do it all today.</h3><p>Choose one small action that brings one of these intentions a little closer.</p></div><BrandMark className="vision-footer-mark" /></section>
  </div>
}

function VisionModal({ vision, onClose, onSave }) {
  const [form, setForm] = useState(() => ({ title: '', area: 'Personal', description: '', affirmation: '', imageUrl: '', done: false, ...(vision || {}) }))
  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }))
  function submit(event) {
    event.preventDefault()
    if (!form.title.trim()) return
    onSave({ ...form, title: form.title.trim(), description: form.description.trim(), affirmation: form.affirmation.trim(), imageUrl: form.imageUrl.trim(), id: vision?.id || uid() })
  }
  return <ModalShell onClose={onClose}><form className="modal-content" onSubmit={submit}>
    <div className="modal-header"><div><span className="section-kicker">YOUR 2027 VISION</span><h2>{vision ? 'Edit your vision' : 'Add a vision'}</h2></div><button type="button" className="modal-close" onClick={onClose}><X size={17} /></button></div>
    <p className="modal-intro">Capture something you want to make room for this year.</p>
    <label className="form-label">Vision title<input autoFocus value={form.title} onChange={(event) => set('title', event.target.value)} placeholder="e.g. Build a career I’m proud of" required maxLength={80} /></label>
    <label className="form-label">Life area<select value={form.area} onChange={(event) => set('area', event.target.value)}>{VISION_AREAS.map((area) => <option key={area.name}>{area.name}</option>)}</select></label>
    <label className="form-label">A little detail <span className="optional">OPTIONAL</span><textarea value={form.description} onChange={(event) => set('description', event.target.value)} placeholder="What does this look like in your everyday life?" rows="2" maxLength={150} /></label>
    <label className="form-label">A phrase to remember <span className="optional">OPTIONAL</span><input value={form.affirmation} onChange={(event) => set('affirmation', event.target.value)} placeholder="e.g. Progress grows from practice." maxLength={100} /></label>
    <label className="form-label">Image link <span className="optional">OPTIONAL</span><input type="url" value={form.imageUrl} onChange={(event) => set('imageUrl', event.target.value)} placeholder="https://example.com/your-image.jpg" /></label>
    <div className="modal-actions"><button type="button" className="button-quiet" onClick={onClose}>Cancel</button><button className="button-primary" type="submit">{vision ? 'Save vision' : 'Add vision'} <ArrowRight size={15} /></button></div>
  </form></ModalShell>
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

function BookCover({ book, size = 'md' }) {
  const [imgFailed, setImgFailed] = useState(false)
  useEffect(() => setImgFailed(false), [book.coverUrl])
  const showImage = Boolean(book.coverUrl) && !imgFailed
  return <div className={`book-cover book-cover-${size}`} style={{ '--book-color': book.color || palette[0] }}>
    {showImage
      ? <img src={book.coverUrl} alt="" loading="lazy" onError={() => setImgFailed(true)} />
      : <div className="book-cover-fallback">
        <span className="book-cover-crease" aria-hidden="true" />
        <span className="book-cover-band" aria-hidden="true" />
        <b>{book.title}</b>
        {book.author && <small>{book.author}</small>}
      </div>}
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

function LibraryPage({ books, selectedBookId, onSelectBook, onAdd, onEdit, onDelete, onPatch }) {
  const [filter, setFilter] = useState('all')
  const finished2027 = books.filter((book) => book.status === 'finished' && (!book.finishedDate || book.finishedDate.startsWith('2027-'))).length
  const totalPagesRead = books.reduce((sum, book) => sum + bookPagesRead(book), 0)
  const readingNow = books.filter((book) => book.status === 'reading')
  const counts = {
    all: books.length,
    want: books.filter((book) => book.status === 'want').length,
    reading: readingNow.length,
    finished: books.filter((book) => book.status === 'finished').length,
  }
  const filtered = filter === 'all' ? books : books.filter((book) => book.status === filter)
  const showReadingNow = (filter === 'all' || filter === 'reading') && readingNow.length > 0
  const collectionBooks = filter === 'reading' ? [] : filtered

  return <div className="library-page">
    <section className="library-hero">
      <div className="library-hero-copy">
        <span className="section-kicker">YOUR 2027 READING ROOM</span>
        <h2>A quiet shelf for a thoughtful year.</h2>
        <p>Keep the books you love close, follow your pace, and remember what stayed with you.</p>
        <div className="library-hero-stats">
          <div className="library-hero-stat">
            <span><BookOpen size={15} /></span>
            <div><b>{finished2027}</b><small>{finished2027 === 1 ? 'book finished in 2027' : 'books finished in 2027'}</small></div>
          </div>
          <div className="library-hero-stat">
            <span><Sparkles size={15} /></span>
            <div><b>{totalPagesRead.toLocaleString()}</b><small>pages read so far</small></div>
          </div>
        </div>
      </div>
      <div className="library-hero-art" aria-hidden="true">
        <div className="library-art-glow" />
        <div className="library-art-stack">
          <i className="stack-book one" />
          <i className="stack-book two" />
          <i className="stack-book three" />
          <i className="stack-book four" />
        </div>
        <BrandMark className="library-art-mark" />
      </div>
    </section>

    {books.length > 0 && <section className="card library-shelf-card" aria-label="Wooden bookshelf">
      <div className="card-heading compact-heading library-shelf-head">
        <div>
          <div className="section-kicker">YOUR COLLECTION</div>
          <h2>The bookshelf</h2>
          <p>Click a spine to pull the book out and view your notes.</p>
        </div>
        <span className="soft-count">{books.length} {books.length === 1 ? 'book' : 'books'}</span>
      </div>
      <div className="bookshelf-wrap">
        <div className="bookshelf-row" role="list">
          {books.map((book, index) => {
            const pages = Math.max(120, Number(book.totalPages) || 240)
            const height = 132 + ((pages * 13 + index * 29) % 44)
            const width = 34 + ((pages + index * 17) % 18)
            const pulled = selectedBookId === book.id
            const progress = bookProgress(book)
            return <button
              key={book.id}
              type="button"
              role="listitem"
              className={`book-spine ${pulled ? 'is-pulled' : ''} spine-${book.status}`}
              style={{ '--spine-color': book.color || palette[index % palette.length], '--spine-h': `${height}px`, '--spine-w': `${width}px` }}
              aria-label={`${book.title}${book.author ? ` by ${book.author}` : ''}, ${bookStatusLabel(book.status)}, ${progress}% read`}
              aria-pressed={pulled}
              onClick={() => onSelectBook(book)}
            >
              <span className="spine-band top" aria-hidden="true" />
              <span className="spine-title">{book.title}</span>
              {book.status === 'finished' && <span className="spine-status-dot finished" aria-hidden="true" title="Finished" />}
              {book.status === 'reading' && <span className="spine-progress-pip" style={{ '--p': `${progress}%` }} aria-hidden="true" />}
              <span className="spine-band bottom" aria-hidden="true" />
            </button>
          })}
        </div>
        <div className="bookshelf-plank" aria-hidden="true"><span className="plank-lip" /></div>
      </div>
    </section>}

    <div className="library-section-head">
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
          {readingNow.map((book) => {
            const pct = bookProgress(book)
            const total = Math.max(0, Number(book.totalPages) || 0)
            const current = total > 0 ? Math.min(Math.max(0, Number(book.currentPage) || 0), total) : Math.max(0, Number(book.currentPage) || 0)
            return <article key={book.id} className="card reading-card">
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
                  <button type="button" className="button-quiet outlined" onClick={() => onPatch(book.id, { currentPage: safePage(current + 10, total) })}>+10 pages</button>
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
          {collectionBooks.map((book) => {
            const pct = bookProgress(book)
            const pagesRead = bookPagesRead(book)
            return <article key={book.id} className="card book-list-card">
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
  </div>
}

function BookDetailModal({ book, today, onClose, onPatch, onEdit, onDelete }) {
  const [notes, setNotes] = useState(book.notes || '')
  const [pageInput, setPageInput] = useState(String(book.currentPage || 0))
  useEffect(() => { setNotes(book.notes || ''); setPageInput(String(book.currentPage || 0)) }, [book.id, book.notes, book.currentPage])
  const total = Math.max(0, Number(book.totalPages) || 0)
  const pct = bookProgress(book)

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
    } else if (status === 'want') {
      patch.finishedDate = ''
    } else {
      patch.finishedDate = ''
    }
    onPatch(book.id, patch)
  }

  return <ModalShell onClose={onClose}><div className="modal-content book-detail-modal">
    <div className="modal-header">
      <div className="book-detail-head">
        <BookCover book={book} size="sm" />
        <div>
          <span className="section-kicker">BOOK DETAILS</span>
          <h2>{book.title}</h2>
          {book.author && <p className="book-detail-author">{book.author}</p>}
        </div>
      </div>
      <button type="button" className="modal-close" aria-label="Close book details" onClick={onClose}><X size={17} /></button>
    </div>

    <div className="book-detail-section">
      <span className="form-color-label">Status</span>
      <div className="book-status-switcher" role="group" aria-label="Reading status">
        {BOOK_STATUSES.map((item) => <button key={item.id} type="button" className={book.status === item.id ? 'active' : ''} aria-pressed={book.status === item.id} onClick={() => changeStatus(item.id)}>{item.label}</button>)}
      </div>
    </div>

    <div className="book-detail-progress-box">
      <div className="book-detail-page-controls">
        <span className="form-color-label">Current page</span>
        <div className="page-stepper">
          <button type="button" className="button-quiet outlined" aria-label="Go back 10 pages" onClick={() => commitPage((Number(pageInput) || 0) - 10)}>−10</button>
          <input type="number" min="0" max={total || undefined} aria-label="Current page number" value={pageInput} onChange={(event) => setPageInput(event.target.value)} onBlur={() => commitPage(pageInput)} onKeyDown={(event) => { if (event.key === 'Enter') commitPage(pageInput) }} />
          <span className="page-of">{total > 0 ? `of ${total}` : 'pages'}</span>
          <button type="button" className="button-quiet outlined" aria-label="Advance 10 pages" onClick={() => commitPage((Number(pageInput) || 0) + 10)}>+10</button>
        </div>
      </div>
      <Ring value={pct} size={56} stroke={5} color={book.color || '#347858'} />
    </div>

    <div className="book-detail-section">
      <div className="book-detail-label-row"><span className="form-color-label">Rating</span>{book.rating > 0 && <span className="optional">{book.rating} / 5</span>}</div>
      <StarRating value={book.rating || 0} onChange={(rating) => onPatch(book.id, { rating })} />
    </div>

    <label className="form-label">Notes & takeaways <span className="optional">AUTO-SAVED</span>
      <textarea value={notes} onChange={(event) => setNotes(event.target.value)} onBlur={() => { if (notes !== (book.notes || '')) onPatch(book.id, { notes }) }} placeholder="Write down quotes, thoughts, or what stood out to you…" rows="3" maxLength={800} />
    </label>

    <div className="modal-actions book-detail-actions">
      <button type="button" className="button-danger" onClick={() => onDelete(book)}><Trash2 size={14} /> Delete</button>
      <div className="book-detail-actions-right">
        <button type="button" className="button-quiet outlined" onClick={() => onEdit(book)}><Pencil size={13} /> Edit details</button>
        <button type="button" className="button-primary" onClick={() => { if (notes !== (book.notes || '')) onPatch(book.id, { notes }); onClose() }}>Done <Check size={14} /></button>
      </div>
    </div>
  </div></ModalShell>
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
  const [form, setForm] = useState(() => habit || { name: '', category: 'Wellness', description: '', startDate: '2027-01-01', frequency: 'daily', targetPerWeek: 5, color: palette[0], active: true })
  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }))
  function submit(event) { event.preventDefault(); if (!form.name.trim()) return; onSave({ ...form, name: form.name.trim(), id: habit?.id || uid(), targetPerWeek: Number(form.targetPerWeek) || 1 }) }
  return <ModalShell onClose={onClose}>
    <form className="modal-content" onSubmit={submit}>
      <div className="modal-header"><div><span className="section-kicker">YOUR ROUTINE</span><h2>{habit ? 'Edit habit' : 'Create a habit'}</h2></div><button type="button" className="modal-close" onClick={onClose}><X size={17} /></button></div>
      <p className="modal-intro">Make it simple, make it yours, and let the small wins stack up.</p>
      <label className="form-label">Habit name<input autoFocus value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Take a morning walk" required maxLength={60} /></label>
      <div className="form-two"><label className="form-label">Category<select value={form.category} onChange={(e) => set('category', e.target.value)}>{CATEGORIES.map((category) => <option key={category}>{category}</option>)}</select></label><label className="form-label">Start date<input type="date" value={form.startDate || '2027-01-01'} onChange={(e) => set('startDate', e.target.value)} /></label></div>
      <label className="form-label">Target frequency<select value={form.frequency} onChange={(e) => set('frequency', e.target.value)}><option value="daily">Daily</option><option value="weekly">Weekly target</option><option value="custom">Custom target</option></select></label>
      {form.frequency !== 'daily' && <label className="form-label">Days per week<input type="number" min="1" max="7" value={form.targetPerWeek} onChange={(e) => set('targetPerWeek', e.target.value)} /></label>}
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

function SettingsModal({ settings, onClose, onReset, onDemo, onSaveProfile, onThemeChange }) {
  const [displayName, setDisplayName] = useState(settings.displayName || 'Ajay Hiremath')
  const [workspaceName, setWorkspaceName] = useState(settings.workspaceName || 'Personal workspace')
  const [saved, setSaved] = useState(false)
  function saveProfile() {
    onSaveProfile({ displayName: displayName.trim() || 'Ajay Hiremath', workspaceName: workspaceName.trim() || 'Personal workspace' })
    setSaved(true)
  }
  return <ModalShell onClose={onClose}><div className="modal-content"><div className="modal-header"><div><span className="section-kicker">HABIT27</span><h2>Your settings</h2></div><button className="modal-close" onClick={onClose}><X size={17} /></button></div><p className="modal-intro">Manage your personal workspace and the account that keeps your progress in sync.</p>
    <div className="profile-editor"><div className="profile-editor-heading"><span className="section-kicker">PROFILE</span>{saved && <span className="profile-saved"><Check size={11} /> Saved</span>}</div><label className="form-label">Your name<input value={displayName} onChange={(event) => { setDisplayName(event.target.value); setSaved(false) }} placeholder="Your name" maxLength={40} /></label><label className="form-label">Workspace name<input value={workspaceName} onChange={(event) => { setWorkspaceName(event.target.value); setSaved(false) }} placeholder="Workspace name" maxLength={40} /></label><button className="button-primary profile-save" onClick={saveProfile}>Save profile <Check size={14} /></button></div>
    <div className="appearance-row"><span className="appearance-icon">{settings.theme === 'dark' ? <Moon size={16} /> : <Sun size={16} />}</span><div><b>Dark mode</b><small>{settings.theme === 'dark' ? 'A softer view for low-light spaces.' : 'Switch to a darker, low-light palette.'}</small></div><button className={`theme-switch ${settings.theme === 'dark' ? 'on' : ''}`} role="switch" aria-checked={settings.theme === 'dark'} aria-label="Dark mode" onClick={() => onThemeChange(settings.theme === 'dark' ? 'light' : 'dark')}><i /></button></div>
    <a className="settings-info account-settings-link" href="/account"><span><Cloud size={17} /></span><div><b>Email account</b><small>View the email linked to your tracker or sign out.</small></div><span className="account-link-label">OPEN <ArrowRight size={12} /></span></a>
    <div className="settings-info"><span><Settings2 size={17} /></span><div><b>Local backup</b><small>Saved automatically on this device</small></div><span className="saved-pill"><i /> SAVED</span></div><div className="settings-divider" /><div className="settings-actions"><div><b>Clear tracking history</b><small>Remove every daily check-in. Your habits and goals stay in place.</small></div><button className="button-danger" onClick={onReset}><Trash2 size={14} /> Reset tracking</button></div><div className="settings-actions"><div><b>Restore the demo</b><small>Bring back the sample habits and January progress.</small></div><button className="button-quiet outlined" onClick={onDemo}>Restore sample</button></div><button className="modal-done" onClick={onClose}>Done</button></div></ModalShell>
}

function ModalShell({ children, onClose }) {
  useEffect(() => { const onKey = (event) => event.key === 'Escape' && onClose(); window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey) }, [onClose])
  return <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><div className="modal-shell" role="dialog" aria-modal="true">{children}</div></div>
}

export default function App() {
  const [data, setData] = useState(loadData)
  const [view, setView] = useState('dashboard')
  const [month, setMonth] = useState(0)
  const [modal, setModal] = useState(null)
  const today = useToday()
  const lastDataRef = useRef(data)
  useEffect(() => {
    if (lastDataRef.current === data) return
    lastDataRef.current = data
    saveData(data)
  }, [data])
  useEffect(() => {
    const restoreCloudData = (event) => {
      const normalized = normalizeData(event.detail)
      lastDataRef.current = normalized
      setData(normalized)
    }
    window.addEventListener(DATA_REPLACED_EVENT, restoreCloudData)
    return () => window.removeEventListener(DATA_REPLACED_EVENT, restoreCloudData)
  }, [])
  useEffect(() => {
    const theme = data.settings.theme === 'dark' ? 'dark' : 'light'
    document.documentElement.dataset.theme = theme
    document.documentElement.style.colorScheme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0d0e0e' : '#f7f8f4')
  }, [data.settings.theme])
  const stats = useMemo(() => monthlyStats(data, 2027, month), [data, month])
  const monthKey = `2027-${String(month + 1).padStart(2, '0')}`
  const goals = data.goals[monthKey] || []
  const saveProfile = (profile) => setData((current) => ({ ...current, settings: { ...current.settings, ...profile } }))
  const saveVision = (vision) => setData((current) => {
    const visions = current.visionBoard || []
    return { ...current, visionBoard: visions.some((item) => item.id === vision.id) ? visions.map((item) => item.id === vision.id ? vision : item) : [...visions, vision] }
  })
  const deleteVision = (vision) => {
    if (window.confirm(`Remove “${vision.title}” from your vision board?`)) setData((current) => ({ ...current, visionBoard: (current.visionBoard || []).filter((item) => item.id !== vision.id) }))
  }
  const toggleVision = (id) => setData((current) => ({ ...current, visionBoard: (current.visionBoard || []).map((vision) => vision.id === id ? { ...vision, done: !vision.done } : vision) }))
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
  const activeBook = modal?.type === 'bookDetail' ? (data.books || []).find((item) => item.id === modal.bookId) : null
  const changeHabit = (habit) => setData((current) => ({ ...current, habits: current.habits.some((item) => item.id === habit.id) ? current.habits.map((item) => item.id === habit.id ? habit : item) : [...current.habits, habit] }))
  const deleteHabit = (habit) => { if (window.confirm(`Delete “${habit.name}”? Its check-in history will also be removed.`)) setData((current) => ({ ...current, habits: current.habits.filter((item) => item.id !== habit.id), records: Object.fromEntries(Object.entries(current.records).map(([key, ids]) => [key, ids.filter((id) => id !== habit.id)])) })) }
  const toggleCell = (key, id) => setData((current) => ({ ...current, records: { ...current.records, [key]: (current.records[key] || []).includes(id) ? current.records[key].filter((item) => item !== id) : [...(current.records[key] || []), id] } }))
  const updateGoals = (next) => setData((current) => ({ ...current, goals: { ...current.goals, [monthKey]: next } }))
  const saveGoal = (goal) => { updateGoals(goals.some((item) => item.id === goal.id) ? goals.map((item) => item.id === goal.id ? goal : item) : [...goals, goal]); setModal(null) }
  const goalHandlers = {
    onAdd: () => setModal({ type: 'goal' }),
    onEdit: (goal) => setModal({ type: 'goal', goal }),
    onToggle: (id) => updateGoals(goals.map((goal) => goal.id === id ? { ...goal, done: !goal.done } : goal)),
    onDelete: (goal) => { if (window.confirm(`Remove “${goal.title}” from your monthly goals?`)) updateGoals(goals.filter((item) => item.id !== goal.id)) },
  }
  const resetTracking = () => { if (window.confirm('Clear all daily habit check-ins for 2027? This can’t be undone.')) { setData((current) => ({ ...current, records: {} })); setModal(null) } }
  const restoreDemo = () => { if (window.confirm('Restore the original January demo data? This replaces your current habits, goals, and check-ins.')) { setData(freshDemoData()); setMonth(0); setModal(null) } }
  return <div className="app-shell">
    <Sidebar view={view} setView={setView} habitCount={data.habits.filter((habit) => habit.active).length} displayName={data.settings.displayName} workspaceName={data.settings.workspaceName} onProfileClick={() => setModal({ type: 'settings' })} onSettings={() => setModal({ type: 'settings' })} />
    <main className="main-shell"><Topbar view={view} month={month} setMonth={setMonth} onSettings={() => setModal({ type: 'settings' })} today={today} /><MobileNav view={view} setView={setView} />
      <div className="page-content"><Intro view={view} month={month} stats={stats} onAddHabit={() => setModal({ type: 'habit' })} />
        {view === 'dashboard' && <Dashboard data={data} month={month} today={today} stats={stats} toggleCell={toggleCell} onEditHabit={(habit) => setModal({ type: 'habit', habit })} goals={goals} goalHandlers={goalHandlers} onAddHabit={() => setModal({ type: 'habit' })} setView={setView} />}
        {view === 'habits' && <HabitsPage habits={data.habits} data={data} month={month} onAdd={() => setModal({ type: 'habit' })} onEdit={(habit) => setModal({ type: 'habit', habit })} onDelete={deleteHabit} />}
        {view === 'statistics' && <StatisticsPage data={data} stats={stats} month={month} />}
        {view === 'year' && <YearOverview data={data} />}
        {view === 'vision' && <VisionBoardPage visions={data.visionBoard || []} onAdd={() => setModal({ type: 'vision' })} onEdit={(vision) => setModal({ type: 'vision', vision })} onDelete={deleteVision} onToggle={toggleVision} />}
        {view === 'library' && <LibraryPage books={data.books || []} selectedBookId={modal?.type === 'bookDetail' ? modal.bookId : null} onSelectBook={(book) => setModal({ type: 'bookDetail', bookId: book.id })} onAdd={() => setModal({ type: 'book' })} onEdit={(book) => setModal({ type: 'book', book })} onDelete={deleteBook} onPatch={patchBook} />}
        <footer className="page-footer"><span>© 2027 HABIT27</span><span className="footer-mark">BUILT FOR YOUR BECOMING <BrandMark className="footer-brand-mark" /></span></footer>
      </div>
    </main>
    {modal?.type === 'habit' && <HabitModal habit={modal.habit} onClose={() => setModal(null)} onSave={(habit) => { changeHabit(habit); setModal(null) }} />}
    {modal?.type === 'goal' && <GoalModal goal={modal.goal} month={month} onClose={() => setModal(null)} onSave={saveGoal} />}
    {modal?.type === 'vision' && <VisionModal vision={modal.vision} onClose={() => setModal(null)} onSave={(vision) => { saveVision(vision); setModal(null) }} />}
    {modal?.type === 'book' && <BookModal book={modal.book} today={today} onClose={() => setModal(null)} onSave={(book) => { saveBook(book); setModal(null) }} onDelete={deleteBook} />}
    {activeBook && <BookDetailModal book={activeBook} today={today} onClose={() => setModal(null)} onPatch={patchBook} onEdit={(book) => setModal({ type: 'book', book })} onDelete={deleteBook} />}
    {modal?.type === 'settings' && <SettingsModal settings={data.settings} onClose={() => setModal(null)} onReset={resetTracking} onDemo={restoreDemo} onSaveProfile={saveProfile} onThemeChange={(theme) => setData((current) => ({ ...current, settings: { ...current.settings, theme } }))} />}
  </div>
}
