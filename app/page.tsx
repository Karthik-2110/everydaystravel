import { HERO_POSTER } from './lib/imagekit-gallery'
import { fleetCover } from './lib/fleet-cover'
import { FLEET_CATEGORIES } from './data/fleet'
import LandingContent from './components/LandingContent'
import Navbar from './components/Navbar'
import Hero from './components/Hero'
import ChristmasPaper from "./components/ChristmasPaper"
import HomeFleet from './components/HomeFleet'
import Testimonials from './components/Testimonials'
import Footer from './components/Footer'

export default function Home() {
  return (
    <>
      <Navbar />
      {/* The story copy that used to sit here is coming back once the card
          layout is settled — pass `story` and `storyCta` again to restore it. */}
      <Hero
        imageSrc={HERO_POSTER}
        videoSrc="/media/home-hero.mp4"
        carouselPhotos={FLEET_CATEGORIES.flatMap(category => category.vehicles.map(fleetCover)).filter((photo): photo is string => Boolean(photo))}
        lines={[
          { text: 'Coach and minibus hire', accent: false },
          { text: 'with a driver in London', accent: true },
        ]}
        subtext="Private coach and minibus hire with professional drivers across London and Surrey. From airport transfers and school trips to corporate events and days out, choose a vehicle for your group and itinerary."
        inlineForm
      />
      <ChristmasPaper />
      <HomeFleet />
      <LandingContent page="home" />
      <Testimonials />
      <Footer />
    </>
  )
}
