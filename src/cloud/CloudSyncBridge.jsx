import { useEffect } from 'react'
import { DATA_SAVED_EVENT, freshDemoData, loadData, replaceLocalData, STORAGE_KEY } from '../data.js'
import { supabase, supabaseConfigured } from './supabase.js'

const OWNER_KEY = 'habit27:cloud-owner'
const backupKeyFor = (userId) => `habit27:cloud-backup:${userId}`
const syncedKeyFor = (userId) => `habit27:cloud-synced:${userId}`

function safeJson(value, fallback = null) {
  try { return value ? JSON.parse(value) : fallback } catch { return fallback }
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

    const writeSnapshot = async (userId, data) => {
      const encoded = JSON.stringify(data)
      const { error } = await supabase.from('user_data').upsert({
        user_id: userId,
        data,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'user_id' })
      if (error) throw error
      if (disposed || userId !== currentUserId) return
      localStorage.setItem(OWNER_KEY, userId)
      localStorage.setItem(syncedKeyFor(userId), encoded)
      lastSynced = encoded
    }

    const onLocalData = (event) => {
      localRevision += 1
      const snapshot = event.detail
      if (!ready || !currentUserId || !snapshot) return
      const encoded = JSON.stringify(snapshot)
      if (encoded === lastSynced) return
      window.clearTimeout(saveTimer)
      const userId = currentUserId
      saveTimer = window.setTimeout(() => {
        writeSnapshot(userId, snapshot).catch((error) => console.warn('HABIT27 cloud sync is waiting for a connection.', error))
      }, 500)
    }
    window.addEventListener(DATA_SAVED_EVENT, onLocalData)

    const syncSession = async (session) => {
      const requestId = ++requestNumber
      const userId = session?.user?.id || null
      currentUserId = userId
      ready = false
      lastSynced = ''
      window.clearTimeout(saveTimer)
      if (!userId) return

      const revisionAtStart = localRevision
      const localRaw = localStorage.getItem(STORAGE_KEY)
      const localData = loadData()
      const previousOwner = localStorage.getItem(OWNER_KEY)
      const syncedSnapshot = localStorage.getItem(syncedKeyFor(userId))
      const userBackupKey = backupKeyFor(userId)
      if (localRaw && previousOwner && previousOwner !== userId) {
        localStorage.setItem(backupKeyFor(previousOwner), localRaw)
      } else if (localRaw && !localStorage.getItem(userBackupKey)) {
        localStorage.setItem(userBackupKey, localRaw)
      }

      const { data: remote, error } = await supabase.from('user_data').select('data, updated_at').eq('user_id', userId).maybeSingle()
      if (disposed || requestId !== requestNumber) return
      if (error) {
        console.warn('HABIT27 cloud sync could not load this account.', error)
        return
      }

      if (remote?.data) {
        const localEncoded = JSON.stringify(localData)
        const previousSync = safeJson(syncedSnapshot)
        const localHasUnsyncedChanges = previousOwner === userId && previousSync && localEncoded !== JSON.stringify(previousSync)
        const localChangedWhileLoading = revisionAtStart !== localRevision
        if (previousOwner === userId && (localHasUnsyncedChanges || localChangedWhileLoading)) {
          try {
            await writeSnapshot(userId, loadData())
            ready = true
          } catch (saveError) {
            console.warn('HABIT27 could not migrate local changes to the cloud.', saveError)
          }
          return
        }
        replaceLocalData(remote.data)
        localStorage.setItem(OWNER_KEY, userId)
        const encodedRemote = JSON.stringify(remote.data)
        localStorage.setItem(syncedKeyFor(userId), encodedRemote)
        lastSynced = encodedRemote
        ready = true
        return
      }

      let initialData = localData
      if (previousOwner && previousOwner !== userId) {
        const previousBackup = safeJson(localStorage.getItem(userBackupKey))
        initialData = previousBackup || freshDemoData()
        replaceLocalData(initialData)
      } else if (revisionAtStart !== localRevision) initialData = loadData()
      try {
        await writeSnapshot(userId, initialData)
        ready = true
      } catch (saveError) {
        console.warn('HABIT27 could not migrate local data to the cloud.', saveError)
      }
    }

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      window.setTimeout(() => { if (!disposed) void syncSession(session) }, 0)
    })
    supabase.auth.getSession().then(({ data }) => syncSession(data.session)).catch((error) => {
      console.warn('HABIT27 could not check the cloud session.', error)
    })

    return () => {
      disposed = true
      window.clearTimeout(saveTimer)
      authListener.subscription.unsubscribe()
      window.removeEventListener(DATA_SAVED_EVENT, onLocalData)
    }
  }, [])

  return null
}
