'use client'

import { useRef, useState, type FormEvent } from 'react'
import { ChevronDown, X } from 'lucide-react'
import HumanVerification, { useHumanVerification } from '@/app/components/HumanVerification'
import { requestSources } from './requestSources'
import styles from './draw.module.css'

export default function RequestCode() {
  const dialog = useRef<HTMLDialogElement>(null)
  const verification = useHumanVerification()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || !verification.token) return
    const fields = Object.fromEntries(new FormData(event.currentTarget))
    setBusy(true)
    setError('')
    try {
      const res = await fetch('/api/christmas-draw/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...fields, op: 'submit', turnstileToken: verification.token }),
      })
      const result = await res.json()
      if (res.ok && result.ok) setSent(true)
      else setError(result.error || 'Please check your details.')
    } catch {
      setError('Connection interrupted. Please try again.')
    } finally {
      setBusy(false)
      verification.reset()
    }
  }

  return (
    <>
      <p className="mt-4 text-sm text-white/75">
        You’ll find your Invitation ID in the email we sent you.
        <br />
        Haven’t received it?{' '}
        <button
          type="button"
          aria-haspopup="dialog"
          className="cursor-pointer text-[#efc47f] underline underline-offset-4"
          onClick={() => {
            setOpen(true)
            dialog.current?.showModal()
          }}
        >
          Request a code
        </button>
      </p>
      <dialog
        ref={dialog}
        aria-labelledby="request-heading"
        className={styles.request}
        onClose={() => setOpen(false)}
      >
        <button
          type="button"
          className="absolute right-3 top-3 cursor-pointer p-2"
          aria-label="Close"
          onClick={() => dialog.current?.close()}
        >
          <X size={20} />
        </button>
        <h2 id="request-heading" className="text-3xl font-serif text-[#efc47f]">
          {sent ? 'Request received' : 'Request a code'}
        </h2>
        {sent ? (
          <p role="status" className="mt-4">
            Check your inbox for your confirmation. We’ll review your bookings and email you our decision.
          </p>
        ) : (
          <form onSubmit={submit} className="mt-4 grid gap-3">
            <label>
              Full name <span aria-hidden="true" className="text-[#efc47f]">*</span>
              <input name="name" required autoComplete="name" minLength={2} maxLength={120} />
            </label>
            <label>
              Email <span aria-hidden="true" className="text-[#efc47f]">*</span>
              <input name="email" type="email" required autoComplete="email" maxLength={254} />
            </label>
            <label>
              Phone number <span aria-hidden="true" className="text-[#efc47f]">*</span>
              <input name="phone" type="tel" required autoComplete="tel" maxLength={30} />
            </label>
            <label>
              Company
              <input name="organisation" autoComplete="organization" maxLength={120} />
            </label>
            <label>
              How did you hear about us? <span aria-hidden="true" className="text-[#efc47f]">*</span>
              <span className="relative block">
                <select name="source" required defaultValue="">
                  <option value="" disabled>Select an option</option>
                  {requestSources.map(source => <option key={source}>{source}</option>)}
                </select>
                <ChevronDown aria-hidden="true" size={18} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2" />
              </span>
            </label>
            {open && (
              <HumanVerification
                action="draw_request"
                onVerify={verification.setToken}
                resetKey={verification.resetKey}
              />
            )}
            {error && <p role="alert">{error}</p>}
            <button type="submit" disabled={busy || !verification.token} className={styles.gold}>
              <span>{busy ? 'Sending…' : 'Request code'}</span>
            </button>
          </form>
        )}
      </dialog>
    </>
  )
}
