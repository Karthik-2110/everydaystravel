import { useState } from 'react'
import { CircleCheck } from 'lucide-react'
import { inputCls } from './form-fields'

export const FESTIVE_CODE = 'FESTIVE15'
export const CHRISTMAS_EVENTS = ['Christmas dinner', 'Christmas party']

export default function PromoCodeField({ value, onChange, defaultValue = '', className = inputCls }: {
  value?: string
  onChange?: (value: string) => void
  defaultValue?: string
  className?: string
}) {
  const [typedCode, setTypedCode] = useState(defaultValue)
  const code = value ?? typedCode
  const valid = code.trim().toUpperCase() === FESTIVE_CODE
  return (
    <label className="grid min-w-0 gap-1.5 text-white">
      <span className="text-xs">Promo code (optional)</span>
      <span className="relative">
        <input name="promoCode" value={code} onChange={event => (onChange ?? setTypedCode)(event.target.value)}
          maxLength={64} spellCheck={false} autoCapitalize="characters"
          placeholder="Enter promo code" className={`${className} w-full pl-3 pr-10`} />
        {valid && <CircleCheck aria-hidden="true" size={19} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 fill-emerald-500 text-white" />}
      </span>
      <span role="status" className="sr-only">{valid ? 'Valid promo code' : ''}</span>
    </label>
  )
}
