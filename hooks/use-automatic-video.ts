'use client'

import { useEffect, useState, type RefObject } from 'react'

interface MediaConnection extends EventTarget {
  saveData?: boolean
  effectiveType?: string
  downlink?: number
}

/** Only spend bandwidth on automatic playback after the page loads, in view. */
export function useAutomaticVideo(container: RefObject<HTMLElement | null>, enabled: boolean) {
  const [allowed, setAllowed] = useState(false)

  useEffect(() => {
    if (!enabled || !container.current || !('IntersectionObserver' in window)) return
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const data = window.matchMedia('(prefers-reduced-data: reduce)')
    const connection = (navigator as Navigator & { connection?: MediaConnection }).connection
    let inView = false
    const update = () => {
      const slow = ['slow-2g', '2g', '3g'].includes(connection?.effectiveType ?? '') ||
        (connection?.downlink !== undefined && connection.downlink < 1.5)
      // Safari does not expose NetworkInformation. A slow first render is
      // enough reason to keep the poster even without a connection estimate.
      const navigation = performance.getEntriesByType?.('navigation')[0] as PerformanceNavigationTiming | undefined
      const slowPageLoad = !connection?.effectiveType && connection?.downlink === undefined &&
        (navigation?.loadEventStart ?? 0) > 3000
      setAllowed(inView && document.readyState === 'complete' && !document.hidden &&
        !motion.matches && !data.matches && !connection?.saveData && !slow && !slowPageLoad)
    }
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting
      update()
    })
    observer.observe(container.current)
    window.addEventListener('load', update)
    document.addEventListener('visibilitychange', update)
    motion.addEventListener('change', update)
    data.addEventListener('change', update)
    connection?.addEventListener?.('change', update)
    return () => {
      observer.disconnect()
      window.removeEventListener('load', update)
      document.removeEventListener('visibilitychange', update)
      motion.removeEventListener('change', update)
      data.removeEventListener('change', update)
      connection?.removeEventListener?.('change', update)
    }
  }, [container, enabled])

  return enabled && allowed
}
