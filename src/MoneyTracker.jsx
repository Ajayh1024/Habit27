import { useEffect, useId, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle, ArrowDownRight, ArrowRight, ArrowUpDown, ArrowUpRight,
  Banknote, Calendar, Check, CheckCircle2, Cloud, CloudOff, CreditCard,
  IndianRupee, Pencil, PiggyBank, Plus, RefreshCw, Search, ShieldAlert,
  Smartphone, Sparkles, Target, Trash2, TrendingUp, Wallet, X,
} from 'lucide-react'
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import {
  dateKey, defaultMoney, formatINR, MONEY_EXPENSE_CATEGORIES,
  MONEY_INCOME_SOURCES, MONEY_PAYMENT_METHODS, percent,
  SYNC_NOW_EVENT, SYNC_STATUS_EVENT,
} from './data.js'

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const CATEGORY_COLORS = [
  '#347858', '#d89c6a', '#7488b7', '#b3829b', '#7e9fa0', '#d6b75e',
  '#d17d6b', '#8eaa72', '#647aa3', '#9d82a6', '#8b9d88',
]
const PAYMENT_META = {
  UPI: { label: 'UPI', icon: Smartphone, color: '#347858' },
  Cash: { label: 'Cash', icon: Banknote, color: '#d89c6a' },
  'Debit Card': { label: 'Debit Card', icon: CreditCard, color: '#7488b7' },
  'Credit Card': { label: 'Credit Card', icon: CreditCard, color: '#b3829b' },
}
const GOAL_PRESETS = [
  { name: 'New Phone', target: 20000 },
  { name: 'Laptop', target: 55000 },
  { name: 'Trip', target: 10000 },
  { name: 'Emergency Savings', target: 5000 },
  { name: 'Shopping', target: 3000 },
  { name: 'Personal Goal', target: 4000 },
]
const QUICK_SAVE_CHIPS = [100, 200, 500, 1000]

function useAnimatedNumber(target, duration = 560) {
  const [display, setDisplay] = useState(() => Number(target) || 0)
  const prevRef = useRef(Number(target) || 0)

  useEffect(() => {
    const end = Number(target) || 0
    const start = prevRef.current
    if (start === end) return undefined
    const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduced) {
      prevRef.current = end
      setDisplay(end)
      return undefined
    }
    let rafId = 0
    const startedAt = performance.now()
    const tick = (now) => {
      const progress = Math.min(1, (now - startedAt) / duration)
      const eased = 1 - Math.pow(1 - progress, 3)
      const value = start + (end - start) * eased
      setDisplay(value)
      if (progress < 1) rafId = window.requestAnimationFrame(tick)
      else prevRef.current = end
    }
    rafId = window.requestAnimationFrame(tick)
    return () => {
      window.cancelAnimationFrame(rafId)
      prevRef.current = end
    }
  }, [target, duration])

  return Math.round(display)
}

function AnimatedINR({ value }) {
  const animated = useAnimatedNumber(value)
  return <>{formatINR(animated)}</>
}

function LuxuryWalletArt() {
  return <div className="money-wallet-art" aria-hidden="true">
    <span className="money-wallet-glow" />
    <svg viewBox="0 0 132 108" fill="none" className="money-wallet-svg">
      <defs>
        <linearGradient id="mwCard" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f5dfa6" />
          <stop offset="55%" stopColor="#d4ae60" />
          <stop offset="100%" stopColor="#9f7b32" />
        </linearGradient>
        <linearGradient id="mwBody" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--mw-body-a)" />
          <stop offset="100%" stopColor="var(--mw-body-b)" />
        </linearGradient>
        <linearGradient id="mwFlap" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--mw-flap-a)" />
          <stop offset="100%" stopColor="var(--mw-flap-b)" />
        </linearGradient>
        <linearGradient id="mwCoin" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fff0bd" />
          <stop offset="48%" stopColor="#e2be6c" />
          <stop offset="100%" stopColor="#a9802c" />
        </linearGradient>
      </defs>
      {/* Back gold card peeking out */}
      <rect x="26" y="16" width="66" height="40" rx="7" transform="rotate(-9 26 16)" fill="url(#mwCard)" opacity="0.96" />
      <rect x="34" y="25" width="16" height="10" rx="2" transform="rotate(-9 34 25)" fill="#fff8df" opacity="0.6" />
      {/* 3D Wallet body */}
      <rect x="14" y="34" width="90" height="58" rx="13" fill="url(#mwBody)" stroke="rgba(232,202,130,0.45)" strokeWidth="1.2" />
      {/* Stitched leather edge */}
      <rect x="20" y="40" width="78" height="46" rx="9" fill="none" stroke="rgba(244,219,158,0.28)" strokeWidth="1" strokeDasharray="3 3" />
      {/* Wallet flap */}
      <path d="M16 48C16 40 22 34 30 34H88C96 34 102 40 102 48V56H16V48Z" fill="url(#mwFlap)" opacity="0.72" />
      {/* Champagne gold clasp */}
      <rect x="76" y="53" width="32" height="20" rx="8" fill="url(#mwFlap)" stroke="rgba(244,219,158,0.65)" strokeWidth="1.2" />
      <circle cx="87" cy="63" r="5" fill="url(#mwCoin)" />
      {/* Hovering embossed rupee coin */}
      <g className="mw-hover-coin">
        <circle cx="106" cy="26" r="15" fill="url(#mwCoin)" stroke="#fff3cd" strokeWidth="1.4" />
        <circle cx="106" cy="26" r="11.5" fill="none" stroke="rgba(128,92,20,0.42)" strokeWidth="1" />
        <text x="106" y="31.5" textAnchor="middle" fill="#6b4b12" fontSize="14" fontWeight="700" fontFamily="DM Sans, sans-serif">₹</text>
      </g>
    </svg>
  </div>
}

function SavingsJarArt({ percent: fillPct = 0 }) {
  const uidPrefix = useId()
  const goldId = `${uidPrefix}-jarGold`
  const liquidId = `${uidPrefix}-jarLiquid`
  const clipId = `${uidPrefix}-jarClip`
  const clamped = Math.max(0, Math.min(100, fillPct))
  const fillHeight = Math.round((clamped / 100) * 52)
  const fillY = 74 - fillHeight
  return <div className="money-jar-art" aria-hidden="true">
    <span className="money-jar-glow" />
    <svg viewBox="0 0 72 86" fill="none" className="money-jar-svg">
      <defs>
        <linearGradient id={goldId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f8e5b2" />
          <stop offset="55%" stopColor="#d9b25d" />
          <stop offset="100%" stopColor="#9f782b" />
        </linearGradient>
        <linearGradient id={liquidId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f3d88c" stopOpacity="0.88" />
          <stop offset="100%" stopColor="#c79535" stopOpacity="0.95" />
        </linearGradient>
        <clipPath id={clipId}>
          <rect x="13" y="21" width="46" height="55" rx="13" />
        </clipPath>
      </defs>
      {/* Lid */}
      <rect x="20" y="6" width="32" height="9" rx="3.5" fill={`url(#${goldId})`} />
      <rect x="16" y="13" width="40" height="6" rx="2.5" fill={`url(#${goldId})`} opacity="0.92" />
      {/* Jar glass body */}
      <rect x="12" y="20" width="48" height="57" rx="14" fill="rgba(255,255,255,0.12)" stroke="rgba(225,192,118,0.68)" strokeWidth="1.5" />
      {/* Animated golden fill */}
      <g clipPath={`url(#${clipId})`}>
        <rect x="12" y={fillY} width="48" height={fillHeight + 6} fill={`url(#${liquidId})`} style={{ transition: 'y .7s cubic-bezier(.22,1,.36,1), height .7s cubic-bezier(.22,1,.36,1)' }} />
        <ellipse cx="36" cy={fillY} rx="24" ry="3.5" fill="#fff0c2" opacity={clamped > 2 ? 0.65 : 0} />
        <circle cx="28" cy="64" r="5" fill="#fff0bf" opacity={clamped >= 10 ? 0.65 : 0.15} />
        <circle cx="42" cy="67" r="4.5" fill="#f3d27d" opacity={clamped >= 25 ? 0.65 : 0.15} />
        <circle cx="35" cy="56" r="4" fill="#fff0bf" opacity={clamped >= 45 ? 0.6 : 0.1} />
      </g>
      {/* Glass sheen highlight */}
      <path d="M20 28V62" stroke="rgba(255,255,255,0.52)" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="56" cy="14" r="2.2" fill="#f6dfa0" className="jar-sparkle" />
    </svg>
  </div>
}

function TiltCard({ className = '', children, ...props }) {
  const ref = useRef(null)
  const onMove = (e) => {
    const el = ref.current
    if (!el || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) return
    const rect = el.getBoundingClientRect()
    const px = (e.clientX - rect.left) / rect.width
    const py = (e.clientY - rect.top) / rect.height
    el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`)
    el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`)
    el.style.setProperty('--rx', `${((0.5 - py) * 4).toFixed(2)}deg`)
    el.style.setProperty('--ry', `${((px - 0.5) * 4.5).toFixed(2)}deg`)
  }
  const onLeave = () => {
    const el = ref.current
    if (!el) return
    el.style.setProperty('--rx', '0deg')
    el.style.setProperty('--ry', '0deg')
  }
  return <div ref={ref} className={`money-tilt-card ${className}`.trim()} onMouseMove={onMove} onMouseLeave={onLeave} {...props}>{children}</div>
}

function formatReadableDate(dateStr) {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr || '—'
  const [y, m, d] = dateStr.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

function formatShortMonthLabel(yearMonth) {
  if (!yearMonth || !/^\d{4}-\d{2}$/.test(yearMonth)) return ''
  const [y, m] = yearMonth.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })
}

