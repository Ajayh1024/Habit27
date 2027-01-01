import './skeletons.css'

export function AppBootSkeleton() {
  return (
    <div className="sk-app-boot" aria-busy="true" aria-label="Loading HABIT27">
      <aside className="sk-sidebar">
        <div className="sk-box sk-logo" />
        <div className="sk-box sk-line short" />
        {Array.from({ length: 8 }, (_, i) => <div key={i} className="sk-box sk-nav" />)}
      </aside>
      <main className="sk-main">
        <div className="sk-topbar">
          <div className="sk-box sk-line med" />
          <div className="sk-box sk-pill" />
        </div>
        <SectionSkeleton view="dashboard" />
      </main>
    </div>
  )
}

export default function SectionSkeleton({ view = 'dashboard' }) {
  if (view === 'dashboard') {
    return (
      <div className="sk-section" aria-busy="true" aria-label="Loading dashboard">
        <div className="sk-bento-top">
          <div className="sk-box sk-hero" />
          <div className="sk-box sk-hero" />
        </div>
        <div className="sk-dash-cols">
          <div className="sk-box sk-tall-card" />
          <div className="sk-stack">
            <div className="sk-box sk-med-card" />
            <div className="sk-box sk-med-card" />
          </div>
        </div>
      </div>
    )
  }

  if (view === 'library') {
    return (
      <div className="sk-section" aria-busy="true" aria-label="Loading library">
        <div className="sk-box sk-shelf" />
        <div className="sk-grid-3">
          <div className="sk-box sk-med-card" />
          <div className="sk-box sk-med-card" />
          <div className="sk-box sk-med-card" />
        </div>
      </div>
    )
  }

  if (view === 'sleep') {
    return (
      <div className="sk-section" aria-busy="true" aria-label={`Loading ${view}`}>
        <div className="sk-box sk-stage" />
        <div className="sk-grid-4">
          {Array.from({ length: 4 }, (_, i) => <div key={i} className="sk-box sk-kpi" />)}
        </div>
        <div className="sk-grid-2">
          <div className="sk-box sk-med-card" />
          <div className="sk-box sk-med-card" />
        </div>
      </div>
    )
  }

  if (view === 'money') {
    return (
      <div className="sk-section" aria-busy="true" aria-label="Loading money tracker">
        <div className="sk-bento-top">
          <div className="sk-box sk-med-card" />
          <div className="sk-grid-2">
            {Array.from({ length: 4 }, (_, i) => <div key={i} className="sk-box sk-kpi" />)}
          </div>
        </div>
        <div className="sk-box sk-tall-card" />
      </div>
    )
  }

  if (view === 'journal') {
    return (
      <div className="sk-section" aria-busy="true" aria-label="Loading journal">
        <div className="sk-grid-2">
          <div className="sk-box sk-book-sk" />
          <div className="sk-box sk-book-sk" />
        </div>
      </div>
    )
  }

  if (view === 'planner') {
    return (
      <div className="sk-section" aria-busy="true" aria-label="Loading life planner">
        <div className="sk-box sk-bar" />
        <div className="sk-dash-cols">
          <div className="sk-box sk-tall-card" />
          <div className="sk-box sk-tall-card" />
        </div>
      </div>
    )
  }

  return (
    <div className="sk-section" aria-busy="true" aria-label={`Loading ${view}`}>
      <div className="sk-grid-4">
        {Array.from({ length: 4 }, (_, i) => <div key={i} className="sk-box sk-kpi" />)}
      </div>
      <div className="sk-box sk-tall-card" />
    </div>
  )
}
