'use client'

import { useRef, useState } from 'react'
import SiteImage from '@/app/components/SiteImage'
import NextImage, { type ImageProps } from 'next/image'
import { IMAGEKIT_ENDPOINT, imagekitLoader } from '../lib/imagekit-gallery'

function GalleryPhoto({ src, fallbackPhoto, ...props }: Omit<ImageProps, 'src'> & { src: string; fallbackPhoto?: string }) {
  const [failedSource, setFailedSource] = useState('')
  if (src.startsWith(IMAGEKIT_ENDPOINT) && failedSource !== src) {
    return <NextImage {...props} src={src} loader={imagekitLoader} onError={() => setFailedSource(src)} />
  }
  return <SiteImage {...props} src={src === failedSource && fallbackPhoto ? fallbackPhoto : src} />
}
import { ChevronLeft, ChevronRight, Play } from 'lucide-react'
import { useReducedMotion } from 'motion/react'
import type { VehicleVideo } from '../data/fleet'
import { useAutomaticVideo } from '@/hooks/use-automatic-video'

interface Props {
  fallbackPhoto?: string
  fallbackPhotos?: string[]
  images:      string[]
  videos?:     VehicleVideo[]
  vehicleName: string
}

const GALLERY_BACKGROUND = '#2D1D06'

// Photos and clips share one strip of thumbnails, so they share one list, with
// the clips leading it — a vehicle in motion sells harder than a still. A clip
// carries its poster frame, which stands in for it everywhere a photo would
// appear: the thumbnail, and the main pane before the first frame decodes.
type Slide =
  | { kind: 'image'; src: string; fallback?: string; n: number }
  | { kind: 'video'; src: string; poster: string; n: number }

