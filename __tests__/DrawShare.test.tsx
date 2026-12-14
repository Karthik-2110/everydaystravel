import { afterEach, expect, it, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import ShareInvitation from '@/app/christmas/draw/share/ShareInvitation'

afterEach(() => {
  vi.unstubAllGlobals()
  window.location.hash = ''
})

it('shares only the personal referral message and home page on a phone', () => {
  const share = vi.fn().mockResolvedValue(undefined)
  vi.stubGlobal('navigator', { share })
  window.location.hash = 'Karthik'
  render(<ShareInvitation />)
  fireEvent.click(screen.getByRole('button', { name: 'Share invite' }))
  expect(share).toHaveBeenCalledWith({ text: expect.stringContaining('Hi, it’s Karthik!') })
  expect(share.mock.calls[0][0].text).toContain('https://everydaystravel.co.uk')
  expect(screen.queryByRole('dialog')).toBeNull()
})

it('falls back to share options and ignores non-name fragments', async () => {
  window.location.hash = 'ET-12345678'
  render(<ShareInvitation />)
  expect(screen.queryByText(/ET-12345678/)).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Share invite' }))
  expect(await screen.findByRole('link', { name: 'WhatsApp' })).toBeInTheDocument()
})
