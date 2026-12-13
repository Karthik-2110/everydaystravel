'use client'

import { useEffect, useRef, useState } from 'react'

import { motion } from 'motion/react'
import GiftConfetti from './GiftConfetti'

export default function ChristmasPaper() {
  const [open, setOpen] = useState(false)
  const [amount, setAmount] = useState(0)
  const [celebrating, setCelebrating] = useState(false)
  const paperMotion = useRef({ position: 0, velocity: 0 })

  useEffect(() => {
    let launched = false
    setCelebrating(false)
    const target = Number(open)
    const state = paperMotion.current
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      state.position = target
      state.velocity = 0
      setAmount(target)
      return
    }
    if (state.position === target && !state.velocity) return

    let frame = 0
    let last = performance.now()
    function step(now: number) {
      const dt = Math.min((now - last) / 1000, 0.032)
      last = now
      state.velocity += ((target - state.position) * 42 - state.velocity * 10) * dt
      state.position += state.velocity * dt
      if (Math.abs(target - state.position) + Math.abs(state.velocity) < 0.002) {
        state.position = target
        state.velocity = 0
      } else {
        frame = requestAnimationFrame(step)
      }
      if (open && !launched && state.position >= 0.55) {
        launched = true
        setCelebrating(true)
      }
      setAmount(state.position)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [open])

  // Winding adds paper to each roll as its lower edge travels upward.
  const progress = Math.min(1, Math.max(0, amount))
  const winding = progress ** 2
  const tip = 286
  const lip = 132 + 68 * progress
  const edge = 104 + 32 * progress
  const lift = 400 - 14 * progress
  const seam = 430
  const sectionHeight = 520
  const rollBottom = sectionHeight * (0.9 - 0.8 * winding)
  const starTopPercent = (rollBottom - seam + tip - 20 - 17.5) / sectionHeight * 100
  const sheet = `M 0 -100 H 60000 V ${seam} H ${lip + 85} Q ${edge + 22} ${seam + 2} ${edge} ${lift + 22} L 0 ${tip} Z`
  const mouth = `M ${edge} ${lift + 22} Q ${edge + 2} ${lift - 8} ${lip} ${lift} Q ${lip - 9} ${lift + 3} ${lip - 11} ${lift + 15} Q ${edge + 12} ${lift + 13} ${edge} ${lift + 22} Z`
  const curl = `M 0 ${tip} L ${lip} ${lift} Q ${edge + 5} ${lift - 9} ${edge} ${lift + 22} Z`

  return (
    <>
    <div className="relative grid">
    <button type="button" aria-label={open ? "Rewrap your festive gift" : undefined} aria-pressed={open}
      onClick={() => setOpen(value => !value)}
      className="relative isolate block [grid-area:1/1] min-h-[clamp(19rem,95vw,32rem)] md:min-h-0 md:h-[70vh] w-full cursor-pointer overflow-hidden bg-[#18513e] focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white">
      <svg aria-hidden="true" className="absolute top-0 left-1/2 h-full w-auto -translate-x-1/2 overflow-visible" viewBox={`-150 0 300 ${sectionHeight}`} preserveAspectRatio="xMidYMid meet">
        <defs>
          <radialGradient id="star-light-spill">
            <stop stopColor="#fff1b1" stopOpacity=".4"/>
            <stop offset=".48" stopColor="#ffce67" stopOpacity=".23"/>
            <stop offset=".76" stopColor="#ffa638" stopOpacity=".09"/>
            <stop offset="1" stopColor="#ff9d37" stopOpacity="0"/>
          </radialGradient>
          <linearGradient id="paper-red" x2=".35" y2="1">
            <stop stopColor="#a71b20"/><stop offset="1" stopColor="#bf3033"/>
          </linearGradient>
          <linearGradient id="paper-roll" gradientUnits="userSpaceOnUse" x1={edge * 0.92} y1={lift + 22} x2={lip} y2={lift}>
            <stop stopColor="#082a20"/><stop offset=".24" stopColor="#104733"/><stop offset=".59" stopColor="#277952"/><stop offset=".84" stopColor="#33805a"/><stop offset="1" stopColor="#19543a"/>
          </linearGradient>
          <linearGradient id="paper-mouth"><stop stopColor="#320e10"/><stop offset="1" stopColor="#9b2228"/></linearGradient>
          <filter id="paper-shadow" x="-20%" y="-50%" width="140%" height="220%"><feGaussianBlur stdDeviation="3.5"/></filter>
        </defs>
        <g transform={`translate(0 ${rollBottom - seam})`}>
          {[-1, 1].map(side => (
          <g key={side} transform={`scale(${side} 1)`}>
            <path d={`M ${edge} ${lift + 24} Q ${edge + 22} ${seam + 5} ${lip + 85} ${seam + 3} H 60000`} fill="none" stroke="#082c21" strokeWidth="7" filter="url(#paper-shadow)"/>
            <path d={sheet} fill="url(#paper-red)"/>
            <path d={curl} fill="#06271c" transform="translate(-3 3)" filter="url(#paper-shadow)"/>
            <g className={!open && amount === 0 ? 'christmas-paper-twitch' : undefined}>
              <path d={mouth} fill="url(#paper-mouth)"/>
              <path d={curl} fill="url(#paper-roll)"/>
            </g>
          </g>
          ))}
        <g transform={`translate(0 ${tip - 20})`}>
          <circle className="christmas-paper-star-halo" r="25" fill="url(#star-light-spill)"/>
          <path d="M0 -17 5 -5 18 -5 8 3 11 16 0 9 -11 16 -8 3 -18 -5 -5 -5Z" fill="#fff1b8" stroke="#ffe9a4" strokeWidth="1"/>
        </g>
        </g>
      </svg>
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 mix-blend-soft-light" style={{ backgroundImage: 'url(/images/christmas-paper-grain.webp)', backgroundSize: '240px 240px' }}/>
      {!open && progress < 0.5 && (
        <>
          <span className="sr-only">Participate and win £1,000. Unwrap your festive gift from Everydays Travel.</span>
          <svg aria-hidden="true" viewBox="0 0 1000 159" preserveAspectRatio="xMidYMax meet"
            style={{ bottom: `calc(${100 - starTopPercent}% + 42px)` }}
            className="pointer-events-none absolute left-1/2 -translate-x-1/2 h-[35%] w-[94%] max-w-5xl overflow-visible">
            <defs>
              <path id="christmas-greeting-arc" d="M 30 160 Q 500 -10 970 160"/>
            </defs>
            <text className="-translate-y-[140px] sm:translate-y-0" fill="#fff5d9" fontSize="90" fontStyle="italic" fontFamily="'Snell Roundhand', 'Brush Script MT', 'URW Chancery L', cursive" textAnchor="middle">
              <textPath href="#christmas-greeting-arc" startOffset="50%" textLength="870" lengthAdjust="spacingAndGlyphs">Christmas month is here</textPath>
            </text>
            <g transform="translate(500 159)">
              <g className="scale-150 sm:scale-100">
                <g transform="translate(0 -34)">
                <g className="participate-control">
                <path d="M -153 11 Q 0 -13 153 11" fill="none" stroke="#fff5d9" strokeWidth="46" strokeLinecap="round"/>
                <path id="christmas-participate-arc" d="M -153 18 Q 0 -6 153 18" fill="none"/>
                <text fill="#831c21" fontSize="20" fontWeight="600" textAnchor="middle">
                  <textPath href="#christmas-participate-arc" startOffset="50%">Participate and win £1,000</textPath>
                </text>
                </g>
                </g>
              </g>
            </g>
          </svg>
        </>
      )}
      {((open && progress <= 0.92) || (!open && progress >= 0.5)) && <span className="sr-only">Everydays Travel festive gift</span>}
    </button>
    {open && (
      <div className={`pointer-events-none relative [grid-area:1/1] flex items-center justify-center px-4 pt-24 pb-8 md:absolute md:inset-x-0 md:top-[12%] md:bottom-[3%] md:py-0 text-[#fff5d9] ${progress > 0.92 ? 'visible' : 'invisible'}`}>
        <div className="pointer-events-auto grid min-w-0 md:max-h-full w-full max-w-7xl gap-y-4 md:overflow-y-auto p-1 md:grid-cols-[0.9fr_1.1fr] md:items-center md:gap-x-10 md:gap-y-8">
          <div className="relative my-6 aspect-[1050/433] w-[88%] md:w-[83%] max-w-[33rem] place-self-center">
            <img src="/images/christmas-coupon.webp" alt="" aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full brightness-90" style={{ transform: 'translate(6%, -9%) rotate(8deg)' }}/>
            <article aria-label="Christmas travel coupon" className="absolute inset-0 bg-contain bg-center bg-no-repeat text-[#780e20] [container-type:inline-size]" style={{ backgroundImage: "url('/images/christmas-coupon.webp')", transform: 'rotate(-4deg)' }}>
            <div className="absolute inset-y-[10%] left-[5%] flex w-[18%] items-center justify-center">
              <h2 className="rotate-180 whitespace-nowrap text-[7cqw] leading-none font-bold uppercase [writing-mode:vertical-rl]">15% off</h2>
            </div>
            <div className="absolute top-[15%] left-[32%] flex h-[54%] w-[47%] flex-col justify-center">
              <p className="text-[4.6cqw] leading-tight font-semibold">Christmas coupon</p>
              <p className="mt-[1cqw] text-[2.8cqw] leading-tight">Book your ride with code</p>
              <strong className="select-all font-mono text-[5.1cqw] leading-tight tracking-wide">FESTIVE15</strong>
              <p className="text-[2.7cqw] leading-tight">Limited time offer.</p>
            </div>
            </article>
          </div>
          <div className="relative mx-auto mt-4 aspect-[590/484] w-[min(85%,22rem)] md:mt-0 md:aspect-auto md:w-full md:h-[min(43vh,32rem)]">
            <svg role="img" aria-label="Six Everydays Travel fleet photos arranged as a Christmas tree beneath a gold star" viewBox="65 39 590 484" className="absolute inset-0 h-full w-full">
              <path d="M360 40v29m-17-15h34m-28-9 22 19m-22-1 22-18" fill="none" stroke="#ffe1a0" strokeWidth="2"/>
              {[
                { src: '/media/fleet/img_8439-122c15f9bf.webp', x: 360, y: 155, angle: -8 },
                { src: '/media/fleet/img_9654-405938f421.webp', x: 274, y: 296, angle: 7 },
                { src: '/media/fleet/img_9832-ac4c865b1c.webp', x: 448, y: 298, angle: -5 },
                { src: '/media/fleet/img_8231-d0b968d203.webp', x: 170, y: 438, angle: -3 },
                { src: '/media/fleet/img_8976-9fdc9bb181.webp', x: 360, y: 437, angle: 5 },
                { src: '/media/fleet/img_8521-40caf65902.webp', x: 550, y: 438, angle: -3 },
              ].map(({ src, x, y, angle }) => (
                <g key={src} transform={`translate(${x} ${y}) rotate(${angle})`}>
                  <rect x="-96" y="-77.5" width="192" height="155" fill="#fff8e9"/>
                  <image href={src} x="-90" y="-71.5" width="180" height="131" preserveAspectRatio="xMidYMid slice"/>
                </g>
              ))}
            </svg>
          </div>
          {[
            { label: 'Get Quote', href: '/christmas#christmas-quote', position: 'row-start-2 md:col-start-1' },
            { label: 'Play and win £1000', href: "/christmas/draw", position: 'md:col-start-2 md:row-start-2' },
          ].map(({ label, href, position }) => (
            <a key={label} href={href} className={`${position} text-center min-w-[min(16rem,100%)] relative mt-2 justify-self-center md:mt-0 overflow-hidden rounded-full bg-[#EBBA6F] px-9 py-4 text-base font-semibold text-[#0C0F1C] md:px-12 md:text-lg shadow-[0_0_18px_rgba(235,186,111,0.35)] transition-colors hover:bg-[#DDA85E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white`}>
            <motion.span aria-hidden className="pointer-events-none absolute inset-0 -skew-x-[20deg] bg-gradient-to-r from-transparent via-white/30 to-transparent motion-reduce:hidden"
              animate={{ x: ['-120%', '220%'] }} transition={{ duration: 1.6, repeat: Infinity, repeatDelay: 2.8, ease: 'easeInOut' }}/>
            <span className="relative">{label}</span>
          </a>
          ))}
        </div>
      </div>
    )}
    </div>
    {open && celebrating && <GiftConfetti />}
    </>
  )
}
