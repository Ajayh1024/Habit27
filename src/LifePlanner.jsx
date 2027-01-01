import { useMemo, useState } from 'react'
import {
  Bell, Cake, Calendar as CalendarIcon, Check, CheckCircle2, ChevronLeft,
  ChevronRight, Clock3, Flame, Flag, Link2, Pencil, Plus, Repeat, Search,
  Sparkles, Target, Trash2, X,
} from 'lucide-react'
import { dateKey, defaultPlanner, formatTime12h, PLANNER_CATEGORIES } from './data.js'
import './planner.css'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const CATEGORY_META = {
  Personal: { color: '#5b8a72', soft: '#e8f3ec' },
  Study: { color: '#6b7db8', soft: '#ebeffa' },
  Work: { color: '#c08752', soft: '#fbf1e6' },
  Health: { color: '#4f9a97', soft: '#e6f5f4' },
  Family: { color: '#b5748e', soft: '#f9ebf1' },
  Others: { color: '#859186', soft: '#eef1ee' },
}

const HIGHLIGHT_META = {
  birthday: { label: 'Birthday', icon: Cake, cls: 'hl-birthday' },
  deadline: { label: 'Deadline', icon: Flag, cls: 'hl-deadline' },
  important: { label: 'Important', icon: Sparkles, cls: 'hl-important' },
}

const KIND_LABELS = {
  event: 'Event',
  task: 'Task',
  appointment: 'Appointment',
  reminder: 'Reminder',
}

