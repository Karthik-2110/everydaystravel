'use client'

import Image, { type ImageProps } from 'next/image'
import { useCallback, useEffect, useRef, useState } from 'react'
import imagePreviews from '../lib/image-previews.json'

type Props = Omit<ImageProps, 'src'> & { src: string; unavailableMessage?: string }
const previews: Readonly<Record<string, string>> = imagePreviews
const emptyPhoto = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='100' viewBox='0 0 160 100'%3E%3Crect width='160' height='100' fill='%230d1221'/%3E%3C/svg%3E"

function Photo({ src, unavailableMessage, unoptimized, onLoad, onError, alt, ...props }: Props) {
  const [delivery, setDelivery] = useState<'responsive' | 'direct' | 'preview'>('responsive')
  const wasLoading = useRef(false)
  const observeImage = useCallback((img: HTMLImageElement | null) => {
    wasLoading.current = Boolean(img && !img.complete)
  }, [])
  const preview = previews[src] as `data:image/${string}` | undefined
  const fallback = delivery === 'preview'

  useEffect(() => {
    if (!fallback) return
    const retry = () => setDelivery('responsive')
    window.addEventListener('online', retry)
    return () => window.removeEventListener('online', retry)
  }, [fallback])

  return <>
    <Image {...props} ref={observeImage}
      src={fallback ? preview ?? emptyPhoto : src}
      alt={fallback && !preview && alt ? 'Photo unavailable' : alt}
      unoptimized={unoptimized || delivery !== 'responsive'}
      placeholder={fallback || !preview || src.endsWith('.avif') || src.endsWith('.svg') ? 'empty' : preview}
      onLoad={event => {
        if (wasLoading.current && !fallback) event.currentTarget.dataset.photoReveal = 'true'
        onLoad?.(event)
      }}
      onError={event => {
        if (fallback) return
        const canBypassOptimizer = delivery === 'responsive' && event.currentTarget.hasAttribute('srcset')
        setDelivery(canBypassOptimizer ? 'direct' : 'preview')
        if (!canBypassOptimizer) onError?.(event)
      }}
    />
    {fallback && unavailableMessage && <p role="status" className="absolute inset-x-0 bottom-0 bg-[#0C0F1C]/85 px-4 py-2 text-center text-sm text-white">{unavailableMessage}</p>}
  </>
}

export default function SiteImage(props: Props) {
  // Each carousel slide starts with its own responsive source and retry state.
  return <Photo key={props.src} {...props} />
}
