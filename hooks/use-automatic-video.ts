'use client'

import { useEffect, useState, type RefObject } from 'react'

interface MediaConnection extends EventTarget {
  saveData?: boolean
  effectiveType?: string
  downlink?: number
}

/** The homepage can start as soon as it is visible. Other clips wait for page load. */
export function useAutomaticVideo(
  container: RefObject<HTMLElement | null>,
  enabled: boolean,
  mode: 'hero' | 'deferred' = 'deferred',
) {
  // A pending visibility check is distinct from a decision to skip playback.
  const [allowed, setAllowed] = useState<boolean | null>(null)

  useEffect(() => {
    if (!enabled || !container.current) return
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const data = window.matchMedia('(prefers-reduced-data: reduce)')
    const connection = (navigator as Navigator & { connection?: MediaConnection }).connection
    let inView = false
    const update = () => {
      const slow = ['slow-2g', '2g', '3g'].includes(connection?.effectiveType ?? '') ||
        (connection?.downlink !== undefined && connection.downlink < 1.5)
      // The hero has its own buffering timeout. A fluctuating speed estimate
      // should not interrupt a clip that is already playing smoothly.
      const ready = mode === 'hero' || (document.readyState === 'complete' && !slow)
      setAllowed(inView && ready && !document.hidden &&
        !motion.matches && !data.matches && !connection?.saveData)
    }
    const observer = 'IntersectionObserver' in window ? new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting
      update()
    }) : null
    if (observer) observer.observe(container.current)
    else update()
    if (mode === 'deferred') window.addEventListener('load', update)
    document.addEventListener('visibilitychange', update)
    motion.addEventListener('change', update)
    data.addEventListener('change', update)
    connection?.addEventListener?.('change', update)
    return () => {
      observer?.disconnect()
      window.removeEventListener('load', update)
      document.removeEventListener('visibilitychange', update)
      motion.removeEventListener('change', update)
      data.removeEventListener('change', update)
      connection?.removeEventListener?.('change', update)
    }
  }, [container, enabled, mode])

  return enabled && allowed
}