export default function VehicleImageGallery({ images, videos, vehicleName, fallbackPhoto, fallbackPhotos }: Props) {
  const [selected, setSelected] = useState(0)

  /**
   * The clips play through as one walkaround until somebody picks a tile, at
   * which point the gallery is theirs and stops moving on its own. Clicking a
   * clip counts as taking over too: it loops that one rather than running on
   * to the next.
   */
  const [sequencing, setSequencing] = useState(true)
  const reduceMotion = useReducedMotion()
  const thumbnails = useRef<HTMLDivElement>(null)
  const pane = useRef<HTMLDivElement>(null)
  const autoPlayback = useAutomaticVideo(pane, Boolean(videos?.length))

  // `n` numbers each kind from one, so the labels read "video 2" and "image 2"
  // rather than taking their position in the combined strip.
  const clips = videos ?? []
  const slides: Slide[] = [
    ...clips.map((v, i): Slide => ({ kind: 'video', ...v, n: i + 1 })),
    ...images.map((src, i): Slide => ({ kind: 'image', src, fallback: fallbackPhotos?.[i] ?? fallbackPhoto, n: i + 1 })),
  ]

  const current = slides[selected] ?? slides[0]

  // Auto-advance only while the sequence is running, and only around the
  // clips, which sit at the head of the list.
  const autoAdvance = sequencing && !reduceMotion && clips.length > 1
  const playVideo = current.kind === 'video' && (!sequencing || (autoPlayback && !reduceMotion))

  const take = (i: number) => {
    setSequencing(false)
    setSelected(i)
  }

  return (
    <div className="flex flex-col gap-3">

      {/* Main hero — no text, clean.

          3:2 rather than 16:9 throughout: the cabin stills are 4:3 off the
          camera, and a 16:9 frame cut a quarter of their height away. The
          thumbnails take the same ratio, so the strip is the hero in
          miniature rather than a differently-cropped set of the same shots. */}
      <div
        ref={pane}
        className="relative overflow-hidden max-md:mx-[calc(50%_-_50vw)] md:w-full md:rounded-2xl"
        style={{ aspectRatio: '3/2', backgroundColor: GALLERY_BACKGROUND }}
      >
        <div key={selected} className="absolute inset-0 bg-cover bg-center"
          ref={element => {
            const thumbnail = thumbnails.current?.querySelectorAll('img')[selected]
            if (element && thumbnail?.complete && thumbnail.naturalWidth) {
              element.style.backgroundImage = `url("${thumbnail.currentSrc}")`
            }
          }}
        >
            {current.kind === 'video' && playVideo ? (
              /* No controls: the clip is a moving photograph, not something to
                 scrub. Muted is also what lets it autoplay at all — browsers
                 block unprompted playback with sound.

                 `loop` and `onEnded` are opposites: a clip that loops never
                 ends, so the one handing on to the next must not loop. */
              <video
                src={current.src}
                poster={current.poster}
                autoPlay
                muted
                loop={!autoAdvance}
                playsInline
                preload="none"
                aria-label={`${vehicleName} video ${current.n}`}
                onEnded={autoAdvance
                  ? () => setSelected((i) => (i + 1) % clips.length)
                  : undefined}
                className="pointer-events-none absolute inset-0 h-full w-full object-cover"
              />
            ) : (
              <GalleryPhoto fallbackPhoto={current.kind === 'image' ? current.fallback : fallbackPhoto}
                src={current.kind === 'video' ? current.poster : current.src}
                alt={vehicleName}
                fill
                loading="eager"
                fetchPriority={selected === 0 ? 'high' : undefined}
                sizes="(max-width: 1023px) 86vw, 60vw"
                className="object-cover"
              />
            )}
            {current.kind === 'video' && !playVideo && (
              <button type="button" aria-label={`Play ${vehicleName} video ${current.n}`}
                onClick={() => take(selected)}
                className="absolute inset-0 grid place-items-center text-white">
                <span className="grid size-12 place-items-center rounded-full bg-black/55 ring-1 ring-white/30">
                  <Play size={20} fill="currentColor" aria-hidden />
                </span>
              </button>
            )}
        </div>
        {slides.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous vehicle image"
              onClick={() => { setSequencing(false); setSelected((i) => (i - 1 + slides.length) % slides.length) }}
              className="absolute left-3 top-1/2 z-10 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-white/25 bg-[#0C0F1C]/80 text-white transition-colors hover:border-[#EBBA6F] hover:text-[#EBBA6F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EBBA6F]"
            >
              <ChevronLeft size={22} aria-hidden />
            </button>
            <button
              type="button"
              aria-label="Next vehicle image"
              onClick={() => { setSequencing(false); setSelected((i) => (i + 1) % slides.length) }}
              className="absolute right-3 top-1/2 z-10 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-white/25 bg-[#0C0F1C]/80 text-white transition-colors hover:border-[#EBBA6F] hover:text-[#EBBA6F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EBBA6F]"
            >
              <ChevronRight size={22} aria-hidden />
            </button>
          </>
        )}
      </div>

      {/* Thumbnails */}
      <div ref={thumbnails} className="grid grid-cols-4 gap-2">
        {slides.map((slide, i) => (
          <button
            key={i}
            onClick={() => take(i)}
            aria-label={slide.kind === 'video' ? `Play video ${slide.n}` : `View image ${slide.n}`}
            aria-current={i === selected}
            className={[
              'relative rounded-xl overflow-hidden border-2 transition-all duration-200',
              i === selected
                ? 'border-[#EBBA6F] shadow-[0_0_0_1px_rgba(235,186,111,0.3)]'
                : 'border-transparent hover:border-white/25 opacity-60 hover:opacity-100',
            ].join(' ')}
            style={{ aspectRatio: '3/2' }}
          >
            <GalleryPhoto fallbackPhoto={slide.kind === 'image' ? slide.fallback : fallbackPhoto}
              src={slide.kind === 'video' ? slide.poster : slide.src}
              alt={slide.kind === 'video' ? `${vehicleName} video ${slide.n}` : `${vehicleName} view ${slide.n}`}
              fill
              sizes="(max-width: 1023px) 22vw, 15vw"
              className="object-cover"
            />
            {slide.kind === 'video' && (
              /* The badge is a share of the tile rather than a fixed 28px: at
                 320px the strip is four 35px-tall tiles, and a fixed badge
                 covered the photograph it was supposed to label. Clamped at
                 both ends so the triangle stays legible on the narrowest
                 phone and does not balloon on a wide screen. */
              <span className="absolute inset-0 grid place-items-center bg-black/25">
                <span
                  className="grid place-items-center rounded-full bg-black/55 ring-1 ring-white/30 backdrop-blur-sm"
                  style={{ height: 'clamp(14px, 36%, 28px)', aspectRatio: '1' }}
                >
                  <Play className="h-1/2 w-1/2 translate-x-[4%] fill-white text-white" />
                </span>
              </span>
            )}
          </button>
        ))}
      </div>

    </div>
  )
}
