import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, Cloud, LogOut, ShieldCheck } from 'lucide-react'
import { supabase, supabaseConfigured } from './supabase.js'

export default function AccountPage() {
  const [session, setSession] = useState(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mode, setMode] = useState('signin')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!supabase) return undefined
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession))
    return () => listener.subscription.unsubscribe()
  }, [])

  async function authenticate(event) {
    event.preventDefault()
    if (!supabase) return
    setBusy(true); setError(''); setMessage('')
    try {
      const result = mode === 'signup'
        ? await supabase.auth.signUp({ email: email.trim(), password })
        : await supabase.auth.signInWithPassword({ email: email.trim(), password })
      if (result.error) throw result.error
      if (mode === 'signup' && !result.data.session) {
        setMessage('Check your email to confirm your account, then return here to sign in.')
      } else if (mode === 'signin') {
        setMessage('Signed in. Your private tracker is now linked to this email.')
      }
    } catch (authError) {
      const msg = authError?.message || 'Authentication failed.'
      if (/rate limit/i.test(msg)) {
        setError('Too many signup emails were sent recently. Wait a little or disable “Confirm email” in Supabase Authentication settings, then try signing in.')
      } else {
        setError(msg)
      }
    } finally { setBusy(false) }
  }

  async function signOut() {
    if (!supabase) return
    setBusy(true); setError(''); setMessage('')
    const { error: signOutError } = await supabase.auth.signOut()
    setBusy(false)
    if (signOutError) setError(signOutError.message)
    else setMessage('Signed out. Your local tracker data stays on this device.')
  }

  return <main className="standalone-page">
    <div className="standalone-wrap">
      <a className="standalone-back" href="/"><ArrowLeft size={15} /> Back to HABIT27</a>
      <section className="standalone-card">
        <div className="standalone-brand"><span className="standalone-mark"><i /><i /><i /><i /></span><span>habit<strong>27</strong></span></div>
        <div className="standalone-heading"><span className="standalone-kicker"><Cloud size={13} /> YOUR HABIT27 ACCOUNT</span><h1>Keep your progress with you.</h1><p>Use your email and password to keep your tracker connected across devices.</p></div>
        {!supabaseConfigured && <div className="standalone-alert">Email accounts are not configured yet. Add the Supabase project URL and publishable key to the site environment settings.</div>}
        {supabaseConfigured && !session && <>
          <form className="standalone-form" onSubmit={authenticate}>
            <label>Email<input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></label>
            <label>Password<input type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} minLength={8} required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" /></label>
            <button className="standalone-primary" disabled={busy}>{busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : 'Sign in'} <ArrowRight size={15} /></button>
          </form>
          <p className="standalone-switch">{mode === 'signup' ? 'Already have an account?' : 'New to HABIT27?'} <button onClick={() => { setMode(mode === 'signup' ? 'signin' : 'signup'); setError(''); setMessage('') }}>{mode === 'signup' ? 'Sign in' : 'Create an account'}</button></p>
          {mode === 'signup' && <p className="standalone-footnote">Your habits, check-ins, goals, and progress are private to this email account.</p>}
        </>}
        {supabaseConfigured && session && <div className="standalone-session"><span className="standalone-session-dot" /><div><b>Tracker linked to your email</b><span>{session.user.email}</span></div><button type="button" className="standalone-quiet" disabled={busy} onClick={signOut}><LogOut size={14} /> Sign out</button></div>}
        {message && <div className="standalone-success" role="status">{message}</div>}
        {error && <div className="standalone-alert" role="alert">{error}</div>}
        <div className="standalone-security"><ShieldCheck size={16} /><span>Only the account signed in with this email can read or update its tracker data.</span></div>
      </section>
    </div>
  </main>
}
