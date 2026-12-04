'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'

interface BackgroundMediaProps {
  image: string
  alt: string
  sizes: string
  aboveFold?: boolean
  clips?: string[]
  videoLabel?: string
}

function BackgroundClips({ clips, label }: { clips: string[]; label?: string }) {
  const [playlist, setPlaylist] = useState({ sources: clips, index: 0 })
  const [playing, setPlaying] = useState(false)
  const { sources, index } = playlist
  const src = sources[index]

  if (!src) return null

  return (
    <video
      key={src}
      src={src}
      autoPlay
      muted
      playsInline
      loop={sources.length === 1}
      preload="none"
      aria-label={label}
      aria-hidden={label ? undefined : true}
      onPlaying={() => setPlaying(true)}
      onEnded={() => {
        setPlaying(false)
        setPlaylist({ sources, index: (index + 1) % sources.length })
      }}
      onError={() => {
        const available = sources.filter((_, position) => position !== index)
        setPlaying(false)
        setPlaylist({ sources: available, index: index < available.length ? index : 0 })
      }}
      className={`pointer-events-none absolute inset-0 h-full w-full object-cover object-center motion-safe:transition-opacity motion-safe:duration-500 ${playing ? 'opacity-100' : 'opacity-0'}`}
    />
  )
}

export default function BackgroundMedia({ image, alt, sizes, aboveFold = false, clips, videoLabel }: BackgroundMediaProps) {
  const container = useRef<HTMLDivElement>(null)
  const [settledImage, setSettledImage] = useState<string>()
  const [inView, setInView] = useState(false)
  const [allowsPlayback, setAllowsPlayback] = useState(false)
  const hasVideo = Boolean(clips?.length)

  useEffect(() => {
    if (!hasVideo || !container.current || !('IntersectionObserver' in window)) return

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const data = window.matchMedia('(prefers-reduced-data: reduce)')
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
    const updatePreference = () => setAllowsPlayback(!motion.matches && !data.matches && !connection?.saveData)
    updatePreference()
    motion.addEventListener('change', updatePreference)
    data.addEventListener('change', updatePreference)

    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting))
    observer.observe(container.current)

    return () => {
      observer.disconnect()
      motion.removeEventListener('change', updatePreference)
      data.removeEventListener('change', updatePreference)
    }
  }, [hasVideo])

  return (
    <div ref={container} className="absolute inset-0">
      <Image
        src={image}
        alt={alt}
        fill
        sizes={sizes}
        loading={aboveFold ? 'eager' : 'lazy'}
        fetchPriority={aboveFold ? 'high' : undefined}
        onLoad={() => setSettledImage(image)}
        onError={() => setSettledImage(image)}
        className="object-cover object-center"
      />
      {clips && inView && allowsPlayback && settledImage === image && (
        <BackgroundClips key={clips.join('|')} clips={clips} label={videoLabel} />
      )}
    </div>
  )
}
