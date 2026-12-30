import { useEffect, useMemo, useState } from 'react'
import {
  AlarmClock, ArrowRight, BedDouble, Check, CheckCircle2, Cloud, CloudOff, Flame, MoonStar,
  Pencil, Plus, RefreshCw, Sparkles, Star, Sunrise, Target, Trash2, TrendingUp, X,
} from 'lucide-react'
import {
  Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ReferenceLine,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { calcSleepMinutes, dateKey, formatDuration, formatTime12h, percent, SYNC_NOW_EVENT, SYNC_STATUS_EVENT } from './data.js'
import SleepRoom from './SleepRoom.jsx'

const SLEEP_QUALITIES = [
  { id: 'excellent', label: 'Excellent', stars: 4 },
  { id: 'good', label: 'Good', stars: 3 },
  { id: 'average', label: 'Average', stars: 2 },
  { id: 'poor', label: 'Poor', stars: 1 },
]

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function qualityMeta(id) {
  return SLEEP_QUALITIES.find((item) => item.id === id) || SLEEP_QUALITIES[1]
}

function isOvernight(bedtime, wakeTime) {
  if (!bedtime || !wakeTime || !/^\d{2}:\d{2}$/.test(bedtime) || !/^\d{2}:\d{2}$/.test(wakeTime)) return false
  const [bh, bm] = bedtime.split(':').map(Number)
  const [wh, wm] = wakeTime.split(':').map(Number)
  return (wh * 60 + wm) < (bh * 60 + bm)
}

function formatReadableDate(dateStr) {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr || '—'
  const [y, m, d] = dateStr.split('-').map(Number)
  const dt = new Date(y, m - 1, d)
  return dt.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
}

function formatShortDate(dateStr) {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr || ''
  const [y, m, d] = dateStr.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function getDuration(record) {
  const stored = Number(record?.durationMinutes)
  if (Number.isFinite(stored) && stored > 0) return stored
  return calcSleepMinutes(record?.bedtime, record?.wakeTime)
}

function sortNewestFirst(logs) {
  return [...logs].sort((a, b) => {
    const dateCmp = (b.date || '').localeCompare(a.date || '')
    if (dateCmp !== 0) return dateCmp
    return (b.bedtime || '').localeCompare(a.bedtime || '')
  })
}

function SleepChartTooltip({ active, payload, label, goalHours }) {
  if (!active || !payload?.length) return null
  const entry = payload[0].payload
  const mins = Math.round((Number(entry.hours) || 0) * 60)
  return <div className="chart-tooltip sleep-tooltip">
    <span>{entry.fullLabel || label}</span>
    <b>{mins > 0 ? formatDuration(mins) : 'No record'}</b>
    {mins > 0 && <small>{mins >= goalHours * 60 ? 'Goal met' : `${formatDuration(goalHours * 60 - mins)} under goal`}</small>}
  </div>
}

export function SleepModal({ record, today, onClose, onSave, ModalShell, uid }) {
  const defaultDate = dateKey(today.getFullYear(), today.getMonth(), today.getDate())
  const [form, setForm] = useState(() => ({
    date: record?.date || defaultDate,
    bedtime: record?.bedtime || '23:00',
    wakeTime: record?.wakeTime || '07:00',
    quality: record?.quality || 'good',
    notes: record?.notes || '',
  }))
  const [error, setError] = useState('')
  const set = (key, value) => {
    setError('')
    setForm((current) => ({ ...current, [key]: value }))
  }

  const durationMinutes = calcSleepMinutes(form.bedtime, form.wakeTime)
  const overnight = isOvernight(form.bedtime, form.wakeTime)

  function submit(event) {
    event.preventDefault()
    if (!form.date) {
      setError('Please choose the date for this sleep record.')
      return
    }
    if (!form.bedtime || !form.wakeTime) {
      setError('Please enter both your bedtime and wake-up time.')
      return
    }
    if (durationMinutes <= 0) {
      setError('Bedtime and wake-up time cannot be the exact same time.')
      return
    }
    if (durationMinutes > 18 * 60) {
      setError('Sleep duration looks longer than 18 hours — please double-check AM/PM.')
      return
    }
    onSave({
      id: record?.id || uid(),
      date: form.date,
      bedtime: form.bedtime,
      wakeTime: form.wakeTime,
      durationMinutes,
      quality: form.quality || 'good',
      notes: form.notes.trim(),
    })
  }

  return <ModalShell onClose={onClose}>
    <form className="modal-content sleep-modal" onSubmit={submit}>
      <div className="modal-header">
        <div>
          <span className="section-kicker"><MoonStar size={11} /> SLEEP LOG</span>
          <h2>{record ? 'Edit sleep record' : 'Log your sleep'}</h2>
        </div>
        <button type="button" className="modal-close" aria-label="Close modal" onClick={onClose}><X size={17} /></button>
      </div>
      <p className="modal-intro">Record when you went to bed and woke up — overnight duration is calculated automatically.</p>

      <label className="form-label">Date
        <input type="date" value={form.date} onChange={(e) => set('date', e.target.value)} required />
      </label>

      <div className="form-two">
        <label className="form-label">Bedtime
          <input type="time" value={form.bedtime} onChange={(e) => set('bedtime', e.target.value)} required />
        </label>
        <label className="form-label">Wake-up time
          <input type="time" value={form.wakeTime} onChange={(e) => set('wakeTime', e.target.value)} required />
        </label>
      </div>

      <div className={`sleep-duration-preview ${durationMinutes <= 0 ? 'invalid' : ''}`} role="status">
        <span className="sleep-preview-icon"><BedDouble size={16} /></span>
        <div>
          <small>{overnight ? 'Overnight sleep (+1 day)' : 'Total sleep duration'}</small>
          <b>{durationMinutes > 0 ? formatDuration(durationMinutes) : 'Enter different times'}</b>
        </div>
        {durationMinutes > 0 && <span className="sleep-preview-range">{formatTime12h(form.bedtime)} → {formatTime12h(form.wakeTime)}</span>}
      </div>

      <div className="form-color-label sleep-quality-label">Sleep quality</div>
      <div className="sleep-quality-picker" role="radiogroup" aria-label="Sleep quality">
        {SLEEP_QUALITIES.map((item) => <button
          key={item.id}
          type="button"
          role="radio"
          aria-checked={form.quality === item.id}
          className={`sleep-quality-opt quality-${item.id} ${form.quality === item.id ? 'selected' : ''}`}
          onClick={() => set('quality', item.id)}
        >
          <span>{item.label}</span>
        </button>)}
      </div>

      <label className="form-label">Notes <span className="optional">OPTIONAL</span>
        <textarea rows="2" maxLength={400} value={form.notes} onChange={(e) => set('notes', e.target.value)} placeholder="How rested did you feel? Any dreams, caffeine, or screen time notes…" />
      </label>

      {error && <div className="sleep-form-error" role="alert">{error}</div>}

      <div className="modal-actions">
        <button type="button" className="button-quiet" onClick={onClose}>Cancel</button>
        <button type="submit" className="button-primary">{record ? 'Save record' : 'Save sleep'} <ArrowRight size={15} /></button>
      </div>
    </form>
  </ModalShell>
}

function formatSyncClock(iso) {
  if (!iso) return ''
  const dt = new Date(iso)
  if (Number.isNaN(dt.getTime())) return ''
  return dt.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
}

function SleepSyncBar() {
  const [syncStatus, setSyncStatus] = useState(() => (typeof window !== 'undefined' && window.__habit27SyncStatus) || { state: 'local', email: '', lastSyncedAt: null, error: '' })
  useEffect(() => {
    const onStatus = (event) => { if (event.detail) setSyncStatus(event.detail) }
    window.addEventListener(SYNC_STATUS_EVENT, onStatus)
    return () => window.removeEventListener(SYNC_STATUS_EVENT, onStatus)
  }, [])
  const state = syncStatus.state || 'local'
  const isLocal = state === 'local'
  const isOfflineOrErr = state === 'offline' || state === 'error'
  const label = state === 'synced'
    ? `Synced to ${syncStatus.email || 'your email'}${syncStatus.lastSyncedAt ? ` · ${formatSyncClock(syncStatus.lastSyncedAt)}` : ''}`
    : state === 'syncing'
      ? `Syncing sleep logs & room to ${syncStatus.email || 'your email'}…`
      : state === 'offline'
        ? `Offline — saved here, will sync to ${syncStatus.email || 'your email'} when online.`
        : state === 'error'
          ? (syncStatus.error || 'Sync paused — retrying automatically.')
          : 'Local preview — sign in on your live site to sync sleep records & room across phone and laptop.'

  return <div className={`sleep-sync-bar state-${state}`} role="status" aria-live="polite">
    <span className="sleep-sync-icon" aria-hidden="true">
      {isOfflineOrErr ? <CloudOff size={13} /> : <Cloud size={13} />}
    </span>
    <span className="sleep-sync-text">{label}</span>
    {isLocal
      ? <a className="sleep-sync-action" href="/account">Account</a>
      : <button type="button" className="sleep-sync-action" disabled={state === 'syncing'} onClick={() => window.dispatchEvent(new CustomEvent(SYNC_NOW_EVENT))}>
        <RefreshCw size={11} className={state === 'syncing' ? 'spin' : ''} /> Sync now
      </button>}
  </div>
}

export default function SleepTrackerPage({
  logs,
  sleepGoalHours,
  onSaveGoal,
  sleepRoom,
  onSaveSleepRoom,
  onAdd,
  onEdit,
  onDelete,
  notice,
  onDismissNotice,
  Ring,
  today,
  month,
}) {
  const [chartMode, setChartMode] = useState('weekly')
  const [qualityFilter, setQualityFilter] = useState('all')
  const [goalDraft, setGoalDraft] = useState(sleepGoalHours)
  const [goalSavedMsg, setGoalSavedMsg] = useState(false)

  useEffect(() => { setGoalDraft(sleepGoalHours) }, [sleepGoalHours])

  const goalMinutes = Math.round(sleepGoalHours * 60)
  const sortedLogs = useMemo(() => sortNewestFirst(logs), [logs])
  const latest = sortedLogs[0] || null

  const summary = useMemo(() => {
    if (!sortedLogs.length) {
      return { avgMinutes: 0, longestMinutes: 0, longestDate: '', consistency: 0, targetMetCount: 0, streak: 0 }
    }
    const durations = sortedLogs.map(getDuration)
    const totalMins = durations.reduce((sum, m) => sum + m, 0)
    const avgMinutes = Math.round(totalMins / durations.length)
    let longestIdx = 0
    durations.forEach((m, idx) => { if (m > durations[longestIdx]) longestIdx = idx })
    const targetMetCount = durations.filter((m) => m >= goalMinutes).length
    const consistency = percent(targetMetCount, durations.length)

    // Aggregate per date so multiple logs on the same day count toward a daily streak
    const byDate = new Map()
    sortedLogs.forEach((log) => {
      byDate.set(log.date, (byDate.get(log.date) || 0) + getDuration(log))
    })
    const uniqueDates = [...byDate.keys()].sort((a, b) => b.localeCompare(a))
    let streak = 0
    for (const d of uniqueDates) {
      if ((byDate.get(d) || 0) >= goalMinutes) streak += 1
      else break
    }
    return {
      avgMinutes,
      longestMinutes: durations[longestIdx],
      longestDate: sortedLogs[longestIdx].date,
      consistency,
      targetMetCount,
      streak,
    }
  }, [sortedLogs, goalMinutes])

  const latestDuration = latest ? getDuration(latest) : 0
  const latestPct = latest ? Math.min(100, percent(latestDuration, goalMinutes)) : 0
  const latestQuality = latest ? qualityMeta(latest.quality) : null

  const dailyChartData = useMemo(() => {
    const byDate = new Map()
    logs.forEach((log) => {
      byDate.set(log.date, (byDate.get(log.date) || 0) + getDuration(log))
    })
    const entries = [...byDate.entries()].sort((a, b) => a[0].localeCompare(b[0])).slice(-14)
    return entries.map(([d, mins]) => ({
      name: formatShortDate(d),
      fullLabel: formatReadableDate(d),
      hours: Number((mins / 60).toFixed(2)),
    }))
  }, [logs])

  const weeklyChartData = useMemo(() => {
    const anchor = latest?.date && /^\d{4}-\d{2}-\d{2}$/.test(latest.date)
      ? (() => { const [y, m, d] = latest.date.split('-').map(Number); return new Date(y, m - 1, d) })()
      : new Date(today.getFullYear(), today.getMonth(), today.getDate())
    const byDate = new Map()
    logs.forEach((log) => {
      byDate.set(log.date, (byDate.get(log.date) || 0) + getDuration(log))
    })
    const days = []
    for (let i = 6; i >= 0; i -= 1) {
      const dt = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() - i)
      const key = dateKey(dt.getFullYear(), dt.getMonth(), dt.getDate())
      const mins = byDate.get(key) || 0
      days.push({
        name: dt.toLocaleDateString('en-US', { weekday: 'short' }),
        fullLabel: dt.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' }),
        hours: Number((mins / 60).toFixed(2)),
      })
    }
    return days
  }, [logs, latest, today])

  const monthlyChartData = useMemo(() => {
    const latestYear = latest?.date ? Number(latest.date.slice(0, 4)) : 2027
    const buckets = Array.from({ length: 12 }, () => [])
    logs.forEach((log) => {
      if (!log.date?.startsWith(`${latestYear}-`)) return
      const mIdx = Number(log.date.slice(5, 7)) - 1
      if (mIdx >= 0 && mIdx < 12) buckets[mIdx].push(getDuration(log))
    })
    return SHORT_MONTHS.map((label, idx) => {
      const list = buckets[idx]
      const avgMins = list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0
      return {
        name: label,
        fullLabel: `${label} ${latestYear} (${list.length} ${list.length === 1 ? 'night' : 'nights'})`,
        hours: Number((avgMins / 60).toFixed(2)),
      }
    })
  }, [logs, latest])

  const qualityCounts = useMemo(() => {
    const map = { all: sortedLogs.length, excellent: 0, good: 0, average: 0, poor: 0 }
    sortedLogs.forEach((log) => {
      const q = map[log.quality] !== undefined ? log.quality : 'good'
      map[q] += 1
    })
    return map
  }, [sortedLogs])

  const filteredHistory = qualityFilter === 'all'
    ? sortedLogs
    : sortedLogs.filter((log) => log.quality === qualityFilter)

  const activeChartData = chartMode === 'daily' ? dailyChartData : chartMode === 'monthly' ? monthlyChartData : weeklyChartData
  const maxChartHours = Math.max(10, Math.ceil(sleepGoalHours + 2), ...activeChartData.map((d) => Math.ceil(d.hours)))
  const avgDiff = summary.avgMinutes - goalMinutes

  const applyGoal = (nextHours) => {
    const clamped = Math.max(4, Math.min(12, Math.round(nextHours * 2) / 2))
    setGoalDraft(clamped)
    onSaveGoal(clamped)
    setGoalSavedMsg(true)
    window.setTimeout(() => setGoalSavedMsg(false), 2000)
  }

  return <div className="sleep-page">
    <SleepSyncBar />
    {notice && <div className="sleep-notice" role="status">
      <CheckCircle2 size={15} />
      <span>{notice}</span>
      <button type="button" aria-label="Dismiss notification" onClick={onDismissNotice}><X size={13} /></button>
    </div>}

    {/* Interactive Sleep Room & Bedtime Lights */}
    <SleepRoom sleepRoom={sleepRoom} onSaveSleepRoom={onSaveSleepRoom} />

    {/* 1. Sleep Dashboard Highlight + Summary Cards */}
    <section className="sleep-summary-row" aria-label="Sleep summary dashboard">
      <div className="sleep-highlight">
        <div className="highlight-orbit orbit-one" aria-hidden="true" />
        <div className="highlight-orbit orbit-two" aria-hidden="true" />
        <div className="sleep-highlight-main">
          <div className="sleep-highlight-top">
            <span className="section-kicker light-kicker"><MoonStar size={12} /> {latest ? `LATEST NIGHT · ${formatShortDate(latest.date).toUpperCase()}` : 'TONIGHT’S TARGET'}</span>
            {latestQuality && <span className={`sleep-quality-pill quality-${latestQuality.id}`}>
              <Star size={10} fill="currentColor" /> {latestQuality.label}
            </span>}
          </div>
          <div className="sleep-highlight-duration">
            {latest ? formatDuration(latestDuration) : `${sleepGoalHours}h`}
            <small>{latest ? `of ${formatDuration(goalMinutes)} goal` : 'daily sleep goal'}</small>
          </div>
          <div className="sleep-highlight-times">
            <span><MoonStar size={13} /> Bedtime <b>{latest ? formatTime12h(latest.bedtime) : '—'}</b></span>
            <span><AlarmClock size={13} /> Wake-up <b>{latest ? formatTime12h(latest.wakeTime) : '—'}</b></span>
            <span><Target size={13} /> Goal <b>{formatDuration(goalMinutes)}</b></span>
          </div>
        </div>
        <div className="sleep-highlight-ring">
          <Ring value={latestPct} size={96} stroke={7} color="#b9d3a9" track="#ffffff26">
            <span className="light-ring">{latestPct}%</span>
          </Ring>
          <small>goal met</small>
        </div>
      </div>

      <div className="stat-small-card sleep-kpi-card">
        <span className="small-stat-icon sleep-icon-mint"><BedDouble size={17} /></span>
        <span className="small-stat-label">AVERAGE SLEEP</span>
        <b>{sortedLogs.length ? formatDuration(summary.avgMinutes) : '—'}</b>
        <span className="small-stat-note">
          {sortedLogs.length
            ? (avgDiff >= 0 ? `${formatDuration(avgDiff)} above goal` : `${formatDuration(Math.abs(avgDiff))} below goal`)
            : 'Log a night to calculate'}
        </span>
        <div className="mini-progress"><i style={{ width: `${Math.min(100, percent(summary.avgMinutes, goalMinutes))}%` }} /></div>
      </div>

      <div className="stat-small-card sleep-kpi-card">
        <span className="small-stat-icon sleep-icon-amber"><Sunrise size={17} /></span>
        <span className="small-stat-label">LONGEST SLEEP</span>
        <b>{sortedLogs.length ? formatDuration(summary.longestMinutes) : '—'}</b>
        <span className="small-stat-note">{summary.longestDate ? formatShortDate(summary.longestDate) : 'No nights logged yet'}</span>
        <div className="streak-dots">{Array.from({ length: 7 }, (_, i) => <i className={i < Math.min(summary.streak, 7) ? 'lit' : ''} key={i} />)}</div>
      </div>

      <div className="stat-small-card sleep-kpi-card">
        <span className="small-stat-icon sleep-icon-indigo"><Sparkles size={17} /></span>
        <span className="small-stat-label">CONSISTENCY</span>
        <b>{summary.consistency}<small>%</small></b>
        <span className="small-stat-note">{sortedLogs.length ? `${summary.targetMetCount} of ${sortedLogs.length} nights hit goal` : `Target: ${formatDuration(goalMinutes)} nightly`}</span>
        <div className="mini-progress sleep-progress-alt"><i style={{ width: `${summary.consistency}%` }} /></div>
      </div>
    </section>

    {/* 2. Friendly Empty State OR Charts + Goal + History */}
    {!sortedLogs.length ? <section className="sleep-empty">
      <span className="sleep-empty-icon"><MoonStar size={24} /></span>
      <h3>No sleep records yet.</h3>
      <p>Log your first night to track bedtime, wake-up time, sleep quality, and weekly trends toward your {formatDuration(goalMinutes)} goal.</p>
      <button type="button" className="button-primary" onClick={onAdd}><Plus size={15} /> Log your first sleep</button>
    </section> : <>
      <div className="sleep-analytics-grid">
        {/* Sleep Statistics Chart Card */}
        <section className="card sleep-chart-card">
          <div className="card-heading compact-heading sleep-chart-head">
            <div>
              <div className="section-kicker"><TrendingUp size={11} /> SLEEP STATISTICS</div>
              <h2>{chartMode === 'daily' ? 'Daily sleep duration' : chartMode === 'weekly' ? 'Weekly sleep overview' : 'Monthly sleep overview'}</h2>
            </div>
            <div className="filter-tabs sleep-chart-tabs" role="tablist" aria-label="Sleep chart timeframe">
              {[{ id: 'daily', label: 'Daily' }, { id: 'weekly', label: 'Weekly' }, { id: 'monthly', label: 'Monthly' }].map((tab) => (
                <button key={tab.id} type="button" role="tab" aria-selected={chartMode === tab.id} className={chartMode === tab.id ? 'selected' : ''} onClick={() => setChartMode(tab.id)}>
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="chart-area sleep-chart-area">
            <ResponsiveContainer width="100%" height="100%">
              {chartMode === 'daily' ? (
                <LineChart data={activeChartData} margin={{ top: 14, right: 12, left: -22, bottom: 2 }}>
                  <CartesianGrid vertical={false} stroke="#edf0eb" strokeDasharray="3 5" />
                  <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill: '#99a097', fontSize: 9 }} dy={6} />
                  <YAxis domain={[0, maxChartHours]} tickLine={false} axisLine={false} tick={{ fill: '#a5aaa2', fontSize: 9 }} tickFormatter={(v) => `${v}h`} />
                  <ReferenceLine y={sleepGoalHours} stroke="#8aa87e" strokeDasharray="4 4" />
                  <Tooltip content={<SleepChartTooltip goalHours={sleepGoalHours} />} />
                  <Line type="monotone" dataKey="hours" stroke="#347858" strokeWidth={2.5} dot={{ r: 3.5, fill: '#347858', strokeWidth: 0 }} activeDot={{ r: 5, fill: '#347858', stroke: '#fff', strokeWidth: 2 }} />
                </LineChart>
              ) : (
                <BarChart data={activeChartData} margin={{ top: 14, right: 10, left: -22, bottom: 2 }} barSize={chartMode === 'weekly' ? 28 : 16}>
                  <CartesianGrid vertical={false} stroke="#edf0eb" strokeDasharray="3 5" />
                  <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill: '#99a097', fontSize: 9 }} dy={6} />
                  <YAxis domain={[0, maxChartHours]} tickLine={false} axisLine={false} tick={{ fill: '#a5aaa2', fontSize: 9 }} tickFormatter={(v) => `${v}h`} />
                  <ReferenceLine y={sleepGoalHours} stroke="#8aa87e" strokeDasharray="4 4" />
                  <Tooltip cursor={{ fill: 'rgba(116, 150, 120, 0.12)' }} content={<SleepChartTooltip goalHours={sleepGoalHours} />} />
                  <Bar dataKey="hours" radius={[6, 6, 2, 2]}>
                    {activeChartData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.hours === 0 ? '#e7ebe3' : entry.hours >= sleepGoalHours ? '#347858' : '#b5c9ae'} />
                    ))}
                  </Bar>
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>

          <div className="chart-caption sleep-chart-caption">
            <span className="caption-dot" />
            <span>Target line: {formatDuration(goalMinutes)}</span>
            <b>{chartMode === 'monthly' ? `${latest?.date ? latest.date.slice(0, 4) : today.getFullYear()} monthly avg` : `Avg ${formatDuration(summary.avgMinutes)}`}</b>
          </div>
        </section>

        {/* Sleep Goal & Quality Breakdown Side Card */}
        <aside className="card sleep-goal-card">
          <div className="card-heading compact-heading">
            <div>
              <div className="section-kicker"><Target size={11} /> DAILY TARGET</div>
              <h2>Sleep goal</h2>
            </div>
            {goalSavedMsg && <span className="profile-saved"><Check size={11} /> Saved</span>}
          </div>

          <div className="sleep-goal-display">
            <div className="sleep-goal-stepper">
              <button type="button" className="round-add" aria-label="Decrease sleep goal by 30 minutes" onClick={() => applyGoal(goalDraft - 0.5)}>−</button>
              <div className="sleep-goal-value">
                <b>{formatDuration(goalDraft * 60)}</b>
                <small>per night</small>
              </div>
              <button type="button" className="round-add" aria-label="Increase sleep goal by 30 minutes" onClick={() => applyGoal(goalDraft + 0.5)}>+</button>
            </div>
            <input
              className="sleep-goal-slider"
              type="range"
              min="4"
              max="12"
              step="0.5"
              aria-label="Daily sleep goal in hours"
              value={goalDraft}
              onChange={(e) => setGoalDraft(Number(e.target.value))}
              onMouseUp={(e) => applyGoal(Number(e.currentTarget.value))}
              onTouchEnd={(e) => applyGoal(Number(e.currentTarget.value))}
              onKeyUp={(e) => applyGoal(Number(e.currentTarget.value))}
            />
            <div className="sleep-goal-bounds"><span>4h</span><span>8h ideal</span><span>12h</span></div>
          </div>

          <div className="sleep-goal-stats">
            <div><Flame size={13} /> <span>Goal streak</span><b>{summary.streak} {summary.streak === 1 ? 'night' : 'nights'}</b></div>
            <div><CheckCircle2 size={13} /> <span>Target hit</span><b>{summary.targetMetCount} / {sortedLogs.length}</b></div>
          </div>

          <div className="sleep-quality-breakdown">
            <span className="section-kicker">QUALITY BREAKDOWN</span>
            {SLEEP_QUALITIES.map((item) => {
              const count = qualityCounts[item.id] || 0
              const pct = percent(count, sortedLogs.length)
              return <div className="sleep-q-row" key={item.id}>
                <span className={`sleep-q-dot quality-${item.id}`} />
                <span className="sleep-q-name">{item.label}</span>
                <div className="sleep-q-track"><i className={`quality-${item.id}`} style={{ width: `${pct}%` }} /></div>
                <b>{count}</b>
              </div>
            })}
          </div>
        </aside>
      </div>

      {/* 3. Sleep History */}
      <section className="card sleep-history-card" aria-label="Sleep history">
        <div className="habit-controls sleep-history-controls">
          <div className="sleep-history-title">
            <div className="section-kicker"><AlarmClock size={11} /> PAST NIGHTS</div>
            <h2>Sleep history</h2>
          </div>
          <div className="filter-tabs sleep-quality-filters" role="tablist" aria-label="Filter sleep history by quality">
            {[{ id: 'all', label: 'All' }, ...SLEEP_QUALITIES].map((tab) => (
              <button key={tab.id} type="button" role="tab" aria-selected={qualityFilter === tab.id} className={qualityFilter === tab.id ? 'selected' : ''} onClick={() => setQualityFilter(tab.id)}>
                {tab.label}<span>{qualityCounts[tab.id]}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="sleep-history-list">
          {filteredHistory.map((log, index) => {
            const mins = getDuration(log)
            const diff = mins - goalMinutes
            const q = qualityMeta(log.quality)
            return <article key={log.id} className="sleep-history-row" style={{ '--i': index }}>
              <div className={`sleep-row-mark quality-${q.id}`} aria-hidden="true"><MoonStar size={16} /></div>
              <div className="sleep-row-main">
                <div className="sleep-row-top">
                  <h3>{formatReadableDate(log.date)}</h3>
                  <span className={`sleep-quality-pill quality-${q.id}`}>{q.label}</span>
                </div>
                <div className="sleep-row-times">
                  <span><MoonStar size={12} /> {formatTime12h(log.bedtime)}</span>
                  <span className="sleep-arrow">→</span>
                  <span><AlarmClock size={12} /> {formatTime12h(log.wakeTime)}</span>
                  {isOvernight(log.bedtime, log.wakeTime) && <small className="sleep-overnight-tag">overnight</small>}
                </div>
                {log.notes && <p className="sleep-row-notes">{log.notes}</p>}
              </div>
              <div className="sleep-row-duration">
                <b>{formatDuration(mins)}</b>
                <span className={diff >= 0 ? 'met' : 'under'}>{diff >= 0 ? (diff === 0 ? 'Goal met' : `+${formatDuration(diff)}`) : `−${formatDuration(Math.abs(diff))}`}</span>
              </div>
              <div className="habit-actions sleep-row-actions">
                <button type="button" aria-label={`Edit sleep record for ${log.date}`} title="Edit record" onClick={() => onEdit(log)}><Pencil size={14} /></button>
                <button type="button" aria-label={`Delete sleep record for ${log.date}`} title="Delete record" onClick={() => onDelete(log)}><Trash2 size={14} /></button>
              </div>
            </article>
          })}
          {!filteredHistory.length && <div className="empty-state">
            <MoonStar size={22} />
            <b>No “{qualityMeta(qualityFilter).label}” nights logged yet</b>
            <span>Choose another filter or log a new sleep record.</span>
          </div>}
        </div>
      </section>
    </>}
  </div>
}
