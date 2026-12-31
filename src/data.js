export const STORAGE_KEY = 'habit27:v1'
export const DATA_REPLACED_EVENT = 'habit27:data-replaced'
export const DATA_SAVED_EVENT = 'habit27:data-saved'
export const SYNC_STATUS_EVENT = 'habit27:sync-status'
export const SYNC_NOW_EVENT = 'habit27:sync-now'

export function stableStringify(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value)
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`
  const keys = Object.keys(value).sort()
  return `{${keys.map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`).join(',')}}`
}

export const palette = ['#8eaa72', '#d89c6a', '#7e9fa0', '#b3829b', '#d6b75e', '#7488b7', '#8b9d88', '#d17d6b']

export const defaultHabits = [
  { id: 'h1', name: 'Wake up at 6 AM', category: 'Mindful living', description: 'Start the day before the noise.', startDate: '2027-01-01', frequency: 'daily', targetPerWeek: 7, color: '#8eaa72', active: true },
  { id: 'h2', name: 'Drink 3 litres of water', category: 'Wellness', description: 'Keep a bottle close and sip steadily.', startDate: '2027-01-01', frequency: 'daily', targetPerWeek: 7, color: '#7e9fa0', active: true },
  { id: 'h3', name: 'Move for 30 minutes', category: 'Movement', description: 'A walk, a workout, or anything that gets me moving.', startDate: '2027-01-01', frequency: 'daily', targetPerWeek: 5, color: '#d89c6a', active: true },
  { id: 'h4', name: 'Read 10 pages', category: 'Learning', description: 'A little reading every day adds up.', startDate: '2027-01-01', frequency: 'daily', targetPerWeek: 7, color: '#b3829b', active: true },
  { id: 'h5', name: 'Study Java for 2 hours', category: 'Learning', description: 'Focused practice, one session at a time.', startDate: '2027-01-01', frequency: 'weekly', targetPerWeek: 5, color: '#d6b75e', active: true },
  { id: 'h6', name: 'Practice coding', category: 'Learning', description: 'Build something small or solve a problem.', startDate: '2027-01-01', frequency: 'daily', targetPerWeek: 5, color: '#7488b7', active: true },
  { id: 'h7', name: 'Meditate', category: 'Mindful living', description: 'Ten quiet minutes to reset.', startDate: '2027-01-01', frequency: 'daily', targetPerWeek: 7, color: '#8b9d88', active: true },
  { id: 'h8', name: 'Sleep before 11 PM', category: 'Wellness', description: 'Make room for a full night of rest.', startDate: '2027-01-01', frequency: 'daily', targetPerWeek: 6, color: '#d17d6b', active: true },
]

function seededRecords() {
  const records = {}
  const rates = [0.88, 0.82, 0.68, 0.74, 0.7, 0.62, 0.77, 0.7]
  for (let day = 1; day <= 21; day += 1) {
    const done = []
    defaultHabits.forEach((habit, index) => {
      const score = ((day * 13 + index * 19 + day * index * 3) % 100) / 100
      const weekday = new Date(2027, 0, day).getDay()
      const weekendSkip = (index === 2 || index === 4 || index === 5) && (weekday === 0 || weekday === 6) && ((day + index) % 3 === 0)
      if (score < rates[index] && !weekendSkip) done.push(habit.id)
    })
    records[`2027-01-${String(day).padStart(2, '0')}`] = done
  }
  return records
}

export const defaultBooks = [
  { id: 'b1', title: 'Meditations', author: 'Marcus Aurelius', status: 'finished', currentPage: 254, totalPages: 254, rating: 5, color: '#8eaa72', coverUrl: '', notes: 'Calm reminders to focus on what is within my control.', finishedDate: '2027-01-14', addedDate: '2027-01-01' },
  { id: 'b2', title: 'Atomic Habits', author: 'James Clear', status: 'reading', currentPage: 148, totalPages: 320, rating: 0, color: '#d89c6a', coverUrl: '', notes: 'Small systems beat big bursts of motivation.', finishedDate: '', addedDate: '2027-01-03' },
  { id: 'b3', title: 'Effective Java', author: 'Joshua Bloch', status: 'reading', currentPage: 96, totalPages: 412, rating: 0, color: '#7488b7', coverUrl: '', notes: 'Pair chapters with daily coding practice.', finishedDate: '', addedDate: '2027-01-06' },
  { id: 'b4', title: 'Deep Work', author: 'Cal Newport', status: 'want', currentPage: 0, totalPages: 304, rating: 0, color: '#7e9fa0', coverUrl: '', notes: '', finishedDate: '', addedDate: '2027-01-08' },
  { id: 'b5', title: 'The Alchemist', author: 'Paulo Coelho', status: 'want', currentPage: 0, totalPages: 208, rating: 0, color: '#b3829b', coverUrl: '', notes: '', finishedDate: '', addedDate: '2027-01-10' },
]

export const defaultSleepRoom = {
  lightsOn: true,
  brightness: 60,
  color: 'warm-yellow',
  scene: 'night',
  bedtime: '23:00',
  autoSleepTime: '22:30',
  wakeTime: '07:00',
  remindersEnabled: true,
  preferredScene: 'night',
  framePhoto: '',
  frameOrientation: 'vertical',
  frameSize: 100,
  wallDecor: 'fairy-lights',
}

export const MONEY_INCOME_SOURCES = [
  'Pocket Money',
  'Money from Parents',
  'Money from Family',
  'Scholarship',
  'Gifts',
  'Part-time Work',
  'Freelancing',
  'Other',
]

export const MONEY_EXPENSE_CATEGORIES = [
  'Food & Snacks',
  'College Expenses',
  'Transportation',
  'Shopping',
  'Entertainment',
  'Mobile Recharge',
  'Internet',
  'Education & Books',
  'Personal Care',
  'Friends & Outings',
  'Other',
]

export const MONEY_PAYMENT_METHODS = ['UPI', 'Cash', 'Debit Card', 'Credit Card']

export const defaultMoney = {
  transactions: [],
  savingsGoals: [],
  loans: [],
  budgets: {
    monthlyLimit: 0,
    weeklyLimit: 0,
    categories: {},
  },
}

export const JOURNAL_FONTS = [
  { id: 'Caveat', label: 'Caveat', family: "'Caveat', cursive", scale: 1.24 },
  { id: 'Kalam', label: 'Kalam', family: "'Kalam', cursive", scale: 1.02 },
  { id: 'Patrick Hand', label: 'Patrick Hand', family: "'Patrick Hand', cursive", scale: 1.12 },
  { id: 'Indie Flower', label: 'Indie Flower', family: "'Indie Flower', cursive", scale: 1.06 },
  { id: 'Shadows Into Light', label: 'Shadows Into Light', family: "'Shadows Into Light', cursive", scale: 1.08 },
  { id: 'Dancing Script', label: 'Dancing Script', family: "'Dancing Script', cursive", scale: 1.2 },
  { id: 'Lora', label: 'Lora', family: "'Lora', serif", scale: 0.96 },
  { id: 'Special Elite', label: 'Special Elite', family: "'Special Elite', monospace", scale: 0.92 },
  { id: 'DM Sans', label: 'DM Sans', family: "'DM Sans', sans-serif", scale: 0.95 },
]

export const JOURNAL_SIZES = ['small', 'medium', 'large']
export const JOURNAL_PAPERS = ['ruled', 'dotted', 'grid', 'plain']
export const JOURNAL_INKS = [
  { name: 'Graphite', light: '#27342E', dark: '#E1E3E1' },
  { name: 'Forest', light: '#255B42', dark: '#A8D5AE' },
  { name: 'Midnight', light: '#1F3A6B', dark: '#9DB8F2' },
  { name: 'Maroon', light: '#7A2E3A', dark: '#F0A3AC' },
  { name: 'Plum', light: '#5B3A6E', dark: '#D2B3E8' },
  { name: 'Teal', light: '#1F6360', dark: '#8FD3CD' },
  { name: 'Sepia', light: '#6B4A2B', dark: '#DCBD93' },
  { name: 'Crimson', light: '#B3202A', dark: '#FF8E91' },
]
export const JOURNAL_THEMES = [
  { id: 'auto', label: 'Auto', paper: '#FDFCF7', cover: '#347858', accent: '#D89C6A', isDark: false },
  { id: 'sage', label: 'Sage', paper: '#FDFCF7', cover: '#347858', accent: '#D89C6A', isDark: false },
  { id: 'night', label: 'Night', paper: '#1B1D1C', cover: '#111312', accent: '#75AD7D', isDark: true },
  { id: 'web', label: 'Web', paper: '#121A33', cover: '#E62429', accent: '#2A6BF2', isDark: true },
  { id: 'vintage', label: 'Vintage Leather', paper: '#F3E7CF', cover: '#6B4226', accent: '#B8893B', isDark: false },
  { id: 'blossom', label: 'Blossom', paper: '#FDF3F4', cover: '#B3829B', accent: '#D17D6B', isDark: false },
  { id: 'ocean', label: 'Ocean', paper: '#F2F8F9', cover: '#2F5D73', accent: '#7E9FA0', isDark: false },
]
export const JOURNAL_MOODS = ['amazing', 'happy', 'calm', 'low', 'stressed']

export const defaultJournal = {
  entries: {},
  notes: [],
  prefs: {
    font: 'Caveat',
    size: 'medium',
    ink: 'Graphite',
    paper: 'ruled',
    theme: 'auto',
    pinEnabled: false,
    pinHash: '',
  },
}

const defaults = {
  habits: defaultHabits,
  records: {},
  goals: {
    '2027-01': [
      { id: 'g1', title: 'Finish the first Java course module', done: false },
      { id: 'g2', title: 'Read one book from start to finish', done: false },
      { id: 'g3', title: 'Complete 12 movement sessions', done: false },
      { id: 'g4', title: 'Keep a consistent sleep routine', done: false },
    ],
  },
  settings: { weekStartsOn: 1, displayName: 'Ajay Hiremath', workspaceName: 'Personal workspace', theme: 'light', sleepGoalHours: 8, waterGoalMl: 3000, sleepRoom: defaultSleepRoom },
  visionBoard: [
    { id: 'v1', title: 'Become a confident developer', area: 'Career', description: 'Build useful projects and keep learning Java.', affirmation: 'I grow through focused practice.', imageUrl: '', done: false },
    { id: 'v2', title: 'Feel strong and energized', area: 'Wellbeing', description: 'Move, hydrate, and rest with care.', affirmation: 'I show up for my wellbeing.', imageUrl: '', done: false },
    { id: 'v3', title: 'Keep learning with curiosity', area: 'Learning', description: 'Read widely and make time to study.', affirmation: 'Every day brings a new opportunity to learn.', imageUrl: '', done: false },
    { id: 'v4', title: 'Take a meaningful trip', area: 'Travel', description: 'Save slowly, explore fully, and make memories.', affirmation: 'The world is open to me.', imageUrl: '', done: false },
    { id: 'v5', title: 'Create a peaceful home', area: 'Home', description: 'Make space for warmth, ease, and focus.', affirmation: 'Small details make life feel calmer.', imageUrl: '', done: false },
    { id: 'v6', title: 'Show up for my people', area: 'Relationships', description: 'Be present with family and friends.', affirmation: 'Time and attention are my best gifts.', imageUrl: '', done: false },
  ],
  books: defaultBooks,
  sleepLogs: [],
  waterLogs: {},
  money: defaultMoney,
  journal: defaultJournal,
}

function normalizeSleepLogs(rawLogs) {
  if (!Array.isArray(rawLogs)) return []
  const validQualities = ['excellent', 'good', 'average', 'poor']
  return rawLogs
    .filter((item) => item && typeof item === 'object' && typeof item.id === 'string' && item.id.trim() && typeof item.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.date))
    .map((item) => {
      const bedtime = typeof item.bedtime === 'string' && /^\d{2}:\d{2}$/.test(item.bedtime) ? item.bedtime : '23:00'
      const wakeTime = typeof item.wakeTime === 'string' && /^\d{2}:\d{2}$/.test(item.wakeTime) ? item.wakeTime : '07:00'
      const rawMins = Number(item.durationMinutes)
      const durationMinutes = Number.isFinite(rawMins) && rawMins > 0 ? Math.round(rawMins) : calcSleepMinutes(bedtime, wakeTime)
      return {
        id: item.id.trim(),
        date: item.date,
        bedtime,
        wakeTime,
        durationMinutes,
        quality: validQualities.includes(item.quality) ? item.quality : 'good',
        notes: typeof item.notes === 'string' ? item.notes : '',
      }
    })
}

