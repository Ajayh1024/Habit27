import { useEffect } from 'react'
import {
  DATA_SAVED_EVENT,
  freshDemoData,
  loadData,
  normalizeData,
  replaceLocalData,
  stableStringify,
  STORAGE_KEY,
  SYNC_NOW_EVENT,
  SYNC_STATUS_EVENT,
} from '../data.js'
import { supabase, supabaseConfigured } from './supabase.js'

const OWNER_KEY = 'habit27:cloud-owner'
const backupKeyFor = (userId) => `habit27:cloud-backup:${userId}`
const syncedKeyFor = (userId) => `habit27:cloud-synced:${userId}`
const syncedAtKeyFor = (userId) => `habit27:cloud-synced-at:${userId}`
const dirtyKeyFor = (userId) => `habit27:cloud-dirty:${userId}`
const POLL_INTERVAL_MS = 15_000
const DEBOUNCE_MS = 250
const MAX_RETRY_MS = 30_000

function safeJson(value, fallback = null) {
  try { return value ? JSON.parse(value) : fallback } catch { return fallback }
}

function hasUnsyncedLegacyChanges(localObj, previousSync) {
  if (!localObj || !previousSync || typeof localObj !== 'object' || typeof previousSync !== 'object') return false
  // Only compare keys present in the last synced snapshot so newly added
  // features (like `books`) never overwrite newer cloud data on upgrade.
  return Object.keys(previousSync).some((key) => stableStringify(localObj[key]) !== stableStringify(previousSync[key]))
}

function publishStatus(status) {
  try { window.__habit27SyncStatus = status } catch { /* ignore */ }
  window.dispatchEvent(new CustomEvent(SYNC_STATUS_EVENT, { detail: status }))
}

