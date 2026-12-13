import { COACH_PHOTO } from '@/app/lib/fleet-media'

import ResponsiveHeroMedia from './ResponsiveHeroMedia'
import BackgroundMedia from './BackgroundMedia'
import { Phone } from 'lucide-react'
import HeroQuoteForm from './HeroQuoteForm'
import TrustBar from './TrustBar'
import { WhatsAppIcon, WHATSAPP_HREF, SOCIAL_BRAND } from './icons/social'
import { PHONE, PHONE_HREF } from './contact/contact-details'

// ── Types ───────────────────────────────────────────────────────────────────

export interface HeroLine { text: string; accent: boolean }

export interface HeroProps {
  badge?:    string
  lines?:    HeroLine[]
  /** When set, replaces the large headline with a short story block. */
  story?:    string[]
  storyCta?: string
  /** Show the call + WhatsApp buttons under the copy. */
  showContact?: boolean
  subtext?:  string
  /** One clip, or several played back to back in order then looped. */
  videoSrc?: string | string[]
  carouselPhotos?: string[]
  imageSrc?: string
  /**
   * Moves the quote form into the hero as a narrow card in place of the copy,
   * rather than sitting full-width underneath it.
   */
  showTrustBar?: boolean
  inlineForm?: boolean | 'form-only'
}

const DEFAULT_HERO_IMAGE =
  COACH_PHOTO

const DEFAULT_LINES: HeroLine[] = [
  { text: 'Luxury Coach &', accent: false },
  { text: 'Minibus Hire',   accent: false },
  { text: 'Across the UK',  accent: true  },
]

// ── Component ───────────────────────────────────────────────────────────────

