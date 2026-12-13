import { HERO_POSTER, IMAGEKIT_ENDPOINT } from '@/app/lib/imagekit-gallery'
import BackgroundMedia from '@/app/components/BackgroundMedia'
import { UserCheck, ShieldCheck, Clock } from 'lucide-react'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import BookingForm from '../components/booking/BookingForm'
import BookingPromotion from '../components/booking/BookingPromotion'
import Testimonials from '../components/Testimonials'
import { createPageMetadata } from '../lib/seo'

export const metadata = createPageMetadata({
  title: 'Book Your Journey',
  description:
    'Tell us about your trip and we will prepare a personalised quotation: chauffeur cars, luxury minibuses and executive coaches across London, Surrey and the UK.',
  path: '/book',
})

const bookingClips = [IMAGEKIT_ENDPOINT + 'Videos/IMG_2956.mov?tr=w-960,q-65,f-mp4']

const CHIPS = [
  { icon: UserCheck,   label: 'Professional Drivers' },
  { icon: ShieldCheck, label: 'Luxury Fleet'         },
  { icon: Clock,       label: '24/7 Support'         },
]

export default function BookPage() {
  return (
    <div className="min-h-screen bg-[#0C0F1C]">
      <Navbar />

      {/* ── Hero band ─────────────────────────────────────────────────────── */}
      <section aria-label="Book your journey" className="relative overflow-hidden">
        <div className="absolute inset-0">
          <BackgroundMedia image={HERO_POSTER} alt="" sizes="100vw" aboveFold clips={bookingClips} />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0C0F1C]/80 via-[#0C0F1C]/35 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0C0F1C]/50 via-transparent to-[#0C0F1C]/20" />
        </div>

        <div className="relative site-container site-header-clearance pb-12 lg:pb-14">
          <h1
            className="text-white leading-[0.95] tracking-[-0.02em]"
            style={{ fontFamily: 'var(--font-display)', fontWeight: 500, fontSize: 'clamp(2.4rem, 5.2vw, 4.2rem)' }}
          >
            <span className="text-[#EBBA6F]">Book</span> Your Journey
          </h1>

          <div className="w-14 h-px bg-[#EBBA6F]/70 mt-5 mb-5" aria-hidden />

          <p
            className="text-white/95 text-[15px] leading-relaxed max-w-[520px]"
            style={{ fontFamily: 'var(--font-body)' }}
          >
            Tell us more about your trip and we&rsquo;ll prepare a personalised quotation.
          </p>

          <ul className="flex flex-wrap items-center gap-x-5 gap-y-3 mt-7 sm:divide-x sm:divide-white/[0.12]">
            {CHIPS.map((c) => (
              <li key={c.label} className="flex items-center gap-2.5 sm:pr-5 last:sm:pr-0">
                <c.icon size={20} strokeWidth={1} className="text-[#EBBA6F] shrink-0" aria-hidden />
                <span
                  className="text-white/95 text-[13px] font-medium"
                  style={{ fontFamily: 'var(--font-ui)' }}
                >
                  {c.label}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── Form ──────────────────────────────────────────────────────────── */}
      <main className="site-container py-10 lg:py-14">
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,3fr)] lg:gap-10">
          <BookingForm />
          <BookingPromotion />
        </div>
      </main>


      <Testimonials />

      <Footer />
    </div>
  )
}
