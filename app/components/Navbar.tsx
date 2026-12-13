'use client'

import { useState, useEffect, type CSSProperties } from 'react'
import Link from 'next/link'
import Image from '@/app/components/SiteImage'
import { usePathname } from 'next/navigation'
import { ChevronDown, ChevronRight, Menu, X, ArrowRight, Phone, PhoneCall, Mail, Clock } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { FLEET_CATEGORIES } from '../data/fleet'
import SiteLink from './SiteLink'
import ChristmasBanner from './ChristmasBanner'
import { WhatsAppIcon, WHATSAPP_HREF } from './icons/social'
import { EMAIL, EMAIL_HREF, PHONE, PHONE_HREF } from './contact/contact-details'

interface SubChild {
  label:       string
  href:        string
  description: string
}

interface DropdownChild {
  label:       string
  href:        string
  description: string
  /** Stable id used for submenu state and test hooks. */
  id?:         string
  /** Third level — renders as a flyout beside this row on desktop. */
  children?:   SubChild[]
}

interface NavItem {
  label:         string
  href:          string
  /** Overrides the shared desktop row cap for menus that should show in full. */
  rowCap?:       number
  children?:     DropdownChild[]
  viewAllLabel?: string
}

interface NavbarProps {
  showContactBar?: boolean
  ctaText?: string
  ctaHref?: string
  surfaceColor?: string
}

/**
 * Built from the fleet data so the menu can never drift from what we actually
 * operate — each category opens a submenu of its vehicles.
 */
const FLEET_NAV_ITEM: NavItem = {
  label:        'Our Fleet',
  href:         '/fleet',
  viewAllLabel: 'View all fleet',
  children: FLEET_CATEGORIES.map((category) => ({
    id:          category.slug,
    label:       category.label,
    href:        `/fleet/${category.slug}`,
    description: category.description,
    children: category.vehicles.map((vehicle) => ({
      label:       vehicle.name,
      href:        `/fleet/${category.slug}/${vehicle.slug}`,
      description: vehicle.seats,
    })),
  })),
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Home',  href: '/' },
  {
    label:         'Services',
    href:          '/services',
    viewAllLabel:  'View all services',
    children: [
      { label: 'Airport Transfers',  href: '/services/airport-transfers',   description: 'All major UK airports, on time' },
      { label: 'Corporate Travel',   href: '/services/corporate',           description: 'Executive transport for business' },
      { label: 'Private Hire',       href: '/services/private-hire',        description: 'Premium vehicles, your schedule' },
      { label: 'Wedding & Events',   href: '/services/weddings-events',     description: 'Seamless bridal & guest logistics' },
      { label: 'School Transport',   href: '/services/school-trips',        description: 'Safe, reliable educational travel' },
      { label: 'Group Travel and Tours', href: '/services/group-travel',    description: 'UK & Europe tours for your group' },
      { label: 'Sports Team Travel', href: '/services/sports-team-travel',  description: 'Match-day travel for clubs & teams' },
      { label: 'Cruise Port Transfers', href: '/services/cruise-port-transfers', description: 'Door to dock, luggage and all' },
      { label: 'Executive Travel',   href: '/services/executive-travel',    description: 'First-class travel for VIPs' },
    ],
  },
  FLEET_NAV_ITEM,
  { label: 'Gallery', href: '/gallery' },
  {
    label:    'More',
    href:     '#',
    rowCap:   7,
    children: [
      { label: 'Reviews',   href: '/reviews',   description: 'What our clients say' },
      { label: 'About us',  href: '/about',     description: 'Our story and our promise' },
      { label: 'Our Team',  href: '/team',      description: 'Meet the people behind Everydays Travel' },
      { label: 'Vacancies', href: '/vacancies', description: 'Join our growing team' },
      { label: 'Travel Inspirations', href: '/blog', description: 'News, tips and travel guides' },
      { label: 'FAQs',      href: '/faqs',      description: 'Answers to common questions' },
    ],
  },
  { label: 'Contact us', href: '/contact' },
]

