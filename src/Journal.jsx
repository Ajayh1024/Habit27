import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import {
  BookOpen, Bookmark, Calendar, Check, ChevronLeft, ChevronRight,
  Flame, Heart, ImagePlus, Lock, MoonStar, NotebookPen, Palette,
  Pin, Plus, Search, ShieldCheck, StickyNote, Tag, Trash2, Type, Unlock, X,
} from 'lucide-react'
import {
  calcSleepMinutes, dateKey, defaultJournal, formatDuration, formatTime12h,
  habitHasStarted, JOURNAL_FONTS, JOURNAL_INKS, JOURNAL_PAPERS, JOURNAL_SIZES,
  JOURNAL_STICKERS, JOURNAL_TEMPLATES, JOURNAL_THEMES,
} from './data.js'

const MIN_DATE = '2027-01-01'
const MAX_DATE = '2027-12-31'
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const WEEKDAYS_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const STICKY_COLORS = [
  { id: 'yellow', label: 'Butter yellow', bg: '#fff2a6', tape: '#f2dc79' },
  { id: 'mint', label: 'Sage mint', bg: '#d7f0da', tape: '#b4dbb9' },
  { id: 'peach', label: 'Soft peach', bg: '#ffe0c7', tape: '#f0c4a1' },
  { id: 'sky', label: 'Sky blue', bg: '#d6ebfa', tape: '#b1d3ec' },
  { id: 'lavender', label: 'Lavender', bg: '#eadcf9', tape: '#d1bce8' },
]

const THEME_CONTRAST = {
  sage: { text: '#16211a', muted: '#3b4b40', accentText: '#1c5338', coverText: '#ffffff', coverYear: '#ffebb8', rule: 'rgba(28, 66, 46, 0.24)', surface: 'rgba(52, 120, 88, 0.08)' },
  matcha: { text: '#192616', muted: '#3f523a', accentText: '#2c5425', coverText: '#ffffff', coverYear: '#eff5d8', rule: 'rgba(62, 92, 56, 0.24)', surface: 'rgba(82, 115, 77, 0.09)' },
  terracotta: { text: '#2e1a12', muted: '#5f3f31', accentText: '#873d29', coverText: '#ffffff', coverYear: '#ffe7d4', rule: 'rgba(135, 61, 41, 0.24)', surface: 'rgba(168, 85, 63, 0.09)' },
  night: { text: '#f5f8f5', muted: '#ccd6cf', accentText: '#a5e0ae', coverText: '#ffffff', coverYear: '#b7f0b8', rule: 'rgba(255, 255, 255, 0.2)', surface: 'rgba(255, 255, 255, 0.08)' },
  plum: { text: '#f5effa', muted: '#d2c2df', accentText: '#d4b2ee', coverText: '#ffffff', coverYear: '#ebd8ff', rule: 'rgba(212, 178, 238, 0.24)', surface: 'rgba(196, 158, 224, 0.11)' },
  web: { text: '#f7f9ff', muted: '#d2def8', accentText: '#9cc8ff', coverText: '#ffffff', coverYear: '#ffea9e', rule: 'rgba(186, 210, 255, 0.24)', surface: 'rgba(130, 168, 255, 0.13)' },
  vintage: { text: '#241508', muted: '#4d361d', accentText: '#5e361b', coverText: '#fffaf0', coverYear: '#ffe49c', rule: 'rgba(92, 54, 24, 0.26)', surface: 'rgba(107, 66, 38, 0.09)' },
  blossom: { text: '#29131c', muted: '#593645', accentText: '#7c3352', coverText: '#ffffff', coverYear: '#ffe5dc', rule: 'rgba(124, 51, 82, 0.24)', surface: 'rgba(179, 130, 155, 0.11)' },
  ocean: { text: '#10242e', muted: '#33505e', accentText: '#174256', coverText: '#f7fcff', coverYear: '#ddf5f7', rule: 'rgba(34, 72, 92, 0.24)', surface: 'rgba(47, 93, 115, 0.09)' },
}

const FONT_WEIGHTS = {
  Caveat: 600,
  'Dancing Script': 600,
  Kalam: 400,
  Lora: 400,
  'DM Sans': 500,
}

const COVER_PERIOD_META = {
  sunrise: { label: 'Sunrise', base: '#d98872' },
  afternoon: { label: 'Afternoon', base: '#3c7cb3' },
  sunset: { label: 'Sunset', base: '#b85d64' },
  night: { label: 'Night', base: '#121833' },
}

function getCoverTimePeriod(date = new Date()) {
  const hour = date.getHours()
  if (hour >= 5 && hour < 11) return 'sunrise'
  if (hour >= 11 && hour < 17) return 'afternoon'
  if (hour >= 17 && hour < 20) return 'sunset'
  return 'night'
}

function isBrightHex(hex) {
  const clean = String(hex || '').replace('#', '')
  if (clean.length !== 6) return false
  const r = parseInt(clean.slice(0, 2), 16)
  const g = parseInt(clean.slice(2, 4), 16)
  const b = parseInt(clean.slice(4, 6), 16)
  return (r * 299 + g * 587 + b * 114) / 1000 > 168
}

// ── IndexedDB helper for device-only journal photos ──────────────
const PHOTO_DB_NAME = 'habit27-journal-photos'
const PHOTO_STORE = 'photos'

function openPhotoDB() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this browser.'))
      return
    }
    const req = indexedDB.open(PHOTO_DB_NAME, 1)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(PHOTO_STORE)) db.createObjectStore(PHOTO_STORE)
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error || new Error('Could not open photo storage.'))
  })
}

async function idbPutPhoto(id, dataUrl) {
  const db = await openPhotoDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(PHOTO_STORE, 'readwrite')
    tx.objectStore(PHOTO_STORE).put(dataUrl, id)
    tx.oncomplete = () => { db.close(); resolve(true) }
    tx.onerror = () => { db.close(); reject(tx.error || new Error('Could not save photo.')) }
  })
}

async function idbGetPhoto(id) {
  const db = await openPhotoDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(PHOTO_STORE, 'readonly')
    const req = tx.objectStore(PHOTO_STORE).get(id)
    req.onsuccess = () => { db.close(); resolve(req.result || '') }
    req.onerror = () => { db.close(); reject(req.error || new Error('Could not load photo.')) }
  })
}

async function idbDeletePhoto(id) {
  try {
    const db = await openPhotoDB()
    await new Promise((resolve) => {
      const tx = db.transaction(PHOTO_STORE, 'readwrite')
      tx.objectStore(PHOTO_STORE).delete(id)
      tx.oncomplete = () => { db.close(); resolve() }
      tx.onerror = () => { db.close(); resolve() }
    })
  } catch { /* ignore cleanup failure */ }
}

function resizePhotoTo1200(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type?.startsWith('image/')) {
      reject(new Error('Please select a valid image file.'))
      return
    }
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read that image.'))
    reader.onload = () => {
      const img = new window.Image()
      img.onerror = () => reject(new Error('Could not load that image.'))
      img.onload = () => {
        const maxSide = 1200
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height))
        const w = Math.max(1, Math.round(img.width * scale))
        const h = Math.max(1, Math.round(img.height * scale))
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')
        if (!ctx) { resolve(String(reader.result)); return }
        ctx.drawImage(img, 0, 0, w, h)
        resolve(canvas.toDataURL('image/jpeg', 0.84))
      }
      img.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  })
}

// ── PIN hashing helper (Privacy cover, NOT encryption) ───────────
async function hashPin(pin) {
  const clean = String(pin || '')
  if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`habit27-cover:${clean}`))
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
  }
  let h = 2166136261
  for (let i = 0; i < clean.length; i += 1) {
    h ^= clean.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return `fallback-${(h >>> 0).toString(16)}`
}

// ── Date & entry helpers ─────────────────────────────────────────
function clampDate2027(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return MIN_DATE
  if (iso < MIN_DATE) return MIN_DATE
  if (iso > MAX_DATE) return MAX_DATE
  return iso
}

function shiftDate(iso, deltaDays) {
  const [y, m, d] = iso.split('-').map(Number)
  const dt = new Date(y, m - 1, d + deltaDays)
  return clampDate2027(dateKey(dt.getFullYear(), dt.getMonth(), dt.getDate()))
}

function initialJournalDate(today) {
  if (today && today.getFullYear() === 2027) {
    return clampDate2027(dateKey(today.getFullYear(), today.getMonth(), today.getDate()))
  }
  return MIN_DATE
}

function formatDateHeading(iso) {
  const [y, m, d] = iso.split('-').map(Number)
  const dt = new Date(y, m - 1, d)
  return {
    dayNum: d,
    weekday: dt.toLocaleDateString('en-US', { weekday: 'long' }),
    monthYear: dt.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
    short: dt.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
  }
}

function emptyEntry() {
  return {
    title: '',
    body: '',
    mood: '',
    gratitude: ['', '', ''],
    tags: [],
    stickers: [],
    photoIds: [],
    photoLayout: 'polaroid',
    bookmark: false,
    favorite: false,
    font: '',
    size: '',
    ink: '',
    paper: '',
    updatedAt: '',
  }
}

function isEntryEmpty(entry) {
  if (!entry) return true
  return !entry.title.trim()
    && !entry.body.trim()
    && !entry.mood
    && !entry.gratitude.some((g) => g.trim())
    && !entry.tags.length
    && !entry.stickers.length
    && !entry.photoIds.length
    && !entry.bookmark
    && !entry.favorite
}

function countWords(text) {
  const trimmed = String(text || '').trim()
  if (!trimmed) return 0
  return trimmed.split(/\s+/).length
}

