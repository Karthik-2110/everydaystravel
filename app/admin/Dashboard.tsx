'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Armchair, RefreshCw, Download, ArrowUpRight, X } from 'lucide-react'
import Link from 'next/link'
import ClientTable, { useClientRows } from './ClientTable'
import CoachMap from './CoachMap'
import { stage } from './clients'
import { coachBreakdown, loadReport, summarise, type Report } from './report'

const card = 'rounded-3xl border border-white/10 bg-[#131828] p-5 sm:p-6'
const muted = 'text-sm text-white/65'
const gold = '#ebba6f'
const action =
  'inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/20 px-4 py-2 text-sm hover:bg-white/10'

function exportReport(r: Report, at: number) {
  const { coaches, ...stats } = r
  const csv = [
    'Metric,Value',
    'Updated UTC,' + new Date(at).toISOString(),
    ...Object.entries({ ...stats, ...summarise(r) }).map(([key, value]) => key + ',' + value),
    '',
    'Coach,Booked,Held,Available',
    ...coaches.map((c) => [c.coach, c.booked, c.held, 50 - c.booked - c.held].join(',')),
  ]
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([csv.join('\r\n')], { type: 'text/csv' }))
  a.download = 'christmas-draw-2026.csv'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

export default function Dashboard() {
  const [data, setData] = useState<{ report: Report; at: number }>()
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)
  const current = useRef<AbortController | null>(null)
  const refresh = useCallback(async () => {
    current.current?.abort()
    const controller = new AbortController()
    current.current = controller
    setBusy(true)
    const timeout = setTimeout(() => controller.abort(), 12000)
    try {
      const report = await loadReport(controller.signal)
      if (current.current === controller) {
        setData({ report, at: Date.now() })
        setFailed(false)
      }
    } catch {
      if (current.current === controller) setFailed(true)
    } finally {
      clearTimeout(timeout)
      if (current.current === controller) setBusy(false)
    }
  }, [])
  useEffect(() => {
    const tick = () => {
      if (!document.hidden) void refresh()
    }
    tick()
    const timer = setInterval(tick, 60000)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
      current.current?.abort()
      current.current = null
    }
  }, [refresh])
  return (
    <div className="space-y-5 tabular-nums">
      <header className="flex flex-wrap items-end justify-between gap-5 pb-2">
        <div>
          <p className="mb-2 text-xs font-semibold tracking-[.2em] text-[#ebba6f] uppercase">
            Christmas Coach Draw · 2026
          </p>
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Draw overview</h1>
          <p className={'mt-3 ' + muted}>Entries close 31 December at 11:59 pm UK time</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {data && (
            <a href="#coach-map" className={action + ' text-[#efc47f]'}>
              <Armchair size={16} />
              Seat map
            </a>
          )}
          <button className={action} disabled={busy} onClick={refresh}>
            <RefreshCw size={16} className={busy ? 'animate-spin' : ''} />
            Refresh
          </button>
          {data && (
            <button className={action} onClick={() => exportReport(data.report, data.at)}>
              <Download size={16} />
              Export CSV
            </button>
          )}
          <Link className={action + ' text-[#efc47f]'} href="/christmas/draw">
            View draw <ArrowUpRight size={16} />
          </Link>
        </div>
      </header>
      {failed && (
        <p className="rounded-xl bg-red-400/10 p-4 text-red-200" role="alert">
          Couldn’t update the draw. {data ? 'Showing the last successful report. ' : ''}Try refreshing.
        </p>
      )}
      {data ? (
        <>
          <p className={muted}>
            Updated {new Date(data.at).toLocaleString('en-GB', { timeZone: 'Europe/London' })} UK · Refreshes
            every minute
          </p>
          <Summary r={data.report} />
        </>
      ) : (
        !failed && <p role="status">Loading draw activity…</p>
      )}
    </div>
  )
}

function SeatNumbers({ seats }: { seats: number[] }) {
  return (
    <span className="block text-xs text-white/75">
      {seats.length === 1 ? 'Seat' : 'Seats'} {seats.join(', ')}
    </span>
  )
}

