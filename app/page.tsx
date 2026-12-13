import ChristmasPaper from './components/ChristmasPaper'
import { FOOTER_VIDEO, HERO_VIDEO, SECOND_HERO_VIDEO } from './lib/fleet-media'
import LandingContent from './components/LandingContent'
import Navbar from './components/Navbar'
import Hero from './components/Hero'
import HomeServices from './components/HomeServices'
import FleetCarousel from './components/FleetCarousel'
import Testimonials from './components/Testimonials'
import Footer from './components/Footer'

export default function Home() {
  return (
    <>
      <Navbar />
      {/* The story copy that used to sit here is coming back once the card
          layout is settled — pass `story` and `storyCta` again to restore it. */}
      <Hero
        videoSrc={[HERO_VIDEO, SECOND_HERO_VIDEO, FOOTER_VIDEO]}
        lines={[
          { text: 'Choose Everydays Travel', accent: false },
          { text: 'for coach hire in London', accent: true },
        ]}
        subtext="Private coach and minibus hire with professional drivers across London and Surrey. From airport transfers and school trips to corporate events and days out, choose a vehicle for your group and itinerary."
        inlineForm
      />
      <ChristmasPaper />
      <HomeServices />
      <FleetCarousel />
      <LandingContent page="home" />
      <Testimonials />
      <Footer />
    </>
  )
}
