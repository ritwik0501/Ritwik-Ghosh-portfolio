// Background dot grid: dots ripple gently, then swell, brighten and part around the pointer.
import { isDark } from './themeswitch.js'

const GAP = 30
const REACH = 160

export function startDots() {
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none'
  document.body.prepend(canvas)
  const ctx = canvas.getContext('2d')
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const pointer = { x: -1e4, y: -1e4 }
  let ripples = []

  function draw(ms) {
    const t = calm ? 0 : ms / 1000
    ripples = ripples.filter((r) => ms - r.start < 1100)
    ctx.clearRect(0, 0, innerWidth, innerHeight)
    const shift = calm ? 0 : -(scrollY * 0.3) % GAP
    for (let y = shift; y < innerHeight + GAP; y += GAP) {
      for (let x = (innerWidth % GAP) / 2; x < innerWidth; x += GAP) {
        const dx = x - pointer.x
        const dy = y - pointer.y
        const distance = Math.hypot(dx, dy) || 1
        const near = Math.max(0, 1 - distance / REACH)
        const wave = (Math.sin(x * 0.012 + y * 0.016 - t * 1.4) + 1) / 2
        let push = near * near * 14
        // How strongly a passing click ripple lifts this dot, and in which direction.
        let lift = 0
        let kickX = 0
        let kickY = 0
        for (const r of ripples) {
          const age = (ms - r.start) / 1000
          const rx = x - r.x
          const ry = y - r.y
          const d = Math.hypot(rx, ry) || 1
          const hit = Math.max(0, 1 - Math.abs(d - age * 650) / 60) * Math.max(0, 1 - age / 1.1)
          lift = Math.max(lift, hit)
          kickX += (rx / d) * hit * 16
          kickY += (ry / d) * hit * 16
        }
        const night = isDark()
        ctx.fillStyle = lift > 0.05
          ? `rgb(${night ? '61 220 127' : '10 125 59'} / ${0.3 + lift * 0.7})`
          : near > 0.05
          ? `rgb(${Math.round(110 - 100 * near)} ${Math.round(115 + 10 * near)} ${Math.round(80 - 20 * near)} / ${0.4 + near * 0.6})`
          : `rgb(${night ? '150 165 230' : '120 105 55'} / ${0.17 + wave * 0.18})`
        ctx.beginPath()
        ctx.arc(x + (dx / distance) * push + kickX, y + (dy / distance) * push + kickY, 1.2 + near * 2.2 + lift * 3, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }

  function resize() {
    const ratio = Math.min(devicePixelRatio, 2)
    canvas.width = innerWidth * ratio
    canvas.height = innerHeight * ratio
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    draw(0)
  }
  addEventListener('resize', resize)
  addEventListener('themechange', () => draw(0))
  resize()
  if (calm) return

  addEventListener('click', (e) => {
    if (e.detail === 0 || e.target.closest('.intro, .theme-switch')) return // keyboard, skipping the intro, or day/night (it has its own animation)
    ripples = [...ripples.slice(-5), { x: e.clientX, y: e.clientY, start: performance.now() }]
  })
  addEventListener('pointermove', (e) => Object.assign(pointer, { x: e.clientX, y: e.clientY }))
  document.documentElement.addEventListener('pointerleave', () => (pointer.x = pointer.y = -1e4))
  const loop = (ms) => {
    draw(ms)
    requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)
}