function entryWordCount(entry) {
  if (!entry) return 0
  return countWords(entry.title) + countWords(entry.body) + entry.gratitude.reduce((s, g) => s + countWords(g), 0)
}

function resolveTheme(prefTheme, appTheme) {
  if (prefTheme && prefTheme !== 'auto') {
    return JOURNAL_THEMES.find((t) => t.id === prefTheme) || JOURNAL_THEMES[1]
  }
  const targetId = appTheme === 'spiderman' ? 'web' : appTheme === 'dark' ? 'night' : 'sage'
  return JOURNAL_THEMES.find((t) => t.id === targetId) || JOURNAL_THEMES[1]
}

function computeWritingStreak(entries) {
  const filled = Object.keys(entries).filter((k) => !isEntryEmpty(entries[k])).sort()
  if (!filled.length) return 0
  const filledSet = new Set(filled)
  let streak = 0
  let cursor = filled[filled.length - 1]
  while (filledSet.has(cursor)) {
    streak += 1
    const [y, m, d] = cursor.split('-').map(Number)
    const prev = new Date(y, m - 1, d - 1)
    cursor = dateKey(prev.getFullYear(), prev.getMonth(), prev.getDate())
  }
  return streak
}

function isTypingTarget(el) {
  if (!el) return false
  const tag = el.tagName?.toUpperCase()
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable
}

function pageNumbersForDate(iso) {
  const spread = Math.max(0, Math.round((new Date(iso) - new Date('2027-01-01')) / 86400000))
  return { left: spread * 2 + 1, right: spread * 2 + 2 }
}

function buildFlipSnapshot(iso, entry, habits, records, sleepLogs, fallbackPaper) {
  const safeEntry = entry ? { ...emptyEntry(), ...entry } : emptyEntry()
  const h = formatDateHeading(iso)
  const dayHabits = habits.filter((item) => item.active && habitHasStarted(item, iso))
  const doneIds = records[iso] || []
  const habitsDone = dayHabits.filter((item) => doneIds.includes(item.id)).length
  const sleep = sleepLogs.find((log) => log.date === iso) || null
  const nums = pageNumbersForDate(iso)
  return {
    iso,
    dayNum: h.dayNum,
    weekday: h.weekday,
    monthYear: h.monthYear,
    short: h.short,
    title: safeEntry.title || '',
    body: (safeEntry.body || '').slice(0, 620),
    gratitude: Array.isArray(safeEntry.gratitude) ? safeEntry.gratitude.slice(0, 3) : ['', '', ''],
    habits: dayHabits.slice(0, 6).map((item) => ({ id: item.id, name: item.name, color: item.color, done: doneIds.includes(item.id) })),
    habitsDone,
    habitsTotal: dayHabits.length,
    sleepLabel: sleep ? formatDuration(Number(sleep.durationMinutes) || calcSleepMinutes(sleep.bedtime, sleep.wakeTime)) : '',
    sleepTimes: sleep ? `${formatTime12h(sleep.bedtime)} → ${formatTime12h(sleep.wakeTime)}` : '',
    paper: safeEntry.paper || fallbackPaper || 'ruled',
    pageLeft: nums.left,
    pageRight: nums.right,
  }
}

