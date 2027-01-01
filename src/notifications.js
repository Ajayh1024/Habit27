import { dateKey, NOTIFICATION_TYPES } from './data.js'
import { supabase, supabaseConfigured } from './cloud/supabase.js'

const SENT_LOG_KEY = 'habit27:notif-sent:v1'
const VAPID_PUBLIC_KEY = (import.meta.env.VITE_VAPID_PUBLIC_KEY || '').trim()

export function getNotificationSupport() {
  const supported = typeof window !== 'undefined' && 'Notification' in window
  const swSupported = typeof navigator !== 'undefined' && 'serviceWorker' in navigator
  const pushSupported = typeof window !== 'undefined' && 'PushManager' in window
  const permission = supported ? Notification.permission : 'unsupported'
  const vapidConfigured = Boolean(VAPID_PUBLIC_KEY)
  return { supported, swSupported, pushSupported, permission, vapidConfigured }
}

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const raw = window.atob(base64)
  const output = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i += 1) output[i] = raw.charCodeAt(i)
  return output
}

export async function registerServiceWorker() {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return null
  try {
    return await navigator.serviceWorker.register('/sw.js', { scope: '/' })
  } catch {
    return null
  }
}

export async function requestAndSubscribePush() {
  const support = getNotificationSupport()
  if (!support.supported) {
    return { ok: false, permission: 'unsupported', reason: 'Your browser does not support notifications.' }
  }
  if (support.permission === 'denied') {
    return { ok: false, permission: 'denied', reason: 'Notifications are blocked in your browser settings. Please allow them for this site.' }
  }
  const permission = support.permission === 'granted' ? 'granted' : await Notification.requestPermission()
  if (permission !== 'granted') {
    return { ok: false, permission, reason: 'Permission was not granted. You can enable it later in browser settings.' }
  }

  const reg = await registerServiceWorker()
  let pushConnected = false
  if (reg && support.pushSupported && VAPID_PUBLIC_KEY) {
    try {
      let sub = await reg.pushManager.getSubscription()
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
        })
      }
      if (sub && supabaseConfigured && supabase) {
        const { data: sessionData } = await supabase.auth.getSession()
        const userId = sessionData?.session?.user?.id
        if (userId) {
          const json = sub.toJSON()
          await supabase.from('push_subscriptions').upsert({
            user_id: userId,
            endpoint: sub.endpoint,
            p256dh: json?.keys?.p256dh || '',
            auth: json?.keys?.auth || '',
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
            updated_at: new Date().toISOString(),
          }, { onConflict: 'endpoint' })
          pushConnected = true
        }
      }
    } catch {
      /* Falls back cleanly to Service Worker local notifications while app/tab is active */
    }
  }
  return { ok: true, permission: 'granted', pushConnected }
}

export async function sendBrowserNotification({ title, body, tag = 'habit27-reminder', url = '/' }) {
  const support = getNotificationSupport()
  if (!support.supported || support.permission !== 'granted') return false
  try {
    const reg = await navigator.serviceWorker?.getRegistration?.()
    if (reg && 'showNotification' in reg) {
      await reg.showNotification(title, {
        body,
        icon: '/icon-192.png',
        badge: '/icon-192.png',
        tag,
        renotify: false,
        data: { url },
      })
      return true
    }
    // Fallback for browsers where SW registration isn't active yet
    new Notification(title, { body, icon: '/icon-192.png', tag })
    return true
  } catch {
    return false
  }
}

function readSentLog() {
  try { return JSON.parse(localStorage.getItem(SENT_LOG_KEY) || '{}') } catch { return {} }
}

function markSent(key) {
  const log = readSentLog()
  const cutoff = new Date(Date.now() - 3 * 86400000).toISOString().slice(0, 10)
  Object.keys(log).forEach((k) => { if (log[k] < cutoff) delete log[k] })
  log[key] = new Date().toISOString().slice(0, 10)
  try { localStorage.setItem(SENT_LOG_KEY, JSON.stringify(log)) } catch { /* ignore */ }
}

export function checkDueReminders(data, now = new Date()) {
  const notif = data?.notifications
  if (!notif?.enabled) return
  if (getNotificationSupport().permission !== 'granted') return
  const todayIso = dateKey(now.getFullYear(), now.getMonth(), now.getDate())
  const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
  const sent = readSentLog()

  const maybeFire = (catId, title, body, viewHash) => {
    const dedupeKey = `${catId}:${todayIso}:${hhmm}`
    if (sent[dedupeKey]) return
    markSent(dedupeKey)
    void sendBrowserNotification({ title, body, tag: `habit27-${catId}-${todayIso}`, url: `/#${viewHash}` })
  }

  NOTIFICATION_TYPES.forEach((meta) => {
    const cfg = notif.categories?.[meta.id]
    if (!cfg?.enabled) return
    if (cfg.time !== hhmm) return

    if (meta.id === 'habits') {
      const active = (data.habits || []).filter((h) => h.active)
      const doneIds = data.records?.[todayIso] || []
      const left = active.filter((h) => !doneIds.includes(h.id)).length
      if (left > 0) maybeFire('habits', 'Habits waiting today', `You have ${left} ${left === 1 ? 'habit' : 'habits'} left to check off.`, 'dashboard')
    } else if (meta.id === 'bedtime') {
      maybeFire('bedtime', 'Time to wind down', 'Your bedtime reminder is here. Rest steady for tomorrow.', 'sleep')
    } else if (meta.id === 'wakeup') {
      maybeFire('wakeup', 'Good morning from HABIT27', 'Start fresh and log last night’s sleep when you are ready.', 'sleep')
    } else if (meta.id === 'reading') {
      maybeFire('reading', 'Reading goal check-in', 'Ten quiet pages before sleep add up fast.', 'library')
    } else if (meta.id === 'tasks') {
      const dueHigh = (data.planner?.events || []).filter((e) => e.date === todayIso && !e.completed && (e.priority === 'high' || e.highlight === 'deadline'))
      if (dueHigh.length > 0) maybeFire('tasks', `${dueHigh.length} important ${dueHigh.length === 1 ? 'task' : 'tasks'} today`, dueHigh[0].title, 'planner')
    } else if (meta.id === 'planner') {
      const todayItems = (data.planner?.events || []).filter((e) => e.date === todayIso && !e.completed)
      if (todayItems.length > 0) maybeFire('planner', 'Today’s planner schedule', `${todayItems.length} item${todayItems.length === 1 ? '' : 's'} planned — starting with ${todayItems[0].title}.`, 'planner')
    }
  })

  // Custom daily reminder
  if (notif.custom?.enabled && notif.custom.time === hhmm) {
    const customTitle = notif.custom.title?.trim() || 'HABIT27 reminder'
    const customBody = notif.custom.message?.trim() || 'Your custom daily reminder.'
    maybeFire('custom', customTitle, customBody, 'dashboard')
  }

  // Timed planner events alert 10 minutes before start time
  if (notif.categories?.planner?.enabled) {
    const plus10 = new Date(now.getTime() + 10 * 60000)
    const targetHHMM = `${String(plus10.getHours()).padStart(2, '0')}:${String(plus10.getMinutes()).padStart(2, '0')}`
    ;(data.planner?.events || []).forEach((ev) => {
      if (ev.date === todayIso && !ev.completed && ev.time === targetHHMM) {
        const key = `event:${ev.id}:${todayIso}`
        if (!sent[key]) {
          markSent(key)
          void sendBrowserNotification({ title: `Starting in 10 min: ${ev.title}`, body: ev.description || `${ev.category} reminder`, tag: key, url: '/#planner' })
        }
      }
    })
  }
}
