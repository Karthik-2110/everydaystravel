import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import Dashboard from '@/app/admin/Dashboard'
import { reportSchema, summarise } from '@/app/admin/report'

const stats = {
  clients: 89,
  active_clients: 86,
  allocated: 663,
  visited: 10,
  confirmed: 8,
  holding: 0,
  started: 2,
  unvisited: 76,
  inactive: 3,
  email: 50,
  pending: 0,
  confirmed_seats: 182,
  receipts_accepted: 8,
  clicked_review: 3,
  opened_share: 0,
  chose_share_channel: 0,
  coaches: [24, 25, 20, 28, 28, 19, 20, 22, 23, 23].map((booked, i) => ({ booked, coach: i + 1, held: 0 })),
}
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it('accounts for other reservations and temporary holds separately', () => {
  const r = reportSchema.parse({ ...stats, confirmation_email: 'hidden@example.org' })
  expect(r).not.toHaveProperty('confirmation_email')
  expect(summarise(r)).toMatchObject({ booked: 232, other: 50, free: 268, remaining: 81, rate: 9 })
  r.coaches[0].held = 4
  expect(summarise(r).free).toBe(264)
})

it('renders counts and filters client activity, preserving prior data on failure', async () => {
  vi.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-12-16T10:00:00Z'))
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(Response.json(stats))
    .mockResolvedValueOnce(
      Response.json([
        {
          ref: 'B2',
          name: 'Beta',
          active: true,
          allocated: 2,
          seats: [1, 12],
          held: 0,
          last: '2026-12-15T10:00:00Z',
          actions: { review: 2 },
        },
        { ref: 'A1', name: 'Alpha', active: true, allocated: 1, seats: [], held: 0, last: null, actions: {} },
      ]),
    )
    .mockRejectedValue(new Error())
  vi.stubGlobal('fetch', fetchMock)
  render(<Dashboard />)
  expect(await screen.findByText('268 of 500 free')).toBeVisible()
  const review = await screen.findByRole('button', { name: /^Review / })
  const index = screen.getAllByRole('columnheader').indexOf(review.closest('th')!)
  expect(screen.getAllByRole('columnheader')).toHaveLength(7)
  expect(screen.getAllByRole('row')[1].children[index]).toHaveTextContent('Clicked')
  expect(screen.getByText('Check invitation received')).toBeVisible()
  fireEvent.click(review)
  expect(screen.getAllByRole('row')[1]).toHaveTextContent('Alpha')
  fireEvent.click(review)
  expect(screen.getAllByRole('row')[1]).toHaveTextContent('Beta')
  fireEvent.click(screen.getByRole('button', { name: /^Client [↕↑↓]/ }))
  expect(screen.getAllByRole('row')[1]).toHaveTextContent('Alpha')
  fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'Needs follow-up' } })
  expect(screen.queryByText('Beta')).toBeNull()
  fireEvent.click(screen.getByText('Clear filters'))
  fireEvent.change(screen.getByLabelText('Activity'), { target: { value: 'review' } })
  expect(screen.queryByText('Alpha')).toBeNull()
  fireEvent.change(screen.getByLabelText('Search clients'), { target: { value: 'b2' } })
  fireEvent.click(screen.getByText('2 of 2 confirmed'))
  expect(screen.getByText('1, 12')).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: 'Refresh' }))
  expect(await screen.findByRole('alert')).toBeVisible()
  expect(screen.getByText('268 of 500 free')).toBeVisible()
  expect(screen.queryByRole('link', { name: 'Draft email' })).toBeNull()
})

it('pages through 20 clients at a time and resets when searching', async () => {
  const data = Array.from({ length: 89 }, (_, i) => ({
    ref: 'ID' + (i + 1),
    name: 'Client ' + (i + 1),
    active: true,
    allocated: 1,
    seats: [],
    held: 0,
    last: null,
    actions: {},
  }))
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValueOnce(Response.json(stats)).mockResolvedValueOnce(Response.json(data)),
  )
  render(<Dashboard />)
  expect(await screen.findByText('1–20 of 89 clients')).toBeVisible()
  expect(screen.getAllByRole('row')).toHaveLength(21)
  fireEvent.click(screen.getByRole('button', { name: 'Next' }))
  expect(screen.getByText('21–40 of 89 clients')).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: 'Page 5' }))
  expect(screen.getAllByRole('row')).toHaveLength(10)
  expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled()
  fireEvent.change(screen.getByLabelText('Search clients'), { target: { value: 'ID89' } })
  expect(screen.getByText('ID89')).toBeVisible()
  fireEvent.click(screen.getByText('Clear filters'))
  expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled()
})

function mockDialog() {
  const proto = HTMLDialogElement.prototype
  Object.defineProperty(proto, 'showModal', {
    configurable: true,
    value: function (this: HTMLDialogElement) {
      this.open = true
    },
  })
  Object.defineProperty(proto, 'close', {
    configurable: true,
    value: function (this: HTMLDialogElement) {
      this.open = false
      this.dispatchEvent(new Event('close'))
    },
  })
}

