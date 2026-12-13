'use client'

import Image from '@/app/components/SiteImage'
import { useCallback, useEffect, useRef, useState } from 'react'
import { preload } from 'react-dom'
import { useAutomaticVideo } from '@/hooks/use-automatic-video'
import { COACH_PHOTO } from '../lib/fleet-media'
import { IMAGEKIT_ENDPOINT, imagekitLoader } from '../lib/imagekit-gallery'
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
  const [sources, setSources] = useState(clips)
  const [active, setActive] = useState(clips[0])
  const [bufferNext, setBufferNext] = useState(false)
  const [ended, setEnded] = useState(false)
  const [visible, setVisible] = useState<string>()
  const index = sources.indexOf(active)
  const next = sources.length > 1 ? sources[(index + 1) % sources.length] : undefined
  const upcoming = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    if (ended && upcoming.current) {
      // Explicitly start the already-mounted buffer when its turn arrives.
      upcoming.current.play()?.catch(() => {})
    }
  }, [ended, next])
  if (!sources.length) return null

  function skip(src: string) {
    const remaining = sources.filter(source => source !== src)
    setSources(remaining)
    if (src === active) {
      setActive(remaining[index % remaining.length])
      setBufferNext(false)
      setEnded(false)
    }
  }

  const mounted = next && (bufferNext || ended) ? [active, next] : [active]
  return mounted.map(src => {
    const current = src === active
    return <video key={src} ref={current ? undefined : upcoming} src={src} muted playsInline
      autoPlay={current || ended} loop={sources.length === 1}
      preload={current ? 'none' : 'auto'}
      aria-label={current ? label : undefined} aria-hidden={!current || !label}
      onTimeUpdate={event => {
        const video = event.currentTarget
        if (current && next && video.currentTime > 0 && video.duration - video.currentTime <= 3) setBufferNext(true)
      }}
      onEnded={() => { if (current) setEnded(true) }}
      onPlaying={() => {
        setVisible(src)
        if (!current) {
          setActive(src)
          setEnded(false)
          setBufferNext(false)
        }
      }}
      onError={() => skip(src)}
      className={`pointer-events-none absolute inset-0 h-full w-full object-cover object-center ${visible === src ? 'opacity-100' : 'opacity-0'}`}
    />
  })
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
        loader={image.startsWith(IMAGEKIT_ENDPOINT) ? imagekitLoader : undefined}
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
