import Navbar from '../components/Navbar'
import Hero from '../components/Hero'
import FleetFilters from '../components/FleetFilters'
import { VehicleCard } from '../components/VehicleList'
import { fleetCover } from '../lib/fleet-cover'
import Footer from '../components/Footer'
import { createPageMetadata } from '../lib/seo'
import { FLEET_CATEGORIES } from '../data/fleet'
import { COACH_PHOTO } from '../lib/fleet-media'

export const metadata = createPageMetadata({
  title: 'Chauffeur Cars, Minibuses and Coaches for Hire in London',
  description:
    'Browse the Everydays Travel fleet: luxury minibuses, executive coaches and chauffeur-driven cars for hire across London, Surrey and the UK.',
  path: '/fleet',
})

export default function FleetPage() {
  return (
    <>
      <Navbar />
      <Hero
        badge="Our Fleet"
        lines={[
          { text: 'Chauffeur Cars,',  accent: false },
          { text: 'Minibuses and',   accent: false },
          { text: 'Coaches for Hire',  accent: true  },
        ]}
        inlineForm="form-only"
        showTrustBar={false}
        imageSrc={COACH_PHOTO}
      />
      <FleetFilters groups={FLEET_CATEGORIES.map(category => ({
        slug: category.slug,
        label: category.label,
        cards: category.vehicles.map(vehicle => (
          <VehicleCard key={vehicle.slug} vehicle={vehicle} category={category.slug} photo={fleetCover(vehicle)} />
        )),
      }))} />
      <Footer />
    </>
  )
}
