'use client'
import { useEffect, useRef, useState } from 'react'
import { clients, nextStep, sharing, stage, type Client } from './clients'

const pageSize = 20
const columns: Record<string, (c: Client) => string | number> = {
  Client: (c) => c.name || '',
  Status: stage,
  'Next step': nextStep,
  Seats: (c) => c.allocated,
  'Last active': (c) => (c.last ? Date.parse(c.last) : 0),
  'Review link': (c: Client) => Number(Boolean(c.actions.review)),
  Sharing: sharing,
}
const control = 'rounded-xl border border-white/15 bg-[#0c0f1c] px-3 py-2 text-sm focus:border-[#ebba6f]'
const time = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Europe/London',
})
export function useClientRows(at: number) {
  const [rows, setRows] = useState<Client[]>()
  const [error, setError] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        const response = await fetch('/api/admin/clients', { cache: 'no-store', signal: controller.signal })
        if (!response.ok)
          throw Error(
            response.status === 403
              ? 'Client details are private. On localhost, select “Open live report” to enable this browser for 8 hours.'
              : 'Unable to load clients. Try Refresh.',
          )
        const data = clients.parse(await response.json())
        if (!controller.signal.aborted) {
          setRows(data)
          setError('')
        }
      } catch (e) {
        if (!controller.signal.aborted) {
          setRows(undefined)
          setError(
            e instanceof Error && e.name === 'Error' ? e.message : 'Unable to load clients. Try Refresh.',
          )
        }
      }
    }
    void load()
    return () => controller.abort()
  }, [at])
  return { rows, error }
}

