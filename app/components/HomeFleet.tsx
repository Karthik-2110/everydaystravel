import Image from '@/app/components/SiteImage'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { FLEET_CATEGORIES, type Vehicle } from '../data/fleet'
import { fleetCover } from '../lib/fleet-cover'
import { IMAGEKIT_ENDPOINT } from '../lib/imagekit-gallery'

function VehicleCard({ vehicle, category }: { vehicle: Vehicle; category: string }) {
  const photo = fleetCover(vehicle)
  if (!photo) return null
  return (
    <Link
      href={`/fleet/${category}/${vehicle.slug}`}
      className="group relative block overflow-hidden rounded-2xl"
      style={{ aspectRatio: '3/4' }}
    >
      <Image
        src={photo}
        unoptimized={photo.startsWith(IMAGEKIT_ENDPOINT)}
        fetchPriority="low"
        alt=""
        fill
        sizes="(max-width: 639px) 86vw, (max-width: 1023px) 43vw, 29vw"
        className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
      />

      <div className="absolute inset-0 bg-gradient-to-t from-[#04060E]/95 via-[#04060E]/35 to-transparent" />

      <div className="absolute bottom-0 left-0 right-0 p-5 sm:p-6">
        <h3
          className="text-white leading-tight mb-2"
          style={{
            fontFamily: 'var(--font-display)',
            fontWeight: 500,
            fontSize:   'clamp(1.5rem, 2.2vw, 2rem)',
          }}
        >
          {vehicle.name}
        </h3>
        <p
          className="text-white/55 text-[12.5px] mb-5 leading-snug"
          style={{ fontFamily: 'var(--font-body)' }}
        >
          {vehicle.seats}
        </p>
        {/* A span, not a nested link — the whole card is already the link. */}
        <span
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-white text-[#0C0F1C] text-[12.5px] font-semibold rounded-full group-hover:bg-[#EBBA6F] transition-colors duration-200 select-none"
          style={{ fontFamily: 'var(--font-ui)' }}
        >
          Explore
          <ArrowUpRight size={13} strokeWidth={2.5} aria-hidden />
        </span>
      </div>
    </Link>
  )
}

// ── Component ───────────────────────────────────────────────────────────────

export default function HomeFleet() {
  return (
    <section className="bg-[#0C0F1C] pt-20 lg:pt-28 pb-10 lg:pb-14">
      <div className="site-container">

        {/* ── Header ── */}
        <div className="mb-10 lg:mb-12 text-center">
          <h2
            className="text-white leading-[0.93] tracking-[-0.02em] mb-4"
            style={{
              fontFamily: 'var(--font-display)',
              fontWeight: 500,
              fontSize:   'clamp(2.4rem, 5vw, 4.5rem)',
            }}
          >
            Explore our vehicles
          </h2>
          <p
            className="text-white/50 mx-auto max-w-[620px]"
            style={{
              fontFamily: 'var(--font-body)',
              fontSize:   'clamp(0.9rem, 1.3vw, 1.05rem)',
            }}
          >
            Find the right car, minibus or coach for your group.
          </p>
        </div>

        {/* ── Grid ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-5">
          {FLEET_CATEGORIES.flatMap(category => category.vehicles.map(vehicle => (
            <VehicleCard key={vehicle.slug} vehicle={vehicle} category={category.slug} />
          )))}
        </div>

        {/* ── Closing call to action ── */}
        <div className="mt-10 lg:mt-12 flex flex-col sm:flex-row items-center justify-center gap-3 text-center">
          <p
            className="text-white/50 text-[15px]"
            style={{ fontFamily: 'var(--font-body)' }}
          >
            Not sure which you need?
          </p>
          <Link
            href="/book"
            className="h-12 px-6 inline-flex items-center justify-center gap-2 rounded-full bg-[#EBBA6F] text-[#0C0F1C] text-[15px] font-semibold hover:bg-[#DDA85E] active:bg-[#C8963E] transition-colors duration-150"
            style={{ fontFamily: 'var(--font-ui)' }}
          >
            Get a free quote
            <ArrowUpRight size={16} strokeWidth={2.5} aria-hidden />
          </Link>
        </div>

      </div>
    </section>
  )
}
