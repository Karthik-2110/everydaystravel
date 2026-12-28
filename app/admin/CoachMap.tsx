'use client'

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { lastActiveTime, stage, type Client } from './clients'
import { coachBreakdown, type Report } from './report'
import draw from '../christmas/draw/draw.module.css'
import styles from './CoachMap.module.css'

const labels = {
  booked: 'Confirmed',
  free: 'Free',
  held: 'Temporarily held',
  other: 'Other reservation',
  unknown: 'Status unavailable',
  selected: 'Selected client',
}

type Seat = { number: number; status: keyof typeof labels; client?: Client }
type Coach = { number: number; seats: Seat[]; free: number }

function buildMap(report: Report, rows: Client[]) {
  const owners = new Map<number, Client>()
  for (const client of rows) {
    for (const n of client.seats) {
      if (owners.has(n)) return null
      owners.set(n, client)
    }
  }
  if (owners.size !== report.confirmed_seats) return null

  const coaches: Coach[] = []
  for (const coach of report.coaches) {
    if (coaches.some((c) => c.number === coach.coach)) return null
    const first = (coach.coach - 1) * 50 + 1
    const seats = Array.from({ length: 50 }, (_, index): Seat => {
      const number = first + index
      return { number, client: owners.get(number), status: 'booked' }
    })
    const clientSeats = seats.filter((s) => s.client).map((s) => s.number)
    const details = coachBreakdown(coach, clientSeats)
    if (!details) return null
    for (const group of details.groups) {
      for (const n of group.seats) seats[n - first].status = group.status
    }
    for (const n of clientSeats) owners.delete(n)
    coaches.push({ number: coach.coach, seats, free: details.free })
  }
  return owners.size === 0 ? coaches : null
}

function SeatInfo({ seat, coach, anchor }: { seat: Seat; coach: Coach; anchor: HTMLButtonElement }) {
  const { client, number, status } = seat
  const tip = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = tip.current
    if (!el) return
    const rect = anchor.getBoundingClientRect()
    const left = rect.left + (rect.width - el.offsetWidth) / 2
    const above = rect.top - el.offsetHeight - 8
    const below = rect.bottom + 8
    el.style.left =
      Math.max(12, Math.min(left, document.documentElement.clientWidth - el.offsetWidth - 12)) + 'px'
    const top = above >= 90 || below + el.offsetHeight > window.innerHeight ? above : below
    el.style.top = Math.max(8, Math.min(top, window.innerHeight - el.offsetHeight - 8)) + 'px'
  }, [anchor, seat])
  return (
    <div role="tooltip" id={'seat-info-' + number} ref={tip} className={styles.info}>
      <p className="text-xs font-semibold text-[#efc47f]">
        Coach {coach.number} · Seat {number} · {labels[status]}
      </p>
      {client && (
        <>
          <p className="mt-1 text-base font-semibold text-[#fff8e8]">{client.name || 'Name unavailable'}</p>
          <p>Client ID {client.ref}</p>
          <p className="mt-2">
            {coach.seats.filter((s) => s.client === client).length} on this coach · {client.seats.length} of{' '}
            {client.allocated} confirmed
          </p>
          {client.last && <p>Last active {lastActiveTime.format(new Date(client.last))} UK</p>}
        </>
      )}
    </div>
  )
}

function CoachDeck({ coach, selected }: { coach: Coach; selected?: Client }) {
  const [active, setActive] = useState<HTMLButtonElement | null>(null)
  const [focusIndex, setFocusIndex] = useState(0)
  const count = selected && coach.seats.filter((s) => s.client === selected).length
  const current = active && coach.seats[Number(active.value)]
  useEffect(() => {
    if (!active) return
    const close = () => setActive(null)
    const outside = (event: PointerEvent) => {
      if (!active.contains(event.target as Node)) close()
    }
    const escape = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') close()
    }
    window.addEventListener('scroll', close, true)
    window.addEventListener('resize', close)
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      window.removeEventListener('scroll', close, true)
      window.removeEventListener('resize', close)
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [active])

  function move(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    // The final row only has the two seats beside the aisle.
    const targets: Record<string, number> = {
      ArrowLeft: index - 1,
      ArrowRight: index + 1,
      ArrowDown: index === 45 || index === 46 ? index + 3 : index + 4,
      ArrowUp: index >= 48 ? index - 3 : index - 4,
      Home: 0,
      End: 49,
    }
    if (event.key === 'ArrowDown' && index === 44) return
    const next = targets[event.key]
    if (next === undefined) return
    event.preventDefault()
    const buttons = event.currentTarget.parentElement?.querySelectorAll('button')
    buttons?.[next]?.focus()
  }

  return (
    <fieldset className={draw.coach + ' ' + styles.coach}>
      <legend>
        Coach <b>{coach.number}</b> <span>· {selected ? count + ' selected' : coach.free + ' free'}</span>
      </legend>
      <div className={draw.cabin + ' ' + styles.cabin} />
      <div className={draw.deck + ' ' + styles.deck}>
        {coach.seats.map((seat, index) => {
          const { client, number, status } = seat
          const match = selected && selected === client
          return (
            <button
              key={number}
              type="button"
              value={index}
              className={styles.seat}
              data-status={match ? 'selected' : status}
              aria-label={[
                'Seat ' + number,
                labels[status],
                client?.name || client?.ref,
                match && 'Selected client',
              ]
                .filter(Boolean)
                .join(', ')}
              aria-describedby={current === seat ? 'seat-info-' + number : undefined}
              tabIndex={focusIndex === index ? 0 : -1}
              onKeyDown={(e) => move(e, index)}
              onMouseEnter={(e) => setActive(e.currentTarget)}
              onMouseLeave={() => setActive(null)}
              onFocus={(e) => {
                setFocusIndex(index)
                setActive(e.currentTarget)
              }}
              onClick={(e) => setActive(e.currentTarget)}
              onBlur={() => setActive(null)}
            >
              {number}
            </button>
          )
        })}
      </div>
      {current && <SeatInfo seat={current} coach={coach} anchor={active} />}
    </fieldset>
  )
}