function safeFramePhoto(value) {
  return typeof value === 'string' && /^(data:image\/|https?:\/\/)/i.test(value.trim()) ? value.trim() : ''
}

function normalizeFrameSize(value) {
  if (value === '' || value === null || value === undefined) return 100
  const n = Number(value)
  return Number.isFinite(n) ? Math.max(60, Math.min(160, Math.round(n))) : 100
}

function normalizeAmount(value) {
  const num = Number(value)
  if (!Number.isFinite(num) || num < 0) return 0
  return Math.round(num * 100) / 100
}

function normalizeMoney(rawMoney) {
  if (!rawMoney || typeof rawMoney !== 'object') return structuredClone(defaultMoney)
  const validPayment = (value) => {
    if (value === 'Card') return 'Debit Card'
    return MONEY_PAYMENT_METHODS.includes(value) ? value : 'UPI'
  }
  const transactions = Array.isArray(rawMoney.transactions)
    ? rawMoney.transactions
      .filter((item) => item && typeof item === 'object' && typeof item.id === 'string' && item.id.trim() && (item.type === 'income' || item.type === 'expense') && typeof item.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.date))
      .map((item) => {
        const amount = normalizeAmount(item.amount)
        const allowedList = item.type === 'income' ? MONEY_INCOME_SOURCES : MONEY_EXPENSE_CATEGORIES
        const category = allowedList.includes(item.category) ? item.category : 'Other'
        return {
          id: item.id.trim(),
          type: item.type,
          amount,
          category,
          date: item.date,
          paymentMethod: validPayment(item.paymentMethod),
          description: typeof item.description === 'string' ? item.description : '',
        }
      })
      .filter((item) => item.amount > 0)
    : []

  const savingsGoals = Array.isArray(rawMoney.savingsGoals)
    ? rawMoney.savingsGoals
      .filter((item) => item && typeof item === 'object' && typeof item.id === 'string' && item.id.trim() && typeof item.name === 'string' && item.name.trim())
      .map((item) => {
        const targetAmount = normalizeAmount(item.targetAmount)
        const contributions = Array.isArray(item.contributions)
          ? item.contributions
            .filter((c) => c && typeof c === 'object' && typeof c.id === 'string' && c.id.trim() && typeof c.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(c.date))
            .map((c) => ({
              id: c.id.trim(),
              amount: normalizeAmount(c.amount),
              date: c.date,
              note: typeof c.note === 'string' ? c.note : '',
            }))
            .filter((c) => c.amount > 0)
          : []
        const savedAmount = normalizeAmount(item.savedAmount)
        const targetDate = typeof item.targetDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.targetDate) ? item.targetDate : ''
        return {
          id: item.id.trim(),
          name: item.name.trim().slice(0, 60),
          targetAmount: targetAmount > 0 ? targetAmount : 100,
          savedAmount,
          targetDate,
          contributions,
        }
      })
    : []

  const rawLoans = Array.isArray(rawMoney.loans) ? rawMoney.loans : []
  const loans = rawLoans
    .filter((item) => item && typeof item === 'object' && typeof item.id === 'string' && item.id.trim() && (item.direction === 'lent' || item.direction === 'borrowed') && typeof item.person === 'string' && item.person.trim() && typeof item.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.date))
    .map((item) => {
      const amount = normalizeAmount(item.amount)
      const repayments = Array.isArray(item.repayments)
        ? item.repayments
          .filter((r) => r && typeof r === 'object' && typeof r.id === 'string' && r.id.trim() && typeof r.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.date))
          .map((r) => ({
            id: r.id.trim(),
            amount: normalizeAmount(r.amount),
            date: r.date,
            paymentMethod: validPayment(r.paymentMethod),
            note: typeof r.note === 'string' ? r.note.slice(0, 120) : '',
          }))
          .filter((r) => r.amount > 0)
        : []
      const repaidFromList = normalizeAmount(repayments.reduce((sum, r) => sum + r.amount, 0))
      const rawPaid = normalizeAmount(item.paidAmount)
      const paidAmount = Math.min(amount, repayments.length > 0 ? Math.max(repaidFromList, rawPaid) : rawPaid)
      const settled = Boolean(item.settled) || (amount > 0 && paidAmount >= amount - 0.005)
      const dueDate = typeof item.dueDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.dueDate) ? item.dueDate : ''
      return {
        id: item.id.trim(),
        direction: item.direction,
        person: item.person.trim().slice(0, 80),
        amount,
        paidAmount: settled ? amount : paidAmount,
        date: item.date,
        dueDate,
        paymentMethod: validPayment(item.paymentMethod),
        note: typeof item.note === 'string' ? item.note.slice(0, 160) : '',
        repayments,
        settled,
      }
    })
    .filter((item) => item.amount > 0)

  const rawBudgets = rawMoney.budgets && typeof rawMoney.budgets === 'object' ? rawMoney.budgets : {}
  const categories = {}
  if (rawBudgets.categories && typeof rawBudgets.categories === 'object') {
    MONEY_EXPENSE_CATEGORIES.forEach((cat) => {
      const val = normalizeAmount(rawBudgets.categories[cat])
      if (val > 0) categories[cat] = val
    })
  }
  return {
    transactions,
    savingsGoals,
    loans,
    budgets: {
      monthlyLimit: normalizeAmount(rawBudgets.monthlyLimit),
      weeklyLimit: normalizeAmount(rawBudgets.weeklyLimit),
      categories,
    },
  }
}