it('shows participation names from all pages and dismisses on Escape', async () => {
  mockDialog()
  const data = Array.from({ length: 23 }, (_, i) => ({
    ref: 'ID' + i,
    name: 'Guest ' + i,
    active: true,
    allocated: 1,
    seats: [],
    held: i === 0 ? 1 : 0,
    last: null,
    actions: {},
  }))
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValueOnce(Response.json(stats)).mockResolvedValueOnce(Response.json(data)),
  )
  render(<Dashboard />)
  await screen.findByText('1–20 of 23 clients')
  fireEvent.click(screen.getByRole('button', { name: /^Not started/ }))
  expect(screen.getByRole('dialog')).toHaveTextContent('Guest 22')
  expect(screen.getByRole('dialog')).not.toHaveTextContent('Guest 0')
  fireEvent.click(screen.getByRole('button', { name: 'Close details' }))
  fireEvent.click(screen.getByRole('button', { name: /Holding seats/ }))
  expect(screen.getByRole('dialog')).toHaveTextContent('Guest 0')
  fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
  expect(screen.queryByRole('dialog')).toBeNull()
})

it('shows only seats in the selected coach, keeping the global numbering', async () => {
  mockDialog()
  const client = {
    ref: 'X',
    name: 'Example',
    active: true,
    allocated: 3,
    seats: [1, 50, 51],
    held: 0,
    last: null,
    actions: {},
  }
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValueOnce(
        Response.json({
          ...stats,
          confirmed_seats: 3,
          coaches: [
            { coach: 1, booked: 2, held: 0 },
            { coach: 2, booked: 1, held: 0 },
          ],
        }),
      )
      .mockResolvedValueOnce(Response.json([client])),
  )
  render(<Dashboard />)
  await screen.findByText('Example')
  fireEvent.click(screen.getByText('Coach 1'))
  expect(screen.getByRole('dialog')).toHaveTextContent('ExampleSeats 1, 50')
  expect(screen.getByRole('dialog')).not.toHaveTextContent('51')
  fireEvent.click(screen.getByRole('dialog'))
  expect(screen.queryByRole('dialog')).toBeNull()
  fireEvent.click(screen.getByText('Coach 2'))
  expect(screen.getByRole('dialog')).toHaveTextContent('Seat 51')
})

const seatNumbers = Array.from({ length: 50 }, (_, i) => i + 1)
const other = [22, 27, 40]
const booked = seatNumbers.filter((n) => !other.includes(n))

async function openFirstCoach(seats: number[], coach: object) {
  mockDialog()
  const report = { ...stats, confirmed_seats: seats.length, coaches: [{ coach: 1, ...coach }] }
  const rows = seats.map((n) => ({
    ref: 'C' + n,
    name: 'Guest ' + n,
    seats: [n],
    allocated: 1,
    active: true,
    held: 0,
    last: null,
    actions: {},
  }))
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValueOnce(Response.json(report)).mockResolvedValueOnce(Response.json(rows)),
  )
  render(<Dashboard />)
  await screen.findByText('Guest ' + seats[0])
  fireEvent.click(screen.getByText('Coach 1'))
  return screen.getByRole('dialog')
}

it('accounts for all 50 seats on a full coach even with the original counts-only report', async () => {
  const dialog = await openFirstCoach(booked, { booked: 50, held: 0 })
  expect(dialog).toHaveTextContent('47 client seats')
  expect(dialog).toHaveTextContent('Other reservationsSeats 22, 27, 40')
  expect(dialog).toHaveTextContent('0 free')
  const shown = within(dialog)
    .getAllByText(/^Seats? \d/)
    .flatMap((row) => row.textContent!.match(/\d+/g)!.map(Number))
  expect(shown.sort((a, b) => a - b)).toEqual(seatNumbers)
})

it('separates other reservations, live holds and free seats on a mixed coach', async () => {
  const dialog = await openFirstCoach(booked, { booked: 48, held: 1, other_seats: [27], held_seats: [22] })
  expect(dialog).toHaveTextContent('Other reservationsSeat 27')
  expect(dialog).toHaveTextContent('Temporarily heldSeat 22')
  expect(dialog).toHaveTextContent('Free seatsSeat 40')
})

it('does not guess which remaining seats are free on an older mixed report', async () => {
  const dialog = await openFirstCoach(booked, { booked: 49, held: 0 })
  expect(dialog).toHaveTextContent('2 other reservations')
  expect(dialog).toHaveTextContent('1 free')
  expect(dialog).toHaveTextContent('Remaining seatsSeats 22, 27, 40')
  expect(dialog).not.toHaveTextContent('Other reservationsSeats')
})

it('flags conflicting snapshots instead of listing a seat twice', async () => {
  const dialog = await openFirstCoach(booked, { booked: 48, held: 0, other_seats: [1], held_seats: [] })
  expect(within(dialog).getByRole('alert')).toHaveTextContent(/refresh/i)
  expect(dialog).not.toHaveTextContent('Other reservationsSeat 1')
})