export default function ClientTable({
  rows,
  error,
  pending,
}: ReturnType<typeof useClientRows> & { pending: number }) {
  const [query, search] = useState('')
  const [status, filter] = useState('')
  const [action, choose] = useState('')
  const scrollArea = useRef<HTMLDivElement>(null)
  const [page, setPage] = useState(1)
  const [sort, setSort] = useState({ key: 'Last active', dir: -1 })
  const q = query.trim().toLowerCase()
  const value = columns[sort.key]
  const shown = rows
    ?.filter(
      (c) =>
        (!status ||
          (status === 'Needs follow-up' ? !c.seats.length && !c.held && c.active : stage(c) === status)) &&
        (!action || (action === 'review' ? c.actions.review : sharing(c) !== '—')) &&
        (!q ||
          [c.ref, c.name, ...c.seats.map(String), stage(c), nextStep(c), sharing(c)].some((t) =>
            t?.toLowerCase().includes(q),
          )),
    )
    .sort(
      (a, b) =>
        sort.dir * String(value(a)).localeCompare(String(value(b)), 'en', { numeric: true }) ||
        a.ref.localeCompare(b.ref),
    )
  const total = shown?.length ?? 0
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const current = Math.min(page, pages)
  const start = (current - 1) * pageSize
  function goTo(n: number) {
    setPage(n)
    if (scrollArea.current) scrollArea.current.scrollTop = 0
  }
  return (
    <section className="client-table min-w-0 py-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">
          Client activity{' '}
          <span className="ml-2 text-sm font-normal text-white/60" aria-live="polite">
            {rows && shown && shown.length + ' of ' + rows.length}
          </span>
        </h2>
        <span className="text-sm text-white/60">{pending} pending code requests</span>
      </div>
      {!rows ? (
        <p className="mt-4 text-sm">{error || 'Loading clients…'}</p>
      ) : (
        <>
          <div className="my-5 flex flex-wrap gap-2">
            <input
              type="search"
              aria-label="Search clients"
              placeholder="Search name, client ID, seat or action"
              className={control + ' min-w-0 flex-auto'}
              value={query}
              onChange={(e) => {
                goTo(1)
                search(e.target.value)
              }}
            />
            <select
              aria-label="Status"
              className={control}
              value={status}
              onChange={(e) => {
                goTo(1)
                filter(e.target.value)
              }}
            >
              <option value="">All statuses</option>
              {['Needs follow-up', 'Not started', 'Started', 'Choosing seats', 'Confirmed', 'Inactive'].map(
                (s) => (
                  <option key={s}>{s}</option>
                ),
              )}
            </select>
            <select
              aria-label="Activity"
              className={control}
              value={action}
              onChange={(e) => {
                goTo(1)
                choose(e.target.value)
              }}
            >
              <option value="">All activity</option>
              <option value="review">Clicked review link</option>
              <option value="share">Used sharing options</option>
            </select>
            <button
              className="px-3 text-sm text-[#ebba6f]"
              onClick={() => {
                goTo(1)
                search('')
                filter('')
                choose('')
              }}
            >
              Clear filters
            </button>
          </div>
          <div ref={scrollArea} className="max-h-[70vh] overflow-auto border-y border-white/10">
            <table className="w-full min-w-[960px] text-left text-sm">
              <thead className="sticky top-0 z-10 bg-[#202639] text-[#ffda99]">
                <tr>
                  {Object.keys(columns).map((key) => (
                    <th
                      key={key}
                      className="whitespace-nowrap p-3 font-medium first:sticky first:left-0 first:bg-[#202639] [&:nth-child(6)]:text-center"
                      aria-sort={key === sort.key ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'}
                    >
                      <button
                        className="cursor-pointer"
                        onClick={() => {
                          goTo(1)
                          setSort({ key, dir: sort.key === key ? -sort.dir : 1 })
                        }}
                      >
                        {key} {key === sort.key ? (sort.dir === 1 ? '↑' : '↓') : '↕'}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {shown?.slice(start, start + pageSize).map((c) => (
                  <tr key={c.ref} className="border-t border-white/10 hover:bg-white/5 [&>td]:p-3">
                    <td className="sticky left-0 min-w-36 max-w-52 bg-[#131828] font-medium sm:min-w-52">
                      {c.name || 'Name unavailable'}
                      <span className="block font-mono text-xs text-white/60">{c.ref}</span>
                    </td>
                    <td>
                      <span
                        className={
                          'whitespace-nowrap rounded-full px-2 py-1 text-xs ' +
                          (c.seats.length ? 'bg-teal-300/10 text-teal-200' : 'bg-amber-300/10 text-amber-200')
                        }
                      >
                        {stage(c)}
                      </span>
                    </td>
                    <td>{nextStep(c)}</td>
                    <td className="max-w-52">
                      {c.seats.length ? (
                        <details>
                          <summary className="cursor-pointer whitespace-nowrap text-[#ebba6f]">
                            {c.seats.length} of {c.allocated} confirmed
                          </summary>
                          {c.seats.join(', ')}
                        </details>
                      ) : c.held ? (
                        c.held + ' of ' + c.allocated + ' held'
                      ) : (
                        c.allocated + ' allocated'
                      )}
                    </td>
                    <td className="whitespace-nowrap text-white/65">
                      {c.last ? time.format(new Date(c.last)) : '—'}
                    </td>
                    <td className="text-center">{c.actions.review ? 'Clicked' : '—'}</td>
                    <td>{sharing(c)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!shown?.length && <p className="p-6 text-center">No matching clients</p>}
          </div>
          {total > 0 && (
            <nav
              aria-label="Client pages"
              className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm"
            >
              <span aria-live="polite" className="text-white/70">
                {start + 1}–{Math.min(start + pageSize, total)} of {total} clients
              </span>
              {pages > 1 && (
                <div className="flex flex-wrap items-center gap-1 [&>button]:min-h-9 [&>button]:min-w-9 [&>button]:rounded-full [&>button]:px-2 [&>button:disabled]:opacity-35 [&>button:enabled]:cursor-pointer [&>button:enabled:hover]:ring-1">
                  <button disabled={current === 1} onClick={() => goTo(current - 1)}>
                    Previous
                  </button>
                  {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
                    <button
                      key={n}
                      aria-label={'Page ' + n}
                      aria-current={n === current ? 'page' : undefined}
                      className={n === current ? 'bg-[#ebba6f] font-semibold text-[#0c0f1c]' : ''}
                      onClick={() => goTo(n)}
                    >
                      {n}
                    </button>
                  ))}
                  <button disabled={current === pages} onClick={() => goTo(current + 1)}>
                    Next
                  </button>
                </div>
              )}
            </nav>
          )}
          <p className="mt-3 text-xs text-white/60">
            UK time · Expand confirmed seats for numbers. Clicks don’t verify a published review or a
            completed referral.
          </p>
        </>
      )}
    </section>
  )
}
