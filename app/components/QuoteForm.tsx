'use client'

import { JourneyTypeChips, ReturnTripPrompt } from './JourneyTypeControls'
import ReferralSourceField from './ReferralSourceField'
import PromoCodeField, { CHRISTMAS_EVENTS, FESTIVE_CODE } from './PromoCodeField'
import HumanVerification, { useHumanVerification } from './HumanVerification'

import { useState, useEffect, useRef, useId } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  Users, PartyPopper,
  ArrowRight, ChevronDown, Minus,
} from 'lucide-react'
import { Input } from '@/components/ui/input'
import DatePickerField from './DatePickerField'
import TimePickerField from './TimePickerField'
import PlacesAutocompleteField from './PlacesAutocompleteField'
import { validateEmail, validatePhone, validateFullName, digitsOnly } from '../lib/validation'

import { inputCls, selectCls } from './form-fields'

const REVEAL = {
  initial:    { opacity: 0, height: 0, marginTop: 0 },
  animate:    { opacity: 1, height: 'auto', marginTop: 24 },
  exit:       { opacity: 0, height: 0, marginTop: 0 },
  transition: { duration: 0.2, ease: 'easeOut' },
} as const

const today = new Date().toISOString().split('T')[0]

// ── Sub-components ──────────────────────────────────────────────────────────

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <span
      className="block text-white text-[11px] mb-1.5 tracking-[0.02em]"
      style={{ fontFamily: 'var(--font-ui)' }}
    >
      {children}
    </span>
  )
}

function SelectField({
  id,
  ariaLabel,
  value,
  onChange,
  icon: Icon,
  placeholder,
  children,
}: {
  id: string
  ariaLabel: string
  value: string
  onChange: (v: string) => void
  icon: React.ElementType
  placeholder: string
  children: React.ReactNode
}) {
  return (
    <div className="relative">
      <Icon
        size={13}
        className="absolute left-3 top-1/2 -translate-y-1/2 text-white/35 pointer-events-none z-10"
        aria-hidden
      />
      <select
        id={id}
        aria-label={ariaLabel}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={selectCls(!!value)}
      >
        <option value="" disabled>{placeholder}</option>
        {children}
      </select>
      <ChevronDown
        size={13}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-white/35 pointer-events-none"
        aria-hidden
      />
    </div>
  )
}

// ── Component ───────────────────────────────────────────────────────────────

export interface QuoteFormProps {
  /**
   * 'panel' is the full-width card that sits below a hero.
   * 'compact' is the narrow card that sits inside one, where the fields pair
   * up two per row instead of spreading across five columns.
   */
  variant?: 'panel' | 'compact'
  docked?: boolean
  onFestiveQuote?: () => void
  onMinimize?: () => void
}