export default function JournalPage({
  journal,
  onSaveJournal,
  onDirtyChange,
  habits = [],
  records = {},
  sleepLogs = [],
  toggleCell,
  displayName = 'Ajay Hiremath',
  appTheme = 'light',
  today,
}) {
  const safeJournal = journal || defaultJournal
  const prefs = safeJournal.prefs || defaultJournal.prefs
  const entries = safeJournal.entries || {}
  const storedNotes = Array.isArray(safeJournal.notes) ? safeJournal.notes : []

  const [isOpen, setIsOpen] = useState(false)
  const [notes, setNotes] = useState(storedNotes)
  const [noteSaveMsg, setNoteSaveMsg] = useState('')
  const notesRef = useRef(notes)
  const notesDirtyRef = useRef(false)
  const notesTimerRef = useRef(null)
  notesRef.current = notes
  const [unlocked, setUnlocked] = useState(() => !prefs.pinEnabled)
  const [pinPromptOpen, setPinPromptOpen] = useState(false)
  const [pinEntry, setPinEntry] = useState('')
  const [pinError, setPinError] = useState('')
  const [pinModalOpen, setPinModalOpen] = useState(false)
  const [coverPeriod, setCoverPeriod] = useState(() => getCoverTimePeriod())

  const [activeDate, setActiveDate] = useState(() => initialJournalDate(today))
  const [draft, setDraft] = useState(() => ({ ...emptyEntry(), ...(entries[initialJournalDate(today)] || {}) }))
  const [mode, setMode] = useState('daily') // 'daily' | 'contents' | 'calendar'
  const [mobileSide, setMobileSide] = useState('right') // 'left' | 'right' below 820px
  const [calMonth, setCalMonth] = useState(() => Number(initialJournalDate(today).slice(5, 7)) - 1)

  const [saveState, setSaveState] = useState('idle') // 'idle' | 'saving' | 'saved' | 'error'
  const [saveErr, setSaveErr] = useState('')
  const [flipAnim, setFlipAnim] = useState(null) // { id, dir: 'next' | 'prev', from, to }
  const flipSeqRef = useRef(0)
  const [tagInput, setTagInput] = useState('')
  const [styleOpen, setStyleOpen] = useState(false)
  const [themeOpen, setThemeOpen] = useState(false)
  const [stickerOpen, setStickerOpen] = useState(false)
  const [photoUrls, setPhotoUrls] = useState({})
  const [photoBusy, setPhotoBusy] = useState(false)
  const [photoError, setPhotoError] = useState('')
  const [zoomPhoto, setZoomPhoto] = useState('')

  const [searchQuery, setSearchQuery] = useState('')
  const [listFilter, setListFilter] = useState('all') // 'all' | 'bookmark' | 'favorite'

  const draftRef = useRef(draft)
  const activeDateRef = useRef(activeDate)
  const dirtyRef = useRef(false)
  const saveTimerRef = useRef(null)
  const flipTimerRef = useRef(null)
  const fileRef = useRef(null)
  const touchStartRef = useRef(null)
  const onSaveJournalRef = useRef(onSaveJournal)
  const onDirtyChangeRef = useRef(onDirtyChange)
  draftRef.current = draft
  activeDateRef.current = activeDate
  onSaveJournalRef.current = onSaveJournal
  onDirtyChangeRef.current = onDirtyChange

  // Keep lock state aligned if PIN toggled off elsewhere
  useEffect(() => {
    if (!prefs.pinEnabled) {
      setUnlocked(true)
      setPinPromptOpen(false)
    }
  }, [prefs.pinEnabled])

  // Auto-update cover sky for sunrise, afternoon, sunset & night
  useEffect(() => {
    const syncPeriod = () => {
      const next = getCoverTimePeriod()
      setCoverPeriod((cur) => (cur === next ? cur : next))
    }
    const timer = window.setInterval(syncPeriod, 60_000)
    window.addEventListener('focus', syncPeriod)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', syncPeriod)
    }
  }, [])

  // Escape closes PIN unlock popup
  useEffect(() => {
    if (!pinPromptOpen) return undefined
    const onKey = (event) => {
      if (event.key === 'Escape') {
        setPinPromptOpen(false)
        setPinEntry('')
        setPinError('')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [pinPromptOpen])

  // Sync sticky notes from props/cloud only when not actively editing a note
  useEffect(() => {
    if (notesDirtyRef.current) return
    setNotes(Array.isArray(safeJournal.notes) ? safeJournal.notes : [])
  }, [safeJournal.notes])

  const commitNotes = useCallback((nextNotes) => {
    window.clearTimeout(notesTimerRef.current)
    notesTimerRef.current = null
    notesDirtyRef.current = false
    const result = onSaveJournalRef.current?.((current) => ({
      ...(current || defaultJournal),
      notes: nextNotes,
    }))
    if (result && result.ok === false) {
      setNoteSaveMsg('Not saved')
      return false
    }
    setNoteSaveMsg('Saved')
    return true
  }, [])

  const scheduleNotesSave = useCallback((nextNotes) => {
    notesRef.current = nextNotes
    notesDirtyRef.current = true
    setNoteSaveMsg('Saving…')
    window.clearTimeout(notesTimerRef.current)
    notesTimerRef.current = window.setTimeout(() => {
      commitNotes(notesRef.current)
    }, 450)
  }, [commitNotes])

  const addStickyNote = (colorId = null) => {
    const pick = colorId || STICKY_COLORS[notesRef.current.length % STICKY_COLORS.length].id
    const newNote = {
      id: `sn-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      text: '',
      color: pick,
      pinned: false,
      updatedAt: new Date().toISOString(),
    }
    const next = [newNote, ...notesRef.current].slice(0, 40)
    setNotes(next)
    notesRef.current = next
    commitNotes(next)
  }

  const updateStickyNote = (id, patch, immediate = false) => {
    const next = notesRef.current.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: new Date().toISOString() } : n))
    setNotes(next)
    notesRef.current = next
    if (immediate) commitNotes(next)
    else scheduleNotesSave(next)
  }

  const deleteStickyNote = (id) => {
    const next = notesRef.current.filter((n) => n.id !== id)
    setNotes(next)
    notesRef.current = next
    commitNotes(next)
  }

  // Load device photos from IndexedDB whenever active entry's photoIds change
  useEffect(() => {
    let active = true
    const ids = draft.photoIds || []
    if (!ids.length) { setPhotoUrls({}); return undefined }
    Promise.all(ids.map(async (id) => [id, await idbGetPhoto(id).catch(() => '')]))
      .then((pairs) => {
        if (!active) return
        const map = {}
        pairs.forEach(([id, url]) => { if (url) map[id] = url })
        setPhotoUrls(map)
      })
    return () => { active = false }
  }, [draft.photoIds.join(',')])

  // Sync incoming cloud/external entry ONLY when current page is NOT dirty!
  useEffect(() => {
    if (dirtyRef.current) return
    const next = entries[activeDate]
    setDraft(next ? { ...emptyEntry(), ...next, gratitude: [...(next.gratitude || ['', '', ''])] } : emptyEntry())
  }, [entries[activeDate], activeDate])

  const markDirty = useCallback((isDirty) => {
    dirtyRef.current = isDirty
    onDirtyChangeRef.current?.(isDirty ? activeDateRef.current : null)
  }, [])

  const flushSave = useCallback((overrideDate, overrideDraft) => {
    window.clearTimeout(saveTimerRef.current)
    saveTimerRef.current = null
    const dateToSave = overrideDate || activeDateRef.current
    const dataToSave = overrideDraft || draftRef.current
    if (!overrideDraft && !dirtyRef.current) return true
    const cleaned = {
      ...dataToSave,
      updatedAt: new Date().toISOString(),
    }
    const empty = isEntryEmpty(cleaned)
    const result = onSaveJournalRef.current?.((current) => {
      const cur = current || defaultJournal
      const nextEntries = { ...(cur.entries || {}) }
      if (empty) delete nextEntries[dateToSave]
      else nextEntries[dateToSave] = cleaned
      return { ...cur, entries: nextEntries }
    })
    // Wait for explicit { ok } result from saveData; never show "Saved" on failure.
    if (result && result.ok === false) {
      setSaveState('error')
      setSaveErr(result.error || 'Could not save to device storage.')
      return false
    }
    markDirty(false)
    setSaveState('saved')
    setSaveErr('')
    return true
  }, [markDirty])

  const scheduleSave = useCallback((nextDraft) => {
    draftRef.current = nextDraft
    markDirty(true)
    setSaveState('saving')
    setSaveErr('')
    window.clearTimeout(saveTimerRef.current)
    saveTimerRef.current = window.setTimeout(() => {
      flushSave(activeDateRef.current, draftRef.current)
    }, 800)
  }, [flushSave, markDirty])

  const patchDraft = useCallback((patch) => {
    const next = typeof patch === 'function' ? patch(draftRef.current) : { ...draftRef.current, ...patch }
    setDraft(next)
    scheduleSave(next)
  }, [scheduleSave])

  // Flush on page hide / tab switch / unmount
  useEffect(() => {
    const flushNow = () => {
      if (dirtyRef.current) flushSave()
      if (notesDirtyRef.current) commitNotes(notesRef.current)
    }
    const onVis = () => { if (document.visibilityState === 'hidden') flushNow() }
    document.addEventListener('visibilitychange', onVis)
    window.addEventListener('pagehide', flushNow)
    return () => {
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener('pagehide', flushNow)
      flushNow()
      window.clearTimeout(flipTimerRef.current)
      window.clearTimeout(notesTimerRef.current)
    }
  }, [flushSave, commitNotes])

  const navigateToDate = useCallback((targetDate, dirHint = null) => {
    const clamped = clampDate2027(targetDate)
    if (dirtyRef.current) flushSave()
    if (clamped === activeDateRef.current && mode === 'daily') return
    const prevDate = activeDateRef.current
    const prevDraft = draftRef.current
    const dir = dirHint || (clamped >= prevDate ? 'next' : 'prev')
    const targetEntry = entries[clamped]
    const nextDraft = targetEntry ? { ...emptyEntry(), ...targetEntry, gratitude: [...(targetEntry.gratitude || ['', '', ''])] } : emptyEntry()
    const defaultPaper = prefs.paper || 'ruled'
    if (mode === 'daily') {
      const fromSnap = buildFlipSnapshot(prevDate, prevDraft, habits, records, sleepLogs, defaultPaper)
      const toSnap = buildFlipSnapshot(clamped, nextDraft, habits, records, sleepLogs, defaultPaper)
      flipSeqRef.current += 1
      const id = flipSeqRef.current
      const isNarrow = typeof window !== 'undefined' && window.innerWidth <= 820
      const durationMs = isNarrow ? 500 : 760
      setFlipAnim({ id, dir, from: fromSnap, to: toSnap, isNarrow })
      window.clearTimeout(flipTimerRef.current)
      flipTimerRef.current = window.setTimeout(() => setFlipAnim(null), durationMs)
    }
    activeDateRef.current = clamped
    draftRef.current = nextDraft
    setActiveDate(clamped)
    setDraft(nextDraft)
    setCalMonth(Number(clamped.slice(5, 7)) - 1)
    setMode('daily')
    setSaveState('idle')
    setPhotoError('')
  }, [entries, flushSave, mode, prefs.paper, habits, records, sleepLogs])

  const turnPage = useCallback((delta) => {
    const next = shiftDate(activeDateRef.current, delta)
    if (next === activeDateRef.current) return
    navigateToDate(next, delta > 0 ? 'next' : 'prev')
  }, [navigateToDate])

  // Keyboard arrows turn pages ONLY when NOT typing
  useEffect(() => {
    if (!isOpen || !unlocked || mode !== 'daily') return undefined
    const onKey = (event) => {
      if (isTypingTarget(document.activeElement) || pinModalOpen || zoomPhoto) return
      if (event.key === 'ArrowRight') { event.preventDefault(); turnPage(1) }
      if (event.key === 'ArrowLeft') { event.preventDefault(); turnPage(-1) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isOpen, unlocked, mode, pinModalOpen, zoomPhoto, turnPage])

  const handleOpenCover = () => {
    if (prefs.pinEnabled && !unlocked) {
      setPinEntry('')
      setPinError('')
      setPinPromptOpen(true)
      return
    }
    setIsOpen(true)
  }

  const handleUnlockPin = async (event) => {
    event.preventDefault()
    const hashed = await hashPin(pinEntry)
    if (hashed === prefs.pinHash) {
      setUnlocked(true)
      setPinPromptOpen(false)
      setPinEntry('')
      setPinError('')
      setIsOpen(true)
    } else {
      setPinError('Incorrect PIN. Please try again.')
      setPinEntry('')
    }
  }

  const handleTouchStart = (event) => {
    const touch = event.touches?.[0]
    if (!touch || isTypingTarget(event.target)) return
    touchStartRef.current = { x: touch.clientX, y: touch.clientY }
  }
  const handleTouchEnd = (event) => {
    const start = touchStartRef.current
    touchStartRef.current = null
    if (!start || mode !== 'daily') return
    const touch = event.changedTouches?.[0]
    if (!touch) return
    const dx = touch.clientX - start.x
    const dy = touch.clientY - start.y
    if (Math.abs(dx) > 62 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      turnPage(dx < 0 ? 1 : -1)
    }
  }

  // Style resolution (entry overrides prefs; save ink NAME, never hex)
  const resolvedTheme = resolveTheme(prefs.theme, appTheme)
  const activeFontId = draft.font || prefs.font || 'Caveat'
  const activeFont = JOURNAL_FONTS.find((f) => f.id === activeFontId) || JOURNAL_FONTS[0]
  const activeSize = draft.size || prefs.size || 'medium'
  const activeInkName = draft.ink || prefs.ink || 'Graphite'
  const activeInk = JOURNAL_INKS.find((i) => i.name === activeInkName) || JOURNAL_INKS[0]
  const activeInkHex = resolvedTheme.isDark ? activeInk.dark : activeInk.light
  const activePaper = draft.paper || prefs.paper || 'ruled'

  const lineHeightMap = { small: 30, medium: 36, large: 42 }
  const baseFontPxMap = { small: 16, medium: 19, large: 22 }
  const lineH = lineHeightMap[activeSize] || 36
  const fontPx = Math.round((baseFontPxMap[activeSize] || 19) * activeFont.scale)
  const activeFontWeight = FONT_WEIGHTS[activeFont.id] || 400

  const handleSetDefaultStyle = () => {
    const result = onSaveJournalRef.current?.((current) => ({
      ...(current || defaultJournal),
      prefs: {
        ...((current && current.prefs) || defaultJournal.prefs),
        font: activeFont.id,
        size: activeSize,
        ink: activeInk.name,
        paper: activePaper,
      },
    }))
    if (result && result.ok === false) { setSaveState('error'); setSaveErr(result.error) }
    else setSaveState('saved')
  }

  const handleThemeSelect = (themeId) => {
    onSaveJournalRef.current?.((current) => ({
      ...(current || defaultJournal),
      prefs: { ...((current && current.prefs) || defaultJournal.prefs), theme: themeId },
    }))
    setThemeOpen(false)
  }

  // Tags
  const addTag = (event) => {
    event?.preventDefault()
    const clean = tagInput.trim().replace(/^#/, '').slice(0, 28)
    if (!clean || draft.tags.includes(clean) || draft.tags.length >= 12) return
    patchDraft({ tags: [...draft.tags, clean] })
    setTagInput('')
  }

  // Photos (IndexedDB, device-only, resized to 1200px)
  const handlePhotoUpload = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (draft.photoIds.length >= 2) {
      setPhotoError('Maximum 2 photos per page.')
      return
    }
    setPhotoBusy(true)
    setPhotoError('')
    try {
      const resized = await resizePhotoTo1200(file)
      const id = `jp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
      await idbPutPhoto(id, resized)
      patchDraft({ photoIds: [...draft.photoIds, id] })
    } catch (err) {
      setPhotoError(err?.message || 'Could not attach that photo.')
    } finally {
      setPhotoBusy(false)
    }
  }
  const removePhoto = async (photoId) => {
    await idbDeletePhoto(photoId)
    patchDraft({ photoIds: draft.photoIds.filter((id) => id !== photoId) })
  }

  const handleDeleteEntry = async () => {
    if (!window.confirm(`Delete your journal entry for ${formatDateHeading(activeDate).short}? This removes its text and photos.`)) return
    const ids = [...(draft.photoIds || [])]
    await Promise.all(ids.map((id) => idbDeletePhoto(id)))
    const blank = emptyEntry()
    setDraft(blank)
    draftRef.current = blank
    window.clearTimeout(saveTimerRef.current)
    onSaveJournalRef.current?.((current) => {
      const nextEntries = { ...((current && current.entries) || {}) }
      delete nextEntries[activeDate]
      return { ...(current || defaultJournal), entries: nextEntries }
    })
    markDirty(false)
    setSaveState('idle')
  }

  // Stats across entries
  const journalStats = useMemo(() => {
    const allKeys = Object.keys(entries).filter((k) => !isEntryEmpty(entries[k]))
    const totalWords = allKeys.reduce((sum, k) => sum + entryWordCount(entries[k]), 0)
    return {
      entryCount: allKeys.length,
      wordCount: totalWords,
      streak: computeWritingStreak(entries),
    }
  }, [entries])

  // Contents filtering & search (word, tag, bookmark, favorite)
  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return Object.entries(entries)
      .filter(([, e]) => !isEntryEmpty(e))
      .filter(([, e]) => (listFilter === 'bookmark' ? e.bookmark : listFilter === 'favorite' ? e.favorite : true))
      .filter(([key, e]) => {
        if (!q) return true
        const hay = `${key} ${e.title} ${e.body} ${(e.tags || []).join(' ')} ${(e.gratitude || []).join(' ')}`.toLowerCase()
        return hay.includes(q)
      })
      .sort((a, b) => b[0].localeCompare(a[0]))
  }, [entries, searchQuery, listFilter])

  // Day's habits & sleep (auto-synced with Dashboard records)
  const dayHabits = useMemo(
    () => habits.filter((h) => h.active && habitHasStarted(h, activeDate)),
    [habits, activeDate],
  )
  const dayDoneIds = records[activeDate] || []
  const dayHabitsDoneCount = dayHabits.filter((h) => dayDoneIds.includes(h.id)).length
  const dayHabitsPct = dayHabits.length ? Math.round((dayHabitsDoneCount / dayHabits.length) * 100) : 0
  const daySleep = useMemo(
    () => sleepLogs.filter((log) => log.date === activeDate),
    [sleepLogs, activeDate],
  )

  const heading = formatDateHeading(activeDate)
  const contrast = THEME_CONTRAST[resolvedTheme.id] || THEME_CONTRAST.sage
  const bookStyle = {
    '--j-paper': resolvedTheme.paper,
    '--j-cover': resolvedTheme.cover,
    '--j-accent': resolvedTheme.accent,
    '--j-accent-text': contrast.accentText,
    '--j-cover-text': contrast.coverText,
    '--j-cover-year': contrast.coverYear,
    '--j-ink': activeInkHex,
    '--j-font': activeFont.family,
    '--j-font-px': `${fontPx}px`,
    '--j-font-weight': activeFontWeight,
    '--j-line-h': `${lineH}px`,
    '--j-text': contrast.text,
    '--j-muted': contrast.muted,
    '--j-rule': contrast.rule,
    '--j-surface': contrast.surface,
  }

  // Month calendar grid for 2027
  const calDays = useMemo(() => {
    const daysInMonth = new Date(2027, calMonth + 1, 0).getDate()
    const offset = (new Date(2027, calMonth, 1).getDay() + 6) % 7
    const cells = Array.from({ length: offset }, () => null)
    for (let d = 1; d <= daysInMonth; d += 1) cells.push(dateKey(2027, calMonth, d))
    return cells
  }, [calMonth])

  // ── CLOSED HARDCOVER + STICKY NOTES VIEW ──
  const sortedNotes = useMemo(
    () => [...notes].sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned))),
    [notes],
  )

  if (!isOpen) {
    return <div className={`journal-wrap ${resolvedTheme.isDark ? 'is-dark-paper' : ''} theme-${resolvedTheme.id}`} style={bookStyle}>
      <div className="journal-stats-strip" aria-label="Journal summary">
        <span><Flame size={13} /> <b>{journalStats.streak}</b> day streak</span>
        <span><NotebookPen size={13} /> <b>{journalStats.entryCount}</b> {journalStats.entryCount === 1 ? 'entry' : 'entries'}</span>
        <span><BookOpen size={13} /> <b>{journalStats.wordCount.toLocaleString()}</b> words</span>
        <span><StickyNote size={13} /> <b>{notes.length}</b> {notes.length === 1 ? 'note' : 'notes'}</span>
      </div>

      <div className="journal-landing-grid">
        {/* LEFT SIDE: Hardcover Journal (time-of-day cover + PIN popup) */}
        <section className="journal-cover-col" aria-label="2027 Journal cover">
          <button
            type="button"
            className={`journal-hardcover cover-${coverPeriod}`}
            onClick={handleOpenCover}
            aria-label={prefs.pinEnabled && !unlocked ? 'Unlock and open My 2027 Journal' : 'Open My 2027 Journal'}
          >
            <span className="j-cover-sky" aria-hidden="true">
              <CoverSkyArt period={coverPeriod} />
              <span className="j-cover-corner-scrim" />
            </span>
            {resolvedTheme.id === 'web' && <WebLineSvg className="j-cover-web" />}
            <span className="j-cover-frame" aria-hidden="true" />
            <span className="j-cover-spine" aria-hidden="true">
              <i className="j-spine-rib top" />
              <i className="j-spine-rib bot" />
            </span>
            <span className="j-cover-hinge" aria-hidden="true" />
            <span className="j-cover-edges" aria-hidden="true" />
            <span className="j-cover-bottom-edge" aria-hidden="true" />
            <span className="j-cover-band" aria-hidden="true" />
            {prefs.pinEnabled && !unlocked && (
              <span className="j-cover-lock-badge" aria-hidden="true" title="PIN protected">
                <Lock size={12} />
              </span>
            )}
            <span className="j-cover-content">
              <span className="j-cover-year">2027 · {COVER_PERIOD_META[coverPeriod].label}</span>
              <strong>My 2027 Journal</strong>
              <span className="j-cover-rule" />
              <small>{displayName}</small>
            </span>
          </button>
        </section>

        {/* RIGHT SIDE: Sticky Notes */}
        <section className="card j-sticky-section" aria-label="Sticky notes">
          <div className="j-sticky-head">
            <div>
              <span className="section-kicker"><StickyNote size={12} /> QUICK NOTES</span>
              <h2>Sticky notes</h2>
              <p>Jot reminders, ideas, or thoughts right beside your journal.</p>
            </div>
            <div className="j-sticky-actions">
              {noteSaveMsg && <span className={`j-sticky-status ${noteSaveMsg === 'Not saved' ? 'err' : ''}`} role="status">{noteSaveMsg}</span>}
              <button type="button" className="button-primary j-add-note-btn" disabled={notes.length >= 40} onClick={() => addStickyNote()}>
                <Plus size={14} /> Add note
              </button>
            </div>
          </div>

          {sortedNotes.length > 0 ? (
            <div className="j-sticky-grid">
              {sortedNotes.map((note, idx) => {
                const swatch = STICKY_COLORS.find((c) => c.id === note.color) || STICKY_COLORS[0]
                const tilt = ((idx % 4) - 1.5) * 0.7
                return (
                  <article
                    key={note.id}
                    className={`j-sticky-card ${note.pinned ? 'is-pinned' : ''}`}
                    style={{ '--note-bg': swatch.bg, '--note-tape': swatch.tape, '--note-tilt': `${tilt}deg` }}
                  >
                    <span className="j-sticky-tape" aria-hidden="true" />
                    <div className="j-sticky-card-top">
                      <div className="j-sticky-colors" role="radiogroup" aria-label="Sticky note color">
                        {STICKY_COLORS.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            role="radio"
                            aria-checked={note.color === c.id}
                            aria-label={c.label}
                            title={c.label}
                            className={`j-sticky-dot ${note.color === c.id ? 'active' : ''}`}
                            style={{ background: c.bg }}
                            onClick={() => updateStickyNote(note.id, { color: c.id }, true)}
                          />
                        ))}
                      </div>
                      <div className="j-sticky-card-btns">
                        <button
                          type="button"
                          className={`j-sticky-icon ${note.pinned ? 'pinned' : ''}`}
                          aria-pressed={Boolean(note.pinned)}
                          aria-label={note.pinned ? 'Unpin note' : 'Pin note'}
                          title={note.pinned ? 'Unpin note' : 'Pin to top'}
                          onClick={() => updateStickyNote(note.id, { pinned: !note.pinned }, true)}
                        >
                          <Pin size={12} fill={note.pinned ? 'currentColor' : 'none'} />
                        </button>
                        <button
                          type="button"
                          className="j-sticky-icon delete"
                          aria-label="Delete sticky note"
                          title="Delete note"
                          onClick={() => deleteStickyNote(note.id)}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                    <textarea
                      className="j-sticky-textarea"
                      value={note.text}
                      maxLength={800}
                      placeholder="Write a quick note…"
                      aria-label="Sticky note text"
                      onChange={(e) => updateStickyNote(note.id, { text: e.target.value })}
                      onBlur={() => { if (notesDirtyRef.current) commitNotes(notesRef.current) }}
                    />
                  </article>
                )
              })}
            </div>
          ) : (
            <div className="j-sticky-empty">
              <span className="j-sticky-empty-icon"><StickyNote size={22} /></span>
              <b>No sticky notes yet</b>
              <span>Pin quick reminders, to-dos, or quotes next to your journal.</span>
              <div className="j-sticky-quick-colors">
                {STICKY_COLORS.map((c) => (
                  <button key={c.id} type="button" style={{ background: c.bg }} onClick={() => addStickyNote(c.id)} aria-label={`Create ${c.label} note`}>
                    <Plus size={12} />
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* PIN Entry Popup Modal (opens when clicking a locked journal cover) */}
      {pinPromptOpen && (
        <div
          className="modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setPinPromptOpen(false)
              setPinEntry('')
              setPinError('')
            }
          }}
        >
          <div className="modal-shell j-pin-modal-shell" role="dialog" aria-modal="true" aria-label="Unlock Journal">
            <form className="modal-content j-pin-modal" onSubmit={handleUnlockPin}>
              <div className="modal-header">
                <div>
                  <span className="section-kicker"><Lock size={11} /> PRIVACY COVER</span>
                  <h2>Enter journal PIN</h2>
                </div>
                <button
                  type="button"
                  className="modal-close"
                  aria-label="Close PIN prompt"
                  onClick={() => { setPinPromptOpen(false); setPinEntry(''); setPinError('') }}
                >
                  <X size={17} />
                </button>
              </div>
              <p className="modal-intro">Privacy cover only — not encryption.</p>
              <label className="form-label">
                4–6 digit PIN
                <input
                  type="password"
                  inputMode="numeric"
                  pattern="\d{4,6}"
                  maxLength={6}
                  className="j-pin-modal-input"
                  value={pinEntry}
                  onChange={(e) => { setPinEntry(e.target.value.replace(/\D/g, '')); setPinError('') }}
                  placeholder="••••"
                  aria-label="Enter journal PIN"
                  autoFocus
                />
              </label>
              {pinError && <div className="j-pin-error" role="alert">{pinError}</div>}
              <div className="modal-actions">
                <button type="button" className="button-quiet" onClick={() => { setPinPromptOpen(false); setPinEntry(''); setPinError('') }}>Cancel</button>
                <button type="submit" className="button-primary"><Unlock size={14} /> Open journal</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  }

  return <div className={`journal-wrap ${resolvedTheme.isDark ? 'is-dark-paper' : ''} theme-${resolvedTheme.id}`} style={bookStyle}>
    {/* Top Toolbar */}
    <header className="journal-toolbar no-print" aria-label="Journal controls">
      <div className="j-tb-left">
        <button type="button" className="j-tb-btn" onClick={() => { if (dirtyRef.current) flushSave(); setIsOpen(false) }} aria-label="Close book cover" title="Close journal cover">
          <BookOpen size={14} /> <span>Cover</span>
        </button>
        <button type="button" className={`j-tb-btn ${mode === 'contents' ? 'active' : ''}`} onClick={() => { if (dirtyRef.current) flushSave(); setMode(mode === 'contents' ? 'daily' : 'contents') }} aria-label="Contents and search">
          <Search size={14} /> <span>Contents</span>
        </button>
        <button type="button" className={`j-tb-btn ${mode === 'calendar' ? 'active' : ''}`} onClick={() => { if (dirtyRef.current) flushSave(); setMode(mode === 'calendar' ? 'daily' : 'calendar') }} aria-label="Month calendar">
          <Calendar size={14} /> <span>Calendar</span>
        </button>
      </div>

      <div className="j-tb-center">
        <span className="j-mini-stat"><Flame size={12} /> {journalStats.streak}d</span>
        <span className="j-mini-stat">{journalStats.entryCount} entries</span>
        <span className="j-mini-stat">{journalStats.wordCount.toLocaleString()} words</span>
        <span className={`j-save-pill state-${saveState}`} role="status" aria-live="polite">
          {saveState === 'saving' && 'Saving…'}
          {saveState === 'saved' && <><Check size={11} /> Saved</>}
          {saveState === 'error' && <span title={saveErr}>Not saved</span>}
        </span>
      </div>

      <div className="j-tb-right">
        <button type="button" className={`j-tb-btn ${styleOpen ? 'active' : ''}`} onClick={() => { setStyleOpen((v) => !v); setThemeOpen(false) }} aria-expanded={styleOpen} aria-label="Writing style toolbar">
          <Type size={14} /> <span>Style</span>
        </button>
        <button type="button" className={`j-tb-btn ${themeOpen ? 'active' : ''}`} onClick={() => { setThemeOpen((v) => !v); setStyleOpen(false) }} aria-expanded={themeOpen} aria-label="Journal themes">
          <Palette size={14} /> <span>Theme</span>
        </button>
        <button type="button" className="j-tb-btn icon-only" onClick={() => setPinModalOpen(true)} aria-label="Privacy cover PIN settings" title="PIN privacy cover">
          {prefs.pinEnabled ? <Lock size={14} /> : <Unlock size={14} />}
        </button>
      </div>
    </header>

    {saveState === 'error' && <div className="j-error-banner no-print" role="alert">
      Could not save to device storage: {saveErr}. Your changes remain open in this tab.
    </div>}

    {/* Writing Style Popover */}
    {styleOpen && <section className="j-drawer no-print" aria-label="Writing style">
      <div className="j-style-group">
        <label htmlFor="j-font-select">Font</label>
        <select id="j-font-select" value={activeFont.id} style={{ fontFamily: activeFont.family }} onChange={(e) => patchDraft({ font: e.target.value })}>
          {JOURNAL_FONTS.map((f) => <option key={f.id} value={f.id} style={{ fontFamily: f.family }}>{f.label}</option>)}
        </select>
        <div className="j-font-chips" role="group" aria-label="Preview fonts">
          {JOURNAL_FONTS.map((f) => (
            <button key={f.id} type="button" className={`j-font-chip ${activeFont.id === f.id ? 'selected' : ''}`} style={{ fontFamily: f.family }} onClick={() => patchDraft({ font: f.id })}>
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="j-style-row">
        <div className="j-style-group">
          <span>Size</span>
          <div className="j-seg" role="radiogroup" aria-label="Text size">
            {JOURNAL_SIZES.map((sz) => (
              <button key={sz} type="button" role="radio" aria-checked={activeSize === sz} className={activeSize === sz ? 'selected' : ''} onClick={() => patchDraft({ size: sz })}>
                {sz.charAt(0).toUpperCase() + sz.slice(1)}
              </button>
            ))}
          </div>
        </div>

        <div className="j-style-group">
          <span>Paper</span>
          <div className="j-seg" role="radiogroup" aria-label="Paper style">
            {JOURNAL_PAPERS.map((p) => (
              <button key={p} type="button" role="radio" aria-checked={activePaper === p} className={activePaper === p ? 'selected' : ''} onClick={() => patchDraft({ paper: p })}>
                {p.charAt(0).toUpperCase() + p.slice(1)}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="j-style-row">
        <div className="j-style-group">
          <span>Ink — {activeInk.name}</span>
          <div className="j-ink-row" role="radiogroup" aria-label="Ink colour">
            {JOURNAL_INKS.map((ink) => (
              <button
                key={ink.name}
                type="button"
                role="radio"
                aria-checked={activeInk.name === ink.name}
                aria-label={`${ink.name} ink`}
                title={ink.name}
                className={`j-ink-swatch ${activeInk.name === ink.name ? 'selected' : ''}`}
                style={{ background: resolvedTheme.isDark ? ink.dark : ink.light }}
                onClick={() => patchDraft({ ink: ink.name })}
              />
            ))}
          </div>
        </div>

        <button type="button" className="button-quiet outlined j-default-btn" onClick={handleSetDefaultStyle}>
          <Check size={13} /> Set as my default
        </button>
      </div>

      <div className="j-style-group">
        <span>Page templates</span>
        <div className="j-template-row" role="group" aria-label="Apply journal template">
          {JOURNAL_TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              className="j-font-chip j-template-chip"
              onClick={() => {
                if (draft.body.trim() && tpl.body && !window.confirm(`Append the “${tpl.label}” template to today’s page?`)) return
                patchDraft({
                  title: draft.title.trim() ? draft.title : tpl.title,
                  body: tpl.body ? (draft.body.trim() ? `${draft.body.trim()}\n\n${tpl.body}` : tpl.body) : draft.body,
                })
                setStyleOpen(false)
              }}
            >
              {tpl.label}
            </button>
          ))}
        </div>
      </div>
    </section>}

    {/* Theme Picker Popover */}
    {themeOpen && <section className="j-drawer no-print" aria-label="Journal themes">
      <div className="j-theme-grid" role="radiogroup" aria-label="Journal theme">
        {JOURNAL_THEMES.map((t) => (
          <button key={t.id} type="button" role="radio" aria-checked={prefs.theme === t.id} className={`j-theme-card ${prefs.theme === t.id ? 'selected' : ''}`} onClick={() => handleThemeSelect(t.id)}>
            <span className="j-theme-swatch">
              <i style={{ background: t.paper }} />
              <i style={{ background: t.cover }} />
              <i style={{ background: t.accent }} />
            </span>
            <b>{t.label}</b>
          </button>
        ))}
      </div>
    </section>}

    {/* Mobile single-page toggle */}
    {mode === 'daily' && <div className="j-mobile-toggle no-print" role="tablist" aria-label="Choose journal page">
      <button type="button" role="tab" aria-selected={mobileSide === 'left'} className={mobileSide === 'left' ? 'selected' : ''} onClick={() => setMobileSide('left')}>
        Daily Check-in
      </button>
      <button type="button" role="tab" aria-selected={mobileSide === 'right'} className={mobileSide === 'right' ? 'selected' : ''} onClick={() => setMobileSide('right')}>
        Writing Page
      </button>
    </div>}

    {/* OPEN BOOK STAGE */}
    <div className="journal-book-stage no-print" onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
      <button type="button" className="j-nav-arrow prev" disabled={mode === 'daily' && activeDate <= MIN_DATE} onClick={() => turnPage(-1)} aria-label="Previous day">
        <ChevronLeft size={20} />
      </button>

      <div className={`journal-spread mode-${mode} mobile-${mobileSide}`}>
        {resolvedTheme.id === 'web' && <>
          <WebLineSvg className="j-page-web tl" />
          <WebLineSvg className="j-page-web br" />
        </>}
        <span className="j-stack-edge left" aria-hidden="true" />
        <span className="j-stack-edge right" aria-hidden="true" />
        <span className="j-gutter-shadow" aria-hidden="true" />
        {draft.bookmark && <span className="j-spread-ribbon" aria-hidden="true" />}

        {/* Realistic 3D Page Turn Overlay (keeps real editable pages flat & razor-sharp) */}
        {flipAnim && mode === 'daily' && <div key={flipAnim.id} className={`j-flip-layer dir-${flipAnim.dir}`} aria-hidden="true">
          {!flipAnim.isNarrow && flipAnim.dir === 'next' && <>
            <div className="j-under-cover side-left"><FlipLeftPreview snap={flipAnim.from} /></div>
            <div className="j-cast-shadow side-right" />
            <div className="j-cast-shadow side-left" />
          </>}
          {!flipAnim.isNarrow && flipAnim.dir === 'prev' && <>
            <div className="j-under-cover side-right"><FlipRightPreview snap={flipAnim.from} /></div>
            <div className="j-cast-shadow side-left" />
            <div className="j-cast-shadow side-right" />
          </>}
          <div className={`j-flip-sheet dir-${flipAnim.dir} ${flipAnim.isNarrow ? 'is-single' : ''}`}>
            <div className="j-flip-face front">
              {flipAnim.isNarrow
                ? (mobileSide === 'left' ? <FlipLeftPreview snap={flipAnim.from} /> : <FlipRightPreview snap={flipAnim.from} />)
                : (flipAnim.dir === 'next' ? <FlipRightPreview snap={flipAnim.from} /> : <FlipLeftPreview snap={flipAnim.from} />)}
              <span className="j-face-shade" />
              <span className="j-face-sheen" />
            </div>
            <div className="j-flip-face back">
              {flipAnim.isNarrow
                ? (mobileSide === 'left' ? <FlipLeftPreview snap={flipAnim.to} /> : <FlipRightPreview snap={flipAnim.to} />)
                : (flipAnim.dir === 'next' ? <FlipLeftPreview snap={flipAnim.to} /> : <FlipRightPreview snap={flipAnim.to} />)}
              <span className="j-face-shade" />
              <span className="j-face-sheen" />
            </div>
          </div>
        </div>}

        {/* ── MODE 1: CONTENTS & SEARCH ── */}
        {mode === 'contents' && <div className="j-full-spread j-contents-view">
          <div className="j-panel-head">
            <div>
              <span className="j-kicker">TABLE OF CONTENTS</span>
              <h2>Your 2027 Entries</h2>
            </div>
            <div className="j-head-actions">
              <button type="button" className="j-tb-btn" onClick={() => setMode('daily')}>Back to page</button>
            </div>
          </div>

          <div className="j-search-bar">
            <label className="j-search-input">
              <Search size={14} />
              <input type="search" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search words or #tags…" aria-label="Search journal entries" />
            </label>
            <div className="j-seg">
              <button type="button" className={listFilter === 'all' ? 'selected' : ''} onClick={() => setListFilter('all')}>All</button>
              <button type="button" className={listFilter === 'bookmark' ? 'selected' : ''} onClick={() => setListFilter('bookmark')}><Bookmark size={11} /> Bookmarked</button>
              <button type="button" className={listFilter === 'favorite' ? 'selected' : ''} onClick={() => setListFilter('favorite')}><Heart size={11} /> Favourites</button>
            </div>
          </div>

          <div className="j-contents-list">
            {filteredEntries.map(([key, e]) => {
              const h = formatDateHeading(key)
              return <button key={key} type="button" className="j-toc-row" onClick={() => navigateToDate(key)}>
                <span className="j-toc-dot" style={{ background: 'var(--j-accent-text)' }} aria-hidden="true" />
                <span className="j-toc-date">{h.short}</span>
                <span className="j-toc-body">
                  <b>{e.title || e.body.slice(0, 48) || 'Untitled page'}</b>
                  {e.tags?.length > 0 && <small>{e.tags.slice(0, 3).map((t) => `#${t}`).join(' ')}</small>}
                </span>
                <span className="j-toc-icons">
                  {e.bookmark && <Bookmark size={12} fill="currentColor" />}
                  {e.favorite && <Heart size={12} fill="currentColor" />}
                </span>
              </button>
            })}
            {!filteredEntries.length && <div className="j-empty-box">No entries match your filter yet. Start writing today’s page!</div>}
          </div>
        </div>}

        {/* ── MODE 2: MONTH CALENDAR ── */}
        {mode === 'calendar' && <div className="j-full-spread j-calendar-view">
          <div className="j-panel-head">
            <div>
              <span className="j-kicker">2027 CALENDAR</span>
              <h2>{MONTHS[calMonth]} 2027</h2>
            </div>
            <div className="j-head-actions">
              <button type="button" className="j-tb-btn icon-only" aria-label="Previous month" onClick={() => setCalMonth((m) => (m + 11) % 12)}><ChevronLeft size={15} /></button>
              <button type="button" className="j-tb-btn icon-only" aria-label="Next month" onClick={() => setCalMonth((m) => (m + 1) % 12)}><ChevronRight size={15} /></button>
              <button type="button" className="j-tb-btn" onClick={() => setMode('daily')}>Back</button>
            </div>
          </div>

          <div className="j-cal-grid">
            {WEEKDAYS_SHORT.map((w) => <span className="j-cal-head" key={w}>{w}</span>)}
            {calDays.map((iso, idx) => {
              if (!iso) return <span key={`b-${idx}`} className="j-cal-blank" />
              const entry = entries[iso]
              const hasEntry = entry && !isEntryEmpty(entry)
              return <button
                key={iso}
                type="button"
                className={`j-cal-day ${iso === activeDate ? 'today' : ''} ${hasEntry ? 'has-entry' : ''}`}
                onClick={() => navigateToDate(iso)}
                aria-label={`${formatDateHeading(iso).short}${hasEntry ? ', has entry' : ''}`}
              >
                <span>{Number(iso.slice(-2))}</span>
                {hasEntry && <i className="j-mood-dot" style={{ background: 'var(--j-accent-text)' }} />}
                {entry?.bookmark && <b className="j-cal-mark" aria-hidden="true" />}
              </button>
            })}
          </div>
        </div>}

        {/* ── MODE 3: DAILY TWO-PAGE SPREAD ── */}
        {mode === 'daily' && <>
          {/* LEFT PAGE */}
          <section className="journal-page page-left" aria-label="Daily check-in page">
            <button type="button" className="j-corner prev" onClick={() => turnPage(-1)} disabled={activeDate <= MIN_DATE} aria-label="Turn to previous day" title="Previous page" />

            <div className="j-date-head">
              <div className="j-date-num">{heading.dayNum}</div>
              <div className="j-date-meta">
                <b>{heading.weekday}</b>
                <span>{heading.monthYear}</span>
              </div>
              <div className="j-page-flags">
                <button type="button" className={`j-flag-btn ${draft.bookmark ? 'lit' : ''}`} onClick={() => patchDraft({ bookmark: !draft.bookmark })} aria-pressed={draft.bookmark} aria-label="Bookmark page" title="Bookmark">
                  <Bookmark size={14} fill={draft.bookmark ? 'currentColor' : 'none'} />
                </button>
                <button type="button" className={`j-flag-btn fav ${draft.favorite ? 'lit' : ''}`} onClick={() => patchDraft({ favorite: !draft.favorite })} aria-pressed={draft.favorite} aria-label="Favourite page" title="Favourite">
                  <Heart size={14} fill={draft.favorite ? 'currentColor' : 'none'} />
                </button>
                {!isEntryEmpty(draft) && (
                  <button type="button" className="j-flag-btn danger" onClick={handleDeleteEntry} aria-label="Delete this entry" title="Delete entry">
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            </div>

            <div className="j-block">
              <span className="j-kicker">3 GRATITUDE LINES</span>
              <div className="j-gratitude">
                {[0, 1, 2].map((idx) => (
                  <label className="j-grat-line" key={idx}>
                    <span>{idx + 1}.</span>
                    <input
                      type="text"
                      value={draft.gratitude[idx] || ''}
                      placeholder="Something good today…"
                      onChange={(e) => {
                        const next = [...draft.gratitude]
                        next[idx] = e.target.value
                        patchDraft({ gratitude: next })
                      }}
                    />
                  </label>
                ))}
              </div>
            </div>

            <div className="j-block">
              <div className="j-habits-head">
                <span className="j-kicker">HABITS FOR THIS DAY</span>
                <span className="j-habits-sync-badge">{dayHabitsDoneCount} / {dayHabits.length} done</span>
              </div>
              {dayHabits.length > 0 && <div className="j-habits-progress" aria-hidden="true">
                <i style={{ width: `${dayHabitsPct}%` }} />
              </div>}
              <div className="j-habits-list">
                {dayHabits.map((h) => {
                  const done = dayDoneIds.includes(h.id)
                  const checkInk = isBrightHex(h.color) ? '#1c2420' : '#ffffff'
                  return <button key={h.id} type="button" className={`j-habit-item ${done ? 'done' : ''}`} onClick={() => toggleCell?.(activeDate, h.id)} aria-pressed={done}>
                    <i className="j-habit-check" style={done ? { background: h.color, borderColor: h.color, color: checkInk } : undefined}>
                      {done && <Check size={10} strokeWidth={3} />}
                    </i>
                    <span>{h.name}</span>
                    {done && <small className="j-habit-done-tag">Done</small>}
                  </button>
                })}
                {!dayHabits.length && <small className="j-muted-note">No active habits scheduled for this date.</small>}
              </div>
            </div>

            <div className="j-block j-sleep-block">
              <span className="j-kicker"><MoonStar size={11} /> SLEEP</span>
              {daySleep.length > 0 ? daySleep.map((log) => {
                const mins = Number(log.durationMinutes) || calcSleepMinutes(log.bedtime, log.wakeTime)
                return <div key={log.id} className="j-sleep-card">
                  <b>{formatDuration(mins)}</b>
                  <span>{formatTime12h(log.bedtime)} → {formatTime12h(log.wakeTime)}</span>
                  <small className="j-sleep-q">{log.quality}</small>
                </div>
              }) : <small className="j-muted-note">No sleep record logged for this day.</small>}
            </div>

            <div className="j-page-footer-num">Page {Math.max(1, Math.round((new Date(activeDate) - new Date('2027-01-01')) / 86400000) * 2 + 1)}</div>
          </section>

          {/* RIGHT PAGE */}
          <section className="journal-page page-right" aria-label="Writing page">
            <button type="button" className="j-corner next" onClick={() => turnPage(1)} disabled={activeDate >= MAX_DATE} aria-label="Turn to next day" title="Next page" />

            <div className="j-right-top">
              <input
                type="text"
                className="j-title-input"
                maxLength={140}
                value={draft.title}
                onFocus={() => { if (flipAnim) { window.clearTimeout(flipTimerRef.current); setFlipAnim(null) } }}
                onChange={(e) => patchDraft({ title: e.target.value })}
                placeholder="Title of today’s page…"
                aria-label="Entry title"
              />
            </div>

            <textarea
              className={`j-body-textarea paper-${activePaper}`}
              value={draft.body}
              onFocus={() => { if (flipAnim) { window.clearTimeout(flipTimerRef.current); setFlipAnim(null) } }}
              onChange={(e) => patchDraft({ body: e.target.value })}
              placeholder="Dear journal…"
              aria-label="Journal writing area"
              spellCheck
            />

            {/* Stickers stamped on this page */}
            {draft.stickers.length > 0 && <div className="j-stickers-on-page" aria-label="Page stickers">
              {draft.stickers.map((st, idx) => (
                <button
                  key={`${st}-${idx}`}
                  type="button"
                  className="j-sticker-stamp"
                  title="Click to remove sticker"
                  onClick={() => patchDraft({ stickers: draft.stickers.filter((_, i) => i !== idx) })}
                >
                  {st}
                </button>
              ))}
            </div>}

            {/* Photos (device-only IndexedDB, max 2) */}
            {(draft.photoIds.length > 0 || photoError) && <div className={`j-photos-row layout-${draft.photoLayout || 'polaroid'}`}>
              {draft.photoIds.map((id) => (
                <div className="j-photo-thumb" key={id}>
                  {photoUrls[id]
                    ? <img src={photoUrls[id]} alt="Journal memory" onClick={() => setZoomPhoto(photoUrls[id])} />
                    : <span className="j-photo-missing">Stored on other device</span>}
                  <button type="button" aria-label="Remove photo" onClick={() => removePhoto(id)}><X size={11} /></button>
                </div>
              ))}
              {draft.photoIds.length > 0 && (
                <div className="j-layout-toggle" role="radiogroup" aria-label="Photo layout">
                  {['polaroid', 'side', 'stack'].map((ly) => (
                    <button
                      key={ly}
                      type="button"
                      role="radio"
                      aria-checked={(draft.photoLayout || 'polaroid') === ly}
                      className={(draft.photoLayout || 'polaroid') === ly ? 'selected' : ''}
                      onClick={() => patchDraft({ photoLayout: ly })}
                    >
                      {ly}
                    </button>
                  ))}
                </div>
              )}
              {photoError && <small className="j-photo-err">{photoError}</small>}
            </div>}

            {stickerOpen && <div className="j-sticker-picker" role="group" aria-label="Add a decorative sticker">
              {JOURNAL_STICKERS.map((emoji) => {
                const count = draft.stickers.filter((s) => s === emoji).length
                return (
                  <button
                    key={emoji}
                    type="button"
                    className={count > 0 ? 'selected' : ''}
                    disabled={draft.stickers.length >= 6}
                    onClick={() => {
                      if (draft.stickers.length < 6) patchDraft({ stickers: [...draft.stickers, emoji] })
                    }}
                    aria-label={`Add ${emoji} sticker`}
                  >
                    {emoji}
                  </button>
                )
              })}
            </div>}

            {/* Tags, stickers & photo attach bar */}
            <div className="j-meta-bar">
              <form className="j-tag-form" onSubmit={addTag}>
                <Tag size={12} />
                <input type="text" value={tagInput} onChange={(e) => setTagInput(e.target.value)} placeholder="Add tag…" maxLength={28} aria-label="Add tag" />
              </form>
              <div className="j-meta-btns">
                <button type="button" className={`j-icon-pill ${stickerOpen ? 'active' : ''}`} onClick={() => setStickerOpen((v) => !v)} aria-expanded={stickerOpen} aria-label="Toggle stickers">
                  <span>✨ {draft.stickers.length}/6</span>
                </button>
                <input ref={fileRef} type="file" accept="image/*" hidden onChange={handlePhotoUpload} />
                <button type="button" className="j-icon-pill" disabled={photoBusy || draft.photoIds.length >= 2} onClick={() => fileRef.current?.click()} aria-label="Add photo (device only)">
                  <ImagePlus size={12} /> <span>{photoBusy ? '…' : `${draft.photoIds.length}/2`}</span>
                </button>
              </div>
            </div>

            <div className="j-tags-row">
              {draft.tags.map((t) => (
                <button key={t} type="button" className="j-tag-chip" onClick={() => patchDraft({ tags: draft.tags.filter((x) => x !== t) })}>
                  #{t} <X size={10} />
                </button>
              ))}
              <small className="j-device-note">Photos stay on this device</small>
            </div>

            <div className="j-page-footer-num right">Page {Math.max(2, Math.round((new Date(activeDate) - new Date('2027-01-01')) / 86400000) * 2 + 2)} · {countWords(draft.body)} words</div>
          </section>
        </>}
      </div>

      <button type="button" className="j-nav-arrow next" disabled={mode === 'daily' && activeDate >= MAX_DATE} onClick={() => turnPage(1)} aria-label="Next day">
        <ChevronRight size={20} />
      </button>
    </div>

    {/* Photo Zoom Lightbox */}
    {zoomPhoto && <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setZoomPhoto('')}>
      <div className="j-zoom-box" role="dialog" aria-modal="true" aria-label="Journal photo preview">
        <button type="button" className="modal-close" aria-label="Close photo" onClick={() => setZoomPhoto('')}><X size={17} /></button>
        <img src={zoomPhoto} alt="Journal memory enlarged" />
      </div>
    </div>}

    {/* PIN Privacy Cover Modal */}
    {pinModalOpen && <PinSettingsModal
      pinEnabled={prefs.pinEnabled}
      onClose={() => setPinModalOpen(false)}
      onSavePin={async (newPin) => {
        const pinHash = await hashPin(newPin)
        onSaveJournalRef.current?.((current) => ({
          ...(current || defaultJournal),
          prefs: { ...((current && current.prefs) || defaultJournal.prefs), pinEnabled: true, pinHash },
        }))
        setUnlocked(true)
        setPinModalOpen(false)
      }}
      onRemovePin={() => {
        onSaveJournalRef.current?.((current) => ({
          ...(current || defaultJournal),
          prefs: { ...((current && current.prefs) || defaultJournal.prefs), pinEnabled: false, pinHash: '' },
        }))
        setUnlocked(true)
        setPinModalOpen(false)
      }}
      onLockNow={() => {
        if (dirtyRef.current) flushSave()
        setUnlocked(false)
        setIsOpen(false)
        setPinModalOpen(false)
      }}
    />}
  </div>
}

function PinSettingsModal({ pinEnabled, onClose, onSavePin, onRemovePin, onLockNow }) {
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const submit = (e) => {
    e.preventDefault()
    if (!/^\d{4,6}$/.test(pin)) {
      setError('Please enter a 4 to 6 digit numeric PIN.')
      return
    }
    onSavePin(pin)
  }
  return <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
    <div className="modal-shell" role="dialog" aria-modal="true" aria-label="Journal PIN privacy cover">
      <form className="modal-content" onSubmit={submit}>
        <div className="modal-header">
          <div>
            <span className="section-kicker"><ShieldCheck size={11} /> PRIVACY COVER</span>
            <h2>Journal PIN lock</h2>
          </div>
          <button type="button" className="modal-close" aria-label="Close modal" onClick={onClose}><X size={17} /></button>
        </div>
        <p className="modal-intro"><strong>Note:</strong> This is a casual <strong>privacy cover, not encryption</strong>. It hides your journal screen until the PIN is entered.</p>
        <label className="form-label">{pinEnabled ? 'Set a new PIN (4–6 digits)' : 'Create a PIN (4–6 digits)'}
          <input type="password" inputMode="numeric" maxLength={6} className="j-pin-modal-input" value={pin} onChange={(e) => { setPin(e.target.value.replace(/\D/g, '')); setError('') }} placeholder="••••" autoFocus />
        </label>
        {error && <div className="j-pin-error" role="alert">{error}</div>}
        <div className="modal-actions j-pin-modal-actions">
          {pinEnabled && <>
            <button type="button" className="button-quiet outlined j-lock-now-btn" onClick={onLockNow}>
              <Lock size={13} /> Lock now
            </button>
            <button type="button" className="button-danger" onClick={onRemovePin}>Remove PIN</button>
          </>}
          <button type="button" className="button-quiet" onClick={onClose}>Cancel</button>
          <button type="submit" className="button-primary">{pinEnabled ? 'Update PIN' : 'Enable PIN'}</button>
        </div>
      </form>
    </div>
  </div>
}

function FlipLeftPreview({ snap }) {
  return <div className="j-flip-page-inner is-left">
    <div className="j-date-head">
      <div className="j-date-num">{snap.dayNum}</div>
      <div className="j-date-meta">
        <b>{snap.weekday}</b>
        <span>{snap.monthYear}</span>
      </div>
    </div>
    <div className="j-block">
      <span className="j-kicker">3 GRATITUDE LINES</span>
      <div className="j-gratitude">
        {[0, 1, 2].map((i) => <div className="j-grat-line j-fp-grat" key={i}>
          <span>{i + 1}.</span>
          <em>{snap.gratitude[i] || ''}</em>
        </div>)}
      </div>
    </div>
    <div className="j-block">
      <div className="j-habits-head">
        <span className="j-kicker">HABITS FOR THIS DAY</span>
        <span className="j-habits-sync-badge">{snap.habitsDone} / {snap.habitsTotal} done</span>
      </div>
      <div className="j-habits-list j-fp-habits">
        {snap.habits.map((h) => <div key={h.id} className={`j-habit-item ${h.done ? 'done' : ''}`}>
          <i className="j-habit-check" style={h.done ? { background: h.color, borderColor: h.color, color: isBrightHex(h.color) ? '#1c2420' : '#fff' } : undefined}>
            {h.done && <Check size={10} strokeWidth={3} />}
          </i>
          <span>{h.name}</span>
        </div>)}
      </div>
    </div>
    {snap.sleepLabel && <div className="j-block j-sleep-block">
      <span className="j-kicker"><MoonStar size={11} /> SLEEP</span>
      <div className="j-sleep-card"><b>{snap.sleepLabel}</b><span>{snap.sleepTimes}</span></div>
    </div>}
    <div className="j-page-footer-num">Page {snap.pageLeft}</div>
  </div>
}

function FlipRightPreview({ snap }) {
  return <div className="j-flip-page-inner is-right">
    <div className="j-right-top">
      <div className={`j-title-input j-fp-title ${snap.title ? '' : 'is-empty'}`}>{snap.title || 'Title of today’s page…'}</div>
    </div>
    <div className={`j-body-textarea j-fp-body paper-${snap.paper}`}>
      {snap.body || ''}
    </div>
    <div className="j-page-footer-num right">Page {snap.pageRight}</div>
  </div>
}

function CoverSkyArt({ period = 'afternoon' }) {
  const uid = useId().replace(/:/g, '')
  const skyGradId = `j-sky-${uid}`
  const sunGlowId = `j-glow-${uid}`
  const moonMaskId = `j-moon-${uid}`

  const palettes = {
    sunrise: {
      top: '#524b7c',
      mid: '#d9846d',
      bot: '#f8cc92',
      glow: '#ffe4a6',
      sun: '#fff1c1',
      sunY: 270,
      sunX: 204,
      sunR: 38,
      cloudBack: 'rgba(255, 224, 206, 0.56)',
      cloudFront: 'rgba(255, 244, 232, 0.84)',
      hill: 'rgba(68, 42, 66, 0.34)',
      stars: false,
    },
    afternoon: {
      top: '#2d72b2',
      mid: '#5da4da',
      bot: '#b9ddf4',
      glow: '#fff3b8',
      sun: '#fff8d4',
      sunY: 112,
      sunX: 230,
      sunR: 36,
      cloudBack: 'rgba(255, 255, 255, 0.62)',
      cloudFront: 'rgba(255, 255, 255, 0.92)',
      hill: 'rgba(34, 86, 134, 0.2)',
      stars: false,
    },
    sunset: {
      top: '#322959',
      mid: '#a84764',
      bot: '#f2a460',
      glow: '#ffce80',
      sun: '#ffe8a8',
      sunY: 266,
      sunX: 200,
      sunR: 40,
      cloudBack: 'rgba(255, 192, 166, 0.48)',
      cloudFront: 'rgba(255, 222, 196, 0.72)',
      hill: 'rgba(42, 22, 48, 0.42)',
      stars: true,
    },
    night: {
      top: '#0c1229',
      mid: '#19244a',
      bot: '#283663',
      glow: '#d8e6ff',
      sun: '#f4f7ff',
      sunY: 112,
      sunX: 230,
      sunR: 32,
      cloudBack: 'rgba(130, 152, 206, 0.28)',
      cloudFront: 'rgba(164, 184, 232, 0.38)',
      hill: 'rgba(8, 11, 26, 0.5)',
      stars: true,
    },
  }
  const p = palettes[period] || palettes.afternoon
  const stars = [
    [76, 56, 1.5], [116, 40, 1.2], [162, 68, 1.8], [282, 54, 1.4],
    [304, 148, 1.3], [94, 132, 1.6], [140, 158, 1.1], [254, 206, 1.4],
    [74, 202, 1.2], [202, 44, 1.5], [296, 102, 1.1],
  ]

  return <svg className="j-cover-sky-svg" viewBox="0 0 348 468" preserveAspectRatio="xMidYMid slice" fill="none">
    <defs>
      <linearGradient id={skyGradId} x1="0" y1="0" x2="0" y2="468" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor={p.top} />
        <stop offset="56%" stopColor={p.mid} />
        <stop offset="100%" stopColor={p.bot} />
      </linearGradient>
      <radialGradient id={sunGlowId} cx={p.sunX} cy={p.sunY} r="108" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor={p.glow} stopOpacity="0.82" />
        <stop offset="40%" stopColor={p.glow} stopOpacity="0.28" />
        <stop offset="100%" stopColor={p.glow} stopOpacity="0" />
      </radialGradient>
      <mask id={moonMaskId}>
        <rect x="0" y="0" width="348" height="468" fill="#fff" />
        <circle cx={p.sunX + 12} cy={p.sunY - 8} r={p.sunR - 3} fill="#000" />
      </mask>
    </defs>

    {/* Sky backdrop */}
    <rect x="0" y="0" width="348" height="468" fill={`url(#${skyGradId})`} />

    {/* Stars (night + subtle dusk) */}
    {p.stars && <g className={period === 'night' ? 'j-sky-stars' : 'j-sky-stars is-dusk'}>
      {stars.map(([cx, cy, r], i) => (
        <circle key={i} cx={cx} cy={cy} r={r} fill="#fff" opacity={period === 'night' ? 0.86 : 0.42} />
      ))}
    </g>}

    {/* Ambient Sun / Moon Halo */}
    <circle cx={p.sunX} cy={p.sunY} r="108" fill={`url(#${sunGlowId})`} />

    {/* Sun or Crescent Moon */}
    {period === 'night'
      ? <circle cx={p.sunX} cy={p.sunY} r={p.sunR} fill={p.sun} mask={`url(#${moonMaskId})`} />
      : <circle cx={p.sunX} cy={p.sunY} r={p.sunR} fill={p.sun} />}

    {/* Soft layered clouds (drifting subtly) */}
    <g className="j-sky-cloud c-back" fill={p.cloudBack}>
      <path d="M56 196 H166 C178 196 186 188 186 178 C186 168 178 161 168 161 C164 148 152 140 138 140 C128 140 119 145 114 152 C109 149 103 148 97 148 C82 148 70 158 68 172 C59 173 52 180 52 188 C52 193 53 196 56 196 Z" />
    </g>
    <g className="j-sky-cloud c-mid" fill={p.cloudFront}>
      <path d="M174 238 H292 C304 238 312 230 312 220 C312 210 303 202 293 202 C289 190 278 182 264 182 C252 182 242 188 236 197 C231 194 225 192 218 192 C203 192 191 203 189 217 C179 218 171 224 171 232 C171 235 172 238 174 238 Z" />
    </g>
    <g className="j-sky-cloud c-low" fill={p.cloudBack}>
      <path d="M36 306 H198 C214 306 226 296 226 284 C226 272 215 263 202 263 C196 248 181 238 163 238 C148 238 134 246 127 258 C120 254 112 252 103 252 C84 252 68 265 65 282 C50 283 36 291 36 301 Z" />
    </g>

    {/* Gentle distant horizon silhouette */}
    <path d="M0 374 Q92 332 192 362 T348 344 L348 468 L0 468 Z" fill={p.hill} />
  </svg>
}

function WebLineSvg({ className = '' }) {
  return <svg className={className} viewBox="0 0 180 180" fill="none" aria-hidden="true">
    <g stroke="currentColor" strokeWidth="1" strokeOpacity="0.24">
      <line x1="0" y1="0" x2="175" y2="18" />
      <line x1="0" y1="0" x2="152" y2="80" />
      <line x1="0" y1="0" x2="108" y2="140" />
      <line x1="0" y1="0" x2="36" y2="174" />
      <path d="M40 0 Q38 22 24 38 Q12 50 0 54" />
      <path d="M84 0 Q80 44 52 76 Q26 102 0 108" />
      <path d="M132 0 Q124 68 82 114 Q42 150 0 156" />
    </g>
  </svg>
}
