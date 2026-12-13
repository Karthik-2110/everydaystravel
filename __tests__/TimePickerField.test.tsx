import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import TimePickerField from '@/app/components/TimePickerField'

describe('TimePickerField', () => {
  it('offers all quarter hours and immediately commits the selection', () => {
    const onChange = vi.fn()
    render(<TimePickerField id="pickup" title="Pickup time" value="" onChange={onChange} />)
    const options = screen.getAllByRole('option')
    expect(options).toHaveLength(97)
    expect(options[1]).toHaveTextContent('00:00')
    expect(options[96]).toHaveTextContent('23:45')
    fireEvent.change(screen.getByRole('combobox', { name: 'Pickup time' }), { target: { value: '23:45' } })
    expect(onChange).toHaveBeenCalledWith('23:45')
  })

  it('preserves a previously stored off-interval time', () => {
    render(<TimePickerField id="return" value="14:07" onChange={() => {}} />)
    expect(screen.getByRole('combobox')).toHaveDisplayValue('14:07')
  })
})
