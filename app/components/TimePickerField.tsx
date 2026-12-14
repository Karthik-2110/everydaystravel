'use client'

import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

const times = Array.from({ length: 96 }, (_, index) => {
  const hour = String(Math.floor(index / 4)).padStart(2, '0')
  const minute = String((index % 4) * 15).padStart(2, '0')
  return `${hour}:${minute}`
})

interface Props {
  id: string
  value: string
  onChange: (value: string) => void
  title?: string
  placeholder?: string
  invalid?: boolean
  className?: string
}

export default function TimePickerField({
  id, value, onChange, title = 'Select time', placeholder = 'Select time', invalid, className,
}: Props) {
  const selected = /^([01]\d|2[0-3]):[0-5]\d$/.test(value) ? value : ''
  return (
    <div className="relative w-full">
      <select id={id} aria-label={title} aria-invalid={invalid} value={selected}
        onChange={event => onChange(event.target.value)}
        className={cn('h-10 w-full rounded-md border border-white/10 bg-[#0C0F1C] px-3 text-[13px] [color-scheme:dark] focus-visible:border-[#EBBA6F]',
          selected ? 'text-white' : 'text-white/50', invalid && 'border-red-400/60', className, 'block appearance-none pr-12')}>
        <option value="" disabled>{placeholder}</option>
        {selected && !times.includes(selected) && <option value={selected}>{selected}</option>}
        {times.map(time => <option key={time} value={time}>{time}</option>)}
      </select>
      <ChevronDown aria-hidden="true" size={18} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-white/50" />
    </div>
  )
}
