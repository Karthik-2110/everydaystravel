'use client'

import { fleetMediaUrl } from '@/app/lib/fleet-media'

import Image from '@/app/components/SiteImage'
import { useEffect, useState } from 'react'

const promotions = [
  {
    image: fleetMediaUrl('35-seater-turas-midi/IMG_9654.JPG'),
    title: 'Luxury coach and minibus hire',
    description: 'Travel together in comfort with a professional driver and a vehicle suited to your group.',
  },
  {
    image: fleetMediaUrl('49-seater-mercedes-turismo/IMG_9832.jpg'),
    title: 'Airport transfers for groups',
    description: 'From Heathrow pickups to departures across London, we’ll help plan the journey around your flight.',
  },
  {
    image: fleetMediaUrl('7-seater-mpv-v-class/IMG_8972.JPG'),
    title: 'Wedding and event transport',
    description: 'Bring your guests together with transport planned around your venue and timings.',
  },
]

export default function BookingPromotion() {
  const [rotation, setRotation] = useState({ active: 0, requested: 0, loaded: new Set<number>() })
  const { active, requested, loaded } = rotation

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    let timer: number | undefined

    const updateRotation = () => {
      window.clearInterval(timer)
      if (!preference.matches) {
        timer = window.setInterval(() => {
          setRotation(previous => {
            const next = (previous.requested + 1) % promotions.length
            return {
              ...previous,
              requested: next,
              active: previous.loaded.has(next) ? next : previous.active,
            }
          })
        }, 5000)
      }
    }

    updateRotation()
    preference.addEventListener('change', updateRotation)
    return () => {
      window.clearInterval(timer)
      preference.removeEventListener('change', updateRotation)
    }
  }, [])

  return (
    <aside aria-label="Everydays Travel services" className="relative isolate grid overflow-hidden rounded-2xl border border-[#EBBA6F]/25 bg-[#0D1221]">
      {promotions.map(({ image, title, description }, index) => (
        <div
          key={title}
          aria-hidden={index !== active}
          className={`col-start-1 row-start-1 motion-safe:transition-opacity motion-safe:duration-500 ${index === active ? 'opacity-100' : 'opacity-0'}`}
        >
          <div className="relative aspect-[4/3]">
            {(index === requested || loaded.has(index) || index === active) && (
              <Image
                src={image}
                alt=""
                fill
                sizes="(max-width: 1023px) 86vw, 26vw"
                className="object-cover"
                onLoad={() => {
                  setRotation(previous => ({
                    ...previous,
                    active: index === previous.requested ? index : previous.active,
                    loaded: new Set(previous.loaded).add(index),
                  }))
                }}
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#0D1221]/65 via-transparent to-transparent" aria-hidden />
          </div>
          <div className="px-2 py-3 [overflow-wrap:anywhere] sm:px-4 sm:py-5 lg:px-5 lg:pb-6">
            <h2 className="text-xs font-medium leading-tight sm:text-base lg:text-xl text-[#EBBA6F]">{title}</h2>
            <p className="mt-2 text-xs leading-relaxed sm:text-sm text-white/70">{description}</p>
          </div>
        </div>
      ))}
    </aside>
  )
}
