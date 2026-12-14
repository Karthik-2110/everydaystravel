import { track as recordClick } from './activity'
import { useCallback, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import styles from './draw.module.css'

export default function useCoachRail(activity?: string) {
  const rail = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState({ start: true, end: false })
  const updateEdges = useCallback((track: HTMLDivElement) => {
    const max = track.scrollWidth - track.clientWidth
    const start = track.scrollLeft <= 1
    const end = max - track.scrollLeft <= 1
    setEdges(prev => prev.start === start && prev.end === end ? prev : { start, end })
  }, [])

  const attachRail = useCallback((track: HTMLDivElement | null) => {
    rail.current = track
    if (!track) return
    updateEdges(track)
    const observer = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => updateEdges(track)) : null
    observer?.observe(track)
    return () => {
      observer?.disconnect()
      rail.current = null
    }
  }, [updateEdges])

  function stepCoach(direction: number) {
    const track = rail.current
    if (!track) return
    recordClick(activity, direction < 0 ? 'previous' : 'next')
    track.dataset.centered = "true"
    const first = track.children[0].getBoundingClientRect().left
    const positions = Array.from(track.children, coach => coach.getBoundingClientRect().left - first)
    if (direction < 0) positions.reverse()
    const left = positions.find(x => (x - track.scrollLeft) * direction > 1)
    if (left !== undefined) track.scrollTo({ left })
  }

  const arrows = edges.start && edges.end ? null : (
    <div className={styles.arrows}>
      <button type="button" className={styles.arrow} aria-label="Previous coach" disabled={edges.start} onClick={() => stepCoach(-1)}>
        <ChevronLeft size={22} aria-hidden="true" />
      </button>
      <button type="button" className={styles.arrow} aria-label="Next coach" disabled={edges.end} onClick={() => stepCoach(1)}>
        <ChevronRight size={22} aria-hidden="true" />
      </button>
    </div>
  )
  return { rail, attachRail, updateEdges, arrows }
}
