import { useEffect } from 'react'
import { DATA_SAVED_EVENT, freshDemoData, loadData, normalizeData, replaceLocalData, STORAGE_KEY } from '../data.js'
import { supabase, supabaseConfigured } from './supabase.js'

const OWNER_KEY = 'habit27:cloud-owner'
const backupKeyFor = (userId) => `habit27:cloud-backup:${userId}`
const syncedKeyFor = (userId) => `habit27:cloud-synced:${userId}`
const dirtyKeyFor = (userId) => `habit27:cloud-dirty:${userId}`

function safeJson(value, fallback = null) {
  try { return value ? JSON.parse(value) : fallback } catch { return fallback }
}

function hasUnsyncedLegacyChanges(localObj, previousSync) {
  if (!localObj || !previousSync || typeof localObj !== 'object' || typeof previousSync !== 'object') return false
  // Only compare keys that existed in the last synced snapshot so newly added
  // features (like `books`) injecting defaults never clobber newer cloud data.
  return Object.keys(previousSync).some((key) => JSON.stringify(localObj[key]) !== JSON.stringify(previousSync[key]))
}

export default function CloudSyncBridge() {
  useEffect(() => {
    if (!supabaseConfigured || !supabase) return undefined

    let currentUserId = null
    let ready = false
    let disposed = false
    let requestNumber = 0
    let saveTimer
    let lastSynced = ''
    let localRevision = 0
    let pendingSnapshot = null
    let writing = false

    const clearDirty = (userId) => {
      try { localStorage.removeItem(dirtyKeyFor(userId)) } catch { /* ignore storage errors */ }
    }
    const markDirty = (userId) => {
      try { localStorage.setItem(dirtyKeyFor(userId), '1') } catch { /* ignore storage errors */ }
    }
    const isDirty = (userId) => {
      try { return localStorage.getItem(dirtyKeyFor(userId)) === '1' } catch { return false }
    }

    const writeSnapshot = async (userId, data) => {
      const normalized = normalizeData(data)
      const encoded = JSON.stringify(normalized)
      writing = true
      try {
        const { error } = await supabase.from('user_data').upsert({
          user_id: userId,
          data: normalized,
          updated_at: new Date().toISOString(),
        }, { onConflict: 'user_id' })
        if (error) throw error
        if (disposed || userId !== currentUserId) return
        localStorage.setItem(OWNER_KEY, userId)
        localStorage.setItem(syncedKeyFor(userId), encoded)
        if (!pendingSnapshot || JSON.stringify(normalizeData(pendingSnapshot)) === encoded) {
          clearDirty(userId)
          pendingSnapshot = null
        }
        lastSynced = encoded
      } finally {
        writing = false
      }
    }

    const flushPendingSave = () => {
      window.clearTimeout(saveTimer)
      saveTimer = undefined
      if (!ready || !currentUserId || !pendingSnapshot) return
      const snapshot = pendingSnapshot
      const userId = currentUserId
      writeSnapshot(userId, snapshot).catch((error) => {
        console.warn('HABIT27 cloud sync is waiting for a connection.', error)
      })
    }

    const onLocalData = (event) => {
      localRevision += 1
      const snapshot = event.detail
      if (!currentUserId || !snapshot) return
      const encoded = JSON.stringify(normalizeData(snapshot))
      if (ready && encoded === lastSynced && !isDirty(currentUserId)) return
      markDirty(currentUserId)
      pendingSnapshot = snapshot
      if (!ready) return
      window.clearTimeout(saveTimer)
      saveTimer = window.setTimeout(flushPendingSave, 250)
    }
    window.addEventListener(DATA_SAVED_EVENT, onLocalData)

    const pullRemote = async (userId, requestId) => {
      const { data: remote, error } = await supabase.from('user_data').select('data, updated_at').eq('user_id', userId).maybeSingle()
      if (disposed || requestId !== requestNumber) return { error: null, remote: null, aborted: true }
      return { error, remote, aborted: false }
    }

    const applyRemote = (userId, remoteData) => {
      const normalized = normalizeData(remoteData)
      const encodedRemote = JSON.stringify(normalized)
      if (encodedRemote === lastSynced) {
        clearDirty(userId)
        return
      }
      replaceLocalData(normalized)
      localStorage.setItem(OWNER_KEY, userId)
      localStorage.setItem(syncedKeyFor(userId), encodedRemote)
      clearDirty(userId)
      pendingSnapshot = null
      lastSynced = encodedRemote
    }

    const refreshIfIdle = async () => {
      if (disposed || !ready || !currentUserId || writing) return
      if (pendingSnapshot || isDirty(currentUserId)) {
        if (!pendingSnapshot) pendingSnapshot = loadData()
        flushPendingSave()
        return
      }
      const userId = currentUserId
      const requestId = ++requestNumber
      const revisionAtStart = localRevision
      const { error, remote, aborted } = await pullRemote(userId, requestId)
      if (aborted || error || !remote?.data) return
      if (localRevision !== revisionAtStart || pendingSnapshot || isDirty(userId)) return
      applyRemote(userId, remote.data)
    }

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') flushPendingSave()
      else if (document.visibilityState === 'visible') void refreshIfIdle()
    }
    const onWindowFocus = () => { void refreshIfIdle() }
    const onOnline = () => { void refreshIfIdle() }
    const onPageHide = () => { flushPendingSave() }

    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('focus', onWindowFocus)
    window.addEventListener('online', onOnline)
    window.addEventListener('pagehide', onPageHide)

    const syncSession = async (session) => {
      const userId = session?.user?.id || null
      // Ignore token refresh callbacks for the already-active user.
      if (userId && userId === currentUserId && ready) {
        void refreshIfIdle()
        return
      }
      const requestId = ++requestNumber
      currentUserId = userId
      ready = false
      lastSynced = ''
      pendingSnapshot = null
      window.clearTimeout(saveTimer)
      if (!userId) return

      const revisionAtStart = localRevision
      const localRaw = localStorage.getItem(STORAGE_KEY)
      const localObj = safeJson(localRaw)
      const localData = loadData()
      const previousOwner = localStorage.getItem(OWNER_KEY)
      const syncedSnapshot = localStorage.getItem(syncedKeyFor(userId))
      const userBackupKey = backupKeyFor(userId)
      if (localRaw && previousOwner && previousOwner !== userId) {
        localStorage.setItem(backupKeyFor(previousOwner), localRaw)
      } else if (localRaw && !localStorage.getItem(userBackupKey)) {
        localStorage.setItem(userBackupKey, localRaw)
      }

      const { error, remote, aborted } = await pullRemote(userId, requestId)
      if (aborted) return
      if (error) {
        console.warn('HABIT27 cloud sync could not load this account.', error)
        return
      }

      if (remote?.data) {
        const previousSync = safeJson(syncedSnapshot)
        const dirtyLocal = previousOwner === userId && (
          isDirty(userId)
          || localRevision !== revisionAtStart
          || (localObj && previousSync && hasUnsyncedLegacyChanges(localObj, previousSync))
        )
        if (dirtyLocal) {
          try {
            await writeSnapshot(userId, loadData())
            ready = true
          } catch (saveError) {
            console.warn('HABIT27 could not migrate local changes to the cloud.', saveError)
          }
          return
        }
        applyRemote(userId, remote.data)
        ready = true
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
      try {
        await writeSnapshot(userId, initialData)
        ready = true
      } catch (saveError) {
        console.warn('HABIT27 could not migrate local data to the cloud.', saveError)
      }
    }

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'TOKEN_REFRESHED' && session?.user?.id === currentUserId) return
      window.setTimeout(() => { if (!disposed) void syncSession(session) }, 0)
    })
    supabase.auth.getSession().then(({ data }) => syncSession(data.session)).catch((error) => {
      console.warn('HABIT27 could not check the cloud session.', error)
    })

    return () => {
      disposed = true
      flushPendingSave()
      window.clearTimeout(saveTimer)
      authListener.subscription.unsubscribe()
      window.removeEventListener(DATA_SAVED_EVENT, onLocalData)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('focus', onWindowFocus)
      window.removeEventListener('online', onOnline)
      window.removeEventListener('pagehide', onPageHide)
    }
  }, [])

  return null
}
