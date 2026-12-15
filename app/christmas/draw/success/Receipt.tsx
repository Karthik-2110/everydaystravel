'use client'

import Link from 'next/link'
import { Dialog } from 'radix-ui'
import { WhatsAppIcon, InstagramIcon, FacebookIcon } from '../../../components/icons/social'
import { ExternalLink, Share2, Link2, MessageCircle, X } from 'lucide-react'
import { siteUrl } from '../../../lib/seo'
import { useState, useSyncExternalStore } from 'react'
import { invitation, reviewUrl } from '../sharing'
import { capacity, track } from '../activity'
import useCoachRail from '../useCoachRail'
import styles from '../draw.module.css'

const subscribe = () => () => {}
function readReceipt() {
  try { return sessionStorage.getItem('draw-confirmed-seats') ?? '' }
  catch { return '' }
}

function parseReceipt(raw: string): { seats: number[]; activity?: string; name?: string } {
  if (!raw.startsWith('{')) return { seats: raw.split(',').map(Number) }
  try {
    const data = JSON.parse(raw)
    return { activity: typeof data.activity === "string" ? data.activity : undefined, seats: Array.isArray(data.seats) ? data.seats : [], name: typeof data.name === 'string' ? data.name : undefined }
  } catch {
    return { seats: [] }
  }
}

export function InviteFriends({ name, activity, native }: { native?: boolean; activity?: string; name?: string | null }) {
  const [message, setMessage] = useState('')
  const { text, post } = invitation(name)
  const encoded = encodeURIComponent(text)
  const [open, setOpen] = useState(false)
  async function share() {
    if (native && navigator.share) {
      try {
        await navigator.share({ text })
        return
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return
      }
    }
    setOpen(true)
  }
  async function copy(value: string, notice: string) {
    try {
      await navigator.clipboard.writeText(value)
      setMessage(notice)
    } catch {
      setMessage(value)
    }
  }
  return <aside className={styles.inviteNudge} aria-label="Invite friends">
    <div className={styles.inviteArt} aria-hidden="true" />
    <div>
      <h2>Invite people to earn referral bonuses</h2>
      <p>Share a personal invitation with friends and family.</p>
    </div>
    <Dialog.Root open={open} onOpenChange={value => { setOpen(value); if (value) track(activity, 'share'); setMessage('') }}>
      <Dialog.Trigger className={styles.random} onClick={event => {
        if (native) { event.preventDefault(); void share() }
      }}>
        Share invite <Share2 size={16} aria-hidden="true" />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className={styles.shareOverlay} />
        <Dialog.Content className={styles.sharePopup} aria-describedby={undefined}>
          <Dialog.Title>Share invite</Dialog.Title>
          <Dialog.Close aria-label="Close" className={styles.shareClose}><X size={18} /></Dialog.Close>
          <div className={styles.shareGrid}>
            <a onClick={() => track(activity, 'whatsapp')} href={`https://wa.me/?text=${encoded}`} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp">
              <WhatsAppIcon size={24} />WhatsApp
            </a>
            <button type="button" onClick={() => { track(activity, 'copy'); void copy(siteUrl, 'Link copied') }}><Link2 />Copy link</button>
            <a onClick={() => track(activity, 'x')} href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(post)}&url=${encodeURIComponent(siteUrl)}`} target="_blank" rel="noopener noreferrer" aria-label="X">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.9 2H22l-7.2 8.3L23 22h-6.5l-5.1-7.2L5.1 22H2l8-9.2L2.2 2h6.7l4.6 6.4L18.9 2ZM17.6 20h1.7L7.8 4H6z"/></svg>X
            </a>
            <button type="button" aria-label="Instagram" onClick={() => { track(activity, 'instagram'); void copy(text, 'Invitation copied. Paste it into an Instagram DM.') }}>
              <InstagramIcon size={24} />Instagram
            </button>
            <a onClick={() => track(activity, 'facebook')} href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(siteUrl)}`} target="_blank" rel="noopener noreferrer" aria-label="Facebook">
              <FacebookIcon size={24} />Facebook
            </a>
            <a onClick={() => track(activity, 'sms')} href={`sms:?body=${encoded}`}><MessageCircle />Messages</a>
          </div>
          {message && <p role="status">{message}</p>}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  </aside>
}

export function ReviewAndInvite({ activity, name }: { activity?: string; name?: string | null }) {
  return <>
    <section className={styles.reviewCard} aria-labelledby="review-heading">
      <div className={styles.reviewStar} aria-hidden="true" />
      <div>
        <h2 id="review-heading">Tell us about your experience</h2>
        <p>Leave a Google review describing your journey, your driver and the service you received from Everydays Travel.</p>
        <a onClick={() => track(activity, 'review')} href={reviewUrl} className={styles.gold} target="_blank" rel="noopener noreferrer">
          Leave a Google review <ExternalLink size={16} aria-hidden="true" />
        </a>
      </div>
    </section>
    <InviteFriends activity={activity} name={name} />
  </>
}

export default function Receipt({ confirmed, name, activity }: { activity?: string; confirmed?: number[]; name?: string | null }) {
  const saved = useSyncExternalStore(subscribe, readReceipt, () => null)
  const receipt = confirmed ? { seats: confirmed, name, activity } : parseReceipt(saved ?? '')
  const { seats } = receipt
  const { attachRail, updateEdges, arrows } = useCoachRail(receipt.activity)
  if (!confirmed && saved === null) return <p role="status">Loading your seats…</p>
  if (!seats.length || seats.some(n => !Number.isInteger(n) || n < 1 || n > capacity)) {
    return <header className={styles.invitation}>
      <h1>Christmas Coach Draw</h1>
      <p>Enter your client ID to view your confirmed seats.</p>
      <Link className={styles.terms} href="/christmas/draw">Return to the draw</Link>
    </header>
  }
  const selected = new Set(seats)
  const coaches = [...new Set(seats.map(n => Math.ceil(n / 50)))].sort((a, b) => a - b)
  return <article className={styles.receipt}>
    <header className={styles.invitation}>
      <p className={styles.kicker}>Entry confirmed</p>
      <h1>Congratulations!</h1>
      <p>You’re in the draw for a share of £2,000 in coach hire credit.</p>
    </header>
    <ReviewAndInvite activity={receipt.activity} name={receipt.name} />
    <section className={styles.certificate} aria-labelledby="lucky-heading">
      <h2 id="lucky-heading">Your {selected.size} Lucky {selected.size === 1 ? 'Seat' : 'Seats'}</h2>
      <div className={styles.coachView}>
        {arrows}
        <div ref={attachRail} onScroll={event => updateEdges(event.currentTarget)}
            className={styles.confirmedCoaches} tabIndex={0} role="region" aria-label="Selected coaches">
          {coaches.map(coach => (
            <fieldset className={styles.coach} key={coach}>
              <legend>Coach {coach}</legend>
              <div className={styles.cabin} />
              <div className={styles.deck}>
                {Array.from({ length: 50 }, (_, index) => {
                  const number = (coach - 1) * 50 + index + 1
                  const picked = selected.has(number)
                  return <span key={number} className={styles.seat} data-confirmed={picked} aria-hidden={!picked}>
                    {picked && <span className="sr-only">Seat </span>}{number}
                  </span>
                })}
              </div>
            </fieldset>
          ))}
        </div>
      </div>
      <p>Each seat counts as one entry. The draw closes on 31 December 2026. If you win, we’ll email you with details of your prize.</p>
    </section>
    <Link onClick={() => track(receipt.activity, 'terms')} className={styles.terms} href="/christmas/draw/terms" >Draw terms and conditions</Link>
  </article>
}