export function formatINR(value, { showDecimals = false } = {}) {
  const num = Number(value)
  const safe = Number.isFinite(num) ? num : 0
  const hasFraction = showDecimals && Math.abs(safe % 1) > 0.004
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: hasFraction ? 2 : 0,
  }).format(safe)
}

export function normalizeJournal(rawJournal) {
  if (!rawJournal || typeof rawJournal !== 'object') return structuredClone(defaultJournal)
  const validFonts = JOURNAL_FONTS.map((f) => f.id)
  const validInks = JOURNAL_INKS.map((i) => i.name)
  const validThemes = JOURNAL_THEMES.map((t) => t.id)
  const rawPrefs = rawJournal.prefs && typeof rawJournal.prefs === 'object' ? rawJournal.prefs : {}
  const prefs = {
    font: validFonts.includes(rawPrefs.font) ? rawPrefs.font : defaultJournal.prefs.font,
    size: JOURNAL_SIZES.includes(rawPrefs.size) ? rawPrefs.size : defaultJournal.prefs.size,
    ink: validInks.includes(rawPrefs.ink) ? rawPrefs.ink : defaultJournal.prefs.ink,
    paper: JOURNAL_PAPERS.includes(rawPrefs.paper) ? rawPrefs.paper : defaultJournal.prefs.paper,
    theme: validThemes.includes(rawPrefs.theme) ? rawPrefs.theme : defaultJournal.prefs.theme,
    pinEnabled: Boolean(rawPrefs.pinEnabled && typeof rawPrefs.pinHash === 'string' && rawPrefs.pinHash.trim()),
    pinHash: typeof rawPrefs.pinHash === 'string' ? rawPrefs.pinHash.trim() : '',
  }
  const entries = {}
  const rawEntries = rawJournal.entries && typeof rawJournal.entries === 'object' && !Array.isArray(rawJournal.entries) ? rawJournal.entries : {}
  Object.entries(rawEntries).forEach(([key, raw]) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key) || !raw || typeof raw !== 'object') return
    const rawGrat = Array.isArray(raw.gratitude) ? raw.gratitude : []
    const gratitude = [0, 1, 2].map((idx) => (typeof rawGrat[idx] === 'string' ? rawGrat[idx] : ''))
    const tags = Array.isArray(raw.tags)
      ? [...new Set(raw.tags.filter((t) => typeof t === 'string').map((t) => t.trim().slice(0, 28)).filter(Boolean))].slice(0, 12)
      : []
    const stickers = Array.isArray(raw.stickers)
      ? raw.stickers.filter((s) => typeof s === 'string' && s.trim()).slice(0, 6)
      : []
    const photoIds = Array.isArray(raw.photoIds)
      ? raw.photoIds.filter((id) => typeof id === 'string' && id.trim()).slice(0, 2)
      : []
    entries[key] = {
      title: typeof raw.title === 'string' ? raw.title.slice(0, 140) : '',
      body: typeof raw.body === 'string' ? raw.body : '',
      mood: JOURNAL_MOODS.includes(raw.mood) ? raw.mood : '',
      gratitude,
      tags,
      stickers,
      photoIds,
      bookmark: Boolean(raw.bookmark),
      favorite: Boolean(raw.favorite),
      font: validFonts.includes(raw.font) ? raw.font : '',
      size: JOURNAL_SIZES.includes(raw.size) ? raw.size : '',
      ink: validInks.includes(raw.ink) ? raw.ink : '',
      paper: JOURNAL_PAPERS.includes(raw.paper) ? raw.paper : '',
      updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : '',
    }
  })
  const validNoteColors = ['yellow', 'mint', 'peach', 'sky', 'lavender']
  const notes = Array.isArray(rawJournal.notes)
    ? rawJournal.notes
      .filter((item) => item && typeof item === 'object' && typeof item.id === 'string' && item.id.trim())
      .map((item) => ({
        id: item.id.trim().slice(0, 48),
        text: typeof item.text === 'string' ? item.text.slice(0, 800) : '',
        color: validNoteColors.includes(item.color) ? item.color : 'yellow',
        pinned: Boolean(item.pinned),
        updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : '',
      }))
      .slice(0, 40)
    : []
  return { entries, prefs, notes }
}

