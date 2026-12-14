'use client'

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Snowflake, Timer } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { capacity, track as recordClick } from './activity'
import useCoachRail from './useCoachRail'
import Receipt from './success/Receipt'
import RequestCode from './RequestCode'
import { project, publishableKey } from './project'
import styles from './draw.module.css'

type Board = { openSeats?: number; activity?: string; trial?: boolean; name: string | null; held: number[]; remaining: number; allowance: number; taken: number[]; mine: number[]; problem: string | null }

export default function SeatPicker({ configured, children, intro }: { configured: boolean; children: ReactNode; intro?: ReactNode }) {
  const glowTimer = useRef<number | undefined>(undefined)
  const limitTimer = useRef<number | undefined>(undefined)
  const [limitTip, setLimitTip] = useState<{ seat: number; offset: number; below: boolean }>()
  useEffect(() => () => {
    window.clearTimeout(glowTimer.current)
    window.clearTimeout(limitTimer.current)
  }, [])

  function showLimit(button: HTMLButtonElement, seat: number) {
    const rect = button.getBoundingClientRect()
    const center = rect.left + rect.width / 2
    const inset = 120
    const offset = Math.min(window.innerWidth - inset, Math.max(inset, center)) - center
    setLimitTip({ seat, offset, below: rect.top < 160 })
    window.clearTimeout(limitTimer.current)
    limitTimer.current = window.setTimeout(() => setLimitTip(undefined), 2200)
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    button.animate?.([0, -5, 5, -4, 4, -2, 2, 0].map(x => ({
      transform: `translateX(${x}px)`, easing: 'ease-in-out',
    })), 330)
  }
  const [highlight, setHighlight] = useState<number>()
  const [id, setId] = useState('')
  const [board, setBoard] = useState<Board>()
  const { rail, attachRail, updateEdges, arrows } = useCoachRail(board?.activity)
  const [selected, setSelected] = useState<number[]>([])
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')

  const [seconds, setSeconds] = useState(0)
  const [saving, setSaving] = useState(false)
  const deadline = useRef(0)
  const pending = useRef<Promise<void>>(Promise.resolve())
  const version = useRef(0)
  const refreshing = useRef(false)
  const [warning, setWarning] = useState('')
  const router = useRouter()
  useEffect(() => {
    if (!board?.mine.length) return
    try {
      sessionStorage.setItem('draw-confirmed-seats', JSON.stringify({ seats: board.mine, name: board.name, activity: board.activity }))
    } catch {
      // The inline receipt remains available when browser storage is blocked.
      return
    }
    router.replace('/christmas/draw/success')
  }, [board, router])
  const playing = !!board && !board.mine.length
  const trial = useRef<Board | null>(null)
  const demo = !!board?.trial || process.env.NODE_ENV === 'development' && /^DEMO(2|20)$/i.test(id)

  const load = useCallback((seats?: number[], finish = false, refresh = false) => {
    if (refresh && refreshing.current) return
    if (refresh) refreshing.current = true
    else {
      setLimitTip(undefined)
      setNotice('')
      if (!seats || finish) setBusy(true)
      if (seats) setSaving(true)
    }
    const seq = refresh ? version.current : ++version.current
    pending.current = pending.current.then(async () => {
      if (seq !== version.current) return
      try {
        if (!seats && !refresh && /^ET-[A-F0-9]{16}$/i.test(id.trim()) && Date.now() < trialEnd) {
          const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(id.trim().toUpperCase()))
          const hash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('')
          if (hash === '38e5d5cde04da5c99c1836a86a555c34204c1d12da8fce6700822804ce125a3f') {
            trial.current = { trial: true, name: 'Karthik', allowance: 50, held: [], mine: [], remaining: 0, taken: [], problem: null }
          } else if (hash === '1db478778f07e61c380b612dec5a4b8830225a2e022cb2d709afe2f7a29d7b42') {
            trial.current = { trial: true, name: 'Alex', allowance: 20, held: [], mine: [], remaining: 0, taken: [], problem: null }
          }
        }
        const response = trial.current
          ? Response.json(updateTrial(trial.current, deadline.current, seats, finish))
          : await fetch('/api/christmas-draw', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id, seats, finish, refresh }), signal: AbortSignal.timeout(11000),
        })
        if (seq !== version.current) return
        if (!response.ok) {
          if ([400,403,410,429].includes(response.status)) {
            setBoard(undefined)
            setSelected([])
            setNotice(response.status === 410 ? 'This invitation is not active.' : response.status === 429 ? 'Please wait a minute before trying again.' : 'Please check your client ID or request a code.')
            return
          }
          throw new Error('Unavailable')
        }
        const data: Board = await response.json()
        if (seq !== version.current) return
        const expired = deadline.current && !data.held.length && !data.mine.length && !seats
        deadline.current = data.remaining ? Date.now() + data.remaining * 1000 : 0
        setSeconds(data.remaining)
        setBoard(data)
        setSelected(data.held)
        setWarning('')
        if (data.problem === 'conflict') setNotice('Someone else picked that seat. Please review your choices.')
        else if (data.problem || expired) setNotice('Your hold ended. Please choose your seats again.')
      } catch {
        if (seq === version.current) setWarning(refresh || seats ? 'Reconnecting… Your seats are not yet verified.' : 'Unable to connect. Please try again.')
      } finally {
        if (seq === version.current && !refresh) {
          setBusy(false)
          setSaving(false)
        }
      }
    }).finally(() => { if (refresh) refreshing.current = false })
  }, [id])

  useEffect(() => {
    if (!playing) return
    const sync = () => load(undefined, false, true)
    const poll = window.setInterval(sync, demo ? 2000 : 5000)
    const tick = window.setInterval(() => {
      if (!deadline.current) return
      const left = Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000))
      setSeconds(left)
      if (!left) sync()
    }, 1000)
    window.addEventListener('focus', sync)
    let disconnect: (() => void) | undefined
    let stopped = false
    if (!demo) {
      import('@supabase/realtime-js').then(({ RealtimeClient }) => {
        if (stopped) return
        const client = new RealtimeClient(`wss://${project}/realtime/v1`, { params: { apikey: publishableKey } })
        disconnect = () => { void client.disconnect().catch(() => {}) }
        client.channel('draw-changes').on('postgres_changes', {
          event: 'UPDATE', schema: 'public', table: 'draw_signal',
        }, sync).subscribe(status => { if (status === 'SUBSCRIBED') sync() })
      }).catch(() => { /* Polling remains active when WebSockets are unavailable. */ })
    }
    return () => {
      stopped = true
      disconnect?.()
      window.clearInterval(tick)
      window.clearInterval(poll)
      window.removeEventListener('focus', sync)
    }
  }, [playing, demo, load])

  const preview = process.env.NODE_ENV === 'development'
  const [trialOpen, setTrialOpen] = useState(false)
  useEffect(() => {
    const timer = window.setTimeout(() => setTrialOpen(Date.now() < trialEnd), 0)
    return () => window.clearTimeout(timer)
  }, [])
  const closed = !configured && !preview && !trialOpen
  const chosen = board?.mine.length ? board.mine : selected
  const remaining = (board?.allowance ?? 0) - chosen.length

  const released = board?.openSeats ?? 500
  const openSeats = released >= 50 && released <= capacity && released % 50 === 0 ? released : 500
  const coachCount = openSeats / 50
  const displaySeconds = seconds || (board?.held.length ? 0 : 600)

  function selectRandom() {
    recordClick(board?.activity, 'random')
    if (!board || saving || busy || board.mine.length || remaining <= 0) return
    const unavailable = new Set([...board.taken, ...chosen])
    const pool = Array.from({ length: openSeats }, (_, i) => i + 1).filter(n => !unavailable.has(n))
    if (pool.length < remaining) {
      setNotice('There aren’t enough available seats. Please try again shortly.')
      return
    }
    const next = [...chosen]
    while (next.length < board.allowance) {
      const index = Math.floor(Math.random() * pool.length)
      next.push(pool.splice(index, 1)[0])
    }
    setLimitTip(undefined)
    setSelected(next)
    load(next)
  }

  if (board?.mine.length) return <Receipt confirmed={board.mine} name={board.name} activity={board.activity} />

  const selectedCoaches = new Set(chosen.map(n => Math.floor((n - 1) / 50)))
  const availability = Array<number>(coachCount).fill(50)
  for (const seat of [...(board?.taken ?? []), ...chosen]) {
    if (seat > openSeats) continue
    availability[Math.floor((seat - 1) / 50)]--
  }
  return (
    <section className={styles.picker} aria-label="Draw entry">
      {!board ? (
        <>
          {intro}
          <form onSubmit={e => { e.preventDefault(); void load() }} className={styles.entry}>
            <label htmlFor="invite" className="sr-only">Client ID</label>
            <input id="invite" type="text" placeholder="Enter your client ID" autoComplete="off"
              spellCheck={false} required maxLength={64} value={id} disabled={busy || closed}
              onChange={e => { setWarning(''); setId(e.target.value); setNotice('') }} />
            <button className={styles.gold} disabled={busy || closed}>{busy ? 'Checking…' : 'Enter the draw'}</button>
          </form>
          <RequestCode />
          {preview && <p className="mt-3 text-sm text-white/70">Local preview · Try DEMO20 or DEMO2</p>}
          <p role="status" className="mt-3 text-[#ffda99]">{closed ? 'Entries haven’t opened yet.' : warning || notice}</p>
          {children}
        </>
      ) : (
        <>
          <header className={styles.letter}>
            <h1>Dear {board.name || 'friend'},</h1>
            <p>Every time you’ve trusted us to get your people where they need to be, you’ve given our team a reason to be proud. This Christmas, we’d love to give a little back. Thank you for choosing Everydays Travel.</p>
            <p>With warmest wishes, <i>Thaya</i></p>
            <div className={styles.ornament} aria-hidden="true"><Snowflake size={24} strokeWidth={1.4} /></div>
          </header>
          <h2 className={styles.seatHeading}>Pick your {board.allowance} lucky {board.allowance === 1 ? 'seat' : 'seats'}</h2>
          <nav className={styles.navigation} aria-label="Jump to coach">
            <div className={styles.chips}>
              {availability.map((count, index) => (
                <button key={index} data-selected={selectedCoaches.has(index)}
                  aria-label={`Coach ${index + 1} ${count} ${count === 1 ? 'seat' : 'seats'} available${selectedCoaches.has(index) ? ', contains your seats' : ''}`}
                  onClick={() => {
                    window.clearTimeout(glowTimer.current)
                    setLimitTip(undefined)
                    recordClick(board.activity, 'coach', index + 1)
                    setHighlight(index)
                    glowTimer.current = window.setTimeout(() => setHighlight(undefined), 1400)
                    const track = rail.current
                    if (!track) return
                    track.dataset.centered = "true"
                    const coach = track.children[index].getBoundingClientRect()
                    const left = track.scrollLeft + coach.left - track.getBoundingClientRect().left
                      + (coach.width - track.clientWidth) / 2
                    track.scrollTo({ left })
                  }}>
                  Coach {index + 1}
                  <span>{count} {count === 1 ? 'seat' : 'seats'} available</span>
                </button>
              ))}
            </div>
          </nav>
          <div className={styles.coachView}>
            {arrows}
            <div ref={attachRail} className={styles.rail}
              onScroll={event => updateEdges(event.currentTarget)}
              onScrollEnd={event => updateEdges(event.currentTarget)}>
              {Array.from({ length: coachCount }, (_, index) => (
                <fieldset key={index} className={styles.coach} data-highlight={highlight === index} disabled={busy || !!board.mine.length}>
                  <legend>Coach {index + 1}</legend>
                  <div className={styles.cabin} />
                  <div className={styles.deck}>
                  {Array.from({ length: 50 }, (_, column) => {
                    const number = index * 50 + column + 1
                    const active = chosen.includes(number)
                    const taken = board.taken.includes(number)
                    return (
                      <button key={number} className={styles.seat} aria-pressed={active}
                        aria-label={'Seat ' + number + (taken ? ', taken' : '')}
                        disabled={taken}
                        aria-describedby={limitTip?.seat === number ? 'seat-limit' : undefined}
                        onKeyDown={e => { if (e.key === 'Escape') setLimitTip(undefined) }}
                        data-hint={!taken && !active && !busy && !board.mine.length && chosen.length < board.allowance ? 'Click to select' : undefined}
                        data-taken={taken}
                        onClick={e => {
                          if (!active && chosen.length >= board.allowance) {
                            recordClick(board.activity, 'limit', number)
                            showLimit(e.currentTarget, number)
                            return
                          }
                          setLimitTip(undefined)
                          recordClick(board.activity, active ? 'remove' : 'select', number)
                          const next = active ? chosen.filter(n => n !== number) : [...chosen, number]
                          setSelected(next)
                          load(next)
                        }}>
                        {number}
                        {limitTip?.seat === number && (
                          <span role="tooltip" id="seat-limit" className={styles.limitTip}
                            data-below={limitTip.below} style={{ marginLeft: limitTip.offset }}>
                            You have selected {chosen.length}/{board.allowance} seats
                          </span>
                        )}
                      </button>
                    )
                  })}
                  </div>
                </fieldset>
              ))}
            </div>
          </div>
          <a onClick={() => recordClick(board.activity, 'terms')} className={styles.terms} href="/christmas/draw/terms" target="_blank" rel="noopener noreferrer">
            By confirming your seats, you agree to the Christmas Coach Draw terms and conditions.
          </a>
          <div className={styles.dock}>
            {(warning || notice) && <p role="status">{warning || notice}</p>}
            {remaining > 0 && (
              <div className={styles.progressChip}>
                <span role="timer">
                  <Timer size={16} aria-hidden="true" />
                  {String(Math.floor(displaySeconds / 60)).padStart(2, '0')}:{String(displaySeconds % 60).padStart(2, '0')}
                </span>
                <span aria-live="polite">
                  {chosen.length === 0
                    ? `You can reserve up to ${board.allowance} ${board.allowance === 1 ? 'seat' : 'seats'}`
                    : `${chosen.length}/${board.allowance} seats selected`}
                </span>
                {chosen.length > 0 && (
                  <button type="button" disabled={saving || busy} onClick={selectRandom}>
                    Select {remaining} random {remaining === 1 ? 'seat' : 'seats'}
                  </button>
                )}
              </div>
            )}
            {!board.mine.length && chosen.length === board.allowance && (
              <div className={styles.actions}>
                <button type="button" className={styles.random} disabled={busy || saving} onClick={() => { recordClick(board.activity, 'reset'); load([]) }}>
                  Start Over
                </button>
                <button className={styles.gold} disabled={busy || saving || !!warning || !seconds}
                  onClick={() => { recordClick(board.activity, 'confirm'); load(selected, true) }}>
                  {busy ? 'Confirming…' : `Reserve ${chosen.length} Lucky ${chosen.length === 1 ? 'Seat' : 'Seats'}`}
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  )
}

// Temporary UI test. Each mounted picker owns its board and never sends trial picks.
const trialEnd = Date.parse('2026-12-15T19:00:00Z')

function updateTrial(board: Board, deadline: number, seats?: number[], finish = false) {
  if (board.mine.length) return board
  const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
  board.problem = null
  if (finish && left && seats?.length === board.allowance) {
    board.mine = seats
    board.held = []
  } else if (deadline && !left) {
    board.held = []
    board.problem = 'expired'
  } else if (seats) {
    board.held = seats
  }
  board.remaining = board.held.length ? left || 600 : 0
  return board
}