export default function CoachMap({
  report,
  rows,
  error,
}: {
  report?: Report
  rows?: Client[]
  error: string
}) {
  const [clientRef, setClientRef] = useState('')
  const section = useRef<HTMLElement>(null)
  const options = useMemo(
    () =>
      rows
        ?.slice()
        .sort((a, b) => (a.name || a.ref).localeCompare(b.name || b.ref) || a.ref.localeCompare(b.ref)),
    [rows],
  )
  const coaches = useMemo(() => (report && rows ? buildMap(report, rows) : undefined), [report, rows])
  const selected = clientRef ? options?.find((c) => c.ref === clientRef) : undefined
  const visible = selected ? coaches?.filter((c) => c.seats.some((s) => s.client === selected)) : coaches
  function choose(value: string) {
    setClientRef(value)
    section.current?.scrollIntoView?.({ block: 'start' })
  }
  const legend: (keyof typeof labels)[] = selected ? ['selected', 'booked', 'free'] : ['booked', 'free']
  for (const key of ['held', 'other', 'unknown'] as const) {
    if (visible?.some((c) => c.seats.some((s) => s.status === key))) legend.push(key)
  }

  return (
    <section id="coach-map" tabIndex={-1} ref={section} aria-label="Coach seat map" className={styles.map}>
      <div className={styles.controls}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold">Coach seat map</h2>
            <p className="mt-1 text-sm text-white/65" aria-live="polite">
              {selected
                ? `${selected.seats.length} of ${selected.allocated} seats confirmed · ${visible?.length ?? 0} ${visible?.length === 1 ? 'coach' : 'coaches'}`
                : 'Hover, focus or tap a seat for details.'}
            </p>
          </div>
          <div className="flex w-full min-w-0 items-center gap-3 sm:w-auto sm:max-w-[52%]">
            <select
              aria-label="Filter coaches by client"
              disabled={!options}
              value={selected?.ref ?? ''}
              onChange={(e) => choose(e.target.value)}
              className="min-w-0 flex-1 truncate rounded-xl border border-white/15 bg-[#0c0f1c] px-3 py-2.5 text-base focus:border-[#ebba6f] sm:max-w-sm sm:text-sm"
            >
              <option value="">All clients{options && ' (' + options.length + ')'}</option>
              {options?.map((c) => (
                <option key={c.ref} value={c.ref}>
                  {c.name || 'Name unavailable'} · {c.ref}
                </option>
              ))}
            </select>
            {selected && (
              <button
                type="button"
                onClick={() => choose('')}
                className="cursor-pointer text-sm font-medium text-[#efc47f] hover:underline"
              >
                Show all
              </button>
            )}
          </div>
        </div>
        {visible?.length ? (
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-white/80">
            {legend.map((key) => (
              <span key={key} className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className={styles.swatch} data-status={key} />
                {labels[key]}
              </span>
            ))}
          </div>
        ) : null}
      </div>
      {visible?.length ? (
        <div className={styles.coaches}>
          {visible.map((coach) => (
            <CoachDeck key={coach.number} coach={coach} selected={selected} />
          ))}
        </div>
      ) : (
        <p role="status" className="p-5 text-sm text-white/75">
          {error ||
            (coaches === null
              ? 'Seat totals and client details don’t match. Please refresh the dashboard.'
              : selected
                ? `${selected.name || selected.ref} has no confirmed seats. ${stage(selected)}${selected.held ? ' · ' + selected.held + ' held' : ''}`
                : 'Loading seats…')}
        </p>
      )}
    </section>
  )
}