export function normalizeData(parsed) {
  if (!parsed || typeof parsed !== 'object') return structuredClone(defaults)
  const settings = { ...defaults.settings, ...(parsed.settings || {}) }
  if (settings.displayName === 'Alex Morgan') settings.displayName = defaults.settings.displayName
  const rawGoal = Number(settings.sleepGoalHours)
  settings.sleepGoalHours = Number.isFinite(rawGoal) && rawGoal >= 4 && rawGoal <= 12 ? Math.round(rawGoal * 2) / 2 : 8
  const rawWaterGoal = Number(settings.waterGoalMl)
  settings.waterGoalMl = Number.isFinite(rawWaterGoal) && rawWaterGoal >= 1000 && rawWaterGoal <= 6000 ? Math.round(rawWaterGoal / 250) * 250 : 3000
  const rawRoom = settings.sleepRoom && typeof settings.sleepRoom === 'object' ? settings.sleepRoom : {}
  const room = { ...defaultSleepRoom, ...rawRoom }
  const b = Number(room.brightness)
  room.brightness = Number.isFinite(b) ? Math.max(0, Math.min(100, Math.round(b))) : defaultSleepRoom.brightness
  room.lightsOn = Boolean(room.lightsOn)
  room.remindersEnabled = Boolean(room.remindersEnabled)
  const validTimes = ['morning', 'afternoon', 'evening', 'night']
  if (!validTimes.includes(room.scene)) room.scene = room.scene === 'relax' ? 'evening' : 'night'
  if (!validTimes.includes(room.preferredScene)) room.preferredScene = room.preferredScene === 'relax' ? 'evening' : 'night'
  const firstFrame = Array.isArray(rawRoom.wallFrames) && rawRoom.wallFrames[0] && typeof rawRoom.wallFrames[0] === 'object' ? rawRoom.wallFrames[0] : null
  delete room.wallFrames
  room.framePhoto = safeFramePhoto(rawRoom.framePhoto !== undefined ? rawRoom.framePhoto : firstFrame?.photo)
  const rawOrientation = rawRoom.frameOrientation !== undefined ? rawRoom.frameOrientation : firstFrame?.orientation
  room.frameOrientation = rawOrientation === 'horizontal' ? 'horizontal' : 'vertical'
  room.frameSize = normalizeFrameSize(rawRoom.frameSize !== undefined ? rawRoom.frameSize : firstFrame?.size)
  const validDecor = ['minimal', 'fairy-lights', 'hanging-ivy', 'star-garland']
  room.wallDecor = validDecor.includes(rawRoom.wallDecor) ? rawRoom.wallDecor : defaultSleepRoom.wallDecor
  settings.sleepRoom = room
  const waterLogs = {}
  if (parsed.waterLogs && typeof parsed.waterLogs === 'object' && !Array.isArray(parsed.waterLogs)) {
    Object.entries(parsed.waterLogs).forEach(([key, val]) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return
      const ml = Math.round(Number(val))
      if (Number.isFinite(ml) && ml > 0) waterLogs[key] = Math.min(20000, ml)
    })
  }
  return {
    habits: Array.isArray(parsed.habits) ? parsed.habits : structuredClone(defaultHabits),
    records: parsed.records && typeof parsed.records === 'object' ? parsed.records : {},
    goals: parsed.goals && typeof parsed.goals === 'object' ? parsed.goals : {},
    settings,
    visionBoard: Array.isArray(parsed.visionBoard) ? parsed.visionBoard : structuredClone(defaults.visionBoard),
    books: Array.isArray(parsed.books) ? parsed.books : structuredClone(defaultBooks),
    sleepLogs: normalizeSleepLogs(parsed.sleepLogs),
    waterLogs,
    money: normalizeMoney(parsed.money),
    journal: normalizeJournal(parsed.journal),
  }
}