export default function CloudSyncBridge() {
  useEffect(() => {
    if (!supabaseConfigured || !supabase) {
      publishStatus({ state: 'local', email: '', lastSyncedAt: null, error: '' })
      return undefined
    }

    let currentUserId = null
    let currentEmail = ''
    let ready = false
    let disposed = false
    let pullNumber = 0
    let saveTimer = null
    let retryTimer = null
    let pollTimer = null
    let retryDelay = 3_000
    let lastSyncedEncoded = ''
    let lastRemoteUpdatedAt = null
    let localRevision = 0
    let pendingSnapshot = null
    let writing = false
    let initialising = false
    let realtimeChannel = null

    const clearDirty = (userId) => {
      try { localStorage.removeItem(dirtyKeyFor(userId)) } catch { /* ignore */ }
    }
    const markDirty = (userId) => {
      try { localStorage.setItem(dirtyKeyFor(userId), '1') } catch { /* ignore */ }
    }
    const isDirty = (userId) => {
      try { return localStorage.getItem(dirtyKeyFor(userId)) === '1' } catch { return false }
    }
    const setStatus = (state, error = '', lastSyncedAt = lastRemoteUpdatedAt) => {
      if (disposed) return
      publishStatus({ state, email: currentEmail, lastSyncedAt, error })
    }

    const scheduleRetry = (fn) => {
      window.clearTimeout(retryTimer)
      if (disposed || !currentUserId) return
      const delay = retryDelay
      retryDelay = Math.min(MAX_RETRY_MS, retryDelay * 2)
      retryTimer = window.setTimeout(() => {
        retryTimer = null
        if (!disposed) void fn()
      }, delay)
    }

    const clearRetry = () => {
      window.clearTimeout(retryTimer)
      retryTimer = null
      retryDelay = 3_000
    }

    const persistSyncedMeta = (userId, encoded, updatedAt) => {
      try {
        localStorage.setItem(OWNER_KEY, userId)
        localStorage.setItem(syncedKeyFor(userId), encoded)
        if (updatedAt) localStorage.setItem(syncedAtKeyFor(userId), updatedAt)
      } catch { /* ignore */ }
      lastSyncedEncoded = encoded
      if (updatedAt) lastRemoteUpdatedAt = updatedAt
    }

    const drainWriteQueue = async () => {
      window.clearTimeout(saveTimer)
      saveTimer = null
      if (disposed || !ready || !currentUserId || writing) return
      if (!pendingSnapshot) {
        if (!isDirty(currentUserId)) return
        pendingSnapshot = loadData()
      }

      writing = true
      const userId = currentUserId
      setStatus('syncing')
      try {
        while (!disposed && userId === currentUserId && pendingSnapshot) {
          const snapshotToWrite = pendingSnapshot
          const normalized = normalizeData(snapshotToWrite)
          const encoded = stableStringify(normalized)
          if (encoded === lastSyncedEncoded && !isDirty(userId)) {
            if (pendingSnapshot === snapshotToWrite) pendingSnapshot = null
            break
          }
          const updatedAt = new Date().toISOString()
          const { error } = await supabase.from('user_data').upsert({
            user_id: userId,
            data: normalized,
            updated_at: updatedAt,
          }, { onConflict: 'user_id' })
          if (error) throw error
          if (disposed || userId !== currentUserId) return
          persistSyncedMeta(userId, encoded, updatedAt)
          if (pendingSnapshot === snapshotToWrite) {
            pendingSnapshot = null
            clearDirty(userId)
          }
        }
        clearRetry()
        setStatus('synced')
      } catch (error) {
        console.warn('HABIT27 cloud sync is waiting for a connection.', error)
        const offline = typeof navigator !== 'undefined' && navigator.onLine === false
        setStatus(offline ? 'offline' : 'error', error?.message || 'Sync failed. Retrying…')
        scheduleRetry(drainWriteQueue)
      } finally {
        writing = false
      }
    }

    const scheduleSave = () => {
      window.clearTimeout(saveTimer)
      saveTimer = window.setTimeout(() => { void drainWriteQueue() }, DEBOUNCE_MS)
    }

    const onLocalData = (event) => {
      localRevision += 1
      const snapshot = event.detail
      if (!currentUserId || !snapshot) return
      const encoded = stableStringify(normalizeData(snapshot))
      if (ready && encoded === lastSyncedEncoded && !isDirty(currentUserId)) return
      markDirty(currentUserId)
      pendingSnapshot = snapshot
      if (!ready) {
        if (!initialising) void retryBootstrap()
        return
      }
      setStatus('syncing')
      scheduleSave()
    }
    window.addEventListener(DATA_SAVED_EVENT, onLocalData)

    const pullRemote = async (userId, requestId) => {
      const { data: remote, error } = await supabase
        .from('user_data')
        .select('data, updated_at')
        .eq('user_id', userId)
        .maybeSingle()
      if (disposed || userId !== currentUserId || requestId !== pullNumber) {
        return { error: null, remote: null, aborted: true }
      }
      return { error, remote, aborted: false }
    }

    const applyRemote = (userId, remoteData, updatedAt) => {
      const normalized = normalizeData(remoteData)
      const encodedRemote = stableStringify(normalized)
      if (encodedRemote === lastSyncedEncoded) {
        if (updatedAt) {
          lastRemoteUpdatedAt = updatedAt
          try { localStorage.setItem(syncedAtKeyFor(userId), updatedAt) } catch { /* ignore */ }
        }
        clearDirty(userId)
        return
      }
      replaceLocalData(normalized)
      persistSyncedMeta(userId, encodedRemote, updatedAt || new Date().toISOString())
      clearDirty(userId)
      pendingSnapshot = null
    }

    const subscribeRealtime = (userId) => {
      if (realtimeChannel) {
        void supabase.removeChannel(realtimeChannel)
        realtimeChannel = null
      }
      try {
        realtimeChannel = supabase
          .channel(`habit27-user-data-${userId}`)
          .on('postgres_changes', {
            event: '*',
            schema: 'public',
            table: 'user_data',
            filter: `user_id=eq.${userId}`,
          }, (payload) => {
            if (disposed || userId !== currentUserId || !ready) return
            if (writing || pendingSnapshot || isDirty(userId)) return
            const next = payload?.new
            if (!next?.data) return
            if (next.updated_at && lastRemoteUpdatedAt && Date.parse(next.updated_at) <= Date.parse(lastRemoteUpdatedAt)) return
            applyRemote(userId, next.data, next.updated_at)
            setStatus('synced')
          })
          .subscribe()
      } catch {
        // Polling fallback handles live sync even if Realtime isn't enabled.
      }
    }

    const bootstrapSession = async (userId, email) => {
      if (initialising) return
      initialising = true
      const requestId = ++pullNumber
      currentUserId = userId
      currentEmail = email || ''
      setStatus('syncing')

      const revisionAtStart = localRevision
      const localRaw = localStorage.getItem(STORAGE_KEY)
      const localObj = safeJson(localRaw)
      const localData = loadData()
      const previousOwner = localStorage.getItem(OWNER_KEY)
      const syncedSnapshot = localStorage.getItem(syncedKeyFor(userId))
      const savedSyncedAt = localStorage.getItem(syncedAtKeyFor(userId))
      if (savedSyncedAt) lastRemoteUpdatedAt = savedSyncedAt
      const userBackupKey = backupKeyFor(userId)

      if (localRaw && previousOwner && previousOwner !== userId) {
        try { localStorage.setItem(backupKeyFor(previousOwner), localRaw) } catch { /* ignore */ }
      } else if (localRaw && !localStorage.getItem(userBackupKey)) {
        try { localStorage.setItem(userBackupKey, localRaw) } catch { /* ignore */ }
      }

      try {
        const { error, remote, aborted } = await pullRemote(userId, requestId)
        if (aborted) return
        if (error) throw error

        if (remote?.data) {
          const previousSync = safeJson(syncedSnapshot)
          const dirtyLocal = previousOwner === userId && (
            isDirty(userId)
            || Boolean(pendingSnapshot)
            || localRevision !== revisionAtStart
            || (localObj && previousSync && hasUnsyncedLegacyChanges(localObj, previousSync))
          )
          ready = true
          clearRetry()
          subscribeRealtime(userId)
          if (dirtyLocal) {
            pendingSnapshot = loadData()
            await drainWriteQueue()
            return
          }
          applyRemote(userId, remote.data, remote.updated_at)
          setStatus('synced')
          return
        }

        let initialData = localData
        if (previousOwner && previousOwner !== userId) {
          const previousBackup = safeJson(localStorage.getItem(userBackupKey))
          initialData = previousBackup ? normalizeData(previousBackup) : freshDemoData()
          replaceLocalData(initialData)
        } else if (revisionAtStart !== localRevision) {
          initialData = loadData()
        }
        ready = true
        clearRetry()
        subscribeRealtime(userId)
        pendingSnapshot = initialData
        markDirty(userId)
        await drainWriteQueue()
      } catch (error) {
        console.warn('HABIT27 cloud sync could not load this account.', error)
        const offline = typeof navigator !== 'undefined' && navigator.onLine === false
        setStatus(offline ? 'offline' : 'error', error?.message || 'Could not reach cloud. Retrying…')
        scheduleRetry(retryBootstrap)
      } finally {
        initialising = false
      }
    }

    const retryBootstrap = async () => {
      if (disposed || ready || !currentUserId) return
      await bootstrapSession(currentUserId, currentEmail)
    }

    const refreshIfIdle = async ({ force = false } = {}) => {
      if (disposed || !currentUserId) return
      if (!ready) {
        if (!initialising) await retryBootstrap()
        return
      }
      if (writing) return
      if (pendingSnapshot || isDirty(currentUserId)) {
        await drainWriteQueue()
        return
      }
      const userId = currentUserId
      const requestId = ++pullNumber
      const revisionAtStart = localRevision
      if (force) setStatus('syncing')
      try {
        const { error, remote, aborted } = await pullRemote(userId, requestId)
        if (aborted) return
        if (error) throw error
        if (!remote?.data) {
          pendingSnapshot = loadData()
          markDirty(userId)
          await drainWriteQueue()
          return
        }
        if (localRevision !== revisionAtStart || pendingSnapshot || isDirty(userId)) return
        applyRemote(userId, remote.data, remote.updated_at)
        clearRetry()
        setStatus('synced')
      } catch (error) {
        if (force) {
          const offline = typeof navigator !== 'undefined' && navigator.onLine === false
          setStatus(offline ? 'offline' : 'error', error?.message || 'Sync check failed.')
        }
      }
    }

    const syncSession = async (session) => {
      const userId = session?.user?.id || null
      const email = session?.user?.email || ''
      if (!userId) {
        currentUserId = null
        currentEmail = ''
        ready = false
        lastSyncedEncoded = ''
        lastRemoteUpdatedAt = null
        pendingSnapshot = null
        clearRetry()
        window.clearTimeout(saveTimer)
        if (realtimeChannel) {
          void supabase.removeChannel(realtimeChannel)
          realtimeChannel = null
        }
        publishStatus({ state: 'local', email: '', lastSyncedAt: null, error: '' })
        return
      }
      if (userId === currentUserId && ready) {
        currentEmail = email || currentEmail
        void refreshIfIdle()
        return
      }
      if (userId === currentUserId && initialising) return
      ready = false
      lastSyncedEncoded = ''
      pendingSnapshot = null
      window.clearTimeout(saveTimer)
      clearRetry()
      await bootstrapSession(userId, email)
    }

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') void drainWriteQueue()
      else if (document.visibilityState === 'visible') void refreshIfIdle()
    }
    const onWindowFocus = () => { void refreshIfIdle() }
    const onOnline = () => {
      clearRetry()
      void refreshIfIdle()
    }
    const onOffline = () => {
      setStatus('offline', 'Waiting for internet connection.')
    }
    const onPageHide = () => { void drainWriteQueue() }
    const onSyncNow = () => { void refreshIfIdle({ force: true }) }

    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('focus', onWindowFocus)
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    window.addEventListener('pagehide', onPageHide)
    window.addEventListener(SYNC_NOW_EVENT, onSyncNow)

    pollTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void refreshIfIdle()
    }, POLL_INTERVAL_MS)

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'TOKEN_REFRESHED' && session?.user?.id === currentUserId) return
      if (event === 'INITIAL_SESSION' && session?.user?.id === currentUserId && (ready || initialising)) return
      window.setTimeout(() => { if (!disposed) void syncSession(session) }, 0)
    })

    supabase.auth.getSession()
      .then(({ data }) => syncSession(data.session))
      .catch((error) => {
        console.warn('HABIT27 could not check the cloud session.', error)
        setStatus('error', error?.message || 'Could not check account session.')
      })

    return () => {
      disposed = true
      void drainWriteQueue()
      window.clearTimeout(saveTimer)
      window.clearTimeout(retryTimer)
      window.clearInterval(pollTimer)
      if (realtimeChannel) {
        void supabase.removeChannel(realtimeChannel)
        realtimeChannel = null
      }
      authListener.subscription.unsubscribe()
      window.removeEventListener(DATA_SAVED_EVENT, onLocalData)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('focus', onWindowFocus)
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
      window.removeEventListener('pagehide', onPageHide)
      window.removeEventListener(SYNC_NOW_EVENT, onSyncNow)
    }
  }, [])

  return null
}
