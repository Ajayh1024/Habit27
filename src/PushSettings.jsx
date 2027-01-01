import { useState } from 'react'
import { Bell, BellOff, Check, Send, ShieldAlert } from 'lucide-react'
import { defaultNotifications, NOTIFICATION_TYPES } from './data.js'
import {
  getNotificationSupport,
  requestAndSubscribePush,
  sendBrowserNotification,
} from './notifications.js'

export default function PushSettings({ notifications, onChange }) {
  const safe = notifications || defaultNotifications
  const support = getNotificationSupport()
  const [busy, setBusy] = useState(false)
  const [testBusy, setTestBusy] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [feedbackTone, setFeedbackTone] = useState('info') // info | ok | warn

  const setNotice = (msg, tone = 'info') => {
    setFeedback(msg)
    setFeedbackTone(tone)
  }

  const toggleMaster = async () => {
    if (safe.enabled) {
      onChange({ ...safe, enabled: false })
      setNotice('Reminders paused on your account.', 'info')
      return
    }
    setBusy(true)
    setFeedback('')
    const res = await requestAndSubscribePush()
    setBusy(false)
    if (!res.ok) {
      onChange({ ...safe, enabled: false, permissionAsked: true })
      setNotice(res.reason, 'warn')
      return
    }
    onChange({ ...safe, enabled: true, permissionAsked: true })
    setNotice(
      res.pushConnected
        ? 'Notifications enabled & Web Push connected for closed-tab delivery!'
        : 'Notifications enabled! Add VAPID server keys to enable closed-tab push delivery.',
      'ok',
    )
  }

  const toggleCat = (id) => {
    const prev = safe.categories?.[id] || { enabled: false, time: '09:00' }
    onChange({
      ...safe,
      categories: { ...(safe.categories || {}), [id]: { ...prev, enabled: !prev.enabled } },
    })
  }

  const changeTime = (id, time) => {
    const prev = safe.categories?.[id] || { enabled: true, time: '09:00' }
    onChange({
      ...safe,
      categories: { ...(safe.categories || {}), [id]: { ...prev, time } },
    })
  }

  const customCfg = {
    enabled: Boolean(safe.custom?.enabled),
    title: safe.custom?.title || '',
    message: safe.custom?.message || '',
    time: safe.custom?.time || '12:00',
  }

  const updateCustom = (patch) => {
    onChange({
      ...safe,
      custom: { ...customCfg, ...patch },
    })
  }

  const handleTest = async () => {
    setTestBusy(true)
    if (support.permission !== 'granted') {
      const res = await requestAndSubscribePush()
      if (!res.ok) {
        setTestBusy(false)
        setNotice(res.reason, 'warn')
        return
      }
      onChange({ ...safe, enabled: true, permissionAsked: true })
    }
    const ok = await sendBrowserNotification({
      title: 'HABIT27 test notification',
      body: 'Browser reminders are connected and working.',
      tag: 'habit27-test',
      url: '/#dashboard',
    })
    setTestBusy(false)
    setNotice(ok ? 'Test notification sent — check your system alerts.' : 'Could not show notification in this browser.', ok ? 'ok' : 'warn')
  }

  const statusBadge = !support.supported
    ? 'UNSUPPORTED'
    : support.permission === 'denied'
      ? 'BLOCKED'
      : safe.enabled && support.permission === 'granted'
        ? 'ACTIVE'
        : 'OFF'

  return (
    <div className="push-settings-box">
      <div className="profile-editor-heading">
        <span className="section-kicker"><Bell size={11} /> NOTIFICATIONS</span>
        <span className={`push-status-pill s-${statusBadge.toLowerCase()}`}>{statusBadge}</span>
      </div>

      {!support.supported ? (
        <p className="push-note warn"><ShieldAlert size={13} /> This browser does not support desktop/mobile Web Notifications.</p>
      ) : support.permission === 'denied' ? (
        <p className="push-note warn"><ShieldAlert size={13} /> Notifications are blocked for this site. Enable them in your browser site settings to receive alerts.</p>
      ) : (
        <div className="push-master-row">
          <div>
            <b>Browser &amp; push reminders</b>
            <small>{support.vapidConfigured ? 'Closed-tab Web Push ready via Service Worker.' : 'Service Worker alerts active while open; configure VAPID keys for closed-tab push.'}</small>
          </div>
          <button type="button" className={safe.enabled && support.permission === 'granted' ? 'button-quiet outlined' : 'button-primary'} disabled={busy} onClick={toggleMaster}>
            {busy ? <span className="h27-spinner" /> : safe.enabled && support.permission === 'granted' ? <BellOff size={13} /> : <Bell size={13} />}
            <span>{safe.enabled && support.permission === 'granted' ? 'Disable' : 'Enable'}</span>
          </button>
        </div>
      )}

      <div className="push-cat-list">
        {NOTIFICATION_TYPES.map((t) => {
          const cfg = safe.categories?.[t.id] || { enabled: false, time: t.defaultTime }
          return (
            <div className={`push-cat-row ${cfg.enabled ? 'on' : ''}`} key={t.id}>
              <label className="push-cat-check">
                <input type="checkbox" checked={cfg.enabled} onChange={() => toggleCat(t.id)} />
                <span>
                  <b>{t.label}</b>
                  <small>{t.desc}</small>
                </span>
              </label>
              <input type="time" value={cfg.time} aria-label={`${t.label} reminder time`} onChange={(e) => changeTime(t.id, e.target.value)} />
            </div>
          )
        })}
      </div>

      <div className={`push-custom-card ${customCfg.enabled ? 'on' : ''}`}>
        <div className="push-cat-row push-custom-head">
          <label className="push-cat-check">
            <input type="checkbox" checked={customCfg.enabled} onChange={() => updateCustom({ enabled: !customCfg.enabled })} />
            <span>
              <b>Custom notification</b>
              <small>Set your own daily title, message &amp; time</small>
            </span>
          </label>
          <input type="time" value={customCfg.time} aria-label="Custom notification time" onChange={(e) => updateCustom({ time: e.target.value })} />
        </div>
        <div className="push-custom-fields">
          <input
            type="text"
            value={customCfg.title}
            maxLength={60}
            placeholder="Title (e.g. Drink water)"
            aria-label="Custom notification title"
            onChange={(e) => updateCustom({ title: e.target.value })}
          />
          <input
            type="text"
            value={customCfg.message}
            maxLength={140}
            placeholder="Message (optional)"
            aria-label="Custom notification message"
            onChange={(e) => updateCustom({ message: e.target.value })}
          />
        </div>
      </div>

      <div className="push-actions-row">
        <button type="button" className="button-quiet outlined" disabled={testBusy || !support.supported || support.permission === 'denied'} onClick={handleTest}>
          {testBusy ? <span className="h27-spinner" /> : <Send size={13} />}
          <span>Send test notification</span>
        </button>
      </div>

      {feedback && (
        <div className={`push-feedback tone-${feedbackTone}`} role="status">
          {feedbackTone === 'ok' && <Check size={12} />}
          <span>{feedback}</span>
        </div>
      )}
    </div>
  )
}