export default function QuoteForm({ variant = 'panel', docked = false, onFestiveQuote, onMinimize }: QuoteFormProps = {}) {
  const verification = useHumanVerification()
  const compact = variant === 'compact'
  const eventOptionsId = useId()

  // Tailwind breakpoints track the viewport, not the container, so a narrow
  // card on a wide screen needs its column counts set explicitly.
  const sectionCls = docked ? 'w-full' : compact ? 'relative z-20 w-full' : 'relative z-20 site-container mt-[42px]'
  const cardPadCls = compact ? 'p-5 sm:p-6' : 'p-6 sm:p-7 lg:p-8'
  const journeyRowCls = compact
    ? 'grid grid-cols-1 sm:grid-cols-2 gap-4'
    : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-6'
  const wideOnMobileCls = compact ? '' : 'sm:col-span-2 lg:col-span-1'
  const contactRowCls = compact
    ? 'grid grid-cols-1 sm:grid-cols-2 gap-4 items-start'
    : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-start'

  const [journeyType, setJourneyType] = useState<'oneway' | 'return'>('oneway')
  const [pickup, setPickup]           = useState('')
  const [destination, setDestination] = useState('')
  const [passengers, setPassengers]   = useState('')
  const [travelDate, setTravelDate]   = useState('')
  const [pickupTime, setPickupTime]   = useState('')
  const [promoOverride, setPromoOverride] = useState<string>()
  useEffect(() => {
    if (!onFestiveQuote) return
    function applyCoupon() {
      setPromoOverride(FESTIVE_CODE)
      onFestiveQuote?.()
    }
    window.addEventListener('apply-festive-quote', applyCoupon)
    return () => window.removeEventListener('apply-festive-quote', applyCoupon)
  }, [onFestiveQuote])
  const [eventType, setEventType]     = useState('')
  const activePromo = promoOverride ?? (CHRISTMAS_EVENTS.includes(eventType) ? FESTIVE_CODE : '')
  const [customEventType, setCustomEventType] = useState('')
  const [returnPickup, setReturnPickup] = useState('')
  const [returnDropoff, setReturnDropoff] = useState('')
  const [returnDate, setReturnDate]   = useState('')
  const [returnTime, setReturnTime]   = useState('')
  const [fullName, setFullName]         = useState('')
  const [nameError, setNameError]       = useState('')
  const [nameTouched, setNameTouched]   = useState(false)
  const [email, setEmail]               = useState('')
  const [phone, setPhone]               = useState('')
  const [emailError, setEmailError]     = useState('')
  const [emailTouched, setEmailTouched] = useState(false)
  const [phoneError, setPhoneError]     = useState('')
  const [phoneTouched, setPhoneTouched] = useState(false)
  const [submitting, setSubmitting]     = useState(false)
  const [submitted, setSubmitted]       = useState(false)

  useEffect(() => {
    if (!submitted) return
    const t = setTimeout(() => {
      setSubmitted(false)
      setJourneyType('oneway')
      setPickup('')
      setDestination('')
      setPassengers('')
      setTravelDate('')
      setPickupTime('')
      setPromoOverride(undefined)
      setEventType('')
      setCustomEventType('')
      setReturnPickup(''); setReturnDropoff(''); setReturnDate('')
      setReturnTime('')
      setFullName('')
      setEmail('')
      setPhone('')
      setNameTouched(false)
      setNameError('')
      setEmailTouched(false)
      setEmailError('')
      setPhoneTouched(false)
      setPhoneError('')
    }, 3000)
    return () => clearTimeout(t)
  }, [submitted])

  const isReturn       = journeyType === 'return'
  const showContactRow = Boolean(pickup && destination && passengers && travelDate && pickupTime)

  const handleNameBlur = () => {
    setNameTouched(true)
    setNameError(validateFullName(fullName))
  }

  const handleEmailBlur = () => {
    setEmailTouched(true)
    setEmailError(validateEmail(email))
  }

  const handlePhoneBlur = () => {
    setPhoneTouched(true)
    setPhoneError(validatePhone(phone))
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    const promoCode = String(formData.get('promoCode') ?? '').trim() || undefined
    const referralSource = formData.get('referralSource') || undefined
    setNameTouched(true)
    setEmailTouched(true)
    setPhoneTouched(true)
    const nameProblem  = validateFullName(fullName)
    const emailProblem = validateEmail(email)
    const phoneProblem = validatePhone(phone)
    setNameError(nameProblem)
    setEmailError(emailProblem)
    setPhoneError(phoneProblem)
    if (nameProblem || emailProblem || phoneProblem) return
    if (!verification.token) {
      alert('Please complete the human verification before submitting.')
      return
    }
    setSubmitting(true)
    try {
      const res = await fetch('/api/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ turnstileToken: verification.token, journeyType, pickup, destination, passengers, travelDate, pickupTime, eventType: eventType === 'other' ? customEventType.trim() : eventType, ...(isReturn && { returnPickup, returnDropoff, returnDate, returnTime }), fullName, email, phone, promoCode, referralSource }),
      })
      if (!res.ok) {
        const problem = await res.json().catch(() => ({}))
        throw new Error(problem.error || 'Please try again or call us on 020 8941 8354.')
      }
      setSubmitted(true)
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Something went wrong. Please try again.')
    } finally {
      verification.reset()
      setSubmitting(false)
    }
  }

  // Hovering the card drops the cursor straight into the first field, so a
  // mouse user can start typing without a click. Skipped on touch (no real
  // hover) and whenever focus is already somewhere inside the form.
  const cardRef = useRef<HTMLDivElement>(null)

  const focusFirstField = () => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    const card = cardRef.current
    if (!card || card.contains(document.activeElement)) return
    card.querySelector<HTMLInputElement>('#pickup-select')?.focus()
  }

  return (
    <section className={sectionCls}>
      <div ref={cardRef} onMouseEnter={focusFirstField} className={`bg-[#0D1221] rounded-2xl border border-[#EBBA6F]/35 shadow-[0_0_0_1px_rgba(235,186,111,0.10),0_0_34px_rgba(235,186,111,0.14),0_20px_60px_rgba(0,0,0,0.45)] ${cardPadCls} transition-[border-color,box-shadow] duration-300 hover:border-[#EBBA6F]/70 hover:shadow-[0_0_0_1px_rgba(235,186,111,0.28),0_0_70px_rgba(235,186,111,0.30),0_24px_70px_rgba(0,0,0,0.5)]`}>

        {/* ── Header ── */}
        <div className="grid grid-cols-[1fr_auto] items-center gap-y-3 mb-6">
          <span aria-live="polite"
            className="text-[#EBBA6F] font-medium text-[15px]"
            style={{ fontFamily: 'var(--font-body)' }}
          >
            {activePromo.trim().toUpperCase() === FESTIVE_CODE
              ? `15% off on your journey · ${FESTIVE_CODE} applied`
              : 'Plan your journey'}
          </span>

          <div className="col-span-full row-start-2">
            <JourneyTypeChips isReturn={isReturn} onChange={setJourneyType} />
          </div>
          {onMinimize && <button type="button" onClick={onMinimize} aria-label="Minimize quote form" title="Minimize quote form"
            className="col-start-2 row-start-1 ml-auto flex size-9 shrink-0 items-center justify-center rounded-full border border-white/15 text-[#EBBA6F] transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EBBA6F]">
            <Minus size={18} aria-hidden />
          </button>}
        </div>

        {submitted ? (
          <div className="flex flex-col items-center justify-center py-10 gap-3 text-center">
            <div className="w-10 h-10 rounded-full bg-[#EBBA6F]/15 flex items-center justify-center">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#EBBA6F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><polyline points="20 6 9 17 4 12" /></svg>
            </div>
            <p className="text-white text-[15px] font-medium" style={{ fontFamily: 'var(--font-body)' }}>Quote request sent!</p>
            <p className="text-white/45 text-[13px]" style={{ fontFamily: 'var(--font-body)' }}>The Everydays Travel team will get in touch with you shortly.</p>
          </div>
        ) : (
        <form onSubmit={handleSubmit} noValidate>

          {/* ── Row 1: column count depends on the variant ── */}
          <div className={journeyRowCls}>

            {/* Pickup location */}
            <div>
              <label htmlFor="pickup-select">
                <FieldLabel>Pickup location</FieldLabel>
              </label>
              <PlacesAutocompleteField
                id="pickup-select"
                ariaLabel="Pickup location"
                value={pickup}
                onChange={setPickup}
                placeholder="Enter pickup location"
              />
            </div>

            {/* Destination */}
            <div>
              <label htmlFor="destination-select">
                <FieldLabel>Destination</FieldLabel>
              </label>
              <PlacesAutocompleteField
                id="destination-select"
                ariaLabel="Destination"
                value={destination}
                onChange={setDestination}
                placeholder="Enter destination"
              />
            </div>

            {/* Passengers */}
            <div>
              <label htmlFor="passengers">
                <FieldLabel>Passengers</FieldLabel>
              </label>
              <div className="relative">
                <Users
                  size={13}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-white/35 pointer-events-none z-10"
                  aria-hidden
                />
                <Input
                  id="passengers"
                  aria-label="Passengers"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  value={passengers}
                  onChange={e => setPassengers(digitsOnly(e.target.value))}
                  placeholder="Number of passengers"
                  className={`pl-8 ${inputCls}`}
                />
              </div>
            </div>

            {/* Travel date — full row on mobile */}
            <div className={wideOnMobileCls}>
              <label htmlFor="travel-date">
                <FieldLabel>Travel date</FieldLabel>
              </label>
              <DatePickerField
                id="travel-date"
                value={travelDate}
                onChange={setTravelDate}
                minDate={today}
              />
            </div>

            {/* Pickup time — full row on mobile */}
            <div className={wideOnMobileCls}>
              <label htmlFor="pickup-time">
                <FieldLabel>Pickup time</FieldLabel>
              </label>
              <TimePickerField
                id="pickup-time"
                title="Pickup time"
                value={pickupTime}
                onChange={setPickupTime}
              />
            </div>
            <div className={wideOnMobileCls}>
              <label htmlFor={`${eventOptionsId}-input`}>
                <FieldLabel>Event type</FieldLabel>
              </label>
              <SelectField
                id={`${eventOptionsId}-input`}
                ariaLabel="Event type"
                value={eventType}
                onChange={value => { setEventType(value); if (CHRISTMAS_EVENTS.includes(value) && promoOverride !== FESTIVE_CODE) setPromoOverride(undefined) }}
                icon={PartyPopper}
                placeholder="Select event type"
              >
                {[...CHRISTMAS_EVENTS, 'Wedding', 'Corporate event', 'Conference or exhibition', 'School trip', 'University trip', 'Prom or graduation', 'Airport transfer', 'Cruise port transfer', 'Birthday party', 'Anniversary celebration', 'Family gathering', 'Stag or hen party', 'Day trip', 'Sightseeing tour', 'Theatre trip', 'Concert', 'Festival', 'Sports event', 'Race day', 'Religious or community event', 'Charity event', 'Staff shuttle'].map(event => (
                  <option key={event} value={event}>{event}</option>
                ))}
                <option value="other">Other</option>
              </SelectField>
              {eventType === 'other' && (
                <div className="mt-3">
                  <label htmlFor={`${eventOptionsId}-custom`}>
                    <FieldLabel>Other event type</FieldLabel>
                  </label>
                  <Input
                    id={`${eventOptionsId}-custom`}
                    value={customEventType}
                    onChange={e => setCustomEventType(e.target.value)}
                    placeholder="Enter your event type"
                    autoComplete="off"
                    maxLength={150}
                    className={inputCls}
                  />
                </div>
              )}
            </div>
          </div>

          {pickupTime && !isReturn && <ReturnTripPrompt onAdd={() => setJourneyType('return')} />}

          {/* ── Return fields ── */}
          <AnimatePresence>
            {isReturn && (
              <motion.div {...REVEAL} className="overflow-hidden">
                <div className="border-t border-dashed border-white/15 pt-4 grid grid-cols-1 sm:grid-cols-2 gap-6">

                  <div>
                    <label htmlFor="return-pickup"><FieldLabel>Return pickup location</FieldLabel></label>
                    <PlacesAutocompleteField id="return-pickup" ariaLabel="Return pickup location" value={returnPickup} onChange={setReturnPickup} placeholder="Enter return pickup location" />
                  </div>
                  <div>
                    <label htmlFor="return-dropoff"><FieldLabel>Return drop-off location</FieldLabel></label>
                    <PlacesAutocompleteField id="return-dropoff" ariaLabel="Return drop-off location" value={returnDropoff} onChange={setReturnDropoff} placeholder="Enter return drop-off location" />
                  </div>
                  <div>
                    <label htmlFor="return-date">
                      <FieldLabel>Return date</FieldLabel>
                    </label>
                    <DatePickerField
                      id="return-date"
                      value={returnDate}
                      onChange={setReturnDate}
                      minDate={travelDate || today}
                    />
                  </div>

                  <div>
                    <label htmlFor="return-time">
                      <FieldLabel>Return time</FieldLabel>
                    </label>
                    <TimePickerField
                      id="return-time"
                      title="Return time"
                      value={returnTime}
                      onChange={setReturnTime}
                    />
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── Contact row ── */}
          <AnimatePresence>
            {showContactRow && (
              <motion.div {...REVEAL} className="overflow-hidden">
                <div className={contactRowCls}>

                  <div>
                    <label htmlFor="full-name">
                      <FieldLabel>Full name</FieldLabel>
                    </label>
                    <Input
                      id="full-name"
                      aria-label="Full name"
                      type="text"
                      autoComplete="name"
                      value={fullName}
                      onChange={(e) => {
                        setFullName(e.target.value)
                        if (nameTouched) setNameError(validateFullName(e.target.value))
                      }}
                      onBlur={handleNameBlur}
                      placeholder="Your full name"
                      aria-invalid={nameTouched && !!nameError}
                      aria-describedby={nameTouched && nameError ? 'name-error' : undefined}
                      className={`${inputCls} ${nameTouched && nameError ? '!border-red-500/70 focus-visible:!border-red-500' : ''}`}
                    />
                    {nameTouched && nameError && (
                      <p
                        id="name-error"
                        role="alert"
                        className="mt-1.5 text-[11px] text-red-400"
                        style={{ fontFamily: 'var(--font-ui)' }}
                      >
                        {nameError}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="email">
                      <FieldLabel>Email address</FieldLabel>
                    </label>
                    <Input
                      id="email"
                      aria-label="Email address"
                      type="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value)
                        if (emailTouched) setEmailError(validateEmail(e.target.value))
                      }}
                      onBlur={handleEmailBlur}
                      placeholder="your@email.com"
                      aria-invalid={emailTouched && !!emailError}
                      aria-describedby={emailTouched && emailError ? 'email-error' : undefined}
                      className={`${inputCls} ${emailTouched && emailError ? '!border-red-500/70 focus-visible:!border-red-500' : ''}`}
                    />
                    {emailTouched && emailError && (
                      <p
                        id="email-error"
                        role="alert"
                        className="mt-1.5 text-[11px] text-red-400"
                        style={{ fontFamily: 'var(--font-ui)' }}
                      >
                        {emailError}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="phone">
                      <FieldLabel>Phone number</FieldLabel>
                    </label>
                    <Input
                      id="phone"
                      aria-label="Phone number"
                      type="tel"
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value)
                        if (phoneTouched) setPhoneError(validatePhone(e.target.value))
                      }}
                      onBlur={handlePhoneBlur}
                      placeholder="Your phone number"
                      aria-invalid={phoneTouched && !!phoneError}
                      aria-describedby={phoneTouched && phoneError ? 'phone-error' : undefined}
                      className={`${inputCls} ${phoneTouched && phoneError ? '!border-red-500/70 focus-visible:!border-red-500' : ''}`}
                    />
                    {phoneTouched && phoneError && (
                      <p
                        id="phone-error"
                        role="alert"
                        className="mt-1.5 text-[11px] text-red-400"
                        style={{ fontFamily: 'var(--font-ui)' }}
                      >
                        {phoneError}
                      </p>
                    )}
                  </div>

                  <PromoCodeField value={activePromo} onChange={setPromoOverride} />
                  <ReferralSourceField
                    labelClassName="[font-family:var(--font-ui)]"
                    selectClassName="pl-2.5 outline-none focus:border-[#EBBA6F] forced-colors:focus:outline"
                  />
                </div>
              <HumanVerification action="quote" onVerify={verification.setToken} resetKey={verification.resetKey} />
              <button
                    type="submit"
                    disabled={submitting}
                    className="h-10 flex items-center justify-center gap-2 px-6 bg-[#EBBA6F] text-[#0C0F1C] text-[13.5px] font-semibold rounded-lg hover:bg-[#E2B36A] active:bg-[#AC864C] transition-colors duration-150 w-full disabled:opacity-60 disabled:cursor-not-allowed"
                    style={{ fontFamily: 'var(--font-ui)' }}
                  >
                    {submitting ? 'Sending…' : 'Get a Free Quote'}
                    {!submitting && <ArrowRight size={15} aria-hidden />}
                  </button>
              </motion.div>
            )}
          </AnimatePresence>

        </form>
        )}
      </div>
    </section>
  )
}
