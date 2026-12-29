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

const defaults = {
  habits: defaultHabits,
  records: seededRecords(),
  goals: {
    '2027-01': [
      { id: 'g1', title: 'Finish the first Java course module', done: true },
      { id: 'g2', title: 'Read one book from start to finish', done: true },
      { id: 'g3', title: 'Complete 12 movement sessions', done: true },
      { id: 'g4', title: 'Keep a consistent sleep routine', done: false },
    ],
  },
  settings: { weekStartsOn: 1, displayName: 'Ajay Hiremath', workspaceName: 'Personal workspace', theme: 'light' },
  visionBoard: [
    { id: 'v1', title: 'Become a confident developer', area: 'Career', description: 'Build useful projects and keep learning Java.', affirmation: 'I grow through focused practice.', imageUrl: '', done: false },
    { id: 'v2', title: 'Feel strong and energized', area: 'Wellbeing', description: 'Move, hydrate, and rest with care.', affirmation: 'I show up for my wellbeing.', imageUrl: '', done: false },
    { id: 'v3', title: 'Keep learning with curiosity', area: 'Learning', description: 'Read widely and make time to study.', affirmation: 'Every day brings a new opportunity to learn.', imageUrl: '', done: false },
    { id: 'v4', title: 'Take a meaningful trip', area: 'Travel', description: 'Save slowly, explore fully, and make memories.', affirmation: 'The world is open to me.', imageUrl: '', done: false },
    { id: 'v5', title: 'Create a peaceful home', area: 'Home', description: 'Make space for warmth, ease, and focus.', affirmation: 'Small details make life feel calmer.', imageUrl: '', done: false },
    { id: 'v6', title: 'Show up for my people', area: 'Relationships', description: 'Be present with family and friends.', affirmation: 'Time and attention are my best gifts.', imageUrl: '', done: false },
  ],
  books: defaultBooks,
}

export function normalizeData(parsed) {
  if (!parsed || typeof parsed !== 'object') return structuredClone(defaults)
  const settings = { ...defaults.settings, ...(parsed.settings || {}) }
  if (settings.displayName === 'Alex Morgan') settings.displayName = defaults.settings.displayName
  return {
    habits: Array.isArray(parsed.habits) ? parsed.habits : structuredClone(defaultHabits),
    records: parsed.records && typeof parsed.records === 'object' ? parsed.records : {},
    goals: parsed.goals && typeof parsed.goals === 'object' ? parsed.goals : {},
    settings,
    visionBoard: Array.isArray(parsed.visionBoard) ? parsed.visionBoard : structuredClone(defaults.visionBoard),
    books: Array.isArray(parsed.books) ? parsed.books : structuredClone(defaultBooks),
  }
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
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(DATA_SAVED_EVENT, { detail: data }))
  } catch { /* storage can be disabled by the browser */ }
}

export function replaceLocalData(data) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)) } catch { /* storage can be disabled by the browser */ }
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(DATA_REPLACED_EVENT, { detail: data }))
}

export function freshDemoData() { return structuredClone(defaults) }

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