export default function Hero({
  badge    = 'Luxury Coach & Minibus Hire',
  lines    = DEFAULT_LINES,
  story,
  storyCta,
  showContact = false,
  subtext  = 'Reliable, professional transport for airport transfers, events and group travel.',
  carouselPhotos,
  videoSrc,
  imageSrc = DEFAULT_HERO_IMAGE,
  inlineForm = false,
  showTrustBar = true,
}: HeroProps = {}) {
  const clips = typeof videoSrc === 'string' ? [videoSrc] : videoSrc

  return (
    <section
      aria-label="hero"
      className="relative flex flex-col min-h-screen bg-[#0C0F1C]"
    >
      {carouselPhotos?.length ? <ResponsiveHeroMedia photos={carouselPhotos} poster={imageSrc} video={clips?.[0]} /> : <BackgroundMedia
        image={imageSrc}
        alt="Everydays Travel fleet of luxury coaches"
        sizes="100vw"
        clips={clips}
        aboveFold
      />}

      {/* Gradient layers */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#0C0F1C]/40 via-transparent to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0C0F1C] via-[#0C0F1C]/20 to-transparent" />

      {/* Content */}
      <div className="site-header-clearance relative z-10 w-full site-container pb-10 flex flex-col lg:flex-row lg:items-start lg:justify-between gap-8 lg:gap-10">
        <div className={inlineForm ? 'w-full lg:w-[62%] lg:min-w-[520px]' : 'max-w-[560px] lg:max-w-[660px]'}>

          {/* Badge pill */}
          <div
            className="inline-flex items-center gap-2 px-4 py-2 mb-8 rounded-full bg-[#0C0F1C]/55 border border-white/15 backdrop-blur-sm"
          >
            <span
              className="text-[#EBBA6F] text-[11px] font-medium tracking-[0.16em] uppercase"
              style={{ fontFamily: 'var(--font-ui)' }}
            >
              {badge}
            </span>
          </div>

          {inlineForm ? (
            /* Headline over the card. With the scrim gone the type carries its
               own shadow so it stays legible on the brighter video frames. */
            <>
              <h1
                className={inlineForm === 'form-only' ? 'sr-only' : 'mb-8 leading-[1.22] tracking-[-0.025em]'}
                style={{ fontFamily: 'var(--font-ui)', fontWeight: 600 }}
              >
                {lines.map((line) => (
                  <span
                    key={line.text}
                    className={[
                      'block text-[clamp(1.625rem,2.75vw,2.5rem)]',
                      line.accent ? 'text-[#EBBA6F]' : 'text-white',
                    ].join(' ')}
                    style={{ textShadow: '0 2px 24px rgba(6,8,16,0.75), 0 1px 4px rgba(6,8,16,0.5)' }}
                  >
                    {line.text}
                  </span>
                ))}
              </h1>
              <div className="max-w-[480px]">
                <HeroQuoteForm compact />
              </div>
            </>
          ) : story ? (
            /* Story block — replaces the large headline */
            <div className="mb-7 sm:mb-8 max-w-[640px]">
              <h1 className="sr-only">{lines.map((l) => l.text).join(' ')}</h1>
              {story.map((para) => (
                <p
                  key={para}
                  className="text-white/90 text-[18px] leading-[1.65] mb-4 last:mb-0 max-w-[56ch]"
                  style={{
                    fontFamily: 'var(--font-body)',
                    textShadow: '0 2px 18px rgba(6,8,16,0.85), 0 1px 3px rgba(6,8,16,0.6)',
                  }}
                >
                  {para}
                </p>
              ))}
              {storyCta && (
                <p
                  className="mt-5 text-[#EBBA6F] text-[18px] leading-[1.65] font-semibold"
                  style={{ fontFamily: 'var(--font-body)', textShadow: '0 2px 18px rgba(6,8,16,0.85)' }}
                >
                  {storyCta}
                </p>
              )}
            </div>
          ) : (
            /* Headline */
            <h1
              className="mb-7 leading-[0.91] tracking-[-0.015em]"
              style={{ fontFamily: 'var(--font-display)', fontWeight: 500 }}
            >
              {lines.map((line) => (
                <span
                  key={line.text}
                  className={[
                    'block text-[clamp(3rem,6.5vw,5.8rem)]',
                    line.accent ? 'text-[#EBBA6F]' : 'text-white',
                  ].join(' ')}
                >
                  {line.text}
                </span>
              ))}
            </h1>
          )}

          {/* Subtext */}
          {subtext && !inlineForm && (
            <p
              className="text-white/70 text-[clamp(0.95rem,1.4vw,1.1rem)] leading-relaxed mb-5 max-w-[400px]"
              style={{ fontFamily: 'var(--font-body)' }}
            >
              {subtext}
            </p>
          )}

          {/* Call + WhatsApp */}
          {showContact && (
            <div
              className={`flex flex-col sm:flex-row sm:items-center gap-3 ${inlineForm ? 'mt-6' : ''}`}
            >
              <a
                href={PHONE_HREF}
                aria-label={`Call ${PHONE}`}
                className="h-12 w-full sm:w-auto px-6 inline-flex items-center justify-center gap-2.5 rounded-full bg-[#EBBA6F] text-[#0C0F1C] text-[15px] font-semibold hover:bg-[#DDA85E] active:bg-[#C8963E] transition-colors duration-150 shadow-[0_0_18px_rgba(235,186,111,0.35),0_0_36px_rgba(235,186,111,0.15)]"
                style={{ fontFamily: 'var(--font-ui)' }}
              >
                <Phone size={17} aria-hidden />
                {PHONE}
              </a>
              <a
                href={WHATSAPP_HREF}
                target="_blank"
                rel="noopener noreferrer"
                className="h-12 w-full sm:w-auto px-6 inline-flex items-center justify-center gap-2.5 rounded-full text-white text-[15px] font-medium transition-opacity duration-150 hover:opacity-90"
                style={{ fontFamily: 'var(--font-ui)', ...SOCIAL_BRAND.whatsapp }}
              >
                <WhatsAppIcon size={18} />
                WhatsApp us
              </a>
            </div>
          )}

        </div>

      </div>

      {/* Quote form — only when it has not been moved into the hero above */}
      {!inlineForm && (
        <div className="relative z-10 w-full pb-10">
          <HeroQuoteForm />
        </div>
      )}

      {/* Trust bar — pinned to the foot of the hero so it reads against the
          bottom fade rather than floating in the middle of the footage. */}
      {showTrustBar && <div className="relative z-10 mt-auto">
        <TrustBar />
      </div>}
    </section>
  )
}