function parseIso(iso) {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

function occursOnDate(event, iso) {
  if (!event.date || iso < event.date) return false
  if (event.recurrence === 'none' || !event.recurrence) return event.date === iso
  if (event.recurrence === 'daily') return true
  const start = parseIso(event.date)
  const target = parseIso(iso)
  if (event.recurrence === 'weekly') return start.getDay() === target.getDay()
  if (event.recurrence === 'monthly') return start.getDate() === target.getDate()
  return event.date === iso
}

function isDoneOnDate(event, iso) {
  if (event.recurrence && event.recurrence !== 'none') {
    return Array.isArray(event.completedDates) && event.completedDates.includes(iso)
  }
  return Boolean(event.completed)
}

function sortByTime(list) {
  return [...list].sort((a, b) => {
    if (a.time && b.time) return a.time.localeCompare(b.time)
    if (a.time) return -1
    if (b.time) return 1
    return (a.title || '').localeCompare(b.title || '')
  })
}

function formatReadable(iso) {
  const dt = parseIso(iso)
  return dt.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
}

function PlannerEventModal({ initialDate, event, habits = [], goals = [], onClose, onSave, onDelete, ModalShell, uid }) {
  const [form, setForm] = useState(() => ({
    title: event?.title || '',
    kind: event?.kind || 'task',
    date: event?.date || initialDate,
    time: event?.time || '',
    category: event?.category || 'Personal',
    priority: event?.priority || 'medium',
    recurrence: event?.recurrence || 'none',
    highlight: event?.highlight || 'none',
    description: event?.description || '',
    linkedHabitId: event?.linkedHabitId || '',
    linkedGoalId: event?.linkedGoalId || '',
  }))
  const [error, setError] = useState('')
  const set = (k, v) => { setError(''); setForm((cur) => ({ ...cur, [k]: v })) }

  const submit = (e) => {
    e.preventDefault()
    if (!form.title.trim()) { setError('Please enter a title.'); return }
    if (!form.date) { setError('Please pick a date.'); return }
    onSave({
      id: event?.id || uid(),
      title: form.title.trim().slice(0, 100),
      kind: form.kind,
      date: form.date,
      time: form.time,
      category: form.category,
      priority: form.priority,
      recurrence: form.recurrence,
      highlight: form.highlight,
      description: form.description.trim().slice(0, 320),
      completed: event?.completed || false,
      completedDates: event?.completedDates || [],
      linkedHabitId: form.linkedHabitId,
      linkedGoalId: form.linkedGoalId,
    })
  }

  return <ModalShell onClose={onClose}>
    <form className="modal-content planner-modal" onSubmit={submit}>
      <div className="modal-header">
        <div>
          <span className="section-kicker"><CalendarIcon size={11} /> LIFE PLANNER</span>
          <h2>{event ? 'Edit item' : 'Add to your planner'}</h2>
        </div>
        <button type="button" className="modal-close" aria-label="Close modal" onClick={onClose}><X size={17} /></button>
      </div>

      <div className="planner-kind-row" role="tablist" aria-label="Item type">
        {Object.entries(KIND_LABELS).map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={form.kind === id} className={form.kind === id ? 'selected' : ''} onClick={() => set('kind', id)}>
            {label}
          </button>
        ))}
      </div>

      <label className="form-label">Title
        <input autoFocus value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="e.g. DSA lecture, Dentist, Mom's birthday…" maxLength={100} required />
      </label>

      <div className="form-two">
        <label className="form-label">Date
          <input type="date" value={form.date} onChange={(e) => set('date', e.target.value)} required />
        </label>
        <label className="form-label">Time <span className="optional">OPTIONAL</span>
          <input type="time" value={form.time} onChange={(e) => set('time', e.target.value)} />
        </label>
      </div>

      <div className="form-two">
        <label className="form-label">Category
          <select value={form.category} onChange={(e) => set('category', e.target.value)}>
            {PLANNER_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label className="form-label">Priority
          <select value={form.priority} onChange={(e) => set('priority', e.target.value)}>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </label>
      </div>

      <div className="form-two">
        <label className="form-label">Repeat
          <select value={form.recurrence} onChange={(e) => set('recurrence', e.target.value)}>
            <option value="none">Does not repeat</option>
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
          </select>
        </label>
        <label className="form-label">Highlight
          <select value={form.highlight} onChange={(e) => set('highlight', e.target.value)}>
            <option value="none">None</option>
            <option value="birthday">Birthday</option>
            <option value="deadline">Deadline</option>
            <option value="important">Important date</option>
          </select>
        </label>
      </div>

      <div className="form-two">
        <label className="form-label">Link habit <span className="optional">OPTIONAL</span>
          <select value={form.linkedHabitId} onChange={(e) => set('linkedHabitId', e.target.value)}>
            <option value="">None</option>
            {habits.filter((h) => h.active).map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
          </select>
        </label>
        <label className="form-label">Link monthly goal <span className="optional">OPTIONAL</span>
          <select value={form.linkedGoalId} onChange={(e) => set('linkedGoalId', e.target.value)}>
            <option value="">None</option>
            {goals.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}
          </select>
        </label>
      </div>

      <label className="form-label">Notes / description <span className="optional">OPTIONAL</span>
        <textarea rows="2" maxLength={320} value={form.description} onChange={(e) => set('description', e.target.value)} placeholder="Add details, links, or reminders…" />
      </label>

      {error && <div className="sleep-form-error" role="alert">{error}</div>}

      <div className="modal-actions">
        {event && <button type="button" className="button-quiet planner-del-btn" onClick={() => onDelete(event)}><Trash2 size={13} /> Delete</button>}
        <button type="button" className="button-quiet" onClick={onClose}>Cancel</button>
        <button type="submit" className="button-primary">{event ? 'Save changes' : 'Add item'} <Check size={14} /></button>
      </div>
    </form>
  </ModalShell>
}

export default function LifePlannerPage({ planner, onChangePlanner, habits = [], goals = [], toggleHabitOnDate, today, ModalShell, uid }) {
  const safePlanner = planner || defaultPlanner
  const events = safePlanner.events || []
  const todayIso = dateKey(today.getFullYear(), today.getMonth(), today.getDate())

  const [viewMode, setViewMode] = useState('month') // month | week | day
  const [cursorDate, setCursorDate] = useState(() => todayIso)
  const [selectedDate, setSelectedDate] = useState(() => todayIso)
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [searchQuery, setSearchQuery] = useState('')
  const [showDone, setShowDone] = useState(true)
  const [modal, setModal] = useState(null) // { event, date }
  const [notice, setNotice] = useState('')

  const showToast = (msg) => {
    setNotice(msg)
    window.setTimeout(() => setNotice((cur) => cur === msg ? '' : cur), 2800)
  }

  const updateEvents = (updater) => onChangePlanner((cur) => ({ ...(cur || defaultPlanner), events: updater(cur?.events || []) }))

  const saveEvent = (item) => {
    let isEdit = false
    updateEvents((list) => {
      isEdit = list.some((e) => e.id === item.id)
      return isEdit ? list.map((e) => (e.id === item.id ? item : e)) : [item, ...list]
    })
    setModal(null)
    showToast(isEdit ? 'Updated planner item.' : `Added “${item.title}”.`)
  }

  const deleteEvent = (item) => {
    if (!window.confirm(`Delete “${item.title}”?`)) return
    updateEvents((list) => list.filter((e) => e.id !== item.id))
    setModal(null)
    showToast('Item removed from planner.')
  }

  const toggleEventDone = (event, iso) => {
    updateEvents((list) => list.map((e) => {
      if (e.id !== event.id) return e
      if (e.recurrence && e.recurrence !== 'none') {
        const cur = Array.isArray(e.completedDates) ? e.completedDates : []
        const exists = cur.includes(iso)
        return { ...e, completedDates: exists ? cur.filter((d) => d !== iso) : [...cur, iso] }
      }
      return { ...e, completed: !e.completed }
    }))
    if (event.linkedHabitId && !isDoneOnDate(event, iso)) {
      toggleHabitOnDate?.(iso, event.linkedHabitId)
    }
  }

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return events.filter((e) => {
      if (categoryFilter !== 'All' && e.category !== categoryFilter) return false
      if (q && !`${e.title} ${e.description} ${e.category} ${e.kind}`.toLowerCase().includes(q)) return false
      return true
    })
  }, [events, categoryFilter, searchQuery])

  const eventsForDate = (iso) => {
    const list = filteredEvents.filter((e) => occursOnDate(e, iso))
    return sortByTime(showDone ? list : list.filter((e) => !isDoneOnDate(e, iso)))
  }

  const cursorObj = parseIso(cursorDate)
  const shiftCursor = (delta) => {
    const d = new Date(cursorObj)
    if (viewMode === 'month') d.setMonth(d.getMonth() + delta)
    else if (viewMode === 'week') d.setDate(d.getDate() + delta * 7)
    else d.setDate(d.getDate() + delta)
    const nextIso = dateKey(d.getFullYear(), d.getMonth(), d.getDate())
    setCursorDate(nextIso)
    if (viewMode === 'day') setSelectedDate(nextIso)
  }

  // Monthly grid cells (Mon..Sun)
  const monthCells = useMemo(() => {
    const y = cursorObj.getFullYear()
    const m = cursorObj.getMonth()
    const first = new Date(y, m, 1)
    const offset = (first.getDay() + 6) % 7
    const totalDays = new Date(y, m + 1, 0).getDate()
    const cells = []
    for (let i = offset - 1; i >= 0; i -= 1) {
      const dt = new Date(y, m, -i)
      cells.push({ iso: dateKey(dt.getFullYear(), dt.getMonth(), dt.getDate()), day: dt.getDate(), outside: true })
    }
    for (let d = 1; d <= totalDays; d += 1) {
      cells.push({ iso: dateKey(y, m, d), day: d, outside: false })
    }
    while (cells.length % 7 !== 0) {
      const extra = cells.length - offset - totalDays + 1
      const dt = new Date(y, m + 1, extra)
      cells.push({ iso: dateKey(dt.getFullYear(), dt.getMonth(), dt.getDate()), day: dt.getDate(), outside: true })
    }
    return cells
  }, [cursorObj.getFullYear(), cursorObj.getMonth()])

  // Weekly 7 days (Mon..Sun)
  const weekDays = useMemo(() => {
    const dow = (cursorObj.getDay() + 6) % 7
    const mon = new Date(cursorObj.getFullYear(), cursorObj.getMonth(), cursorObj.getDate() - dow)
    return Array.from({ length: 7 }, (_, i) => {
      const dt = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i)
      return { iso: dateKey(dt.getFullYear(), dt.getMonth(), dt.getDate()), label: WEEKDAYS[i], day: dt.getDate(), month: SHORT_MONTHS[dt.getMonth()] }
    })
  }, [cursorDate])

  const todayAgenda = eventsForDate(todayIso)
  const todayDone = todayAgenda.filter((e) => isDoneOnDate(e, todayIso)).length
  const selectedItems = eventsForDate(selectedDate)

  const upcomingItems = useMemo(() => {
    const out = []
    for (let i = 1; i <= 14; i += 1) {
      const dt = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i)
      const iso = dateKey(dt.getFullYear(), dt.getMonth(), dt.getDate())
      filteredEvents.forEach((ev) => {
        if (occursOnDate(ev, iso) && !isDoneOnDate(ev, iso)) out.push({ ev, iso })
      })
    }
    return out.slice(0, 6)
  }, [filteredEvents, today])

  const habitMap = useMemo(() => new Map(habits.map((h) => [h.id, h])), [habits])
  const goalMap = useMemo(() => new Map(goals.map((g) => [g.id, g])), [goals])

  const renderAgendaItem = (ev, iso) => {
    const done = isDoneOnDate(ev, iso)
    const meta = CATEGORY_META[ev.category] || CATEGORY_META.Others
    const hl = HIGHLIGHT_META[ev.highlight]
    const HlIcon = hl?.icon
    const linkedHabit = ev.linkedHabitId ? habitMap.get(ev.linkedHabitId) : null
    const linkedGoal = ev.linkedGoalId ? goalMap.get(ev.linkedGoalId) : null

    return <article key={`${ev.id}-${iso}`} className={`planner-item prio-${ev.priority} ${done ? 'is-done' : ''} ${hl ? hl.cls : ''}`}>
      <button type="button" className={`planner-check ${done ? 'checked' : ''}`} aria-label={done ? `Mark ${ev.title} incomplete` : `Mark ${ev.title} complete`} onClick={() => toggleEventDone(ev, iso)}>
        {done && <Check size={12} />}
      </button>
      <div className="planner-item-body">
        <div className="planner-item-top">
          <b>{ev.title}</b>
          <span className="planner-cat-pill" style={{ '--cat-c': meta.color, '--cat-soft': meta.soft }}>{ev.category}</span>
          {hl && <span className={`planner-hl-badge ${hl.cls}`}><HlIcon size={10} /> {hl.label}</span>}
        </div>
        <div className="planner-item-meta">
          {ev.time && <span><Clock3 size={10} /> {formatTime12h(ev.time)}</span>}
          <span>{KIND_LABELS[ev.kind] || 'Task'}</span>
          {ev.recurrence && ev.recurrence !== 'none' && <span><Repeat size={10} /> {ev.recurrence}</span>}
          {linkedHabit && <span className="planner-link-tag"><Flame size={10} /> {linkedHabit.name}</span>}
          {linkedGoal && <span className="planner-link-tag"><Target size={10} /> {linkedGoal.title}</span>}
        </div>
        {ev.description && <p className="planner-item-desc">{ev.description}</p>}
      </div>
      <div className="habit-actions planner-item-actions">
        <button type="button" aria-label="Edit item" onClick={() => setModal({ event: ev, date: iso })}><Pencil size={13} /></button>
        <button type="button" aria-label="Delete item" onClick={() => deleteEvent(ev)}><Trash2 size={13} /></button>
      </div>
    </article>
  }

  return <div className="planner-page">
    {notice && <div className="sleep-notice planner-notice" role="status"><CheckCircle2 size={14} /><span>{notice}</span></div>}

    {/* Top toolbar */}
    <div className="card planner-toolbar">
      <div className="planner-view-tabs" role="tablist" aria-label="Calendar view">
        {[{ id: 'month', label: 'Monthly' }, { id: 'week', label: 'Weekly' }, { id: 'day', label: 'Daily' }].map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={viewMode === t.id} className={viewMode === t.id ? 'selected' : ''} onClick={() => setViewMode(t.id)}>{t.label}</button>
        ))}
      </div>

      <div className="planner-nav-group">
        <button type="button" className="icon-button" aria-label="Previous period" onClick={() => shiftCursor(-1)}><ChevronLeft size={16} /></button>
        <span className="planner-period-label">
          {viewMode === 'month' && `${MONTHS[cursorObj.getMonth()]} ${cursorObj.getFullYear()}`}
          {viewMode === 'week' && `${weekDays[0].day} ${weekDays[0].month} – ${weekDays[6].day} ${weekDays[6].month}`}
          {viewMode === 'day' && formatReadable(cursorDate)}
        </span>
        <button type="button" className="icon-button" aria-label="Next period" onClick={() => shiftCursor(1)}><ChevronRight size={16} /></button>
        <button type="button" className="button-quiet outlined planner-today-btn" onClick={() => { setCursorDate(todayIso); setSelectedDate(todayIso) }}>Today</button>
      </div>

      <button type="button" className="button-primary" onClick={() => setModal({ date: selectedDate })}><Plus size={15} /> Add item</button>
    </div>

    {/* Search & Category filter strip */}
    <div className="planner-filter-bar">
      <label className="planner-search">
        <Search size={13} />
        <input type="search" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search events, tasks, reminders…" />
      </label>
      <div className="planner-cat-chips" role="tablist" aria-label="Filter by category">
        {['All', ...PLANNER_CATEGORIES].map((cat) => (
          <button key={cat} type="button" className={categoryFilter === cat ? 'selected' : ''} onClick={() => setCategoryFilter(cat)}>
            {cat !== 'All' && <i style={{ background: CATEGORY_META[cat].color }} />}
            {cat}
          </button>
        ))}
      </div>
      <label className="planner-show-done">
        <input type="checkbox" checked={showDone} onChange={(e) => setShowDone(e.target.checked)} />
        <span>Show done</span>
      </label>
    </div>

    {/* Main Layout: Calendar + Dedicated Today Sidebar */}
    <div className="planner-grid">
      <section className="card planner-calendar-card">
        {viewMode === 'month' && <>
          <div className="planner-weekdays">
            {WEEKDAYS.map((w) => <span key={w}>{w}</span>)}
          </div>
          <div className="planner-month-grid">
            {monthCells.map((cell) => {
              const items = eventsForDate(cell.iso)
              const hasBirthday = items.some((e) => e.highlight === 'birthday')
              const hasDeadline = items.some((e) => e.highlight === 'deadline')
              const isToday = cell.iso === todayIso
              const isSelected = cell.iso === selectedDate
              return <button
                key={cell.iso}
                type="button"
                className={`planner-day-cell ${cell.outside ? 'outside' : ''} ${isToday ? 'is-today' : ''} ${isSelected ? 'is-selected' : ''} ${hasBirthday ? 'has-birthday' : ''} ${hasDeadline ? 'has-deadline' : ''}`}
                onClick={() => setSelectedDate(cell.iso)}
              >
                <span className="planner-day-num">{cell.day}</span>
                <div className="planner-day-dots">
                  {items.slice(0, 3).map((ev) => (
                    <span
                      key={ev.id}
                      className={`planner-mini-pill ${isDoneOnDate(ev, cell.iso) ? 'done' : ''}`}
                      style={{ '--cat-c': (CATEGORY_META[ev.category] || CATEGORY_META.Others).color }}
                    >
                      {ev.title}
                    </span>
                  ))}
                  {items.length > 3 && <small>+{items.length - 3} more</small>}
                </div>
              </button>
            })}
          </div>

          <div className="planner-selected-panel">
            <div className="planner-panel-head">
              <div>
                <span className="section-kicker">SELECTED DAY</span>
                <h3>{selectedDate === todayIso ? `Today · ${formatReadable(selectedDate)}` : formatReadable(selectedDate)}</h3>
              </div>
              <button type="button" className="button-quiet outlined" onClick={() => setModal({ date: selectedDate })}><Plus size={13} /> Add here</button>
            </div>
            {!selectedItems.length ? <div className="planner-empty-inline">Nothing scheduled for this day yet.</div> : <div className="planner-items-list">{selectedItems.map((ev) => renderAgendaItem(ev, selectedDate))}</div>}
          </div>
        </>}

        {viewMode === 'week' && <div className="planner-week-grid">
          {weekDays.map((wd) => {
            const items = eventsForDate(wd.iso)
            const isToday = wd.iso === todayIso
            return <div key={wd.iso} className={`planner-week-col ${isToday ? 'is-today' : ''}`}>
              <div className="planner-week-head">
                <button type="button" onClick={() => { setSelectedDate(wd.iso); setCursorDate(wd.iso); setViewMode('day') }}>
                  <small>{wd.label}</small>
                  <b>{wd.day}</b>
                </button>
                <button type="button" className="planner-mini-add" aria-label={`Add item on ${wd.iso}`} onClick={() => setModal({ date: wd.iso })}><Plus size={12} /></button>
              </div>
              <div className="planner-week-items">
                {!items.length ? <span className="planner-week-empty">Free</span> : items.map((ev) => {
                  const done = isDoneOnDate(ev, wd.iso)
                  const meta = CATEGORY_META[ev.category] || CATEGORY_META.Others
                  return <div key={ev.id} className={`planner-week-card ${done ? 'done' : ''}`} style={{ '--cat-c': meta.color, '--cat-soft': meta.soft }}>
                    <button type="button" className="planner-wk-toggle" onClick={() => toggleEventDone(ev, wd.iso)}>{done ? <Check size={10} /> : null}</button>
                    <button type="button" className="planner-wk-text" onClick={() => setModal({ event: ev, date: wd.iso })}>
                      {ev.time && <small>{formatTime12h(ev.time)}</small>}
                      <b>{ev.title}</b>
                    </button>
                  </div>
                })}
              </div>
            </div>
          })}
        </div>}

        {viewMode === 'day' && <div className="planner-day-view">
          <div className="planner-panel-head">
            <div>
              <span className="section-kicker">DAILY SCHEDULE</span>
              <h3>{parseIso(cursorDate).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</h3>
            </div>
            <button type="button" className="button-primary" onClick={() => setModal({ date: cursorDate })}><Plus size={14} /> Add item</button>
          </div>
          {!eventsForDate(cursorDate).length ? (
            <div className="empty-state planner-empty-box">
              <CalendarIcon size={24} />
              <b>Your day is wide open</b>
              <span>Add events, study blocks, appointments, or reminders to plan with calm focus.</span>
            </div>
          ) : (
            <div className="planner-items-list">{eventsForDate(cursorDate).map((ev) => renderAgendaItem(ev, cursorDate))}</div>
          )}
        </div>}
      </section>

      {/* Dedicated Today + Upcoming Side Panel */}
      <aside className="planner-side">
        <section className="card planner-today-card">
          <div className="planner-today-head">
            <div>
              <span className="section-kicker"><Bell size={11} /> TODAY</span>
              <h3>{today.toLocaleDateString('en-IN', { weekday: 'long' })}</h3>
              <p>{today.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
            </div>
            <span className="planner-progress-pill">{todayDone}/{todayAgenda.length}</span>
          </div>
          {todayAgenda.length > 0 && <div className="mini-progress"><i style={{ width: `${Math.round((todayDone / todayAgenda.length) * 100)}%` }} /></div>}
          <div className="planner-today-list">
            {!todayAgenda.length ? (
              <div className="planner-empty-inline">No items scheduled today — enjoy the quiet space or add a task.</div>
            ) : (
              todayAgenda.map((ev) => renderAgendaItem(ev, todayIso))
            )}
          </div>
          <button type="button" className="planner-add-inline" onClick={() => setModal({ date: todayIso })}><Plus size={13} /> Add to today</button>
        </section>

        <section className="card planner-upcoming-card">
          <div className="planner-panel-head compact">
            <div>
              <span className="section-kicker"><Link2 size={11} /> NEXT 14 DAYS</span>
              <h3>Upcoming</h3>
            </div>
          </div>
          {!upcomingItems.length ? (
            <div className="planner-empty-inline">No upcoming events in the next 2 weeks.</div>
          ) : (
            <ul className="planner-upcoming-list">
              {upcomingItems.map(({ ev, iso }) => {
                const meta = CATEGORY_META[ev.category] || CATEGORY_META.Others
                const hl = HIGHLIGHT_META[ev.highlight]
                return <li key={`${ev.id}-${iso}`} onClick={() => { setSelectedDate(iso); setCursorDate(iso) }}>
                  <i style={{ background: meta.color }} />
                  <div>
                    <b>{ev.title}</b>
                    <small>{formatReadable(iso)}{ev.time ? ` · ${formatTime12h(ev.time)}` : ''}</small>
                  </div>
                  {hl && <span className={`planner-hl-badge ${hl.cls}`}>{hl.label}</span>}
                </li>
              })}
            </ul>
          )}
        </section>
      </aside>
    </div>

    {modal && <PlannerEventModal
      initialDate={modal.date || todayIso}
      event={modal.event}
      habits={habits}
      goals={goals}
      onClose={() => setModal(null)}
      onSave={saveEvent}
      onDelete={deleteEvent}
      ModalShell={ModalShell}
      uid={uid}
    />}
  </div>
}
