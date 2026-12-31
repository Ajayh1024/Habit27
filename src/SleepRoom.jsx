import { useEffect, useRef, useState } from 'react'
import {
  AlarmClock, Bell, BellOff, Check, Image, Leaf, Moon, MoonStar, Pencil, Power, Sparkles, Square, Star, Sun, Sunrise, Sunset, Trash2, Upload, X,
} from 'lucide-react'
import { defaultSleepRoom, formatTime12h } from './data.js'

const LAMP_COLORS = [
  { id: 'warm-yellow', label: 'Warm yellow', hex: '#ffd466', rgb: '255, 212, 102' },
  { id: 'soft-white', label: 'Soft white', hex: '#fff2d8', rgb: '255, 242, 216' },
  { id: 'lavender', label: 'Lavender', hex: '#c5a6ff', rgb: '197, 166, 255' },
  { id: 'moonlight', label: 'Blue moonlight', hex: '#7ebaff', rgb: '126, 186, 255' },
  { id: 'soft-pink', label: 'Soft pink', hex: '#f7a6c6', rgb: '247, 166, 198' },
]

const TIME_OF_DAY_MODES = [
  { id: 'morning', label: 'Morning', desc: 'Sunrise & warm dawn', icon: Sunrise, defaultLightsOn: false, defaultColor: 'soft-white', defaultBrightness: 30 },
  { id: 'afternoon', label: 'Afternoon', desc: 'Bright blue sky', icon: Sun, defaultLightsOn: false, defaultColor: 'soft-white', defaultBrightness: 25 },
  { id: 'evening', label: 'Evening', desc: 'Golden sunset glow', icon: Sunset, defaultLightsOn: true, defaultColor: 'warm-yellow', defaultBrightness: 55 },
  { id: 'night', label: 'Night', desc: 'Moon & twinkling stars', icon: MoonStar, defaultLightsOn: true, defaultColor: 'warm-yellow', defaultBrightness: 65 },
]

const WALL_DECOR_THEMES = [
  { id: 'fairy-lights', label: 'Fairy lights', desc: 'Warm draped bulbs', icon: Sparkles },
  { id: 'hanging-ivy', label: 'Hanging ivy', desc: 'Soft leafy vines', icon: Leaf },
  { id: 'star-garland', label: 'Star garland', desc: 'Stars & moon string', icon: Star },
  { id: 'minimal', label: 'Minimal', desc: 'Clean calm wall', icon: Square },
]

function decorMeta(id) {
  return WALL_DECOR_THEMES.find((item) => item.id === id) || WALL_DECOR_THEMES[0]
}

function colorMeta(id) {
  return LAMP_COLORS.find((item) => item.id === id) || LAMP_COLORS[0]
}

function modeMeta(id) {
  return TIME_OF_DAY_MODES.find((item) => item.id === id) || TIME_OF_DAY_MODES[3]
}

function getAutoTimeOfDay(date = new Date()) {
  const hour = date.getHours()
  if (hour >= 5 && hour < 11) return 'morning'
  if (hour >= 11 && hour < 17) return 'afternoon'
  if (hour >= 17 && hour < 20) return 'evening'
  return 'night'
}

function currentHHMM() {
  const now = new Date()
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
}

function minutesUntilTime(hhmm) {
  if (!hhmm || !/^\d{2}:\d{2}$/.test(hhmm)) return null
  const [h, m] = hhmm.split(':').map(Number)
  const now = new Date()
  const target = new Date(now)
  target.setHours(h, m, 0, 0)
  if (target <= now) target.setDate(target.getDate() + 1)
  return Math.round((target - now) / 60_000)
}

function formatCountdown(mins) {
  if (mins === null) return ''
  const h = Math.floor(mins / 60)
  const m = mins % 60
  if (h === 0) return `in ${m}m`
  if (m === 0) return `in ${h}h`
  return `in ${h}h ${m}m`
}

function isSafeImageSrc(value) {
  return typeof value === 'string' && /^(data:image\/|https?:\/\/)/i.test(value.trim())
}