/** Rows are capped so a long menu (Services) stays on screen; short menus show in full. */
const DESKTOP_ROW_CAP = 5

export default function Navbar({
  showContactBar = true,
  ctaText = 'Book your journey',
  ctaHref = '/book',
  surfaceColor,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen]               = useState(false)
  const [mobileExpanded, setMobileExpanded]       = useState<string | null>(null)
  const [mobileSubExpanded, setMobileSubExpanded] = useState<string | null>(null)
  const [scrolled, setScrolled]                   = useState(false)
  const pathname = usePathname()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Reset route-dependent UI during rendering so navigation never paints an
  // open drawer or needs a second render triggered by an effect.
  const [menuPathname, setMenuPathname] = useState(pathname)
  if (menuPathname !== pathname) {
    setMenuPathname(pathname)
    setMobileOpen(false)
  }

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [mobileOpen])

  const closeMobile = () => setMobileOpen(false)

  return (
    <header
      role="banner"
      data-scrolled={scrolled}
      style={surfaceColor ? { '--navbar-surface': surfaceColor } as CSSProperties : undefined}
      className={[
        'site-navbar fixed top-0 inset-x-0 z-50 border-b transition-[background-color,border-color] duration-300',
        scrolled
          ? `${surfaceColor ? 'bg-[var(--navbar-surface)]' : 'bg-[#0C0F1C]'} border-white/[0.07]`
          : 'bg-transparent border-transparent',
      ].join(' ')}
    >
      {showContactBar && <ChristmasBanner quoteHref={pathname === '/christmas' ? '#christmas-quote' : undefined} />}

      {/* ── Top contact bar — solid, and only while the hero is still in view.
             Collapses to nothing once the page scrolls, leaving the nav alone.
             Desktop only; small screens keep the floating contact bar instead. ── */}
      <div
        className={[
          'hidden lg:block overflow-hidden bg-[var(--navbar-surface,#0C0F1C)] transition-[height,opacity] duration-300',
          scrolled || !showContactBar
            ? 'h-0 opacity-0 invisible'
            : 'h-12 opacity-100 border-b border-white/[0.07]',
        ].join(' ')}
      >
        <div
          className="site-container h-12 flex items-center justify-between text-[13px]"
          style={{ fontFamily: 'var(--font-ui)' }}
        >
          <div className="flex items-center gap-4 text-white/55">
            <a
              href={EMAIL_HREF}
              className="inline-flex items-center gap-2 hover:text-white transition-colors duration-150"
            >
              <Mail size={13} aria-hidden />
              {EMAIL}
            </a>
            <span className="w-px h-3.5 bg-white/15" aria-hidden />
            <span className="inline-flex items-center gap-2">
              <Clock size={13} aria-hidden />
              Mon – Fri: 7:00 AM – 7:00 PM
            </span>
            {/* Weekend cover. Held back to xl so it never crowds the phone and
                WhatsApp links on a narrower laptop. */}
            <span className="hidden xl:block w-px h-3.5 bg-white/15" aria-hidden />
            <a
              href={PHONE_HREF}
              aria-label={`Call ${PHONE}. We are one call away at weekends for emergencies and unplanned bookings`}
              className="hidden xl:inline-flex items-center gap-2 hover:text-white transition-colors duration-150"
            >
              <PhoneCall size={13} className="shrink-0" aria-hidden />
              <span>
                <span className="text-[#EBBA6F]">Weekends</span>{': '}
                one call away for emergencies &amp; unplanned bookings
              </span>
            </a>
          </div>

          <div className="flex items-center gap-5">
            <a
              href={PHONE_HREF}
              aria-label={`Call ${PHONE}`}
              className="inline-flex items-center gap-2 font-medium text-white/80 hover:text-[#EBBA6F] transition-colors duration-150"
            >
              <Phone size={13} aria-hidden />
              {PHONE}
            </a>
            <a
              href={WHATSAPP_HREF}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-2 font-medium text-white/80 hover:text-[#EBBA6F] transition-colors duration-150"
            >
              {/* The glyph fills with currentColor, so it needs its own brand
                  green to stay put while the label turns gold on hover. */}
              <span className="text-[#25D366]" aria-hidden>
                <WhatsAppIcon size={14} />
              </span>
              WhatsApp us
            </a>
          </div>
        </div>
      </div>

      <div className="site-container">
        <div className="flex items-center justify-between h-[var(--site-nav-height)]">

          {/* ── Logo ── */}
          <Link
            href="/"
            aria-label="Everydays Travel home"
            className="flex-shrink-0 select-none"
          >
            {/* width/height are the file's intrinsic 512x267 — declaring the real
                ratio reserves space while the logo loads. */}
            <Image
              src="/images/everyday_logo.avif"
              alt="Everydays Travel"
              width={512}
              height={267}
              loading="eager"
              sizes="119px"
              className="h-[62px] w-auto object-contain"
            />
          </Link>

          {/* ── Desktop nav ── */}
          <nav
            className="hidden lg:flex items-center gap-1"
            aria-label="Main navigation"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = pathname === item.href || pathname.startsWith(item.href + '/')

              if (item.children) {
                const isDropdownOnly = item.href === '#'
                const rows = item.children.slice(0, item.rowCap ?? DESKTOP_ROW_CAP)
                const triggerCls = [
                  'flex items-center gap-[5px] px-4 py-2 text-[13.5px] font-medium rounded-full transition-all duration-200 select-none',
                  isActive ? 'text-[#EBBA6F]' : 'text-white/55 hover:text-white hover:bg-white/[0.05]',
                ].join(' ')
                const chevron = (
                  <ChevronDown
                    size={14} strokeWidth={2}
                    className={['transition-transform duration-200 group-hover:rotate-180', isActive ? 'text-[#EBBA6F]/70' : 'text-white/60'].join(' ')}
                    aria-hidden
                  />
                )

                return (
                  <div key={item.label} className="relative group">
                    {isDropdownOnly ? (
                      <button type="button" className={triggerCls} style={{ fontFamily: 'var(--font-ui)' }}>
                        {item.label}{chevron}
                      </button>
                    ) : (
                      <Link href={item.href} aria-current={isActive ? 'page' : undefined} className={triggerCls} style={{ fontFamily: 'var(--font-ui)' }}>
                        {item.label}{chevron}
                      </Link>
                    )}

                    {/* Dropdown panel */}
                    <div className="absolute top-full left-1/2 -translate-x-1/2 pt-2 opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto group-focus-within:opacity-100 group-focus-within:pointer-events-auto translate-y-1 group-hover:translate-y-0 group-focus-within:translate-y-0 transition-all duration-200 z-50">
                      <div
                        data-testid={`desktop-submenu-${item.label}`}
                        className="bg-[var(--navbar-surface,#0D1221)] border border-white/[0.09] rounded-xl shadow-[0_16px_48px_rgba(0,0,0,0.5)] min-w-[220px]"
                      >
                        {rows.map((child) => (
                          <DesktopRow key={child.href} child={child} />
                        ))}
                        {!isDropdownOnly && (
                          <Link
                            href={item.href}
                            className="flex items-center justify-between px-4 py-3 border-t border-white/[0.07] text-[#EBBA6F] text-[12px] font-semibold tracking-[0.08em] uppercase hover:bg-white/[0.04] rounded-b-xl transition-colors duration-150"
                            style={{ fontFamily: 'var(--font-ui)' }}
                          >
                            {item.viewAllLabel ?? `View all ${item.label.toLowerCase()}`}
                            <ArrowRight size={13} aria-hidden />
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                )
              }

              return (
                <Link
                  key={item.label}
                  href={item.href}
                  aria-current={isActive ? 'page' : undefined}
                  className={[
                    'flex items-center gap-[5px] px-4 py-2 text-[13.5px] font-medium rounded-full transition-all duration-200 select-none',
                    isActive
                      ? 'text-[#EBBA6F]'
                      : 'text-white/55 hover:text-white hover:bg-white/[0.05]',
                  ].join(' ')}
                  style={{ fontFamily: 'var(--font-ui)' }}
                >
                  {item.label}
                </Link>
              )
            })}
          </nav>

          {/* ── Desktop CTA ── */}
          <Link
            href={ctaHref}
            className="hidden lg:flex items-center gap-2 px-5 py-2.5 bg-[#EBBA6F] text-[#0C0F1C] text-[13px] font-semibold rounded-full hover:bg-[#DDA85E] active:bg-[#C8963E] transition-colors duration-150 select-none relative overflow-hidden shadow-[0_0_18px_rgba(235,186,111,0.35),0_0_36px_rgba(235,186,111,0.15)]"
            style={{ fontFamily: 'var(--font-ui)' }}
          >
            {/* Shimmer sweep */}
            <motion.span
              className="pointer-events-none absolute inset-0 -skew-x-[20deg] bg-gradient-to-r from-transparent via-white/30 to-transparent"
              animate={{ x: ['-120%', '220%'] }}
              transition={{ duration: 1.6, repeat: Infinity, repeatDelay: 2.8, ease: 'easeInOut' }}
              aria-hidden
            />
            <span className="relative z-10 flex items-center gap-2">
              {ctaText}
              <ArrowRight size={14} aria-hidden strokeWidth={2.5} />
            </span>
          </Link>

          {/* ── Mobile hamburger ── */}
          <button
            className="lg:hidden flex items-center justify-center w-9 h-9 text-white/70 hover:text-white rounded-lg hover:bg-white/[0.07] transition-colors duration-150"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav"
          >
            {mobileOpen
              ? <X size={20} aria-hidden strokeWidth={2} />
              : <Menu size={20} aria-hidden strokeWidth={2} />
            }
          </button>
        </div>
      </div>

      {/* ── Mobile drawer ── */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            id="mobile-nav"
            data-testid="mobile-nav"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="lg:hidden bg-[var(--navbar-surface,#0C0F1C)]/98 backdrop-blur-xl border-t border-white/[0.07] max-h-[calc(100dvh-var(--site-header-current-height))] overflow-y-auto overscroll-contain"
          >
            <nav
              className="site-container py-4 flex flex-col"
              aria-label="Mobile navigation"
            >
              {NAV_ITEMS.map((item) => {
                const isActive = pathname === item.href || pathname.startsWith(item.href + '/')

                if (item.children) {
                  const isDropdownOnly = item.href === '#'
                  const isExpanded = mobileExpanded === item.label
                  const toggleExpanded = () => {
                    setMobileExpanded((v) => (v === item.label ? null : item.label))
                    setMobileSubExpanded(null)
                  }

                  return (
                    <div key={item.label}>
                      <div className="flex items-center">
                        {isDropdownOnly ? (
                          <button
                            type="button"
                            onClick={toggleExpanded}
                            className={['flex-1 text-left px-4 py-3.5 rounded-xl text-[15px] transition-colors duration-150', isExpanded ? 'text-[#EBBA6F] font-medium' : 'text-white/60 hover:text-white'].join(' ')}
                            style={{ fontFamily: 'var(--font-ui)' }}
                          >
                            {item.label}
                          </button>
                        ) : (
                          <Link
                            href={item.href}
                            aria-current={isActive ? 'page' : undefined}
                            className={['flex-1 px-4 py-3.5 rounded-xl text-[15px] transition-colors duration-150', isActive ? 'text-[#EBBA6F] font-medium' : 'text-white/60 hover:text-white'].join(' ')}
                            style={{ fontFamily: 'var(--font-ui)' }}
                            onClick={closeMobile}
                          >
                            {item.label}
                          </Link>
                        )}
                        <button
                          onClick={toggleExpanded}
                          className="px-4 py-3.5 text-white/40 hover:text-white transition-colors duration-150"
                          aria-label={`Toggle ${item.label} submenu`}
                          aria-expanded={isExpanded}
                        >
                          <ChevronDown
                            size={15} strokeWidth={2}
                            className={['transition-transform duration-200', isExpanded ? 'rotate-180' : ''].join(' ')}
                            aria-hidden
                          />
                        </button>
                      </div>

                      <AnimatePresence>
                        {isExpanded && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.2, ease: 'easeOut' }}
                            className="overflow-hidden"
                          >
                            <div className="ml-4 pl-4 border-l border-white/[0.07] flex flex-col pb-2">
                              {item.children.slice(0, item.rowCap ?? DESKTOP_ROW_CAP).map((child) => (
                                <MobileRow
                                  key={child.href}
                                  child={child}
                                  isSubExpanded={mobileSubExpanded === (child.id ?? child.href)}
                                  onToggleSub={() => setMobileSubExpanded((v) => {
                                    const key = child.id ?? child.href
                                    return v === key ? null : key
                                  })}
                                  onNavigate={closeMobile}
                                />
                              ))}
                              {!isDropdownOnly && (
                                <Link
                                  href={item.href}
                                  className="flex items-center gap-2 py-2.5 text-[#EBBA6F] text-[13px] font-semibold tracking-[0.06em] uppercase hover:text-[#DDA85E] transition-colors duration-150"
                                  style={{ fontFamily: 'var(--font-ui)' }}
                                  onClick={closeMobile}
                                >
                                  {item.viewAllLabel ?? `View all ${item.label.toLowerCase()}`}
                                  <ArrowRight size={13} aria-hidden />
                                </Link>
                              )}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  )
                }

                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    aria-current={isActive ? 'page' : undefined}
                    className={[
                      'flex items-center justify-between px-4 py-3.5 rounded-xl text-[15px] transition-colors duration-150',
                      isActive
                        ? 'text-[#EBBA6F] font-medium'
                        : 'text-white/60 hover:text-white hover:bg-white/[0.05]',
                    ].join(' ')}
                    style={{ fontFamily: 'var(--font-ui)' }}
                    onClick={closeMobile}
                  >
                    {item.label}
                  </Link>
                )
              })}

              {/* Mobile CTA */}
              <div className="pt-4 pb-2">
                <Link
                  href={ctaHref}
                  className="flex items-center justify-center gap-2 w-full py-3.5 bg-[#EBBA6F] text-[#0C0F1C] text-[14px] font-semibold rounded-full hover:bg-[#DDA85E] transition-colors duration-150"
                  style={{ fontFamily: 'var(--font-ui)' }}
                  onClick={closeMobile}
                >
                  {ctaText}
                  <ArrowRight size={15} aria-hidden strokeWidth={2.5} />
                </Link>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}

