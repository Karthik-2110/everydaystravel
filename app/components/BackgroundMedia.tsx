'use client'

import Image from '@/app/components/SiteImage'
import { useCallback, useRef, useState } from 'react'
import { preload } from 'react-dom'
import { useAutomaticVideo } from '@/hooks/use-automatic-video'
import { COACH_PHOTO } from '../lib/fleet-media'
import coachPoster from '../lib/coach-poster.json'

const mobilePoster = `${coachPoster[480]} 480w, ${coachPoster[800]} 800w`
const desktopPoster = `${coachPoster[1200]} 1200w, ${coachPoster[1600]} 1600w`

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
  const [posterFailed, setPosterFailed] = useState(false)
  const posterWasLoading = useRef(false)
  const allowsPlayback = useAutomaticVideo(container, Boolean(clips?.length))
  const ready = useCallback(() => setSettledImage(image), [image])
  const checkCachedPoster = useCallback((element: HTMLImageElement | null) => {
    if (!element) return
    posterWasLoading.current = !element.complete
    if (!element.complete) return
    if (element.naturalWidth) ready()
    else if (element.currentSrc) setPosterFailed(true)
  }, [ready])
  const usesCoachPoster = image === COACH_PHOTO && sizes === '100vw'
  if (aboveFold && usesCoachPoster) {
    preload(coachPoster[480], { as: 'image', media: '(width < 768px)', imageSrcSet: mobilePoster, imageSizes: sizes, fetchPriority: 'high' })
    preload(coachPoster[1200], { as: 'image', media: '(width >= 768px)', imageSrcSet: desktopPoster, imageSizes: sizes, fetchPriority: 'high' })
  }

  return (
    <div ref={container} className="absolute inset-0">
      {usesCoachPoster && !posterFailed ? (
        <picture className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${coachPoster.placeholder})` }}>
          <source media="(width < 768px)" sizes="100vw" srcSet={mobilePoster} />
          {/* The hero crops are pre-encoded so even a cold CDN needs no image transformation. */}
          <img ref={checkCachedPoster} alt={alt} src={coachPoster[1200]}
            srcSet={desktopPoster} sizes="100vw"
            loading={aboveFold ? 'eager' : 'lazy'} fetchPriority={aboveFold ? 'high' : undefined}
            onLoad={event => {
              if (posterWasLoading.current) event.currentTarget.dataset.photoReveal = 'true'
              ready()
            }} onError={() => setPosterFailed(true)} className="absolute inset-0 h-full w-full object-cover object-center" />
        </picture>
      ) : <Image
        src={image}
        alt={alt}
        fill
        sizes={sizes}
        loading={aboveFold ? 'eager' : 'lazy'}
        fetchPriority={aboveFold ? 'high' : undefined}
        onLoad={ready}
        className="object-cover object-center"
      />}
      {clips && allowsPlayback && settledImage === image && (
        <BackgroundClips key={clips.join('|')} clips={clips} label={videoLabel} />
      )}
    </div>
  )
}
