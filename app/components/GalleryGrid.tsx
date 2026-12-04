'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight, ChevronLeft, ChevronRight, Play, X } from 'lucide-react'
import { isFleetMediaUrl } from '../lib/fleet-media'

export type GalleryItem = {
  kind: 'image' | 'video'
  src: string
  poster?: string
  label: string
  href: string
  categories?: string[]
}

type GalleryCategory = { slug: string; label: string }

const GALLERY_BATCH_SIZE = 12

const controlClass = 'grid size-11 shrink-0 place-items-center rounded-full border border-white/25 bg-[#0C0F1C]/90 text-white hover:border-[#EBBA6F] hover:text-[#EBBA6F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EBBA6F]'

function GalleryPreviewImage({ src, label }: { src: string; label: string }) {
  const [delivery, setDelivery] = useState<'optimized' | 'original' | 'unavailable'>(
    isFleetMediaUrl(src) ? 'optimized' : 'original',
  )

  if (delivery === 'unavailable') {
    return <p role="status" className="absolute inset-0 grid place-items-center px-16 text-center text-sm text-white/70">This photo is currently unavailable.</p>
  }

  return (
    <Image
      src={src}
      alt={label}
      fill
      unoptimized={delivery === 'original'}
      loading="eager"
      sizes="80vw"
      className="object-contain"
      onError={() => setDelivery(delivery === 'optimized' ? 'original' : 'unavailable')}
    />
  )
}

export default function GalleryGrid({ items, categories = [] }: { items: GalleryItem[]; categories?: GalleryCategory[] }) {
  const [filter, setFilter] = useState('')
  const [limit, setLimit] = useState(GALLERY_BATCH_SIZE)
  const [selected, setSelected] = useState<number | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const visibleItems = filter ? items.filter(item => item.categories?.includes(filter)) : items
  const active = selected === null ? null : visibleItems[selected]
  const open = selected !== null
  const close = () => { dialog.current?.close(); setSelected(null) }
  const move = (direction: number) => setSelected(index => index === null || visibleItems.length < 2 ? index : (index + direction + visibleItems.length) % visibleItems.length)

  useEffect(() => {
    if (!open) return
    const element = dialog.current!
    const previousOverflow = document.body.style.overflow
    const previousFocus = document.activeElement as HTMLElement | null
    element.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      element.close()
      document.body.style.overflow = previousOverflow
      previousFocus?.focus()
    }
  }, [open])

  return (
    <>
      {categories.length > 0 && (
        <div role="group" aria-label="Filter gallery by vehicle category" className="mb-6 flex flex-wrap justify-center gap-2 sm:gap-3 lg:mb-8">
          {[{ slug: '', label: 'All' }, ...categories].map(({ slug, label }) => (
            <button
              key={slug}
              type="button"
              aria-pressed={filter === slug}
              onClick={() => { setSelected(null); setLimit(GALLERY_BATCH_SIZE); setFilter(slug) }}
              className="min-h-11 rounded-full border border-white/20 px-4 py-2 text-sm font-medium text-white/85 transition-colors hover:border-[#EBBA6F] hover:text-[#EBBA6F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EBBA6F] aria-pressed:border-[#EBBA6F] aria-pressed:bg-[#EBBA6F] aria-pressed:text-[#0C0F1C] sm:px-5"
            >
              {label}
            </button>
          ))}
        </div>
      )}
      {visibleItems.length === 0 && <p role="status" className="py-10 text-center text-white/70">No photos or videos in this category yet.</p>}
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 sm:gap-2 lg:grid-cols-4">
        {visibleItems.slice(0, limit).map((item, index) => (
          <button key={`${item.kind}-${item.src}`} type="button" onClick={() => setSelected(index)} aria-label={`View ${item.label} ${item.kind} ${index + 1}`} className="group relative aspect-square overflow-hidden rounded-lg bg-[#0D1221] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EBBA6F] sm:rounded-xl">
            <Image src={item.poster ?? item.src} alt={item.label} fill unoptimized={!isFleetMediaUrl(item.poster ?? item.src)} sizes="(max-width: 639px) 43vw, (max-width: 1023px) 29vw, 22vw" className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#04060E]/85 via-transparent to-transparent opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" />
            {item.kind === 'video' && <span className="absolute inset-0 grid place-items-center"><span className={controlClass}><Play size={22} aria-hidden /></span></span>}
            <span className="absolute inset-x-3 bottom-3 translate-y-1 text-left text-sm font-medium text-white opacity-0 transition-all group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100">{item.label}</span>
          </button>
        ))}
      </div>
      {limit < visibleItems.length && (
        <div className="mt-6 flex justify-center">
          <button
            type="button"
            onClick={() => setLimit(count => count + GALLERY_BATCH_SIZE)}
            className="min-h-11 rounded-full border border-white/20 px-5 py-2 text-sm font-medium text-white hover:border-[#EBBA6F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EBBA6F]"
          >
            Load more media
          </button>
        </div>
      )}
      <dialog ref={dialog} aria-label="Gallery viewer" onCancel={() => setSelected(null)} onClose={() => setSelected(null)} onClick={event => { if (event.target === event.currentTarget) close() }} onKeyDown={event => {
        // Let native video controls retain their arrow-key behaviour.
        if ((event.target as HTMLElement).tagName === 'VIDEO') return
        if (event.key === 'ArrowLeft') { event.preventDefault(); move(-1) }
        if (event.key === 'ArrowRight') { event.preventDefault(); move(1) }
      }} className="fixed inset-0 m-auto h-[80dvh] max-h-[80dvh] w-[94vw] max-w-none overflow-hidden rounded-2xl border border-white/20 bg-[#0C0F1C] p-0 text-white shadow-2xl backdrop:bg-black/85 sm:w-[80vw]">
        {active && <div className="flex h-full flex-col">
          <div className="flex min-h-16 shrink-0 items-center justify-between gap-4 border-b border-white/10 px-4">
            <p id="gallery-current" className="truncate text-sm font-medium" aria-live="polite">{active.label} <span className="text-white/50">{selected! + 1} / {visibleItems.length}</span></p>
            <button type="button" aria-label="Close gallery" onClick={close} className={controlClass}><X size={21} aria-hidden /></button>
          </div>
          <div className="relative min-h-0 flex-1">
            {active.kind === 'video' ? <video key={active.src} src={active.src} poster={active.poster} autoPlay muted controls playsInline preload="metadata" aria-label={active.label} className="h-full w-full object-contain" /> : <GalleryPreviewImage key={active.src} src={active.src} label={active.label} />}
            {visibleItems.length > 1 && <>
              <button type="button" aria-label="Previous gallery item" onClick={() => move(-1)} className={`absolute left-2 top-1/2 -translate-y-1/2 sm:left-4 ${controlClass}`}><ChevronLeft size={24} aria-hidden /></button>
              <button type="button" aria-label="Next gallery item" onClick={() => move(1)} className={`absolute right-2 top-1/2 -translate-y-1/2 sm:right-4 ${controlClass}`}><ChevronRight size={24} aria-hidden /></button>
            </>}
          </div>
          <div className="flex min-h-18 shrink-0 justify-end border-t border-white/10 p-3 sm:px-4"><Link href={active.href} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#EBBA6F] px-5 py-2 text-sm font-semibold text-[#0C0F1C] hover:bg-[#DDA85E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EBBA6F]">Know more<ArrowUpRight size={18} aria-hidden /></Link></div>
        </div>}
      </dialog>
    </>
  )
}
