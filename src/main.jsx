import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import AccountPage from './cloud/AccountPage.jsx'
import CloudSyncBridge from './cloud/CloudSyncBridge.jsx'
import { supabase, supabaseConfigured } from './cloud/supabase.js'
import { AppBootSkeleton } from './Skeletons.jsx'
import { registerServiceWorker } from './notifications.js'
import './styles.css'
import './cloud/standalone.css'
import './redesign.css'

// Register Service Worker quietly for real browser push & notification actions
if (typeof window !== 'undefined') {
  registerServiceWorker().catch(() => {})
}

function AuthenticatedApp() {
  const [session, setSession] = useState(null)
  const [ready, setReady] = useState(!supabaseConfigured)

  useEffect(() => {
    if (!supabaseConfigured || !supabase) return undefined
    let active = true
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (active) {
        setSession(nextSession)
        setReady(true)
      }
    })
    supabase.auth.getSession().then(({ data }) => {
      if (active) {
        setSession(data.session)
        setReady(true)
      }
    }).catch(() => {
      if (active) setReady(true)
    })
    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [])

  if (!supabaseConfigured) return <><App /><CloudSyncBridge /></>
  if (!ready) return <AppBootSkeleton />
  return session ? <><App /><CloudSyncBridge /></> : <AccountPage />
}

const path = window.location.pathname.replace(/\/$/, '') || '/'
const page = path === '/account' ? <AccountPage /> : <AuthenticatedApp />

createRoot(document.getElementById('root')).render(<React.StrictMode>{page}</React.StrictMode>)
