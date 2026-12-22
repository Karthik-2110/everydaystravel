'use client'

import { useEffect, useRef, useState } from 'react'
import { useAutomaticVideo } from '@/hooks/use-automatic-video'
import coachPoster from '../lib/coach-poster.json'
import { imagekitLoader } from '../lib/imagekit-gallery'

export default function ResponsiveHeroMedia({ photos, poster, video }: {
  photos: string[]
  poster: string
  video?: string
}) {
  const container = useRef<HTMLDivElement>(null)
  const player = useRef<HTMLVideoElement>(null)
  const [phase, setPhase] = useState<'intro' | 'ended' | 'photos'>('intro')
  const [current, setCurrent] = useState<string>()
  const allowed = useAutomaticVideo(container, Boolean(video) && phase !== 'photos', 'hero')
  const showPhotos = phase !== 'intro' || allowed === false
  const tryVideo = allowed && phase === 'intro'

  useEffect(() => {
    const clip = player.current
    if (!tryVideo || !clip) return
    let active = true
    let timeout: number | undefined
    const fallback = () => { if (active) setPhase('photos') }
    const waiting = () => { timeout ??= window.setTimeout(fallback, 4000) }
    const playing = () => {
      window.clearTimeout(timeout)
      timeout = undefined
    }

    // Keep the last frame during brief pauses. Each new stall gets its own deadline.
    clip.addEventListener('waiting', waiting)
    clip.addEventListener('playing', playing)
    waiting()
    clip.play().then(playing, fallback)
    return () => {
      active = false
      window.clearTimeout(timeout)
      clip.removeEventListener('waiting', waiting)
      clip.removeEventListener('playing', playing)
    }
  }, [tryVideo, video])

  useEffect(() => {
    if (!showPhotos) return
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
  }, [photos, showPhotos])

  return (
    <div ref={container} className="absolute inset-0 bg-cover bg-center"
      style={{ backgroundImage: `url(${coachPoster.placeholder})` }}>
      <noscript>
        <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${photos[0]})` }} />
      </noscript>
      {allowed && video && <video
        ref={player}
        src={video} autoPlay muted playsInline preload="auto"
        aria-hidden="true"
        onEnded={() => setPhase('ended')}
        onError={() => setPhase('photos')}
        className="absolute inset-0 h-full w-full object-cover"
      />}
      {showPhotos && <picture>
        {!current && <source media="(min-width: 768px)" srcSet={imagekitLoader({ src: poster, width: 1600 })} />}
        <img src={current ?? photos[0]} alt="" fetchPriority="high"
          onLoad={() => { if (phase === 'ended') setPhase('photos') }}
          onError={() => setCurrent(coachPoster[1200])}
          className="absolute inset-0 h-full w-full object-cover object-center" />
      </picture>}
    </div>
  )
}
