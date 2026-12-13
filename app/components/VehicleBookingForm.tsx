'use client'

import { JourneyTypeChips, ReturnTripPrompt } from './JourneyTypeControls'
import ReferralSourceField from './ReferralSourceField'
import PromoCodeField from './PromoCodeField'
import HumanVerification, { useHumanVerification } from './HumanVerification'

import { useState, useEffect } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  Users, Car,
  ArrowRight, ChevronDown, Check,
} from 'lucide-react'
import { Input } from '@/components/ui/input'
import { ALL_VEHICLE_OPTIONS } from './VehicleList'
import PlacesAutocompleteField from './PlacesAutocompleteField'
import TimePickerField from './TimePickerField'
import DatePickerField from './DatePickerField'
import { validateEmail, validatePhone, digitsOnly } from '../lib/validation'

// ── Shared style tokens ───────────────────────────────────────────────────────

const base =
  'w-full h-10 rounded-md border border-white/10 bg-[#0C0F1C] text-[13px] transition-colors duration-150'

const inputCls =
  base + ' text-white placeholder:text-white/30 focus-visible:ring-0 focus-visible:ring-offset-0 focus-visible:border-[#EBBA6F]'

const selectCls = (hasValue: boolean) =>
  base +
  ' pl-8 pr-8 appearance-none cursor-pointer [color-scheme:dark] focus:outline-none focus:border-[#EBBA6F] focus:ring-0 ' +
  (hasValue ? 'text-white' : 'text-white/30')

const REVEAL = {
  initial:    { opacity: 0, height: 0, marginTop: 0 },
  animate:    { opacity: 1, height: 'auto', marginTop: 16 },
  exit:       { opacity: 0, height: 0, marginTop: 0 },
  transition: { duration: 0.2, ease: 'easeOut' },
} as const

const today = new Date().toISOString().split('T')[0]

// ── FieldLabel ────────────────────────────────────────────────────────────────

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

// ── SimpleSelect (native) ─────────────────────────────────────────────────────

function SimpleSelect({
  id, ariaLabel, value, onChange, icon: Icon, placeholder, children,
}: {
  id: string; ariaLabel: string; value: string; onChange: (v: string) => void
  icon: React.ElementType; placeholder: string; children: React.ReactNode
}) {
  return (
    <div className="relative">
      <Icon size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/35 pointer-events-none z-10" aria-hidden />
      <select
        id={id} aria-label={ariaLabel} value={value}
        onChange={(e) => onChange(e.target.value)}
        className={selectCls(!!value)}
      >
        <option value="" disabled>{placeholder}</option>
        {children}
      </select>
      <ChevronDown size={13} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/35 pointer-events-none" aria-hidden />
    </div>
  )
}


// ── Component ─────────────────────────────────────────────────────────────────