function Summary({ r }: { r: Report }) {
  const data = useClientRows(r)
  const [active, setActive] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  function trigger(label: string) {
    return { 'aria-haspopup': 'dialog' as const, onClick: () => setActive(label) }
  }
  useEffect(() => {
    if (active && !dialog.current?.open) dialog.current?.showModal()
  }, [active])
  const coachNumber = active?.startsWith('Coach ') ? Number(active.slice(6)) : 0
  const coach = r.coaches.find((c) => c.coach === coachNumber)
  const members = (data.current ? data.rows : undefined)
    ?.flatMap((c) => {
      const seats = c.seats.filter((n) => Math.ceil(n / 50) === coachNumber)
      const matches = coachNumber
        ? seats.length
        : stage(c) === (active === 'Holding seats' ? 'Choosing seats' : active)
      return matches ? [{ ...c, seats }] : []
    })
    .sort((a, b) => (a.name || a.ref).localeCompare(b.name || b.ref))
  const clientSeats = members?.flatMap((m) => m.seats) ?? []
  const breakdown =
    coach && members && data.rows?.reduce((sum, c) => sum + c.seats.length, 0) === r.confirmed_seats
      ? coachBreakdown(coach, clientSeats)
      : null
  const s = summarise(r)
  const stages = [
    ['Confirmed', r.confirmed, gold],
    ['Holding seats', r.holding, '#80d9c4'],
    ['Started', r.started, '#a6b6f7'],
    ['Not started', r.unvisited, '#485473'],
    ['Inactive', r.inactive, '#cea2b0'],
  ] as const
  return (
    <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {(
          [
            ['Eligible clients', r.clients, r.active_clients + ' active IDs'],
            ['Visited', r.visited, 'Used their ID'],
            [
              'Confirmed',
              r.confirmed,
              `${r.confirmed_seats} ${r.confirmed_seats === 1 ? 'seat' : 'seats'} booked so far`,
            ],
            ['Still to confirm', s.remaining, r.inactive + ' inactive IDs included'],
          ] as const
        ).map(([label, n, detail]) => (
          <div key={label} className={card}>
            <p className={muted}>{label}</p>
            <p className="my-2 text-4xl font-semibold text-[#efc47f]">{n}</p>
            <p className="text-xs text-white/60">{detail}</p>
          </div>
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <section className={card + ' flex flex-col @container'}>
          <h2 className="text-xl font-semibold">Participation</h2>
          <div className="relative my-5 grid flex-1 items-center gap-5 @min-[360px]:grid-cols-[minmax(0,1.25fr)_minmax(150px,1fr)]">
            <div className="relative mx-auto grid aspect-square w-full max-w-[296px] place-items-center [container-type:inline-size]">
              <svg
                className="absolute inset-0 -rotate-90"
                viewBox="0 0 100 100"
                fill="none"
                strokeWidth="10"
                aria-hidden="true"
              >
                <circle cx="50" cy="50" r="44" stroke="#293044" />
                {stages.map(([label, n, color], i) => {
                  const offset = stages.slice(0, i).reduce((sum, item) => sum + item[1], 0)
                  return (
                    n > 0 && (
                      <circle
                        key={label}
                        cx="50"
                        cy="50"
                        r="44"
                        stroke={color}
                        {...trigger(label)}
                        className="cursor-pointer transition-[stroke-width] hover:stroke-[12]"
                        strokeWidth={active === label ? 12 : 10}
                        pathLength={r.clients || 1}
                        strokeDasharray={n + ' ' + r.clients}
                        strokeDashoffset={-offset}
                      />
                    )
                  )
                })}
              </svg>
              <div className="text-center">
                <strong className="block text-[16cqw] leading-tight tracking-tight text-[#efc47f]">
                  {s.rate}%
                </strong>
                <span className="text-[clamp(12px,6cqw,16px)] text-white/70">Confirmed</span>
              </div>
            </div>
            <div className="divide-y divide-white/10">
              {stages.map(([label, n, color]) => (
                <button
                  type="button"
                  key={label}
                  {...trigger(label)}
                  className={
                    'flex w-full cursor-pointer items-center gap-2 py-3 text-sm transition-colors hover:text-[#efc47f] @min-[480px]:py-3.5 ' +
                    (active === label ? 'text-[#efc47f]' : '')
                  }
                >
                  <span className="size-2.5 rounded-full" style={{ backgroundColor: color }} />
                  {label}
                  <strong className="ml-auto">{n}</strong>
                </button>
              ))}
            </div>
            {active && (
              <dialog
                ref={dialog}
                aria-labelledby="chart-title"
                onClose={() => setActive('')}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    e.preventDefault()
                    dialog.current?.close()
                  }
                }}
                onClick={(e) => {
                  if (e.target === e.currentTarget) dialog.current?.close()
                }}
                className="m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl border border-white/15 bg-[#151a2a] p-0 text-[#fff8e8] shadow-2xl backdrop:bg-black/65 backdrop:backdrop-blur-sm"
              >
                <div className="p-5 sm:p-6">
                  <header className="flex items-center justify-between gap-3">
                    <h3 id="chart-title" className="text-xl font-semibold text-[#efc47f]">
                      {active}
                      {coachNumber ? ' · Seat details' : ''}
                    </h3>
                    <button
                      type="button"
                      aria-label="Close details"
                      className="cursor-pointer rounded-full bg-white/10 p-2 hover:bg-white/20"
                      onClick={() => dialog.current?.close()}
                    >
                      <X size={18} />
                    </button>
                  </header>
                  {coach && breakdown && members ? (
                    <p className="mt-1 mb-3 text-sm text-white/65">
                      {members.length} {members.length === 1 ? 'client' : 'clients'} · {clientSeats.length}{' '}
                      {clientSeats.length === 1 ? 'client seat' : 'client seats'} · {breakdown.other}{' '}
                      {breakdown.other === 1 ? 'other reservation' : 'other reservations'} · {coach.held} held
                      · {breakdown.free} free
                    </p>
                  ) : (
                    !coachNumber &&
                    members && (
                      <p className="mb-3 text-sm text-white/65">
                        {members.length} {members.length === 1 ? 'client' : 'clients'}
                      </p>
                    )
                  )}
                  {coachNumber > 0 && members && !breakdown ? (
                    <p role="alert" className="mt-2 text-white/75">
                      Seat totals and client details don’t match. Please refresh the dashboard.
                    </p>
                  ) : members && (members.length > 0 || breakdown) ? (
                    <ul
                      tabIndex={0}
                      className="mt-2 max-h-[55dvh] divide-y divide-white/10 overflow-y-auto overscroll-contain"
                    >
                      {breakdown?.groups.map(({ status, label, seats }) => (
                        <li key={label} className="py-3 text-[#efc47f]">
                          {label}
                          <SeatNumbers seats={seats} />
                          {status === 'unknown' && (
                            <span className="block text-xs text-white/65">
                              This report only gives totals by status for these seats.
                            </span>
                          )}
                        </li>
                      ))}
                      {members.map((c) => (
                        <li key={c.ref} className="py-3">
                          {c.name || c.ref}
                          {coachNumber > 0 && <SeatNumbers seats={c.seats} />}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-1 text-white/70">
                      {data.error || (members ? 'No clients in this group' : 'Loading clients…')}
                    </p>
                  )}
                </div>
              </dialog>
            )}
          </div>
          <p className="border-t border-white/10 pt-4 text-sm text-white/70">
            <strong className="text-[#efc47f]">{r.started + r.unvisited} need follow-up</strong> · {r.started}{' '}
            started but haven’t confirmed · {r.unvisited} haven’t started
          </p>
        </section>
        <section className={card}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-semibold">Seat availability</h2>
            <strong className="text-[#efc47f]">
              {s.free} of {s.capacity} free
            </strong>
          </div>
          <p className={'my-3 ' + muted}>
            {r.confirmed_seats} client seats · {s.other} other reservations · {s.held} held
          </p>
          <figure>
            <figcaption className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-white/80">
              <span>Free seats per coach · 50 seats each</span>
              <span className="flex flex-wrap gap-x-4 gap-y-2">
                {[
                  ['Free', 'bg-[#ebba6f]'],
                  ['Temporarily held', 'bg-[#80d9c4]'],
                  ['Reserved', 'bg-[#526282]'],
                ].map(([label, colour]) => (
                  <span key={label} className="inline-flex items-center gap-1.5">
                    <span aria-hidden="true" className={'size-2.5 rounded-full ' + colour} />
                    {label}
                  </span>
                ))}
              </span>
            </figcaption>
            <div className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
              {r.coaches.map(({ coach, booked, held }) => {
                const free = 50 - booked - held
                return (
                  <button
                    type="button"
                    key={coach}
                    {...trigger(`Coach ${coach}`)}
                    className="cursor-pointer text-left"
                  >
                    <span className="mb-1.5 flex items-center justify-between text-sm">
                      <span>Coach {coach}</span>
                      <strong className="font-medium text-[#efc47f]">{free} free</strong>
                    </span>
                    <span className="sr-only">
                      {booked} reserved, {held} temporarily held
                    </span>
                    <span aria-hidden="true" className="flex h-2 overflow-hidden rounded-full bg-[#526282]">
                      <span className="bg-[#ebba6f]" style={{ width: free * 2 + '%' }} />
                      <span className="bg-[#80d9c4]" style={{ width: held * 2 + '%' }} />
                    </span>
                  </button>
                )
              })}
            </div>
          </figure>
          {r.allocated > s.capacity && (
            <p className="mt-4 rounded-xl bg-[#ebba6f]/10 p-3 text-sm text-[#ffda99]">
              {r.allocated} eligible seats exceed capacity by {r.allocated - s.capacity}. Check availability
              before following up.
            </p>
          )}
        </section>
      </div>
      <CoachMap report={data.report} rows={data.rows} error={data.error} />
      <ClientTable {...data} pending={r.pending} />
    </>
  )
}
