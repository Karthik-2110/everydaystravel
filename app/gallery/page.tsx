import GalleryGrid, { type GalleryItem } from '../components/GalleryGrid'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import { FLEET_CATEGORIES } from '../data/fleet'
import { VEHICLE_PLACEHOLDER } from '../lib/fleet-media'
import { SERVICES } from '../components/ServiceList'
import { createPageMetadata } from '../lib/seo'

export const metadata = createPageMetadata({
  title: 'Fleet Gallery',
  description:
    'Photographs of the Everydays Travel fleet: luxury minibuses, executive coaches and chauffeur cars serving London, Surrey and the UK.',
  path: '/gallery',
})

// ── Gallery data ──────────────────────────────────────────────────────────────
// The gallery uses available fleet and service media.

function collectGallery(): GalleryItem[] {
  const items = new Map<string, GalleryItem>()

  const add = (item: GalleryItem) => {
    if (item.src === VEHICLE_PLACEHOLDER) return
    // Keep the first tile and include it in every fleet category that uses it.
    const key = item.src
    const existing = items.get(key)
    if (!existing) {
      items.set(key, item)
    } else if (item.categories?.length) {
      existing.categories = [...new Set([...(existing.categories ?? []), ...item.categories])]
    }
  }

  for (const { slug, vehicles } of FLEET_CATEGORIES) {
    for (const vehicle of vehicles) {
      const details = { label: vehicle.name, href: `/fleet/${slug}/${vehicle.slug}`, categories: [slug] }
      for (const src of vehicle.images ?? [vehicle.image]) add({ kind: 'image', src, ...details })
      for (const video of vehicle.videos ?? []) add({ kind: 'video', ...video, ...details })
    }
  }
  for (const s of SERVICES) {
    for (const src of s.images ?? [s.image]) add({ kind: 'image', src, label: s.name, href: `/services/${s.slug}` })
  }

  return [...items.values()]
}

const galleryCategories = FLEET_CATEGORIES.map(({ slug, label }) => ({ slug, label }))

// ── Page ──────────────────────────────────────────────────────────────────────

export default function GalleryPage() {
  const items = collectGallery()

  return (
    <div className="min-h-screen bg-[#0C0F1C]">
      <Navbar />

      <main className="site-container site-header-clearance pb-20 lg:pb-24">

        {/* Header */}
        <div className="mb-8 flex flex-col items-center text-center lg:mb-10">
          <p
            className="text-[#EBBA6F] text-[11px] font-semibold tracking-[0.2em] uppercase mb-4"
            style={{ fontFamily: 'var(--font-ui)' }}
          >
            Gallery
          </p>
          <h1
            className="text-white leading-[0.93] tracking-[-0.02em] mb-4"
            style={{ fontFamily: 'var(--font-display)', fontWeight: 500, fontSize: 'clamp(2.4rem, 5vw, 4rem)' }}
          >
            Our vehicles &amp; journeys
          </h1>
          <p
            className="text-white/45 text-[15px] leading-relaxed max-w-[480px]"
            style={{ fontFamily: 'var(--font-body)' }}
          >
            A look at the fleet, the destinations, and the journeys in between.
          </p>
        </div>

        <GalleryGrid items={items} categories={galleryCategories} />

      </main>

      <Footer />
    </div>
  )
}
