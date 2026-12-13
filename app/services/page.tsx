import { fleetMediaUrl } from '@/app/lib/fleet-media'
import { IMAGEKIT_ENDPOINT } from '@/app/lib/imagekit-gallery'
import Navbar from '../components/Navbar'
import Hero from '../components/Hero'
import ServicesGrid from '../components/ServicesGrid'
import Testimonials from '../components/Testimonials'
import Footer from '../components/Footer'
import { createPageMetadata } from '../lib/seo'

export const metadata = createPageMetadata({
  title: 'Coach and Minibus Hire Services in London and Surrey',
  description:
    'Coach and minibus hire across London, Surrey and the UK: airport transfers, corporate travel, weddings, school trips, group travel and private hire.',
  path: '/services',
})

export default function ServicesPage() {
  return (
    <>
      <Navbar />
      <Hero
        badge="Our Services"
        lines={[
          { text: 'Coach and Minibus',     accent: false },
          { text: 'Hire Services in', accent: false },
          { text: 'London and Surrey', accent: true  },
        ]}
        inlineForm="form-only"
        videoSrc={IMAGEKIT_ENDPOINT + 'Videos/Hero_video2.mp4?tr=w-960,q-65,f-mp4'}
        imageSrc={fleetMediaUrl('53-seater-coach/IMG_3116.JPG')}
      />
      <ServicesGrid />
      <Testimonials />
      <Footer />
    </>
  )
}
