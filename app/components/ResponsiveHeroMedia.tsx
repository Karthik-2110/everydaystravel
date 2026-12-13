'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useAutomaticVideo } from '@/hooks/use-automatic-video'
import { imagekitLoader } from '../lib/imagekit-gallery'

export default function ResponsiveHeroMedia({ photos, poster, video }: {
  photos: string[]
  poster: string
  video?: string
}) {
  const container = useRef<HTMLDivElement>(null)
  const allowed = useAutomaticVideo(container, Boolean(video))
  const [playing, setPlaying] = useState(false)
  const [current, setCurrent] = useState<string>()
  const resetOnUnmount = useCallback((element: HTMLVideoElement | null) => {
    if (!element) setPlaying(false)
  }, [])
  const showingVideo = allowed && playing

  useEffect(() => {
    if (showingVideo) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    let timer: number
    let generation = 0
    let index = 0

    function schedule() {
      timer = window.setTimeout(async () => {
        const version = generation
        index = (index + 1) % photos.length
        const next = new Image()
        next.src = photos[index]
        try {
          await next.decode()
          if (version === generation) setCurrent(next.src)
        } catch {
          // Keep the visible photo while advancing past a failed request.
        }
        if (version === generation) schedule()
      }, 4500)
    }

    function sync() {
      generation++
      window.clearTimeout(timer)
      if (!reduced.matches && !document.hidden && photos.length > 1) schedule()
    }

    sync()
    reduced.addEventListener('change', sync)
    document.addEventListener('visibilitychange', sync)
    return () => {
      generation++
      window.clearTimeout(timer)
      reduced.removeEventListener('change', sync)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [photos, showingVideo])

  return (
    <div ref={container} className="absolute inset-0">
      <picture>
        {!current && <source media="(min-width: 768px)" srcSet={imagekitLoader({ src: poster, width: 1600 })} />}
        <img src={current ?? photos[0]} alt="" fetchPriority="high" className="absolute inset-0 h-full w-full object-cover object-center" />
      </picture>
      {allowed && video && <video
        ref={resetOnUnmount}
        src={video} autoPlay muted playsInline loop
        aria-hidden="true"
        onPlaying={() => setPlaying(true)}
        onWaiting={() => setPlaying(false)}
        onError={() => setPlaying(false)}
        className={`absolute inset-0 h-full w-full object-cover transition-opacity ${showingVideo ? 'opacity-100' : 'opacity-0'}`}
      />}
    </div>
  )
}