export function calcSleepMinutes(bedtime, wakeTime) {
  if (!bedtime || !wakeTime || !/^\d{2}:\d{2}$/.test(bedtime) || !/^\d{2}:\d{2}$/.test(wakeTime)) return 0
  const [bh, bm] = bedtime.split(':').map(Number)
  const [wh, wm] = wakeTime.split(':').map(Number)
  const bedTotal = bh * 60 + bm
  const wakeTotal = wh * 60 + wm
  if (bedTotal === wakeTotal) return 0
  return wakeTotal > bedTotal ? wakeTotal - bedTotal : (24 * 60 - bedTotal) + wakeTotal
}

export function formatDuration(totalMinutes) {
  const mins = Math.max(0, Math.round(Number(totalMinutes) || 0))
  const hours = Math.floor(mins / 60)
  const rem = mins % 60
  if (hours === 0) return `${rem}m`
  if (rem === 0) return `${hours}h`
  return `${hours}h ${rem}m`
}

export function formatTime12h(hhmm) {
  if (!hhmm || !/^\d{2}:\d{2}$/.test(hhmm)) return '—'
  const [h, m] = hhmm.split(':').map(Number)
  const suffix = h >= 12 ? 'PM' : 'AM'
  const hour12 = h % 12 || 12
  return `${hour12}:${String(m).padStart(2, '0')} ${suffix}`
}

