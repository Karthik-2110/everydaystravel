import HeroQuoteForm from '@/app/components/HeroQuoteForm'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import ChristmasPaper from '@/app/components/ChristmasPaper'

afterEach(() => { vi.useRealTimers() })

it('counts down to the UK closing time without going negative', () => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-31T23:58:58Z'))
  render(<ChristmasPaper />)
  expect(screen.getByRole('timer')).toHaveTextContent('Ends in 0d 00:00:02')
  act(() => { vi.advanceTimersByTime(1000) })
  expect(screen.getByRole('timer')).toHaveTextContent('Ends in 0d 00:00:01')
  const digits = screen.getByRole('timer').querySelectorAll('.draw-digit')
  expect(digits).toHaveLength(1)
  expect(digits[0]).toHaveAttribute('data-before', '2')
  expect(digits[0]).toHaveTextContent('1')
  act(() => { vi.advanceTimersByTime(2000) })
  expect(screen.getByRole('timer')).toHaveTextContent('Draw closed')
})

it('reveals the draw link and resets on a second tap', () => {
  const { container } = render(<ChristmasPaper />)
  const button = screen.getByRole('button', { name: /Participate/ })
  fireEvent.click(button)
  expect(screen.getByRole('link', { name: /Play and win/ })).toHaveAttribute('href', '/christmas/draw')
  expect(container.querySelectorAll('.festive-burst')).toHaveLength(3)
  fireEvent.click(button)
  expect(button).toHaveAttribute('aria-pressed', 'false')
  expect(container.querySelector('.festive-burst')).toBeNull()
})

it('scrolls to the hero quote form without leaving the homepage', () => {
  const scroll = vi.fn()
  render(<><HeroQuoteForm compact /><ChristmasPaper /></>)
  const anchor = document.getElementById('hero-quote')!
  anchor.scrollIntoView = scroll
  fireEvent.click(screen.getByRole('button', { name: /Participate/ }))
  const coupon = screen.getByRole('link', { name: 'Get Quote' })
  expect(coupon).toHaveAttribute('href', '#hero-quote')
  fireEvent.click(coupon)
  expect(scroll).toHaveBeenCalled()
})
