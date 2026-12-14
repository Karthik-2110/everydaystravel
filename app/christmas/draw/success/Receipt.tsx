'use client'

import Link from 'next/link'
import { ExternalLink, Share2 } from 'lucide-react'
import { siteUrl } from '../../../lib/seo'
import { useState, useSyncExternalStore } from 'react'
import { ADDRESS } from '../../../components/contact/contact-details'
import useCoachRail from '../useCoachRail'
import styles from '../draw.module.css'

const direct = process.env.NEXT_PUBLIC_GOOGLE_REVIEW_URL
const maps = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('Everydays Travel, ' + ADDRESS)
const subscribe = () => () => {}
function readReceipt() {
  try { return sessionStorage.getItem('draw-confirmed-seats') ?? '' }
  catch { return '' }
}

function parseReceipt(raw: string): { seats: number[]; name?: string } {
  if (!raw.startsWith('{')) return { seats: raw.split(',').map(Number) }
  try {
    const data = JSON.parse(raw)
    return { seats: Array.isArray(data.seats) ? data.seats : [], name: typeof data.name === 'string' ? data.name : undefined }
  } catch {
    return { seats: [] }
  }
}

function InviteFriends({ name }: { name?: string | null }) {
  const [message, setMessage] = useState('')
  async function invite() {
    const sender = name?.trim()
    const greeting = sender ? `Hi, it’s ${sender}!` : 'Hi!'
    const referral = sender ? ` Please mention my name, ${sender}, when you book so the team knows I referred you.` : ''
    const text = `${greeting} Planning a group trip? I’d like to invite you to book with Everydays Travel. They offer luxury coaches and minibuses with drivers for airport transfers, day trips and special occasions.${referral}\n\nGet a quote here: ${siteUrl}`
    setMessage('')
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Everydays Travel', text })
        return
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(text)
      setMessage('Invitation copied. Paste it into WhatsApp or another messaging app.')
    } catch {
      setMessage(text)
    }
  }
  return <aside className={styles.inviteNudge} aria-label="Invite friends">
    <div className={styles.inviteArt} aria-hidden="true" />
    <div>
      <h2>Invite people to earn referral bonuses</h2>
      <p>Share a personal invitation with friends and family.</p>
    </div>
    <button type="button" className={styles.random} onClick={invite}>
      Share invite <Share2 size={16} aria-hidden="true" />
    </button>
    {message && <small role="status">{message}</small>}
  </aside>
}

export default function Receipt({ confirmed, name }: { confirmed?: number[]; name?: string | null }) {
  const { attachRail, updateEdges, arrows } = useCoachRail()
  const saved = useSyncExternalStore(subscribe, readReceipt, () => null)
  if (!confirmed && saved === null) return <p role="status">Loading your seats…</p>
  const receipt = confirmed ? { seats: confirmed, name } : parseReceipt(saved ?? '')
  const { seats } = receipt
  if (!seats.length || seats.some(n => !Number.isInteger(n) || n < 1 || n > 500)) {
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
    <section className={styles.reviewCard} aria-labelledby="review-heading">
      <div className={styles.reviewStar} aria-hidden="true" />
      <div>
        <h2 id="review-heading">Share your experience</h2>
        <p>Please leave us a Google review about your journey and the service you received, from booking your coach to travelling with your driver.</p>
        <a href={direct || maps} className={styles.gold} target="_blank" rel="noopener noreferrer">
          Leave a Google review <ExternalLink size={16} aria-hidden="true" />
        </a>
      </div>
    </section>
    <InviteFriends name={receipt.name} />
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
    <Link className={styles.terms} href="/christmas/draw/terms">Draw terms and conditions</Link>
  </article>
}
