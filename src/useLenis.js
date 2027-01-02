import { useEffect, useRef } from 'react'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'

/**
 * Calm smooth scrolling on long pages only.
 * - Automatically disabled when `prefers-reduced-motion: reduce` is active.
 * - Automatically paused when a modal or sheet is open (`paused`).
 * - Leaves nested scrollers marked with `data-lenis-prevent` (habit grid, modals,
 *   horizontal heatmaps) on native scrolling.
 */
export function useLenis({ enabled = true, paused = false, resetKey = '' } = {}) {
  const lenisRef = useRef(null)

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return undefined
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduced) return undefined

    const lenis = new Lenis({
      autoRaf: true,
      lerp: 0.1,
      smoothWheel: true,
      syncTouch: false,
      respectReducedMotion: true,
      prevent: (node) => Boolean(node?.closest?.('[data-lenis-prevent], .modal-backdrop, .mobile-sheet-backdrop, .tracker-scroll')),
    })
    lenisRef.current = lenis

    return () => {
      lenis.destroy()
      lenisRef.current = null
    }
  }, [enabled])

  useEffect(() => {
    const lenis = lenisRef.current
    if (!lenis) return
    if (paused) lenis.stop()
    else lenis.start()
  }, [paused])

  useEffect(() => {
    const lenis = lenisRef.current
    if (!lenis) return
    lenis.reset()
  }, [resetKey])
}