export function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return structuredClone(defaults)
    return normalizeData(JSON.parse(raw))
  } catch {
    return structuredClone(defaults)
  }
}

export function saveData(data) {
  let ok = true
  let error = ''
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch (err) {
    ok = false
    error = err?.message || 'Storage is full or unavailable.'
  }
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(DATA_SAVED_EVENT, { detail: data }))
  return { ok, error }
}

export function replaceLocalData(data) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)) } catch { /* storage can be disabled by the browser */ }
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(DATA_REPLACED_EVENT, { detail: data }))
}

export function freshDemoData(existingJournal = null) {
  const base = structuredClone(defaults)
  if (existingJournal && typeof existingJournal === 'object') base.journal = normalizeJournal(existingJournal)
  return base
}

export const dateKey = (year, month, day) => `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
export const habitHasStarted = (habit, key) => !habit.startDate || key >= habit.startDate

export function countHabitOpportunities(habits, year, month, throughDay) {
  const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}`
  const periodEnd = dateKey(year, month, throughDay)
  return habits.reduce((total, habit) => {
    const startDate = habit.startDate || `${monthPrefix}-01`
    if (startDate > periodEnd) return total
    const firstDay = startDate.startsWith(`${monthPrefix}-`) ? Number(startDate.slice(-2)) : 1
    return total + Math.max(0, throughDay - firstDay + 1)
  }, 0)
}

