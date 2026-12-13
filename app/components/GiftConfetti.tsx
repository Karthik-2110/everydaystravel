'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

const colours = ['#e44349', '#eeb95b', '#58ae82', '#fff0c7', '#ef86a3', '#ffda67', '#98dada']

export default function GiftConfetti() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [finished, setFinished] = useState(false)

  useEffect(() => {
    const surface = canvas.current
    const ctx = surface?.getContext('2d')
    if (!surface || !ctx) return
    const width = window.innerWidth
    const height = window.innerHeight
    const scale = Math.min(window.devicePixelRatio || 1, 2)
    surface.width = width * scale
    surface.height = height * scale
    ctx.scale(scale, scale)

    const pieces = Array.from({ length: width < 600 ? 84 : 150 }, (_, i) => {
      const side = i % 2 === 0 ? 1 : -1
      return {
        x: side === 1 ? 0 : width, side,
        vx: side * width * (0.18 + Math.random() * 0.68),
        vy: -height * (1.22 + Math.random() * 0.83),
        delay: Math.floor(i / 2) % 4 * 0.64 + Math.random() * 0.18, spin: Math.random() * 9 - 4.5,
        size: 8 + Math.random() * 13, colour: colours[i % colours.length],
        gift: i % 7 === 0, streamer: i % 4 === 1 || i % 4 === 2,
        phase: Math.random() * Math.PI * 2,
      }
    })
    const start = performance.now()
    let frame = 0
    function draw(now: number) {
      if (!ctx) return
      ctx.clearRect(0, 0, width, height)
      const elapsed = (now - start) / 1000
      for (const p of pieces) {
        const t = elapsed - p.delay
        if (t < 0) continue
        const flutter = Math.sin(t * 7 + p.phase) * Math.min(t, 1) * 16
        const x = flutter + p.x + p.vx * (1 - Math.exp(-0.45 * t)) / 0.45
        const y = height + p.size + p.vy * t + height * 0.87 * t * t
        if (y > height + 40 || y < -50) continue
        ctx.save()
        ctx.translate(x, y)
        ctx.rotate(t * p.spin + p.side)
        ctx.scale(p.size * (0.35 + 0.65 * Math.abs(Math.cos(t * 5))), p.size)
        ctx.fillStyle = p.colour
        if (p.gift) {
          ctx.fillRect(-0.6, -0.5, 1.2, 1)
          ctx.fillRect(-0.68, -0.62, 1.36, 0.24)
          ctx.fillStyle = '#fff1bd'
          ctx.fillRect(-0.1, -0.62, 0.2, 1.12)
          ctx.strokeStyle = '#fff1bd'
          ctx.lineWidth = 0.1
          ctx.beginPath()
          ctx.moveTo(0, -0.62)
          ctx.bezierCurveTo(-1, -1.45, -0.7, -0.5, 0, -0.62)
          ctx.bezierCurveTo(1, -1.45, 0.7, -0.5, 0, -0.62)
          ctx.stroke()
        } else if (p.streamer) {
          ctx.strokeStyle = p.colour
          ctx.lineWidth = 0.22
          ctx.beginPath()
          ctx.moveTo(-0.4, -1.5)
          ctx.bezierCurveTo(1.1, -1.2, -1.2, -0.3, 0, 0)
          ctx.bezierCurveTo(1.2, 0.4, -1.1, 1, 0.45, 1.6)
          ctx.stroke()
        } else {
          ctx.beginPath()
          ctx.moveTo(-0.85, -0.35)
          ctx.quadraticCurveTo(0, 0.05, 0.85, -0.3)
          ctx.lineTo(0.72, 0.23)
          ctx.quadraticCurveTo(0, 0.58, -0.72, 0.16)
          ctx.fill()
        }
        ctx.restore()
      }
      if (elapsed < 4.8) frame = requestAnimationFrame(draw)
      else setFinished(true)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [])

  return finished ? null : createPortal(
    <canvas ref={canvas} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[9999] h-full w-full" />,
    document.body,
  )
}