const FRAME_SIZE_PRESETS = [
  { label: 'S', value: 75 },
  { label: 'M', value: 100 },
  { label: 'L', value: 130 },
  { label: 'XL', value: 160 },
]

function frameSizeLabel(size) {
  if (size <= 82) return 'Small'
  if (size <= 114) return 'Medium'
  if (size <= 142) return 'Large'
  return 'XL'
}

function clampFrameSize(value) {
  const n = Number(value)
  return Number.isFinite(n) ? Math.max(60, Math.min(160, Math.round(n))) : 100
}

function compressImageFile(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type?.startsWith('image/')) {
      reject(new Error('Please choose a valid image file (PNG, JPG, WebP, etc.).'))
      return
    }
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read that image file.'))
    reader.onload = () => {
      const img = new window.Image()
      img.onerror = () => reject(new Error('Could not load that image.'))
      img.onload = () => {
        const maxSide = 960
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height))
        const w = Math.max(1, Math.round(img.width * scale))
        const h = Math.max(1, Math.round(img.height * scale))
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(String(reader.result))
          return
        }
        ctx.drawImage(img, 0, 0, w, h)
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82)
        resolve(dataUrl)
      }
      img.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  })
}

function FrameLightbox({ photo, orientation, onEdit, onClose }) {
  useEffect(() => {
    const onKey = (event) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return <div className="modal-backdrop frame-lightbox-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <div className="frame-lightbox" role="dialog" aria-modal="true" aria-label="Full view of your wall photo">
      <button type="button" className="frame-lightbox-close" aria-label="Close photo view" onClick={onClose}>
        <X size={18} />
      </button>
      <div className={`frame-lightbox-mat orientation-${orientation}`}>
        <img src={photo} alt="Your bedroom wall photo" />
      </div>
      <div className="frame-lightbox-actions">
        <button type="button" className="button-primary frame-lightbox-edit" onClick={onEdit}>
          <Pencil size={13} /> Edit photo &amp; frame
        </button>
        <button type="button" className="button-quiet frame-lightbox-done" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  </div>
}

function FrameModal({ photo, orientation, size, onClose, onSave }) {
  const [draftPhoto, setDraftPhoto] = useState(photo || '')
  const [draftOrientation, setDraftOrientation] = useState(orientation === 'horizontal' ? 'horizontal' : 'vertical')
  const [draftSize, setDraftSize] = useState(() => clampFrameSize(size))
  const [urlInput, setUrlInput] = useState(() => (photo && /^https?:\/\//i.test(photo) ? photo : ''))
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [previewFailed, setPreviewFailed] = useState(false)
  const fileRef = useRef(null)

  useEffect(() => {
    const onKey = (event) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  useEffect(() => { setPreviewFailed(false) }, [draftPhoto])

  const handleFile = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    setBusy(true)
    setError('')
    try {
      const compressed = await compressImageFile(file)
      setDraftPhoto(compressed)
      setUrlInput('')
    } catch (err) {
      setError(err?.message || 'Could not process that picture.')
    } finally {
      setBusy(false)
      event.target.value = ''
    }
  }

  const applyUrl = (next) => {
    setUrlInput(next)
    setError('')
    const trimmed = next.trim()
    if (!trimmed) {
      if (draftPhoto && /^https?:\/\//i.test(draftPhoto)) setDraftPhoto('')
      return
    }
    if (/^https?:\/\//i.test(trimmed)) setDraftPhoto(trimmed)
  }

  const submit = (event) => {
    event.preventDefault()
    const trimmedUrl = urlInput.trim()
    if (trimmedUrl && !/^https?:\/\//i.test(trimmedUrl)) {
      setError('Image links must start with http:// or https://.')
      return
    }
    if (draftPhoto && !isSafeImageSrc(draftPhoto)) {
      setError('Please upload an image or enter a valid http/https image link.')
      return
    }
    onSave({
      framePhoto: draftPhoto,
      frameOrientation: draftOrientation,
      frameSize: draftSize,
    })
    onClose()
  }

  return <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <div className="modal-shell" role="dialog" aria-modal="true" aria-label="Customize bedroom photo frame">
      <form className="modal-content frame-modal" onSubmit={submit}>
        <div className="modal-header">
          <div>
            <span className="section-kicker"><Image size={11} /> BEDROOM WALL FRAME</span>
            <h2>Add your picture</h2>
          </div>
          <button type="button" className="modal-close" aria-label="Close modal" onClick={onClose}><X size={17} /></button>
        </div>
        <p className="modal-intro">Upload a favorite photo, choose vertical or horizontal, and adjust the frame size.</p>

        <div className="frame-preview-stage">
          <div
            className={`frame-preview-box orientation-${draftOrientation}`}
            style={{ '--preview-scale': draftSize / 100 }}
          >
            {draftPhoto && !previewFailed
              ? <img src={draftPhoto} alt="Photo frame preview" onError={() => setPreviewFailed(true)} />
              : <div className="frame-preview-empty"><span className="wall-art-glyph" /><small>{previewFailed ? 'Image could not load' : 'Your photo here'}</small></div>}
          </div>
        </div>

        <div className="form-color-label frame-label-gap">Frame orientation</div>
        <div className="frame-orientation-picker" role="radiogroup" aria-label="Frame orientation">
          <button type="button" role="radio" aria-checked={draftOrientation === 'vertical'} className={`frame-orient-btn ${draftOrientation === 'vertical' ? 'selected' : ''}`} onClick={() => setDraftOrientation('vertical')}>
            <span className="orient-shape vertical" aria-hidden="true" />
            <div><b>Vertical frame</b><small>Tall portrait</small></div>
          </button>
          <button type="button" role="radio" aria-checked={draftOrientation === 'horizontal'} className={`frame-orient-btn ${draftOrientation === 'horizontal' ? 'selected' : ''}`} onClick={() => setDraftOrientation('horizontal')}>
            <span className="orient-shape horizontal" aria-hidden="true" />
            <div><b>Horizontal frame</b><small>Wide landscape</small></div>
          </button>
        </div>

        <div className="frame-size-panel">
          <div className="frame-size-head">
            <label htmlFor="wall-frame-size">Frame size</label>
            <b>{frameSizeLabel(draftSize)} · {draftSize}%</b>
          </div>
          <input
            id="wall-frame-size"
            className="sr-slider"
            type="range"
            min="60"
            max="160"
            step="5"
            value={draftSize}
            onChange={(e) => setDraftSize(Number(e.target.value))}
          />
          <div className="frame-size-presets" role="group" aria-label="Frame size presets">
            {FRAME_SIZE_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                className={`frame-size-pill ${draftSize === preset.value ? 'selected' : ''}`}
                onClick={() => setDraftSize(preset.value)}
              >
                {preset.label} <small>{preset.value}%</small>
              </button>
            ))}
          </div>
        </div>

        <div className="frame-upload-row">
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={handleFile} />
          <button type="button" className="button-quiet outlined frame-upload-btn" disabled={busy} onClick={() => fileRef.current?.click()}>
            <Upload size={14} /> {busy ? 'Processing…' : draftPhoto ? 'Change picture' : 'Upload picture'}
          </button>
          {draftPhoto && <button type="button" className="button-danger" onClick={() => { setDraftPhoto(''); setUrlInput(''); setError('') }}>
            <Trash2 size={13} /> Remove
          </button>}
        </div>

        <label className="form-label">Or paste image link <span className="optional">OPTIONAL</span>
          <input type="url" value={urlInput} onChange={(e) => applyUrl(e.target.value)} placeholder="https://example.com/your-photo.jpg" />
        </label>

        {error && <div className="sleep-form-error" role="alert">{error}</div>}

        <div className="modal-actions">
          <button type="button" className="button-quiet" onClick={onClose}>Cancel</button>
          <button type="submit" className="button-primary" disabled={busy}>Save frame <Check size={14} /></button>
        </div>
      </form>
    </div>
  </div>
}

export default function SleepRoom({ sleepRoom, onSaveSleepRoom }) {
  const rawRoom = { ...defaultSleepRoom, ...(sleepRoom || {}) }
  const [autoScene, setAutoScene] = useState(() => getAutoTimeOfDay())
  const activeMode = modeMeta(autoScene)
  const room = { ...rawRoom, scene: activeMode.id }
  const roomRef = useRef(room)
  roomRef.current = room

  useEffect(() => {
    const syncScene = () => {
      const next = getAutoTimeOfDay()
      setAutoScene((cur) => (cur === next ? cur : next))
    }
    const timer = window.setInterval(syncScene, 60_000)
    window.addEventListener('focus', syncScene)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', syncScene)
    }
  }, [])

  const [autoBanner, setAutoBanner] = useState('')
  const [savedPing, setSavedPing] = useState(false)
  const [frameMode, setFrameMode] = useState(null) // null | 'view' | 'edit'
  const [frameImgFailed, setFrameImgFailed] = useState(false)
  const lastTriggeredRef = useRef('')
  const savedTimerRef = useRef(null)
  const frameSize = clampFrameSize(room.frameSize)
  const frameOrientation = room.frameOrientation === 'horizontal' ? 'horizontal' : 'vertical'
  const activeDecor = decorMeta(room.wallDecor)
  const hasFramePhoto = Boolean(room.framePhoto) && !frameImgFailed
  useEffect(() => { setFrameImgFailed(false) }, [room.framePhoto])

  const activeColor = colorMeta(room.color)
  const isLit = room.lightsOn && room.brightness > 0
  const effectiveBrightness = isLit ? room.brightness / 100 : 0

  const updateRoom = (patch, showSaved = false) => {
    onSaveSleepRoom({ ...roomRef.current, ...patch })
    if (showSaved) {
      setSavedPing(true)
      window.clearTimeout(savedTimerRef.current)
      savedTimerRef.current = window.setTimeout(() => setSavedPing(false), 1800)
    }
  }

  useEffect(() => () => window.clearTimeout(savedTimerRef.current), [])

  const toggleLamp = () => {
    if (isLit) {
      updateRoom({ lightsOn: false })
    } else {
      updateRoom({ lightsOn: true, brightness: room.brightness > 0 ? room.brightness : 60 })
    }
  }

  useEffect(() => {
    if (!room.remindersEnabled) return undefined
    const checkSchedule = () => {
      const now = currentHHMM()
      const todayStamp = `${new Date().toDateString()}:${now}`
      const current = roomRef.current
      if (now === current.autoSleepTime && lastTriggeredRef.current !== `${todayStamp}:auto`) {
        lastTriggeredRef.current = `${todayStamp}:auto`
        const target = modeMeta(current.preferredScene)
        onSaveSleepRoom({
          ...current,
          lightsOn: target.defaultLightsOn,
          brightness: target.defaultLightsOn ? (current.brightness > 0 ? current.brightness : target.defaultBrightness) : current.brightness,
        })
        setAutoBanner(`${target.label} lighting activated (${formatTime12h(current.autoSleepTime)}).`)
      } else if (now === current.bedtime && lastTriggeredRef.current !== `${todayStamp}:bed`) {
        lastTriggeredRef.current = `${todayStamp}:bed`
        setAutoBanner(`It’s ${formatTime12h(current.bedtime)} — time to wind down for bed.`)
      }
    }
    const timer = window.setInterval(checkSchedule, 20_000)
    return () => window.clearInterval(timer)
  }, [room.remindersEnabled, room.autoSleepTime, room.bedtime, room.preferredScene])

  const roomStyle = {
    '--lamp-hex': activeColor.hex,
    '--lamp-rgb': activeColor.rgb,
    '--lamp-power': effectiveBrightness,
  }

  const autoCountdown = room.remindersEnabled ? formatCountdown(minutesUntilTime(room.autoSleepTime)) : ''
  const bedCountdown = room.remindersEnabled ? formatCountdown(minutesUntilTime(room.bedtime)) : ''
  const ActiveIcon = activeMode.icon

  return <section className={`sleep-room-section tod-${activeMode.id} ${isLit ? 'lights-on' : 'lights-off'}`} style={roomStyle} aria-label="Sleep Room and Bedtime Lights">
    <div className="sleep-room-header">
      <div>
        <span className="sleep-room-kicker"><ActiveIcon size={12} /> SLEEP ROOM · {activeMode.label.toUpperCase()}</span>
        <h2>Your room, any hour</h2>
        <p>Your window updates automatically with the time of day — tap the bedside lamp to tune its glow.</p>
      </div>
      <div className="sleep-room-status-pill">
        <i className={isLit ? 'lit' : ''} />
        <span>{activeMode.label} · {isLit ? `Lamp ${room.brightness}%` : 'Lamp off'}</span>
      </div>
    </div>

    {autoBanner && <div className="sleep-room-banner" role="status">
      <Sparkles size={14} />
      <span>{autoBanner}</span>
      <button type="button" aria-label="Dismiss bedtime notice" onClick={() => setAutoBanner('')}>✕</button>
    </div>}

    <div className="sleep-room-grid">
      {/* Interactive Bedroom Visual matching time-of-day window & room lighting */}
      <div className={`bedroom-stage tod-${activeMode.id}`} role="group" aria-label={`${activeMode.label} bedroom view`}>
        <div className="bedroom-wall-tint" aria-hidden="true" />
        <WallDecorArt decor={activeDecor.id} />
        {activeMode.id === 'night' && <div className="bedroom-stars" aria-hidden="true">
          <i /><i /><i /><i /><i /><i /><i /><i />
        </div>}

        {/* Subtle Spider-Man web accents inside the room only on Spider-Man theme */}
        <svg className="sr-spidey-web tl" viewBox="0 0 120 120" fill="none" aria-hidden="true">
          <g stroke="currentColor" strokeWidth="1">
            <line x1="0" y1="0" x2="112" y2="10" /><line x1="0" y1="0" x2="96" y2="54" /><line x1="0" y1="0" x2="62" y2="96" /><line x1="0" y1="0" x2="12" y2="114" />
            <path d="M36 0 Q34 20 22 32 Q12 40 0 42" /><path d="M72 0 Q68 38 46 64 Q24 84 0 88" />
          </g>
        </svg>

        {/* Window — transforms across Morning (sunrise), Afternoon (bright sky), Evening (sunset), Night (moon & stars) */}
        <div className="bedroom-window" aria-hidden="true">
          <div className="window-night-sky">
            {activeMode.id === 'morning' && <>
              <span className="window-sun sunrise" />
              <span className="window-hills morning" />
              <span className="window-cloud c1" />
              <span className="window-cloud c2" />
            </>}
            {activeMode.id === 'afternoon' && <>
              <span className="window-sun day" />
              <span className="window-cloud c1 bright" />
              <span className="window-cloud c2 bright" />
              <span className="window-cloud c3 bright" />
            </>}
            {activeMode.id === 'evening' && <>
              <span className="window-sun sunset" />
              <span className="window-hills evening" />
              <span className="window-cloud c1 dusk" />
              <span className="window-star s1 dim" />
              <span className="window-star s5 dim" />
            </>}
            {activeMode.id === 'night' && <>
              <span className="window-moon" />
              <span className="window-star s1" />
              <span className="window-star s2" />
              <span className="window-star s3" />
              <span className="window-star s4" />
              <span className="window-star s5" />
              <span className="window-cloud c1 night" />
            </>}
          </div>
          <span className="window-bar-v" />
          <span className="window-bar-h" />
          <span className="window-sill" />
        </div>
        <div className="window-beam" aria-hidden="true" />

        {/* Interactive single wall photo frame (Vertical/Horizontal + resizable) */}
        <div className="bedroom-wall-gallery" aria-label="Bedroom wall photo frame">
          <button
            type="button"
            className={`bedroom-wall-art orientation-${frameOrientation} ${hasFramePhoto ? 'has-photo' : ''}`}
            style={{ '--frame-scale': frameSize / 100 }}
            onClick={() => setFrameMode(hasFramePhoto ? 'view' : 'edit')}
            aria-label={hasFramePhoto ? 'View your bedroom wall photo full size' : 'Add your picture to the bedroom wall frame'}
            title={hasFramePhoto ? 'Click to bring photo forward' : 'Click to add your picture'}
          >
            {hasFramePhoto
              ? <img src={room.framePhoto} alt="" onError={() => setFrameImgFailed(true)} />
              : <span className="wall-art-glyph" aria-hidden="true" />}
            <span className="wall-art-hint" aria-hidden="true">{hasFramePhoto ? 'View' : '+ Photo'}</span>
          </button>
        </div>

        {/* Bedside table with lamp & light spill anchored EXACTLY to the lamp shade */}
        <div className="bedroom-nightstand">
          <button
            type="button"
            className={`bedside-lamp-btn ${isLit ? 'on' : 'off'}`}
            aria-pressed={isLit}
            aria-label={isLit ? 'Turn bedside lamp off' : 'Turn bedside lamp on'}
            title={isLit ? 'Click to turn lamp off' : 'Click to turn lamp on'}
            onClick={toggleLamp}
          >
            <span className="bs-halo" aria-hidden="true" />
            <span className="bs-cone-up" aria-hidden="true" />
            <span className="bs-cone-down" aria-hidden="true" />
            <span className="bs-shade"><i className="bs-bulb" /></span>
            <span className="bs-stem" />
            <span className="bs-base" />
          </button>
          <span className="nightstand-book" aria-hidden="true" />
          <div className="nightstand-body" aria-hidden="true">
            <span className="nightstand-drawer"><i /></span>
            <span className="nightstand-drawer"><i /></span>
          </div>
        </div>

        {/* Cozy Bed */}
        <div className="bedroom-bed" aria-hidden="true">
          <div className="bed-headboard" />
          <div className="bed-pillows">
            <span className="bed-pillow left" />
            <span className="bed-pillow right" />
          </div>
          <div className="bed-sheet" />
          <div className="bed-duvet"><span className="duvet-fold" /></div>
          <div className="bed-frame" />
          <div className="bed-legs"><i /><i /></div>
        </div>

        <div className="bedroom-floor" aria-hidden="true">
          <span className="bedroom-rug" />
        </div>

        <button type="button" className="bedroom-tap-chip" onClick={toggleLamp}>
          <Power size={11} /> {isLit ? 'Turn lamp off' : 'Turn lamp on'}
        </button>
      </div>

      {/* Right Control Panel: Lamp Controls + Time-of-Day Selector */}
      <div className="sleep-room-controls">
        <div className="sr-panel">
          <div className="sr-panel-head">
            <span className="sr-kicker"><Sun size={11} /> BEDSIDE LAMP</span>
            <button type="button" className={`sr-power-btn ${isLit ? 'on' : ''}`} aria-pressed={isLit} onClick={toggleLamp}>
              <Power size={12} /> {isLit ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className="sr-brightness-wrap">
            <div className="sr-brightness-meta">
              <label htmlFor="sleep-lamp-brightness">Brightness</label>
              <b>{isLit ? `${room.brightness}%` : 'Off'}</b>
            </div>
            <input
              id="sleep-lamp-brightness"
              className="sr-slider"
              type="range"
              min="0"
              max="100"
              step="1"
              value={isLit ? room.brightness : 0}
              onChange={(e) => {
                const next = Number(e.target.value)
                updateRoom({ brightness: next, lightsOn: next > 0 })
              }}
            />
          </div>

          <div className="sr-colors-wrap">
            <span className="sr-sub-label">Light color</span>
            <div className="sr-color-row" role="radiogroup" aria-label="Bedside lamp color">
              {LAMP_COLORS.map((item) => {
                const selected = room.color === item.id && isLit
                return <button
                  key={item.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  title={item.label}
                  aria-label={item.label}
                  className={`sr-color-swatch ${selected ? 'selected' : ''}`}
                  style={{ '--swatch': item.hex, '--swatch-rgb': item.rgb }}
                  onClick={() => updateRoom({ color: item.id, lightsOn: true, brightness: room.brightness > 0 ? room.brightness : 60 })}
                >
                  {selected && <Check size={11} strokeWidth={2.8} />}
                </button>
              })}
            </div>
          </div>
        </div>

        {/* Wall Decoration Theme Selector (saved & synced across devices) */}
        <div className="sr-panel">
          <div className="sr-panel-head">
            <span className="sr-kicker"><Sparkles size={11} /> WALL DECORATION</span>
            <span className="sr-active-color">{activeDecor.desc}</span>
          </div>
          <div className="sr-scenes-grid sr-tod-grid" role="radiogroup" aria-label="Bedroom wall decoration theme">
            {WALL_DECOR_THEMES.map((decor) => {
              const selected = activeDecor.id === decor.id
              const Icon = decor.icon
              return <button
                key={decor.id}
                type="button"
                role="radio"
                aria-checked={selected}
                className={`sr-scene-btn sr-decor-${decor.id} ${selected ? 'active' : ''}`}
                onClick={() => updateRoom({ wallDecor: decor.id }, true)}
              >
                <span className="sr-tod-icon" aria-hidden="true"><Icon size={14} /></span>
                <div>
                  <b>{decor.label}</b>
                  <small>{decor.desc}</small>
                </div>
              </button>
            })}
          </div>
        </div>
      </div>
    </div>

    {/* Bedtime Automation Bar */}
    <div className="sr-automation-card">
      <div className="sr-automation-head">
        <div>
          <span className="sr-kicker"><AlarmClock size={11} /> BEDTIME AUTOMATION</span>
          <h3>Daily room schedule</h3>
        </div>
        <div className="sr-auto-head-right">
          {savedPing && <span className="sr-saved-badge"><Check size={11} /> Saved</span>}
          <button
            type="button"
            className={`sr-reminder-toggle ${room.remindersEnabled ? 'on' : ''}`}
            role="switch"
            aria-checked={room.remindersEnabled}
            onClick={() => updateRoom({ remindersEnabled: !room.remindersEnabled }, true)}
          >
            {room.remindersEnabled ? <Bell size={12} /> : <BellOff size={12} />}
            <span>{room.remindersEnabled ? 'Reminders on' : 'Reminders off'}</span>
          </button>
        </div>
      </div>

      <div className="sr-automation-fields">
        <label className="sr-auto-field">
          <span><Moon size={11} /> Bedtime</span>
          <input type="time" value={room.bedtime} onChange={(e) => updateRoom({ bedtime: e.target.value }, true)} />
          {bedCountdown && <small>{bedCountdown}</small>}
        </label>
        <label className="sr-auto-field">
          <span><Sparkles size={11} /> Auto-switch time</span>
          <input type="time" value={room.autoSleepTime} onChange={(e) => updateRoom({ autoSleepTime: e.target.value }, true)} />
          {autoCountdown && <small>{autoCountdown}</small>}
        </label>
        <label className="sr-auto-field">
          <span><AlarmClock size={11} /> Wake-up time</span>
          <input type="time" value={room.wakeTime} onChange={(e) => updateRoom({ wakeTime: e.target.value }, true)} />
          <small>Morning target</small>
        </label>
        <label className="sr-auto-field">
          <span><MoonStar size={11} /> Preferred time mood</span>
          <select value={room.preferredScene} onChange={(e) => updateRoom({ preferredScene: e.target.value }, true)}>
            {TIME_OF_DAY_MODES.map((mode) => <option key={mode.id} value={mode.id}>{mode.label}</option>)}
          </select>
          <small>Activates automatically</small>
        </label>
      </div>
    </div>

    {frameMode === 'view' && hasFramePhoto && <FrameLightbox
      photo={room.framePhoto}
      orientation={frameOrientation}
      onEdit={() => setFrameMode('edit')}
      onClose={() => setFrameMode(null)}
    />}

    {frameMode === 'edit' && <FrameModal
      photo={room.framePhoto}
      orientation={frameOrientation}
      size={frameSize}
      onClose={() => setFrameMode(null)}
      onSave={(patch) => updateRoom(patch, true)}
    />}
  </section>
}

function WallDecorArt({ decor }) {
  if (decor === 'minimal') return null

  if (decor === 'fairy-lights') {
    const bulbs = [
      [32, 22], [74, 34], [122, 36], [170, 26], [218, 12],
      [268, 28], [318, 36], [368, 32], [416, 18], [468, 29], [516, 22],
    ]
    return <div className="sr-wall-decor sr-decor-art-fairy" aria-hidden="true">
      <svg viewBox="0 0 548 56" preserveAspectRatio="none" fill="none">
        <path d="M0 6 Q116 54 224 10 Q342 56 440 12 Q498 40 548 8" stroke="rgba(220,214,200,0.68)" strokeWidth="1.4" />
        {bulbs.map(([cx, cy], idx) => (
          <g key={idx} className={`sr-fairy-bulb b-${idx % 3}`}>
            <circle cx={cx} cy={cy} r="9" fill="rgba(255,216,120,0.28)" />
            <circle cx={cx} cy={cy} r="3.4" fill="#fff2be" />
          </g>
        ))}
      </svg>
    </div>
  }

  if (decor === 'hanging-ivy') {
    const leaves = [
      [26, 22, -25], [46, 14, 20], [18, 44, -40], [34, 62, 18], [20, 82, -28],
      [82, 18, 30], [108, 26, -15], [136, 16, 28], [92, 42, -32], [116, 54, 22],
      [168, 14, -20], [198, 22, 18], [184, 38, -28], [228, 10, 26], [62, 34, 15],
    ]
    return <div className="sr-wall-decor sr-decor-art-ivy" aria-hidden="true">
      <svg viewBox="0 0 280 110" fill="none">
        <path d="M12 0 Q38 36 22 96" stroke="#5b7d52" strokeWidth="1.8" />
        <path d="M62 0 Q94 26 122 62" stroke="#5b7d52" strokeWidth="1.6" />
        <path d="M148 0 Q176 20 194 46" stroke="#5b7d52" strokeWidth="1.4" />
        <path d="M210 0 Q228 12 246 18" stroke="#5b7d52" strokeWidth="1.3" />
        {leaves.map(([x, y, rot], idx) => (
          <ellipse
            key={idx}
            cx={x}
            cy={y}
            rx="7.5"
            ry="4.2"
            fill={idx % 2 === 0 ? '#6ca165' : '#4f824b'}
            opacity="0.9"
            transform={`rotate(${rot} ${x} ${y})`}
          />
        ))}
      </svg>
    </div>
  }

  if (decor === 'star-garland') {
    const items = [
      [48, 26, 'star'], [104, 38, 'dot'], [162, 30, 'moon'], [220, 42, 'star'],
      [278, 28, 'dot'], [336, 36, 'star'], [394, 24, 'moon'], [452, 34, 'dot'],
    ]
    return <div className="sr-wall-decor sr-decor-art-stars" aria-hidden="true">
      <svg viewBox="0 0 520 62" preserveAspectRatio="none" fill="none">
        <path d="M0 8 Q130 34 260 12 Q390 34 520 8" stroke="rgba(232,208,154,0.68)" strokeWidth="1.3" />
        {items.map(([x, y, kind], idx) => (
          <g key={idx} className={`sr-garland-item g-${idx % 3}`}>
            <line x1={x} y1={idx % 2 === 0 ? 15 : 22} x2={x} y2={y - 6} stroke="rgba(232,208,154,0.6)" strokeWidth="1" />
            {kind === 'star' && (
              <polygon
                points={`${x},${y - 7} ${x + 2.2},${y - 2.2} ${x + 7},${y - 1.5} ${x + 3.4},${y + 1.8} ${x + 4.3},${y + 6.5} ${x},${y + 4.1} ${x - 4.3},${y + 6.5} ${x - 3.4},${y + 1.8} ${x - 7},${y - 1.5} ${x - 2.2},${y - 2.2}`}
                fill="#ffe599"
              />
            )}
            {kind === 'moon' && (
              <path
                d={`M${x + 2} ${y - 6} A6.5 6.5 0 1 0 ${x + 2} ${y + 6} A4.8 4.8 0 1 1 ${x + 2} ${y - 6} Z`}
                fill="#f6ebd0"
              />
            )}
            {kind === 'dot' && <circle cx={x} cy={y} r="3" fill="#ffd98a" />}
          </g>
        ))}
      </svg>
    </div>
  }

  return null
}