export function percent(value, total) { return total ? Math.round((value / total) * 100) : 0 }

export function dateRangeKeys(year, month, throughDay) {
  const count = throughDay ?? new Date(year, month + 1, 0).getDate()
  return Array.from({ length: count }, (_, i) => dateKey(year, month, i + 1))
}

export function monthlyStats(data, year, month) {
  const active = data.habits.filter((habit) => habit.active)
  const keys = dateRangeKeys(year, month)
  const prefix = `${year}-${String(month + 1).padStart(2, '0')}-`
  const latestRecordedDay = Object.entries(data.records).reduce((latest, [key, ids]) => key.startsWith(prefix) && ids.length ? Math.max(latest, Number(key.slice(-2))) : latest, 0)
  const periodDays = month === 0 ? Math.max(21, latestRecordedDay) : keys.length
  const periodKeys = dateRangeKeys(year, month, periodDays)
  const completed = periodKeys.reduce((sum, key) => sum + (data.records[key] || []).filter((id) => active.some((habit) => habit.id === id && habitHasStarted(habit, key))).length, 0)
  const possible = countHabitOpportunities(active, year, month, periodDays)
  const activeDays = periodKeys.filter((key) => (data.records[key] || []).some((id) => active.some((habit) => habit.id === id && habitHasStarted(habit, key)))).length
  return { completed, possible, rate: percent(completed, possible), activeDays, activeHabits: active.length }
}

export function getStreak(data, habitId, year = 2027, month = 0, day = 21) {
  const habit = data.habits.find((item) => item.id === habitId)
  const keys = []
  for (let monthIndex = 0; monthIndex <= month; monthIndex += 1) {
    const max = monthIndex === month ? day : new Date(year, monthIndex + 1, 0).getDate()
    for (let d = 1; d <= max; d += 1) keys.push(dateKey(year, monthIndex, d))
  }
  let current = 0
  for (let i = keys.length - 1; i >= 0 && habitHasStarted(habit || {}, keys[i]) && (data.records[keys[i]] || []).includes(habitId); i -= 1) current += 1
  let longest = 0; let run = 0
  keys.forEach((key) => {
    if (habitHasStarted(habit || {}, key) && (data.records[key] || []).includes(habitId)) { run += 1; longest = Math.max(longest, run) } else run = 0
  })
  return { current, longest }
}

