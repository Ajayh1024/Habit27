import React from 'react'

/**
 * Hairline-inspired minimal isometric line illustrations for empty screens.
 * Monochrome stroke art driven by CSS variables so every illustration adapts
 * cleanly across Light, Dark, and Spider-Man themes.
 */
function IsoSvg({ variant }) {
  const stroke = 'currentColor'
  const accent = 'var(--ds-accent, #2f7353)'

  if (variant === 'books') {
    return (
      <svg viewBox="0 0 120 96" fill="none" aria-hidden="true" className="empty-iso-svg">
        <path d="M18 68L60 88L102 68L60 48L18 68Z" stroke={stroke} strokeOpacity="0.22" strokeWidth="1.4" />
        <path d="M36 56L54 47L54 24L36 33Z" stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M54 47L66 53L66 30L54 24Z" stroke={stroke} strokeOpacity="0.5" strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M68 58L86 49L86 28L68 37Z" stroke={accent} strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M68 37L62 34L80 25L86 28" stroke={accent} strokeWidth="1.4" strokeLinejoin="round" />
        <line x1="42" y1="38" x2="49" y2="34.5" stroke={stroke} strokeOpacity="0.4" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    )
  }

  if (variant === 'sleep') {
    return (
      <svg viewBox="0 0 120 96" fill="none" aria-hidden="true" className="empty-iso-svg">
        <path d="M18 64L60 84L102 64L60 44L18 64Z" stroke={stroke} strokeOpacity="0.22" strokeWidth="1.4" />
        <path d="M34 52L60 39L86 52L60 65L34 52Z" stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M40 49L56 41L66 46L50 54L40 49Z" stroke={accent} strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M74 21C67 22 63 29 66 35C69 40 76 42 82 38C76 37 72 31 74 25C74.5 23.5 74.5 22 74 21Z" stroke={accent} strokeWidth="1.5" strokeLinejoin="round" />
        <circle cx="48" cy="24" r="1.4" fill={stroke} fillOpacity="0.35" />
        <circle cx="88" cy="26" r="1.2" fill={stroke} fillOpacity="0.35" />
      </svg>
    )
  }

  if (variant === 'money') {
    return (
      <svg viewBox="0 0 120 96" fill="none" aria-hidden="true" className="empty-iso-svg">
        <ellipse cx="60" cy="70" rx="34" ry="12" stroke={stroke} strokeOpacity="0.22" strokeWidth="1.4" />
        <path d="M38 56C38 61.5 47.8 66 60 66C72.2 66 82 61.5 82 56V46" stroke={stroke} strokeWidth="1.5" />
        <ellipse cx="60" cy="46" rx="22" ry="10" stroke={stroke} strokeWidth="1.5" />
        <path d="M46 34C46 38.5 52.3 42 60 42C67.7 42 74 38.5 74 34V27" stroke={accent} strokeWidth="1.6" />
        <ellipse cx="60" cy="27" rx="14" ry="6.5" stroke={accent} strokeWidth="1.6" />
      </svg>
    )
  }

  if (variant === 'planner') {
    return (
      <svg viewBox="0 0 120 96" fill="none" aria-hidden="true" className="empty-iso-svg">
        <path d="M22 58L60 77L98 58L60 39L22 58Z" stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M22 65L60 84L98 65" stroke={stroke} strokeOpacity="0.3" strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M40 49L78 68M58 40L96 59M41 67L79 48" stroke={stroke} strokeOpacity="0.22" strokeWidth="1.2" />
        <path d="M53 56L60 52.5L67 56L60 59.5L53 56Z" fill={accent} fillOpacity="0.25" stroke={accent} strokeWidth="1.5" />
        <path d="M60 40V22L74 28L60 34" stroke={accent} strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
    )
  }

  if (variant === 'journal') {
    return (
      <svg viewBox="0 0 120 96" fill="none" aria-hidden="true" className="empty-iso-svg">
        <path d="M26 56L60 74L94 56L60 38L26 56Z" stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M60 38V74" stroke={stroke} strokeOpacity="0.35" strokeWidth="1.4" />
        <path d="M26 62L60 80L94 62" stroke={stroke} strokeOpacity="0.28" strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M44 49L54 54.5M38 54L52 61.5M67 54.5L78 49" stroke={stroke} strokeOpacity="0.35" strokeWidth="1.3" strokeLinecap="round" />
        <path d="M74 24L84 29L68 51L63 53L64 47L74 24Z" stroke={accent} strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
    )
  }

  if (variant === 'stats') {
    return (
      <svg viewBox="0 0 120 96" fill="none" aria-hidden="true" className="empty-iso-svg">
        <path d="M18 66L60 86L102 66" stroke={stroke} strokeOpacity="0.24" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M36 66V50L44 46V62L36 66Z" stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M54 66V38L62 34V62L54 66Z" stroke={accent} strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M72 66V45L80 41V62L72 66Z" stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M30 46L58 26L86 35" stroke={accent} strokeWidth="1.5" strokeDasharray="3 3" strokeLinecap="round" />
      </svg>
    )
  }

  // Default: 'habits' / 'goals' isometric stepping tiles
  return (
    <svg viewBox="0 0 120 96" fill="none" aria-hidden="true" className="empty-iso-svg">
      <path d="M22 64L42 54L62 64L42 74L22 64Z" stroke={stroke} strokeOpacity="0.35" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M40 50L60 40L80 50L60 60L40 50Z" stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M58 36L78 26L98 36L78 46L58 36Z" stroke={accent} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M72 36L76.5 40L84.5 32.5" stroke={accent} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export default function EmptyState({
  variant = 'habits',
  title,
  description,
  actionLabel,
  onAction,
  compact = false,
}) {
  return (
    <div className={`empty-iso-state ${compact ? 'is-compact' : ''}`} role="status">
      <IsoSvg variant={variant} />
      {title && <h3 className="empty-iso-title">{title}</h3>}
      {description && <p className="empty-iso-desc">{description}</p>}
      {actionLabel && onAction && (
        <button type="button" className="button-primary empty-iso-btn" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  )
}