export default function VehicleBookingForm({ defaultVehicleSlug }: { defaultVehicleSlug?: string }) {
  const verification = useHumanVerification()
  const [journeyType, setJourneyType] = useState<'oneway' | 'return'>('oneway')
  const [vehicle, setVehicle]         = useState(defaultVehicleSlug ?? '')
  const [pickup, setPickup]           = useState('')
  const [destination, setDestination] = useState('')
  const [passengers, setPassengers]   = useState('')
  const [travelDate, setTravelDate]   = useState('')
  const [pickupTime, setPickupTime]   = useState('')
  const [returnPickup, setReturnPickup] = useState('')
  const [returnDropoff, setReturnDropoff] = useState('')
  const [returnDate, setReturnDate]   = useState('')
  const [returnTime, setReturnTime]   = useState('')
  const [email, setEmail]             = useState('')
  const [emailError, setEmailError]   = useState('')
  const [emailTouched, setEmailTouched] = useState(false)
  const [phone, setPhone]             = useState('')
  const [phoneError, setPhoneError]   = useState('')
  const [phoneTouched, setPhoneTouched] = useState(false)
  const [submitting, setSubmitting]   = useState(false)
  const [submitted, setSubmitted]     = useState(false)

  const isReturn = journeyType === 'return'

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
    setEmailTouched(true)
    setPhoneTouched(true)
    const emailProblem = validateEmail(email)
    const phoneProblem = validatePhone(phone)
    setEmailError(emailProblem)
    setPhoneError(phoneProblem)
    if (emailProblem || phoneProblem) return
    if (!verification.token) {
      alert('Please complete the human verification before submitting.')
      return
    }
    setSubmitting(true)
    try {
      const res = await fetch('/api/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ turnstileToken: verification.token, vehicle, journeyType, pickup, destination, passengers, travelDate, pickupTime, ...(isReturn && { returnPickup, returnDropoff, returnDate, returnTime }), email, phone, promoCode, referralSource }),
      })
      if (!res.ok) {
        const problem = await res.json().catch(() => ({}))
        throw new Error(problem.error || 'Please try again or call us on 020 8941 8354.')
      }
      setSubmitted(true)
      setTimeout(() => {
        setSubmitted(false)
        setPickup(''); setDestination(''); setPassengers('')
        setTravelDate(''); setPickupTime(''); setReturnPickup(''); setReturnDropoff(''); setReturnDate(''); setReturnTime('')
        setEmail(''); setPhone(''); setEmailTouched(false); setEmailError('')
      }, 3000)
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Something went wrong. Please try again.')
    } finally {
      verification.reset()
      setSubmitting(false)
    }
  }

  return (
    <div>

      {/* The title sits above the card, not in it, set like "Features &
          Amenities" across the page so the two columns start on the same line
          — the values match `VehicleDetail`'s own headings. */}
      <h2
        className="text-[#EBBA6F] mb-5 tracking-[-0.01em]"
        style={{ fontFamily: 'var(--font-display)', fontWeight: 500, fontSize: 'clamp(1.5rem, 2vw, 2rem)' }}
      >
        Get a free quote
      </h2>

      <div className="bg-[#0D1221] rounded-2xl border border-white/[0.08] shadow-[0_0_0_1px_rgba(235,186,111,0.08),0_24px_60px_rgba(0,0,0,0.5)] overflow-hidden">

      {submitted ? (
        <div className="flex flex-col items-center justify-center py-10 gap-3 text-center px-5">
          <div className="w-10 h-10 rounded-full bg-[#EBBA6F]/15 flex items-center justify-center">
            <Check size={18} strokeWidth={2} className="text-[#EBBA6F]" aria-hidden />
          </div>
          <p className="text-white text-[15px] font-medium" style={{ fontFamily: 'var(--font-body)' }}>Quote request sent!</p>
          <p className="text-white/45 text-[13px]" style={{ fontFamily: 'var(--font-body)' }}>
            The Everydays Travel team will get in touch with you shortly.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="p-5 flex flex-col gap-4">

          {/* Vehicle */}
          <div>
            <FieldLabel>Selected vehicle</FieldLabel>
            <SimpleSelect
              id="vbf-vehicle" ariaLabel="Vehicle" value={vehicle}
              onChange={setVehicle} icon={Car} placeholder="Select a vehicle"
            >
              {ALL_VEHICLE_OPTIONS.map(({ group, vehicles }) => (
                <optgroup key={group} label={group}>
                  {vehicles.map((v) => (
                    <option key={v.slug} value={v.slug}>{v.name}</option>
                  ))}
                </optgroup>
              ))}
            </SimpleSelect>
          </div>

          {/* Journey type */}
          <JourneyTypeChips isReturn={isReturn} onChange={setJourneyType} />

          {/* Pickup */}
          <div>
            <label htmlFor="vbf-pickup"><FieldLabel>Pickup location</FieldLabel></label>
            <PlacesAutocompleteField id="vbf-pickup" ariaLabel="Pickup location" value={pickup} onChange={setPickup} placeholder="Select pickup location" />
          </div>

          {/* Destination */}
          <div>
            <label htmlFor="vbf-dest"><FieldLabel>Destination</FieldLabel></label>
            <PlacesAutocompleteField id="vbf-dest" ariaLabel="Destination" value={destination} onChange={setDestination} placeholder="Select destination" />
          </div>

          {/* Passengers */}
          <div>
            <label htmlFor="vbf-pax"><FieldLabel>Passengers</FieldLabel></label>
            <div className="relative">
              <Users size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/35 pointer-events-none z-10" aria-hidden />
              <Input id="vbf-pax" type="text" inputMode="numeric" autoComplete="off" value={passengers}
                onChange={(e) => setPassengers(digitsOnly(e.target.value))}
                placeholder="Number of passengers" className={`pl-8 ${inputCls}`} />
            </div>
          </div>

          {/* Date + Time row */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="vbf-date"><FieldLabel>Travel date</FieldLabel></label>
              <DatePickerField id="vbf-date" value={travelDate} minDate={today} onChange={setTravelDate} />
            </div>
            <div>
              <label htmlFor="vbf-time"><FieldLabel>Pickup time</FieldLabel></label>
              <TimePickerField id="vbf-time" title="Pickup time" value={pickupTime} onChange={setPickupTime} />
            </div>
          </div>

          {pickupTime && !isReturn && <ReturnTripPrompt onAdd={() => setJourneyType('return')} />}

          {/* Return fields */}
          <AnimatePresence>
            {isReturn && (
              <motion.div {...REVEAL} className="overflow-hidden">
                <div className="border-t border-dashed border-white/15 pt-4 grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="vbf-r-returnPickup"><FieldLabel>Return pickup location</FieldLabel></label>
                    <PlacesAutocompleteField id="vbf-r-returnPickup" ariaLabel="Return pickup location" value={returnPickup} onChange={setReturnPickup} placeholder="Enter return pickup location" />
                  </div>
                  <div>
                    <label htmlFor="vbf-r-returnDropoff"><FieldLabel>Return drop-off location</FieldLabel></label>
                    <PlacesAutocompleteField id="vbf-r-returnDropoff" ariaLabel="Return drop-off location" value={returnDropoff} onChange={setReturnDropoff} placeholder="Enter return drop-off location" />
                  </div>
                  <div>
                    <label htmlFor="vbf-rdate"><FieldLabel>Return date</FieldLabel></label>
                    <DatePickerField id="vbf-rdate" value={returnDate} minDate={travelDate || today} onChange={setReturnDate} />
                  </div>
                  <div>
                    <label htmlFor="vbf-rtime"><FieldLabel>Return time</FieldLabel></label>
                    <TimePickerField id="vbf-rtime" title="Return time" value={returnTime} onChange={setReturnTime} />
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Divider */}
          <div className="h-px bg-white/[0.06]" />

          {/* Email */}
          <div>
            <label htmlFor="vbf-email"><FieldLabel>Email address</FieldLabel></label>
            <Input id="vbf-email" type="email" value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                if (emailTouched) {
                  const v = e.target.value
                  if (!v) setEmailError('Email address is required')
                  else if (!validateEmail(v)) setEmailError('Please enter a valid email address')
                  else setEmailError('')
                }
              }}
              onBlur={handleEmailBlur}
              placeholder="your@email.com"
              aria-invalid={emailTouched && !!emailError}
              className={`${inputCls} ${emailTouched && emailError ? '!border-red-500/70' : ''}`} />
            {emailTouched && emailError && (
              <p className="mt-1.5 text-[11px] text-red-400" role="alert" style={{ fontFamily: 'var(--font-ui)' }}>
                {emailError}
              </p>
            )}
          </div>

          {/* Phone */}
          <div>
            <label htmlFor="vbf-phone"><FieldLabel>Phone number</FieldLabel></label>
            <Input id="vbf-phone" type="tel" value={phone}
              onChange={(e) => {
                setPhone(e.target.value)
                if (phoneTouched) setPhoneError(validatePhone(e.target.value))
              }}
              onBlur={handlePhoneBlur}
              placeholder="Your phone number"
              aria-invalid={phoneTouched && !!phoneError}
              className={`${inputCls} ${phoneTouched && phoneError ? '!border-red-500/70' : ''}`} />
            {phoneTouched && phoneError && (
              <p role="alert" className="mt-1.5 text-[11px] text-red-400" style={{ fontFamily: 'var(--font-ui)' }}>
                {phoneError}
              </p>
            )}
          </div>

          <PromoCodeField />
          <ReferralSourceField />
          {/* Submit */}
          <HumanVerification action="quote" onVerify={verification.setToken} resetKey={verification.resetKey} />
          <button
            type="submit"
            disabled={submitting}
            className="mt-1 h-11 flex items-center justify-center gap-2 bg-[#EBBA6F] text-[#0C0F1C] text-[14px] font-semibold rounded-lg hover:bg-[#E2B36A] active:bg-[#D4A85E] transition-colors duration-150 disabled:opacity-60 disabled:cursor-not-allowed w-full"
            style={{ fontFamily: 'var(--font-ui)' }}
          >
            {submitting ? 'Sending…' : 'Get a Free Quote'}
            {!submitting && <ArrowRight size={15} aria-hidden />}
          </button>

        </form>
      )}
      </div>

    </div>
  )
}