const mapStats = {
  ...stats,
  confirmed_seats: 4,
  coaches: [
    { coach: 1, booked: 3, held: 1, other_seats: [3], held_seats: [4] },
    { coach: 2, booked: 1, held: 0 },
    { coach: 3, booked: 1, held: 0 },
  ],
}
const mapClient = {
  ref: 'C1',
  name: 'First',
  active: true,
  allocated: 2,
  seats: [1, 150],
  held: 0,
  last: '2026-12-14T17:44:00Z',
  actions: {},
}
const mapRows = [
  { ...mapClient, ref: 'C2', seats: [50, 51] },
  { ...mapClient, ref: 'C3', name: null, seats: [] },
  mapClient,
]

async function renderMap() {
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(Response.json(mapStats))
    .mockResolvedValueOnce(Response.json(mapRows))
  vi.stubGlobal('fetch', fetchMock)
  render(<Dashboard />)
  const map = within(await screen.findByRole('region', { name: 'Coach seat map' }))
  await map.findByRole('option', { name: 'First · C1' })
  return { map, fetchMock, filter: map.getByRole('combobox', { name: 'Filter coaches by client' }) }
}

it('shows each open seat once, and gives the correct details by hover, keyboard and tap', async () => {
  const { map, fetchMock } = await renderMap()
  expect(map.getAllByRole('group')).toHaveLength(3)
  const seats = map.getAllByRole('button')
  expect(seats.map((b) => Number(b.textContent))).toEqual(Array.from({ length: 150 }, (_, i) => i + 1))
  fireEvent.mouseEnter(seats[0])
  const tip = map.getByRole('tooltip')
  expect(tip).toHaveTextContent('First')
  expect(tip).toHaveTextContent('Client ID C1')
  expect(tip).toHaveTextContent('1 on this coach · 2 of 2 confirmed')
  expect(tip).toHaveTextContent('Last active 14 Dec, 17:44 UK')
  fireEvent.mouseLeave(seats[0])
  expect(map.queryByRole('tooltip')).toBeNull()
  fireEvent.click(seats[1])
  expect(map.getByRole('tooltip')).toHaveTextContent('Seat 2 · Free')
  expect(map.getByRole('tooltip')).not.toHaveTextContent('Client ID')
  fireEvent.pointerDown(document.body)
  expect(map.queryByRole('tooltip')).toBeNull()
  fireEvent.focus(seats[2])
  expect(map.getByRole('tooltip')).toHaveTextContent('Seat 3 · Other reservation')
  fireEvent.keyDown(seats[2], { key: 'ArrowRight' })
  expect(seats[3]).toHaveFocus()
  expect(map.getByRole('tooltip')).toHaveTextContent('Seat 4 · Temporarily held')
  fireEvent.keyDown(seats[3], { key: 'Escape' })
  expect(map.queryByRole('tooltip')).toBeNull()
  expect(fetchMock).toHaveBeenCalledTimes(2)
})

it('filters by client reference across coaches, handles no seats and resets to all clients', async () => {
  const { map, filter } = await renderMap()
  expect(map.getAllByRole('option').map((o) => o.textContent)).toEqual([
    'All clients (3)',
    'Name unavailable · C3',
    'First · C1',
    'First · C2',
  ])
  fireEvent.change(filter, { target: { value: 'C1' } })
  expect(map.getAllByRole('group')).toHaveLength(2)
  expect(map.queryByRole('group', { name: /Coach 2 / })).toBeNull()
  expect(map.getAllByRole('button', { name: /Selected client/ }).map((b) => b.textContent)).toEqual([
    '1',
    '150',
  ])
  expect(map.getByText('50')).toHaveAttribute('data-status', 'booked')
  fireEvent.change(filter, { target: { value: 'C3' } })
  expect(map.getByText(/C3 has no confirmed seats/)).toBeVisible()
  expect(map.queryByRole('group')).toBeNull()
  fireEvent.click(map.getByRole('button', { name: 'Show all' }))
  expect(map.getAllByRole('group')).toHaveLength(3)
})

it('keeps the client filter on refresh and never attributes duplicate reservations to a client', async () => {
  const { map, filter, fetchMock } = await renderMap()
  fireEvent.change(filter, { target: { value: 'C1' } })
  fetchMock
    .mockResolvedValueOnce(Response.json(mapStats))
    .mockResolvedValueOnce(Response.json([mapRows[0], mapRows[1], { ...mapClient, seats: [2, 150] }]))
  fireEvent.click(screen.getByRole('button', { name: 'Refresh' }))
  expect(await map.findByRole('button', { name: 'Seat 2, Confirmed, First, Selected client' })).toBeVisible()
  expect(filter).toHaveValue('C1')
  fetchMock
    .mockResolvedValueOnce(Response.json(mapStats))
    .mockResolvedValueOnce(Response.json([mapRows[0], mapRows[1], { ...mapClient, seats: [50, 150] }]))
  fireEvent.click(screen.getByRole('button', { name: 'Refresh' }))
  expect(await map.findByText(/don’t match/)).toBeVisible()
  expect(map.queryByRole('group')).toBeNull()
})