function daysUntil(dateStr, today) {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null
  const [y, m, d] = dateStr.split('-').map(Number)
  const target = new Date(y, m - 1, d)
  const base = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  return Math.round((target - base) / 86_400_000)
}

function monthStartEndKeys(today) {
  const y = today.getFullYear()
  const m = today.getMonth()
  const prefix = `${y}-${String(m + 1).padStart(2, '0')}`
  const daysInMonth = new Date(y, m + 1, 0).getDate()
  return { prefix, y, m, daysInMonth }
}

function weekRangeKeys(today) {
  const base = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  const dayOfWeek = (base.getDay() + 6) % 7 // Monday = 0
  const start = new Date(base)
  start.setDate(base.getDate() - dayOfWeek)
  const end = new Date(start)
  end.setDate(start.getDate() + 6)
  const startKey = dateKey(start.getFullYear(), start.getMonth(), start.getDate())
  const endKey = dateKey(end.getFullYear(), end.getMonth(), end.getDate())
  return { start, end, startKey, endKey }
}

function categoryColor(name) {
  const idx = MONEY_EXPENSE_CATEGORIES.indexOf(name)
  return CATEGORY_COLORS[idx >= 0 ? idx % CATEGORY_COLORS.length : 0]
}

function formatSyncClock(iso) {
  if (!iso) return ''
  const dt = new Date(iso)
  if (Number.isNaN(dt.getTime())) return ''
  return dt.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
}

function MoneySyncBar() {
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
    ? `Private & synced to ${syncStatus.email || 'your email'}${syncStatus.lastSyncedAt ? ` · ${formatSyncClock(syncStatus.lastSyncedAt)}` : ''}`
    : state === 'syncing'
      ? `Syncing your money records to ${syncStatus.email || 'your email'}…`
      : state === 'offline'
        ? `Offline — saved here, will sync to ${syncStatus.email || 'your email'} when online.`
        : state === 'error'
          ? (syncStatus.error || 'Sync paused — retrying automatically.')
          : 'Local preview — sign in on your live site to keep your money data private & synced across devices.'

  return <div className={`sleep-sync-bar money-sync-bar state-${state}`} role="status" aria-live="polite">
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

function MoneyChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return <div className="chart-tooltip money-tooltip">
    <span>{payload[0]?.payload?.fullLabel || label}</span>
    {payload.map((entry, idx) => (
      <div className="money-tip-row" key={idx}>
        <i style={{ background: entry.color || entry.payload?.fill || '#347858' }} />
        <small>{entry.name}:</small>
        <b>{formatINR(entry.value, { showDecimals: true })}</b>
      </div>
    ))}
  </div>
}