// ── Desktop dropdown row ──────────────────────────────────────────────────────

/**
 * One row of a dropdown panel. When the row has its own children it also
 * renders a flyout to the right, revealed on hover or keyboard focus.
 */
function DesktopRow({ child }: { child: DropdownChild }) {
  const link = (
    <SiteLink
      href={child.href}
      className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-white/[0.04] first:rounded-t-xl transition-colors duration-150 group/item"
    >
      <span className="flex flex-col">
        <span className="text-white text-[13.5px] font-medium group-hover/item:text-[#EBBA6F] transition-colors duration-150" style={{ fontFamily: 'var(--font-ui)' }}>
          {child.label}
        </span>
        <span className="text-white/35 text-[11.5px] mt-0.5" style={{ fontFamily: 'var(--font-body)' }}>
          {child.description}
        </span>
      </span>
      {child.children && (
        <ChevronRight size={14} strokeWidth={2} className="text-white/30 shrink-0 group-hover/item:text-[#EBBA6F] transition-colors duration-150" aria-hidden />
      )}
    </SiteLink>
  )

  if (!child.children) return link

  return (
    <div className="relative group/cat" data-testid={`fleet-category-${child.id ?? child.href}`}>
      {link}

      {/* Sub-dropdown */}
      <div className="absolute left-full top-0 pl-2 opacity-0 pointer-events-none group-hover/cat:opacity-100 group-hover/cat:pointer-events-auto group-focus-within/cat:opacity-100 group-focus-within/cat:pointer-events-auto transition-opacity duration-200 z-50">
        <div
          data-testid={`fleet-submenu-${child.id ?? child.href}`}
          className="bg-[var(--navbar-surface,#0D1221)] border border-white/[0.09] rounded-xl shadow-[0_16px_48px_rgba(0,0,0,0.5)] overflow-hidden w-max min-w-[240px]"
        >
          {child.children.map((grandchild) => (
            <Link
              key={grandchild.href}
              href={grandchild.href}
              className="flex flex-col px-4 py-3 hover:bg-white/[0.04] transition-colors duration-150 group/sub"
            >
              <span className="text-white text-[13.5px] whitespace-nowrap font-medium group-hover/sub:text-[#EBBA6F] transition-colors duration-150" style={{ fontFamily: 'var(--font-ui)' }}>
                {grandchild.label}
              </span>
              <span className="text-white/35 text-[11.5px] mt-0.5" style={{ fontFamily: 'var(--font-body)' }}>
                {grandchild.description}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}

// ── Mobile drawer row ─────────────────────────────────────────────────────────

/** One row of an expanded mobile section, with a nested accordion when it has children. */
function MobileRow({
  child,
  isSubExpanded,
  onToggleSub,
  onNavigate,
}: {
  child:         DropdownChild
  isSubExpanded: boolean
  onToggleSub:   () => void
  onNavigate:    () => void
}) {
  const link = (
    <SiteLink
      href={child.href}
      className="flex flex-col flex-1 py-2.5 text-white/55 hover:text-white transition-colors duration-150"
      style={{ fontFamily: 'var(--font-ui)' }}
      onClick={onNavigate}
    >
      <span className="text-[14px]">{child.label}</span>
      <span className="text-[12px] text-white/30 mt-0.5" style={{ fontFamily: 'var(--font-body)' }}>
        {child.description}
      </span>
    </SiteLink>
  )

  if (!child.children) return link

  return (
    <div>
      <div className="flex items-center">
        {link}
        <button
          onClick={onToggleSub}
          className="px-3 py-2.5 text-white/40 hover:text-white transition-colors duration-150"
          aria-label={`Toggle ${child.label} vehicles`}
          aria-expanded={isSubExpanded}
        >
          <ChevronDown
            size={14} strokeWidth={2}
            className={['transition-transform duration-200', isSubExpanded ? 'rotate-180' : ''].join(' ')}
            aria-hidden
          />
        </button>
      </div>

      <AnimatePresence>
        {isSubExpanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="overflow-hidden"
          >
            <div className="ml-3 pl-3 border-l border-white/[0.07] flex flex-col pb-1">
              {child.children.map((grandchild) => (
                <Link
                  key={grandchild.href}
                  href={grandchild.href}
                  className="flex flex-col py-2 text-white/50 hover:text-white transition-colors duration-150"
                  style={{ fontFamily: 'var(--font-ui)' }}
                  onClick={onNavigate}
                >
                  <span className="text-[13.5px]">{grandchild.label}</span>
                  <span className="text-[11.5px] text-white/30 mt-0.5" style={{ fontFamily: 'var(--font-body)' }}>
                    {grandchild.description}
                  </span>
                </Link>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