function TransactionModal({ initialType = 'expense', transaction, today, onClose, onSave, ModalShell, uid }) {
  const defaultDate = dateKey(today.getFullYear(), today.getMonth(), today.getDate())
  const [type, setType] = useState(transaction?.type || initialType)
  const [amount, setAmount] = useState(transaction?.amount ? String(transaction.amount) : '')
  const [category, setCategory] = useState(() => {
    if (transaction?.category) return transaction.category
    return (transaction?.type || initialType) === 'income' ? MONEY_INCOME_SOURCES[0] : MONEY_EXPENSE_CATEGORIES[0]
  })
  const [date, setDate] = useState(transaction?.date || defaultDate)
  const [paymentMethod, setPaymentMethod] = useState(transaction?.paymentMethod || 'UPI')
  const [description, setDescription] = useState(transaction?.description || '')
  const [error, setError] = useState('')

  const options = type === 'income' ? MONEY_INCOME_SOURCES : MONEY_EXPENSE_CATEGORIES

  const switchType = (nextType) => {
    setType(nextType)
    setError('')
    const nextList = nextType === 'income' ? MONEY_INCOME_SOURCES : MONEY_EXPENSE_CATEGORIES
    if (!nextList.includes(category)) setCategory(nextList[0])
  }

  const submit = (event) => {
    event.preventDefault()
    const num = Math.round(Number(amount) * 100) / 100
    if (!Number.isFinite(num) || num <= 0) {
      setError('Please enter an amount greater than ₹0.')
      return
    }
    if (!date) {
      setError('Please choose a date.')
      return
    }
    onSave({
      id: transaction?.id || uid(),
      type,
      amount: num,
      category: options.includes(category) ? category : 'Other',
      date,
      paymentMethod,
      description: description.trim(),
    })
  }

  return <ModalShell onClose={onClose}>
    <form className="modal-content money-modal" onSubmit={submit}>
      <div className="modal-header">
        <div>
          <span className="section-kicker"><IndianRupee size={11} /> {type === 'income' ? 'MONEY RECEIVED' : 'DAILY EXPENSE'}</span>
          <h2>{transaction ? 'Edit transaction' : type === 'income' ? 'Record money received' : 'Record an expense'}</h2>
        </div>
        <button type="button" className="modal-close" aria-label="Close modal" onClick={onClose}><X size={17} /></button>
      </div>

      <div className="money-type-toggle" role="tablist" aria-label="Transaction type">
        <button type="button" role="tab" aria-selected={type === 'income'} className={type === 'income' ? 'selected income' : ''} onClick={() => switchType('income')}>
          <ArrowDownRight size={14} /> Money Received
        </button>
        <button type="button" role="tab" aria-selected={type === 'expense'} className={type === 'expense' ? 'selected expense' : ''} onClick={() => switchType('expense')}>
          <ArrowUpRight size={14} /> Expense
        </button>
      </div>

      <div className="form-two">
        <label className="form-label">Amount (₹)
          <input type="number" inputMode="decimal" min="0.01" step="0.01" value={amount} onChange={(e) => { setAmount(e.target.value); setError('') }} placeholder="e.g. 500" required autoFocus />
        </label>
        <label className="form-label">Date
          <input type="date" value={date} onChange={(e) => { setDate(e.target.value); setError('') }} required />
        </label>
      </div>

      <div className="form-two">
        <label className="form-label">{type === 'income' ? 'Source' : 'Category'}
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            {options.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label className="form-label">Payment method
          <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
            {MONEY_PAYMENT_METHODS.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
      </div>

      <label className="form-label">Description <span className="optional">OPTIONAL</span>
        <input type="text" maxLength={120} value={description} onChange={(e) => setDescription(e.target.value)} placeholder={type === 'income' ? 'e.g. Monthly pocket money from dad' : 'e.g. Canteen lunch with friends'} />
      </label>

      {error && <div className="sleep-form-error" role="alert">{error}</div>}

      <div className="modal-actions">
        <button type="button" className="button-quiet" onClick={onClose}>Cancel</button>
        <button type="submit" className="button-primary">{transaction ? 'Save changes' : type === 'income' ? 'Add money' : 'Save expense'} <ArrowRight size={14} /></button>
      </div>
    </form>
  </ModalShell>
}

function SavingsGoalModal({ goal, onClose, onSave, ModalShell, uid }) {
  const [name, setName] = useState(goal?.name || '')
  const [targetAmount, setTargetAmount] = useState(goal?.targetAmount ? String(goal.targetAmount) : '')
  const [savedAmount, setSavedAmount] = useState(goal ? String(goal.savedAmount || 0) : '0')
  const [targetDate, setTargetDate] = useState(goal?.targetDate || '')
  const [error, setError] = useState('')

  const submit = (event) => {
    event.preventDefault()
    const cleanName = name.trim()
    const target = Math.round(Number(targetAmount) * 100) / 100
    const saved = Math.round((Number(savedAmount) || 0) * 100) / 100
    if (!cleanName) {
      setError('Please enter a name for your savings goal.')
      return
    }
    if (!Number.isFinite(target) || target <= 0) {
      setError('Target amount must be greater than ₹0.')
      return
    }
    if (!Number.isFinite(saved) || saved < 0) {
      setError('Saved amount cannot be negative.')
      return
    }
    onSave({
      id: goal?.id || uid(),
      name: cleanName.slice(0, 60),
      targetAmount: target,
      savedAmount: saved,
      targetDate,
      contributions: goal?.contributions || [],
    })
  }

  return <ModalShell onClose={onClose}>
    <form className="modal-content money-modal" onSubmit={submit}>
      <div className="modal-header">
        <div>
          <span className="section-kicker"><PiggyBank size={11} /> SAVINGS GOAL</span>
          <h2>{goal ? 'Edit savings goal' : 'Create a savings goal'}</h2>
        </div>
        <button type="button" className="modal-close" aria-label="Close modal" onClick={onClose}><X size={17} /></button>
      </div>

      {!goal && <div className="money-preset-row">
        {GOAL_PRESETS.map((preset) => (
          <button key={preset.name} type="button" className={`money-preset-chip ${name === preset.name ? 'selected' : ''}`} onClick={() => { setName(preset.name); if (!targetAmount) setTargetAmount(String(preset.target)) }}>
            {preset.name}
          </button>
        ))}
      </div>}

      <label className="form-label">Goal name
        <input type="text" maxLength={60} value={name} onChange={(e) => { setName(e.target.value); setError('') }} placeholder="e.g. New Phone, Trip, Laptop" required />
      </label>

      <div className="form-two">
        <label className="form-label">Target amount (₹)
          <input type="number" inputMode="decimal" min="1" step="0.01" value={targetAmount} onChange={(e) => { setTargetAmount(e.target.value); setError('') }} placeholder="e.g. 20000" required />
        </label>
        <label className="form-label">Already saved (₹)
          <input type="number" inputMode="decimal" min="0" step="0.01" value={savedAmount} onChange={(e) => { setSavedAmount(e.target.value); setError('') }} placeholder="0" />
        </label>
      </div>

      <label className="form-label">Target date <span className="optional">OPTIONAL</span>
        <input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
      </label>

      {error && <div className="sleep-form-error" role="alert">{error}</div>}

      <div className="modal-actions">
        <button type="button" className="button-quiet" onClick={onClose}>Cancel</button>
        <button type="submit" className="button-primary">{goal ? 'Save goal' : 'Create goal'} <Check size={14} /></button>
      </div>
    </form>
  </ModalShell>
}

function AddSavingsModal({ goal, today, onClose, onAddAmount, ModalShell, uid }) {
  const defaultDate = dateKey(today.getFullYear(), today.getMonth(), today.getDate())
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(defaultDate)
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const remaining = Math.max(0, goal.targetAmount - goal.savedAmount)

  const submit = (event) => {
    event.preventDefault()
    const num = Math.round(Number(amount) * 100) / 100
    if (!Number.isFinite(num) || num <= 0) {
      setError('Enter an amount greater than ₹0.')
      return
    }
    onAddAmount(goal.id, { id: uid(), amount: num, date: date || defaultDate, note: note.trim() })
  }

  return <ModalShell onClose={onClose}>
    <form className="modal-content money-modal" onSubmit={submit}>
      <div className="modal-header">
        <div>
          <span className="section-kicker"><PiggyBank size={11} /> ADD TO SAVINGS</span>
          <h2>{goal.name}</h2>
        </div>
        <button type="button" className="modal-close" aria-label="Close modal" onClick={onClose}><X size={17} /></button>
      </div>
      <p className="modal-intro">Saved {formatINR(goal.savedAmount)} of {formatINR(goal.targetAmount)} {remaining > 0 ? `· ${formatINR(remaining)} left to reach your target.` : '· Goal reached!'}</p>

      <div className="money-preset-row">
        {QUICK_SAVE_CHIPS.map((val) => (
          <button key={val} type="button" className={`money-preset-chip ${Number(amount) === val ? 'selected' : ''}`} onClick={() => { setAmount(String(val)); setError('') }}>
            +{formatINR(val)}
          </button>
        ))}
      </div>

      <div className="form-two">
        <label className="form-label">Amount (₹)
          <input type="number" inputMode="decimal" min="1" step="0.01" value={amount} onChange={(e) => { setAmount(e.target.value); setError('') }} placeholder="e.g. 500" required autoFocus />
        </label>
        <label className="form-label">Date
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
        </label>
      </div>

      <label className="form-label">Note <span className="optional">OPTIONAL</span>
        <input type="text" maxLength={80} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Saved from pocket money" />
      </label>

      {error && <div className="sleep-form-error" role="alert">{error}</div>}

      <div className="modal-actions">
        <button type="button" className="button-quiet" onClick={onClose}>Cancel</button>
        <button type="submit" className="button-primary">Add to goal <Check size={14} /></button>
      </div>
    </form>
  </ModalShell>
}

export default function MoneyTrackerPage({ money, onChangeMoney, Ring, ModalShell, uid, today, theme }) {
  const safeMoney = money || defaultMoney
  const transactions = safeMoney.transactions || []
  const savingsGoals = safeMoney.savingsGoals || []
  const budgets = safeMoney.budgets || { monthlyLimit: 0, weeklyLimit: 0, categories: {} }

  const [activeTab, setActiveTab] = useState('overview')
  const [analyticsRange, setAnalyticsRange] = useState('monthly')
  const [notice, setNotice] = useState('')
  const noticeTimerRef = useRef(null)

  const [txModal, setTxModal] = useState(null) // { mode: 'add'|'edit', type, transaction }
  const [goalModal, setGoalModal] = useState(null) // { goal }
  const [depositGoal, setDepositGoal] = useState(null)

  // Transaction history filters
  const [searchQuery, setSearchQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [dateFilter, setDateFilter] = useState('')
  const [sortBy, setSortBy] = useState('date-desc')

  // Budget drafts
  const [monthlyDraft, setMonthlyDraft] = useState(String(budgets.monthlyLimit || ''))
  const [weeklyDraft, setWeeklyDraft] = useState(String(budgets.weeklyLimit || ''))
  const [catBudgetDrafts, setCatBudgetDrafts] = useState(() => ({ ...(budgets.categories || {}) }))

  useEffect(() => {
    setMonthlyDraft(budgets.monthlyLimit ? String(budgets.monthlyLimit) : '')
    setWeeklyDraft(budgets.weeklyLimit ? String(budgets.weeklyLimit) : '')
    setCatBudgetDrafts({ ...(budgets.categories || {}) })
  }, [budgets.monthlyLimit, budgets.weeklyLimit, budgets.categories])

  useEffect(() => () => window.clearTimeout(noticeTimerRef.current), [])

  const showNotice = (msg) => {
    setNotice(msg)
    window.clearTimeout(noticeTimerRef.current)
    noticeTimerRef.current = window.setTimeout(() => setNotice(''), 3200)
  }

  const updateMoney = (updater) => {
    onChangeMoney((current) => updater(current || defaultMoney))
  }

  // Core calculations
  const monthInfo = useMemo(() => monthStartEndKeys(today), [today])
  const weekInfo = useMemo(() => weekRangeKeys(today), [today])
  const todayKey = dateKey(today.getFullYear(), today.getMonth(), today.getDate())

  const stats = useMemo(() => {
    let totalReceived = 0
    let totalSpent = 0
    let monthSpent = 0
    let monthReceived = 0
    let weekSpent = 0
    let todaySpent = 0
    let incomeCount = 0
    let expenseCount = 0
    const byIncomeSource = {}
    const byExpenseCategory = {}
    const byMonthCategory = {}
    const byPayment = { UPI: { amount: 0, count: 0 }, Cash: { amount: 0, count: 0 }, 'Debit Card': { amount: 0, count: 0 }, 'Credit Card': { amount: 0, count: 0 } }

    transactions.forEach((tx) => {
      const amt = Number(tx.amount) || 0
      if (tx.type === 'income') {
        totalReceived += amt
        incomeCount += 1
        byIncomeSource[tx.category] = (byIncomeSource[tx.category] || 0) + amt
        if (tx.date?.startsWith(monthInfo.prefix)) monthReceived += amt
      } else {
        totalSpent += amt
        expenseCount += 1
        byExpenseCategory[tx.category] = (byExpenseCategory[tx.category] || 0) + amt
        if (tx.date?.startsWith(monthInfo.prefix)) {
          monthSpent += amt
          byMonthCategory[tx.category] = (byMonthCategory[tx.category] || 0) + amt
        }
        if (tx.date >= weekInfo.startKey && tx.date <= weekInfo.endKey) weekSpent += amt
        if (tx.date === todayKey) todaySpent += amt
        const pm = byPayment[tx.paymentMethod] ? tx.paymentMethod : 'UPI'
        byPayment[pm].amount += amt
        byPayment[pm].count += 1
      }
    })

    const totalSavings = savingsGoals.reduce((sum, g) => sum + (Number(g.savedAmount) || 0), 0)
    const totalSavingsTarget = savingsGoals.reduce((sum, g) => sum + (Number(g.targetAmount) || 0), 0)
    const availableBalance = totalReceived - totalSpent - totalSavings
    const monthlyLimit = Number(budgets.monthlyLimit) || 0
    const weeklyLimit = Number(budgets.weeklyLimit) || 0
    const remainingMonthly = monthlyLimit > 0 ? monthlyLimit - monthSpent : 0
    const monthlyUsedPct = monthlyLimit > 0 ? percent(monthSpent, monthlyLimit) : 0
    const weeklyUsedPct = weeklyLimit > 0 ? percent(weekSpent, weeklyLimit) : 0

    const topSource = Object.entries(byIncomeSource).sort((a, b) => b[1] - a[1])[0]?.[0] || ''
    const topCategory = Object.entries(byExpenseCategory).sort((a, b) => b[1] - a[1])[0]?.[0] || ''

    return {
      totalReceived, totalSpent, totalSavings, totalSavingsTarget,
      availableBalance, monthSpent, monthReceived, weekSpent, todaySpent,
      incomeCount, expenseCount, monthlyLimit, weeklyLimit,
      remainingMonthly, monthlyUsedPct, weeklyUsedPct,
      byExpenseCategory, byMonthCategory, byPayment, topSource, topCategory,
    }
  }, [transactions, savingsGoals, budgets.monthlyLimit, budgets.weeklyLimit, monthInfo.prefix, weekInfo.startKey, weekInfo.endKey, todayKey])

  // Handlers
  const handleSaveTx = (record) => {
    let isEdit = false
    updateMoney((current) => {
      const list = current.transactions || []
      isEdit = list.some((item) => item.id === record.id)
      return {
        ...current,
        transactions: isEdit ? list.map((item) => (item.id === record.id ? record : item)) : [record, ...list],
      }
    })
    setTxModal(null)
    showNotice(isEdit ? 'Transaction updated.' : record.type === 'income' ? `Added ${formatINR(record.amount)} received.` : `Logged ${formatINR(record.amount)} expense.`)
  }

  const handleDeleteTx = (record) => {
    if (!window.confirm(`Delete this ${record.type === 'income' ? 'income' : 'expense'} of ${formatINR(record.amount)} (${record.category})?`)) return
    updateMoney((current) => ({
      ...current,
      transactions: (current.transactions || []).filter((item) => item.id !== record.id),
    }))
    showNotice('Transaction deleted.')
  }

  const handleSaveGoal = (goal) => {
    let isEdit = false
    updateMoney((current) => {
      const list = current.savingsGoals || []
      isEdit = list.some((item) => item.id === goal.id)
      return {
        ...current,
        savingsGoals: isEdit ? list.map((item) => (item.id === goal.id ? goal : item)) : [...list, goal],
      }
    })
    setGoalModal(null)
    showNotice(isEdit ? 'Savings goal updated.' : `Savings goal “${goal.name}” created.`)
  }

  const handleDeleteGoal = (goal) => {
    if (!window.confirm(`Delete savings goal “${goal.name}”? Its saved total (${formatINR(goal.savedAmount)}) will return to your available balance.`)) return
    updateMoney((current) => ({
      ...current,
      savingsGoals: (current.savingsGoals || []).filter((item) => item.id !== goal.id),
    }))
    showNotice('Savings goal deleted.')
  }

  const handleAddSavingsAmount = (goalId, entry) => {
    updateMoney((current) => ({
      ...current,
      savingsGoals: (current.savingsGoals || []).map((g) => (
        g.id === goalId
          ? {
            ...g,
            savedAmount: Math.round(((Number(g.savedAmount) || 0) + entry.amount) * 100) / 100,
            contributions: [...(g.contributions || []), entry],
          }
          : g
      )),
    }))
    setDepositGoal(null)
    showNotice(`Saved ${formatINR(entry.amount)} toward your goal!`)
  }

  const saveMainBudgets = (event) => {
    event.preventDefault()
    const monthlyLimit = Math.max(0, Math.round((Number(monthlyDraft) || 0) * 100) / 100)
    const weeklyLimit = Math.max(0, Math.round((Number(weeklyDraft) || 0) * 100) / 100)
    updateMoney((current) => ({
      ...current,
      budgets: { ...(current.budgets || {}), monthlyLimit, weeklyLimit },
    }))
    showNotice('Monthly & weekly budgets updated.')
  }

  const saveCategoryBudgets = () => {
    const cleaned = {}
    MONEY_EXPENSE_CATEGORIES.forEach((cat) => {
      const val = Math.max(0, Math.round((Number(catBudgetDrafts[cat]) || 0) * 100) / 100)
      if (val > 0) cleaned[cat] = val
    })
    updateMoney((current) => ({
      ...current,
      budgets: { ...(current.budgets || {}), categories: cleaned },
    }))
    showNotice('Category budgets saved.')
  }

  // Filtered & sorted transactions
  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const filtered = transactions.filter((tx) => {
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false
      if (categoryFilter !== 'all' && tx.category !== categoryFilter) return false
      if (dateFilter && tx.date !== dateFilter) return false
      if (q) {
        const hay = `${tx.category} ${tx.description} ${tx.paymentMethod} ${tx.date}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
    return [...filtered].sort((a, b) => {
      if (sortBy === 'date-asc') return a.date.localeCompare(b.date)
      if (sortBy === 'amount-desc') return b.amount - a.amount
      if (sortBy === 'amount-asc') return a.amount - b.amount
      const cmp = b.date.localeCompare(a.date)
      return cmp !== 0 ? cmp : b.id.localeCompare(a.id)
    })
  }, [transactions, searchQuery, typeFilter, categoryFilter, dateFilter, sortBy])

  const recentTransactions = useMemo(
    () => [...transactions].sort((a, b) => (b.date.localeCompare(a.date) || b.id.localeCompare(a.id))).slice(0, 5),
    [transactions],
  )

  // Analytics datasets
  const analyticsData = useMemo(() => {
    const nowYear = today.getFullYear()
    const trend = []
    if (analyticsRange === 'weekly') {
      for (let i = 0; i < 7; i += 1) {
        const dt = new Date(weekInfo.start)
        dt.setDate(weekInfo.start.getDate() + i)
        const key = dateKey(dt.getFullYear(), dt.getMonth(), dt.getDate())
        let received = 0; let spent = 0
        transactions.forEach((tx) => {
          if (tx.date === key) {
            if (tx.type === 'income') received += tx.amount
            else spent += tx.amount
          }
        })
        trend.push({
          name: dt.toLocaleDateString('en-IN', { weekday: 'short' }),
          fullLabel: formatReadableDate(key),
          received,
          spent,
        })
      }
    } else if (analyticsRange === 'monthly') {
      const buckets = Math.ceil(monthInfo.daysInMonth / 7)
      for (let w = 0; w < buckets; w += 1) {
        const sDay = w * 7 + 1
        const eDay = Math.min(monthInfo.daysInMonth, sDay + 6)
        const sKey = `${monthInfo.prefix}-${String(sDay).padStart(2, '0')}`
        const eKey = `${monthInfo.prefix}-${String(eDay).padStart(2, '0')}`
        let received = 0; let spent = 0
        transactions.forEach((tx) => {
          if (tx.date >= sKey && tx.date <= eKey) {
            if (tx.type === 'income') received += tx.amount
            else spent += tx.amount
          }
        })
        trend.push({
          name: `W${w + 1}`,
          fullLabel: `${sDay}–${eDay} ${SHORT_MONTHS[monthInfo.m]}`,
          received,
          spent,
        })
      }
    } else {
      for (let m = 0; m < 12; m += 1) {
        const prefix = `${nowYear}-${String(m + 1).padStart(2, '0')}`
        let received = 0; let spent = 0
        transactions.forEach((tx) => {
          if (tx.date?.startsWith(prefix)) {
            if (tx.type === 'income') received += tx.amount
            else spent += tx.amount
          }
        })
        trend.push({
          name: SHORT_MONTHS[m],
          fullLabel: `${SHORT_MONTHS[m]} ${nowYear}`,
          received,
          spent,
        })
      }
    }

    // Category breakdown scoped to active range
    const catTotals = {}
    transactions.forEach((tx) => {
      if (tx.type !== 'expense') return
      const inRange = analyticsRange === 'weekly'
        ? (tx.date >= weekInfo.startKey && tx.date <= weekInfo.endKey)
        : analyticsRange === 'monthly'
          ? tx.date?.startsWith(monthInfo.prefix)
          : tx.date?.startsWith(`${nowYear}-`)
      if (inRange) catTotals[tx.category] = (catTotals[tx.category] || 0) + tx.amount
    })
    const categories = Object.entries(catTotals)
      .map(([name, value]) => ({ name, value, fill: categoryColor(name) }))
      .sort((a, b) => b.value - a.value)

    // Cumulative savings growth built from goal contributions (plus baseline if saved without logs)
    const contribs = []
    let loggedSum = 0
    savingsGoals.forEach((g) => {
      (g.contributions || []).forEach((c) => {
        loggedSum += Number(c.amount) || 0
        contribs.push({ date: c.date, amount: Number(c.amount) || 0 })
      })
    })
    contribs.sort((a, b) => a.date.localeCompare(b.date))
    const unloggedBase = Math.max(0, stats.totalSavings - loggedSum)
    const byDate = new Map()
    contribs.forEach((c) => byDate.set(c.date, (byDate.get(c.date) || 0) + c.amount))
    const savingsGrowth = []
    let running = unloggedBase
    if (unloggedBase > 0 && byDate.size > 0) {
      savingsGrowth.push({ name: 'Start', fullLabel: 'Initial savings', saved: unloggedBase })
    }
    byDate.forEach((amt, dt) => {
      running += amt
      savingsGrowth.push({ name: formatReadableDate(dt).replace(/ \d{4}$/, ''), fullLabel: formatReadableDate(dt), saved: running })
    })
    if (!savingsGrowth.length && stats.totalSavings > 0) {
      savingsGrowth.push({ name: 'Start', fullLabel: 'Saved so far', saved: 0 })
      savingsGrowth.push({ name: 'Now', fullLabel: 'Current total savings', saved: stats.totalSavings })
    }

    return { trend, categories, savingsGrowth }
  }, [transactions, savingsGoals, analyticsRange, today, monthInfo, weekInfo, stats.totalSavings])

  const allFilterCategories = useMemo(() => {
    if (typeFilter === 'income') return MONEY_INCOME_SOURCES
    if (typeFilter === 'expense') return MONEY_EXPENSE_CATEGORIES
    return [...new Set([...MONEY_INCOME_SOURCES, ...MONEY_EXPENSE_CATEGORIES])]
  }, [typeFilter])

  const chartGridColor = theme === 'spiderman' ? '#24325b' : theme === 'dark' ? '#28332c' : '#e6ece4'
  const chartTickColor = theme === 'spiderman' ? '#95a7d6' : theme === 'dark' ? '#a4b2a8' : '#7b8b7f'
  const spendBarColor = theme === 'spiderman' ? '#e62429' : theme === 'dark' ? '#d49a6a' : '#c9785f'
  const incomeBarColor = theme === 'spiderman' ? '#3b82f6' : theme === 'dark' ? '#5ea479' : '#236b49'
  const savingsAreaColor = theme === 'spiderman' ? '#eab308' : theme === 'dark' ? '#d9b566' : '#c69a43'

  const monthLabel = formatShortMonthLabel(monthInfo.prefix)
  const savingsRate = stats.totalReceived > 0 ? Math.min(100, percent(stats.totalSavings, stats.totalReceived)) : 0
  const daysElapsed = Math.max(1, today.getDate())
  const dailyAvgSpend = stats.monthSpent / daysElapsed
  const monthlyStatus = stats.monthlyLimit <= 0
    ? 'unset'
    : stats.monthlyUsedPct > 100
      ? 'exceeded'
      : stats.monthlyUsedPct >= 80
        ? 'warning'
        : 'ok'

  return <div className="money-page">
    <div className="money-ambient-fx" aria-hidden="true">
      <span className="m-orb o1" />
      <span className="m-orb o2" />
      <i className="m-spark s1" /><i className="m-spark s2" /><i className="m-spark s3" /><i className="m-spark s4" /><i className="m-spark s5" /><i className="m-spark s6" />
    </div>
    <MoneySyncBar />

    {notice && <div className="sleep-notice money-notice" role="status">
      <CheckCircle2 size={15} />
      <span>{notice}</span>
      <button type="button" aria-label="Dismiss notification" onClick={() => setNotice('')}><X size={13} /></button>
    </div>}

    {/* 1. Money Dashboard — Hero Balance + 5 KPI Cards */}
    <section className="money-hero-grid" aria-label="Money dashboard summary">
      <div className="money-hero-card">
        <div className="money-coins" aria-hidden="true">
          <span className="coin c1">₹</span>
          <span className="coin c2">₹</span>
          <span className="coin c3">₹</span>
          <span className="coin c4">₹</span>
          <i className="hero-spark hs1" /><i className="hero-spark hs2" /><i className="hero-spark hs3" />
        </div>
        <div className="money-hero-main">
          <span className="section-kicker light-kicker"><Wallet size={12} /> TOTAL AVAILABLE BALANCE</span>
          <div className={`money-hero-balance ${stats.availableBalance < 0 ? 'negative' : ''}`}>
            <AnimatedINR value={stats.availableBalance} />
          </div>
          <p className="money-hero-sub">
            After {formatINR(stats.totalSpent)} spent &amp; {formatINR(stats.totalSavings)} saved
          </p>
          <div className="money-hero-actions">
            <button type="button" className="money-btn-light" onClick={() => setTxModal({ type: 'income' })}>
              <ArrowDownRight size={14} /> Add Money
            </button>
            <button type="button" className="money-btn-ghost" onClick={() => setTxModal({ type: 'expense' })}>
              <ArrowUpRight size={14} /> Add Expense
            </button>
          </div>
        </div>
        <div className="money-hero-visual">
          <LuxuryWalletArt />
          <div className="money-hero-ring">
            <Ring value={savingsRate} size={76} stroke={6} color={theme === 'light' ? '#c99b3d' : '#e6c473'} track={theme === 'light' ? 'rgba(182,148,72,0.22)' : 'rgba(255,255,255,0.18)'}>
              <span className="light-ring">{savingsRate}%</span>
            </Ring>
            <small>saved rate</small>
          </div>
        </div>
      </div>

      <div className="money-kpi-grid">
        <TiltCard className="stat-small-card money-kpi kpi-in">
          <span className="small-stat-icon money-ic-in"><ArrowDownRight size={16} /></span>
          <span className="small-stat-label">TOTAL RECEIVED</span>
          <b><AnimatedINR value={stats.totalReceived} /></b>
          <span className="small-stat-note">{stats.incomeCount} {stats.incomeCount === 1 ? 'entry' : 'entries'}{stats.topSource ? ` · Top: ${stats.topSource}` : ''}</span>
        </TiltCard>

        <TiltCard className="stat-small-card money-kpi kpi-out">
          <span className="small-stat-icon money-ic-out"><ArrowUpRight size={16} /></span>
          <span className="small-stat-label">TOTAL SPENT</span>
          <b><AnimatedINR value={stats.totalSpent} /></b>
          <span className="small-stat-note">{stats.expenseCount} {stats.expenseCount === 1 ? 'expense' : 'expenses'}{stats.topCategory ? ` · Top: ${stats.topCategory}` : ''}</span>
        </TiltCard>

        <TiltCard className="stat-small-card money-kpi kpi-save">
          <span className="small-stat-icon money-ic-save"><PiggyBank size={16} /></span>
          <span className="small-stat-label">TOTAL SAVINGS</span>
          <b><AnimatedINR value={stats.totalSavings} /></b>
          <span className="small-stat-note">{savingsGoals.length ? `${savingsGoals.length} ${savingsGoals.length === 1 ? 'goal' : 'goals'} · ${percent(stats.totalSavings, stats.totalSavingsTarget)}% of target` : 'Create a goal to start'}</span>
          <div className="mini-progress money-gold-bar"><i style={{ width: `${Math.min(100, percent(stats.totalSavings, stats.totalSavingsTarget))}%` }} /></div>
        </TiltCard>

        <TiltCard className="stat-small-card money-kpi kpi-month">
          <span className="small-stat-icon money-ic-month"><Calendar size={16} /></span>
          <span className="small-stat-label">{monthLabel.toUpperCase()} SPENDING</span>
          <b><AnimatedINR value={stats.monthSpent} /></b>
          <span className="small-stat-note">Avg {formatINR(dailyAvgSpend)} / day this month</span>
        </TiltCard>

        <TiltCard className={`stat-small-card money-kpi money-budget-kpi kpi-bud status-${monthlyStatus}`}>
          <span className="small-stat-icon money-ic-bud">
            {monthlyStatus === 'exceeded' || monthlyStatus === 'warning' ? <AlertTriangle size={16} /> : <Target size={16} />}
          </span>
          <span className="small-stat-label">REMAINING BUDGET</span>
          <b>{stats.monthlyLimit > 0 ? <AnimatedINR value={stats.remainingMonthly} /> : '—'}</b>
          <span className="small-stat-note">
            {stats.monthlyLimit > 0
              ? `${stats.monthlyUsedPct}% of ${formatINR(stats.monthlyLimit)} used`
              : <button type="button" className="money-inline-link" onClick={() => setActiveTab('budget')}>Set monthly budget →</button>}
          </span>
          {stats.monthlyLimit > 0 && <div className={`mini-progress budget-bar-${monthlyStatus}`}><i style={{ width: `${Math.min(100, stats.monthlyUsedPct)}%` }} /></div>}
        </TiltCard>
      </div>
    </section>

    {/* Budget Warning Strip */}
    {(monthlyStatus === 'warning' || monthlyStatus === 'exceeded') && <div className={`money-warning-strip ${monthlyStatus}`} role="alert">
      {monthlyStatus === 'exceeded' ? <ShieldAlert size={15} /> : <AlertTriangle size={15} />}
      <span>
        {monthlyStatus === 'exceeded'
          ? `Monthly budget exceeded by ${formatINR(Math.abs(stats.remainingMonthly))}. Try slowing down non-essential spending.`
          : `Heads up: You have used ${stats.monthlyUsedPct}% of your ${monthLabel} budget (${formatINR(stats.remainingMonthly)} left).`}
      </span>
      <button type="button" onClick={() => setActiveTab('budget')}>View planner</button>
    </div>}

    {/* Internal Tabs */}
    <div className="money-tabs" role="tablist" aria-label="Money Tracker sections">
      {[
        { id: 'overview', label: 'Overview', icon: TrendingUp },
        { id: 'transactions', label: 'Transactions', icon: ArrowUpDown },
        { id: 'savings', label: 'Savings', icon: PiggyBank },
        { id: 'budget', label: 'Budget', icon: Target },
        { id: 'analytics', label: 'Analytics', icon: IndianRupee },
      ].map(({ id, label, icon: Icon }) => (
        <button key={id} type="button" role="tab" aria-selected={activeTab === id} className={activeTab === id ? 'selected' : ''} onClick={() => setActiveTab(id)}>
          <Icon size={13} /> <span>{label}</span>
        </button>
      ))}
    </div>

    {/* TAB 1: OVERVIEW */}
    {activeTab === 'overview' && <div key="overview" className="money-tab-panel money-overview-grid">
      <section className="card money-chart-card">
        <div className="card-heading compact-heading money-card-head">
          <div>
            <div className="section-kicker"><TrendingUp size={11} /> RECEIVED VS SPENT</div>
            <h2>{analyticsRange === 'weekly' ? 'This week' : analyticsRange === 'monthly' ? monthLabel : `${today.getFullYear()} overview`}</h2>
          </div>
          <div className="filter-tabs sleep-chart-tabs" role="tablist" aria-label="Overview timeframe">
            {['weekly', 'monthly', 'yearly'].map((r) => (
              <button key={r} type="button" role="tab" aria-selected={analyticsRange === r} className={analyticsRange === r ? 'selected' : ''} onClick={() => setAnalyticsRange(r)}>
                {r.charAt(0).toUpperCase() + r.slice(1)}
              </button>
            ))}
          </div>
        </div>
        <div className="chart-area money-chart-area">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={analyticsData.trend} margin={{ top: 10, right: 6, left: -12, bottom: 2 }}>
              <CartesianGrid vertical={false} stroke={chartGridColor} strokeDasharray="3 5" />
              <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill: chartTickColor, fontSize: 9.5 }} />
              <YAxis tickLine={false} axisLine={false} tick={{ fill: chartTickColor, fontSize: 9 }} tickFormatter={(v) => v >= 1000 ? `₹${(v / 1000).toFixed(v % 1000 ? 1 : 0)}k` : `₹${v}`} />
              <Tooltip content={<MoneyChartTooltip />} />
              <Bar dataKey="received" name="Received" fill={incomeBarColor} radius={[5, 5, 2, 2]} maxBarSize={22} />
              <Bar dataKey="spent" name="Spent" fill={spendBarColor} radius={[5, 5, 2, 2]} maxBarSize={22} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <aside className="card money-payment-card">
        <div className="card-heading compact-heading">
          <div>
            <div className="section-kicker"><Smartphone size={11} /> MANUAL TRACKING</div>
            <h2>UPI &amp; Cash</h2>
          </div>
        </div>
        <div className="money-payment-list">
          {MONEY_PAYMENT_METHODS.map((method) => {
            const meta = PAYMENT_META[method]
            const Icon = meta.icon
            const entry = stats.byPayment[method] || { amount: 0, count: 0 }
            const share = percent(entry.amount, stats.totalSpent)
            return <div className="money-pay-row" key={method}>
              <span className="money-pay-icon" style={{ background: `${meta.color}1e`, color: meta.color }}><Icon size={14} /></span>
              <div className="money-pay-body">
                <div className="money-pay-top"><b>{method}</b><span>{formatINR(entry.amount)}</span></div>
                <div className="money-pay-track"><i style={{ width: `${share}%`, background: meta.color }} /></div>
                <small>{entry.count} {entry.count === 1 ? 'payment' : 'payments'} · {share}% of spending</small>
              </div>
            </div>
          })}
        </div>
      </aside>

      <section className="card money-recent-card">
        <div className="card-heading compact-heading">
          <div>
            <div className="section-kicker"><Sparkles size={11} /> RECENT ACTIVITY</div>
            <h2>Latest transactions</h2>
          </div>
          {transactions.length > 0 && <button type="button" className="button-quiet" onClick={() => setActiveTab('transactions')}>View all <ArrowRight size={13} /></button>}
        </div>
        {!recentTransactions.length ? <div className="empty-state money-empty">
          <IndianRupee size={22} />
          <b>No transactions yet</b>
          <span>Start by logging pocket money from parents or your first daily expense.</span>
          <div className="money-empty-btns">
            <button type="button" className="button-primary" onClick={() => setTxModal({ type: 'income' })}><Plus size={14} /> Add Money</button>
            <button type="button" className="button-quiet outlined" onClick={() => setTxModal({ type: 'expense' })}><Plus size={14} /> Add Expense</button>
          </div>
        </div> : <div className="money-tx-list">
          {recentTransactions.map((tx) => <TxRow key={tx.id} tx={tx} onEdit={() => setTxModal({ type: tx.type, transaction: tx })} onDelete={() => handleDeleteTx(tx)} />)}
        </div>}
      </section>
    </div>}

    {/* TAB 2: TRANSACTIONS */}
    {activeTab === 'transactions' && <section key="transactions" className="card money-tab-panel money-tx-card">
      <div className="card-heading compact-heading money-card-head">
        <div>
          <div className="section-kicker"><ArrowUpDown size={11} /> FULL LEDGER</div>
          <h2>Transaction history</h2>
        </div>
        <div className="money-empty-btns">
          <button type="button" className="button-quiet outlined" onClick={() => setTxModal({ type: 'income' })}><Plus size={13} /> Add Money</button>
          <button type="button" className="button-primary" onClick={() => setTxModal({ type: 'expense' })}><Plus size={13} /> Add Expense</button>
        </div>
      </div>

      <div className="money-filters">
        <label className="money-search">
          <Search size={13} />
          <input type="search" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search description, category, UPI…" />
        </label>
        <div className="filter-tabs" role="tablist" aria-label="Filter by type">
          {[{ id: 'all', label: 'All' }, { id: 'income', label: 'Received' }, { id: 'expense', label: 'Spent' }].map((t) => (
            <button key={t.id} type="button" role="tab" aria-selected={typeFilter === t.id} className={typeFilter === t.id ? 'selected' : ''} onClick={() => { setTypeFilter(t.id); setCategoryFilter('all') }}>{t.label}</button>
          ))}
        </div>
        <select aria-label="Filter by category" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
          <option value="all">All categories</option>
          {allFilterCategories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <input type="date" aria-label="Filter by date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} />
        <select aria-label="Sort transactions" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
          <option value="date-desc">Newest first</option>
          <option value="date-asc">Oldest first</option>
          <option value="amount-desc">Highest amount</option>
          <option value="amount-asc">Lowest amount</option>
        </select>
        {(searchQuery || typeFilter !== 'all' || categoryFilter !== 'all' || dateFilter) && (
          <button type="button" className="button-quiet" onClick={() => { setSearchQuery(''); setTypeFilter('all'); setCategoryFilter('all'); setDateFilter('') }}>Clear</button>
        )}
      </div>

      <div className="money-tx-list">
        {filteredTransactions.map((tx) => <TxRow key={tx.id} tx={tx} onEdit={() => setTxModal({ type: tx.type, transaction: tx })} onDelete={() => handleDeleteTx(tx)} />)}
        {!filteredTransactions.length && <div className="empty-state money-empty">
          <Wallet size={22} />
          <b>{transactions.length ? 'No matching transactions' : 'No transactions recorded yet'}</b>
          <span>{transactions.length ? 'Try clearing a filter or searching something else.' : 'Record money received or your daily spending to see your history here.'}</span>
        </div>}
      </div>
    </section>}

    {/* TAB 3: SAVINGS TRACKER */}
    {activeTab === 'savings' && <section key="savings" className="money-tab-panel money-savings-section">
      <div className="card money-savings-head-card">
        <div className="money-savings-head-info">
          <SavingsJarArt percent={percent(stats.totalSavings, stats.totalSavingsTarget)} />
          <div>
            <div className="section-kicker"><PiggyBank size={11} /> SAVINGS TRACKER</div>
            <h2>Save for what matters</h2>
            <p>Total saved across {savingsGoals.length} {savingsGoals.length === 1 ? 'goal' : 'goals'}: <b>{formatINR(stats.totalSavings)}</b>{stats.totalSavingsTarget > 0 ? ` of ${formatINR(stats.totalSavingsTarget)} target` : ''}.</p>
          </div>
        </div>
        <button type="button" className="button-primary" onClick={() => setGoalModal({ goal: null })}><Plus size={14} /> New goal</button>
      </div>

      {!savingsGoals.length ? <div className="card money-savings-empty">
        <SavingsJarArt percent={18} />
        <h3>Start your first student goal</h3>
        <p>Pick a quick template or create your own target in ₹.</p>
        <div className="money-preset-row center">
          {GOAL_PRESETS.map((preset) => (
            <button key={preset.name} type="button" className="money-preset-chip" onClick={() => handleSaveGoal({ id: uid(), name: preset.name, targetAmount: preset.target, savedAmount: 0, targetDate: '', contributions: [] })}>
              + {preset.name} ({formatINR(preset.target)})
            </button>
          ))}
        </div>
      </div> : <div className="money-goals-grid">
        {savingsGoals.map((goal) => {
          const pct = Math.min(100, percent(goal.savedAmount, goal.targetAmount))
          const rem = Math.max(0, goal.targetAmount - goal.savedAmount)
          const dLeft = daysUntil(goal.targetDate, today)
          const done = pct >= 100
          return <TiltCard className={`card money-goal-card ${done ? 'completed' : ''}`} key={goal.id}>
            <div className="money-goal-top">
              <div className="money-goal-title">
                <h3>{goal.name}</h3>
                {goal.targetDate && <small>{dLeft !== null ? (dLeft < 0 ? 'Target date passed' : dLeft === 0 ? 'Due today' : `${dLeft} days left · ${formatReadableDate(goal.targetDate)}`) : formatReadableDate(goal.targetDate)}</small>}
              </div>
              <div className="money-glow-ring">
                <Ring value={pct} size={56} stroke={5} color={done ? '#d9b25d' : theme === 'spiderman' ? '#e62429' : '#2d7c54'} track={theme === 'spiderman' ? '#24325b' : theme === 'dark' ? '#2d312e' : '#e6ece4'}>
                  <span className="money-ring-num">{pct}%</span>
                </Ring>
              </div>
            </div>
            <div className="money-goal-nums">
              <b>{formatINR(goal.savedAmount)}</b>
              <span>of {formatINR(goal.targetAmount)}</span>
            </div>
            <div className="money-progress-bar"><i style={{ width: `${pct}%` }} /></div>
            <div className="money-goal-foot">
              <span className={done ? 'met' : ''}>{done ? 'Goal reached!' : `${formatINR(rem)} left`}</span>
              <div className="money-goal-actions">
                <button type="button" className="button-primary money-add-save-btn" onClick={() => setDepositGoal(goal)}><Plus size={12} /> Add ₹</button>
                <button type="button" className="money-icon-btn" aria-label={`Edit ${goal.name}`} onClick={() => setGoalModal({ goal })}><Pencil size={13} /></button>
                <button type="button" className="money-icon-btn danger" aria-label={`Delete ${goal.name}`} onClick={() => handleDeleteGoal(goal)}><Trash2 size={13} /></button>
              </div>
            </div>
          </TiltCard>
        })}
      </div>}
    </section>}

    {/* TAB 4: BUDGET PLANNER */}
    {activeTab === 'budget' && <div key="budget" className="money-tab-panel money-budget-grid">
      <section className="card money-budget-main">
        <div className="card-heading compact-heading">
          <div>
            <div className="section-kicker"><Target size={11} /> STUDENT BUDGET PLANNER</div>
            <h2>Monthly &amp; weekly limits</h2>
          </div>
        </div>
        <form className="money-budget-form" onSubmit={saveMainBudgets}>
          <div className="form-two">
            <label className="form-label">Monthly spending limit (₹)
              <input type="number" inputMode="decimal" min="0" step="100" value={monthlyDraft} onChange={(e) => setMonthlyDraft(e.target.value)} placeholder="e.g. 6000" />
            </label>
            <label className="form-label">Weekly spending limit (₹)
              <input type="number" inputMode="decimal" min="0" step="50" value={weeklyDraft} onChange={(e) => setWeeklyDraft(e.target.value)} placeholder="e.g. 1500" />
            </label>
          </div>
          <button type="submit" className="button-primary"><Check size={14} /> Save limits</button>
        </form>

        <div className="money-budget-status-cards">
          <BudgetMeter
            label={`${monthLabel} budget`}
            spent={stats.monthSpent}
            limit={stats.monthlyLimit}
            note={`Today spent: ${formatINR(stats.todaySpent)} · Avg ${formatINR(dailyAvgSpend)}/day`}
          />
          <BudgetMeter
            label="This week budget"
            spent={stats.weekSpent}
            limit={stats.weeklyLimit}
            note={`${formatReadableDate(weekInfo.startKey).replace(/ \d{4}$/, '')} – ${formatReadableDate(weekInfo.endKey).replace(/ \d{4}$/, '')}`}
          />
        </div>
      </section>

      <section className="card money-cat-budget-card">
        <div className="card-heading compact-heading">
          <div>
            <div className="section-kicker"><IndianRupee size={11} /> CATEGORY BUDGETS</div>
            <h2>{monthLabel} spending caps</h2>
          </div>
          <button type="button" className="button-primary" onClick={saveCategoryBudgets}><Check size={13} /> Save caps</button>
        </div>
        <div className="money-cat-budget-list">
          {MONEY_EXPENSE_CATEGORIES.map((cat) => {
            const spent = stats.byMonthCategory[cat] || 0
            const savedLimit = Number(budgets.categories?.[cat]) || 0
            const pct = savedLimit > 0 ? percent(spent, savedLimit) : 0
            const state = savedLimit <= 0 ? 'unset' : pct > 100 ? 'exceeded' : pct >= 80 ? 'warning' : 'ok'
            return <div className="money-cat-budget-row" key={cat}>
              <div className="money-cat-budget-top">
                <span className="money-cat-name"><i style={{ background: categoryColor(cat) }} />{cat}</span>
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="50"
                  aria-label={`${cat} monthly budget in rupees`}
                  placeholder="No limit"
                  value={catBudgetDrafts[cat] ?? ''}
                  onChange={(e) => setCatBudgetDrafts((prev) => ({ ...prev, [cat]: e.target.value }))}
                />
              </div>
              <div className="money-cat-budget-meta">
                <span>Spent {formatINR(spent)}{savedLimit > 0 ? ` of ${formatINR(savedLimit)}` : ''}</span>
                {savedLimit > 0 && <b className={`budget-tag-${state}`}>{state === 'exceeded' ? `Over by ${formatINR(spent - savedLimit)}` : `${pct}% · ${formatINR(savedLimit - spent)} left`}</b>}
              </div>
              {savedLimit > 0 && <div className={`mini-progress budget-bar-${state}`}><i style={{ width: `${Math.min(100, pct)}%` }} /></div>}
            </div>
          })}
        </div>
      </section>
    </div>}

    {/* TAB 5: ANALYTICS */}
    {activeTab === 'analytics' && <div key="analytics" className="money-tab-panel money-analytics-section">
      <div className="money-analytics-bar">
        <div>
          <div className="section-kicker"><TrendingUp size={11} /> SPENDING ANALYTICS</div>
          <h2>Financial insights</h2>
        </div>
        <div className="filter-tabs sleep-chart-tabs" role="tablist" aria-label="Analytics filter">
          {['weekly', 'monthly', 'yearly'].map((r) => (
            <button key={r} type="button" role="tab" aria-selected={analyticsRange === r} className={analyticsRange === r ? 'selected' : ''} onClick={() => setAnalyticsRange(r)}>
              {r.charAt(0).toUpperCase() + r.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="money-analytics-grid">
        <section className="card money-chart-card">
          <div className="card-heading compact-heading"><div><div className="section-kicker">SPENDING TREND</div><h3>{analyticsRange === 'weekly' ? 'Weekly spending' : analyticsRange === 'monthly' ? `${monthLabel} spending` : `${today.getFullYear()} monthly spending`}</h3></div></div>
          <div className="chart-area money-chart-area">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analyticsData.trend} margin={{ top: 10, right: 6, left: -12, bottom: 2 }}>
                <CartesianGrid vertical={false} stroke={chartGridColor} strokeDasharray="3 5" />
                <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill: chartTickColor, fontSize: 9.5 }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fill: chartTickColor, fontSize: 9 }} tickFormatter={(v) => v >= 1000 ? `₹${(v / 1000).toFixed(v % 1000 ? 1 : 0)}k` : `₹${v}`} />
                <Tooltip content={<MoneyChartTooltip />} />
                <Bar dataKey="spent" name="Spent" fill={spendBarColor} radius={[5, 5, 2, 2]} maxBarSize={26} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="card money-chart-card">
          <div className="card-heading compact-heading"><div><div className="section-kicker">CASHFLOW</div><h3>Received vs Spent</h3></div></div>
          <div className="chart-area money-chart-area">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analyticsData.trend} margin={{ top: 10, right: 6, left: -12, bottom: 2 }}>
                <CartesianGrid vertical={false} stroke={chartGridColor} strokeDasharray="3 5" />
                <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill: chartTickColor, fontSize: 9.5 }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fill: chartTickColor, fontSize: 9 }} tickFormatter={(v) => v >= 1000 ? `₹${(v / 1000).toFixed(v % 1000 ? 1 : 0)}k` : `₹${v}`} />
                <Tooltip content={<MoneyChartTooltip />} />
                <Bar dataKey="received" name="Received" fill={incomeBarColor} radius={[5, 5, 2, 2]} maxBarSize={20} />
                <Bar dataKey="spent" name="Spent" fill={spendBarColor} radius={[5, 5, 2, 2]} maxBarSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="card money-chart-card">
          <div className="card-heading compact-heading"><div><div className="section-kicker">CATEGORIES</div><h3>Category-wise spending</h3></div></div>
          {!analyticsData.categories.length ? <div className="empty-state money-chart-empty"><IndianRupee size={20} /><span>No expenses in this period yet.</span></div> : <div className="money-donut-wrap">
            <div className="money-donut-chart">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={analyticsData.categories} dataKey="value" nameKey="name" innerRadius="54%" outerRadius="82%" paddingAngle={2}>
                    {analyticsData.categories.map((entry) => <Cell key={entry.name} fill={entry.fill} />)}
                  </Pie>
                  <Tooltip content={<MoneyChartTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="money-donut-legend">
              {analyticsData.categories.map((item) => (
                <div key={item.name}><i style={{ background: item.fill }} /><span>{item.name}</span><b>{formatINR(item.value)}</b></div>
              ))}
            </div>
          </div>}
        </section>

        <section className="card money-chart-card">
          <div className="card-heading compact-heading"><div><div className="section-kicker">SAVINGS GROWTH</div><h3>Total saved over time</h3></div></div>
          {!analyticsData.savingsGrowth.length ? <div className="empty-state money-chart-empty"><PiggyBank size={20} /><span>Add savings to a goal to watch your growth chart.</span></div> : <div className="chart-area money-chart-area">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analyticsData.savingsGrowth} margin={{ top: 10, right: 8, left: -12, bottom: 2 }}>
                <defs>
                  <linearGradient id="moneySavingsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={savingsAreaColor} stopOpacity={0.35} />
                    <stop offset="95%" stopColor={savingsAreaColor} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke={chartGridColor} strokeDasharray="3 5" />
                <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill: chartTickColor, fontSize: 9.5 }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fill: chartTickColor, fontSize: 9 }} tickFormatter={(v) => v >= 1000 ? `₹${(v / 1000).toFixed(v % 1000 ? 1 : 0)}k` : `₹${v}`} />
                <Tooltip content={<MoneyChartTooltip />} />
                <Area type="monotone" dataKey="saved" name="Saved" stroke={savingsAreaColor} strokeWidth={2.5} fill="url(#moneySavingsGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>}
        </section>
      </div>
    </div>}

    {txModal && <TransactionModal
      initialType={txModal.type}
      transaction={txModal.transaction}
      today={today}
      onClose={() => setTxModal(null)}
      onSave={handleSaveTx}
      ModalShell={ModalShell}
      uid={uid}
    />}

    {goalModal && <SavingsGoalModal
      goal={goalModal.goal}
      onClose={() => setGoalModal(null)}
      onSave={handleSaveGoal}
      ModalShell={ModalShell}
      uid={uid}
    />}

    {depositGoal && <AddSavingsModal
      goal={depositGoal}
      today={today}
      onClose={() => setDepositGoal(null)}
      onAddAmount={handleAddSavingsAmount}
      ModalShell={ModalShell}
      uid={uid}
    />}
  </div>
}

function TxRow({ tx, onEdit, onDelete }) {
  const isIncome = tx.type === 'income'
  const meta = PAYMENT_META[tx.paymentMethod] || PAYMENT_META.UPI
  const PayIcon = meta.icon
  return <article className={`money-tx-row ${isIncome ? 'income' : 'expense'}`}>
    <span className="money-tx-icon" aria-hidden="true">
      {isIncome ? <ArrowDownRight size={16} /> : <ArrowUpRight size={16} />}
    </span>
    <div className="money-tx-main">
      <div className="money-tx-top">
        <b>{tx.category}</b>
        <span className="money-pay-badge"><PayIcon size={10} /> {tx.paymentMethod}</span>
      </div>
      <div className="money-tx-meta">
        <span>{formatReadableDate(tx.date)}</span>
        {tx.description && <span>· {tx.description}</span>}
      </div>
    </div>
    <div className="money-tx-amount">
      <b className={isIncome ? 'in' : 'out'}>{isIncome ? '+' : '−'}{formatINR(tx.amount, { showDecimals: true })}</b>
    </div>
    <div className="habit-actions money-tx-actions">
      <button type="button" aria-label="Edit transaction" onClick={onEdit}><Pencil size={13} /></button>
      <button type="button" aria-label="Delete transaction" onClick={onDelete}><Trash2 size={13} /></button>
    </div>
  </article>
}

function BudgetMeter({ label, spent, limit, note }) {
  const pct = limit > 0 ? percent(spent, limit) : 0
  const rem = limit - spent
  const state = limit <= 0 ? 'unset' : pct > 100 ? 'exceeded' : pct >= 80 ? 'warning' : 'ok'
  return <div className={`money-budget-meter state-${state}`}>
    <div className="money-bm-top">
      <b>{label}</b>
      <span className={`budget-tag-${state}`}>
        {limit <= 0 ? 'Not set' : state === 'exceeded' ? 'Over budget' : state === 'warning' ? 'Approaching limit' : 'On track'}
      </span>
    </div>
    <div className="money-bm-nums">
      <strong>{formatINR(spent)}</strong>
      <span>{limit > 0 ? `of ${formatINR(limit)} (${pct}%)` : 'Set a limit above'}</span>
    </div>
    {limit > 0 && <div className={`money-progress-bar budget-bar-${state}`}><i style={{ width: `${Math.min(100, pct)}%` }} /></div>}
    <small>{limit > 0 ? (rem >= 0 ? `${formatINR(rem)} remaining · ${note}` : `Exceeded by ${formatINR(Math.abs(rem))} · ${note}`) : note}</small>
  </div>
}
