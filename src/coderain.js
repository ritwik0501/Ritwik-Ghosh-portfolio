// Click effect, in the pixel style of the page: a flash, a blocky shockwave,
// sparks, and code that pops out of the pointer and waves as it falls.
const TOKENS = ['const', '=>', '{ }', '</>', '[ ]', '( )', 'npm', 'git', 'async', 'await', '===', '&&', 'node']
const COLORS = ['#0a7d3b', '#1d5fc4', '#7a32c9', '#cf492c', '#d99a00']
const PIXEL = 4 // everything snaps to this grid

const pick = (list) => list[Math.floor(Math.random() * list.length)]
const snap = (v) => Math.round(v / PIXEL) * PIXEL

// A short synthesised "bloop". Quick clicks climb a pentatonic scale.
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]
let audio
// Every page load starts silent, whatever was chosen last time.
let muted = true
localStorage.setItem('muted', '1') // pet.js reads this

function pop(step) {
  if (muted) return
  audio ??= new AudioContext()
  audio.resume()
  const now = audio.currentTime
  const note = 330 * 2 ** (SCALE[Math.min(step, SCALE.length - 1)] / 12)
  const tone = audio.createOscillator()
  const volume = audio.createGain()
  tone.type = 'triangle'
  tone.frequency.setValueAtTime(note, now)
  tone.frequency.exponentialRampToValueAtTime(note * 2, now + 0.07)
  volume.gain.setValueAtTime(0.0001, now)
  volume.gain.exponentialRampToValueAtTime(0.12, now + 0.01)
  volume.gain.exponentialRampToValueAtTime(0.0001, now + 0.18)
  tone.connect(volume).connect(audio.destination)
  tone.start(now)
  tone.stop(now + 0.2)
}

function soundToggle() {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'btn sound'
  const label = () => (button.textContent = muted ? 'Sound off' : 'Sound on')
  label()
  button.addEventListener('click', () => {
    muted = !muted
    localStorage.setItem('muted', muted ? '1' : '0')
    label()
  })
  document.body.append(button)
}

export function enableCodeRain() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return

  soundToggle()
  let combo = 0
  let clicked = 0
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:15;pointer-events:none'
  document.body.append(canvas)
  const ctx = canvas.getContext('2d')
  let bits = []
  let waves = []
  let frame = null
  let last = 0

  function resize() {
    const ratio = Math.min(devicePixelRatio, 2)
    canvas.width = innerWidth * ratio
    canvas.height = innerHeight * ratio
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
  }
  addEventListener('resize', resize)
  resize()

  const square = (x, y, size) => ctx.fillRect(snap(x - size / 2), snap(y - size / 2), size, size)

  function draw(now) {
    const dt = Math.min((now - last) / 1000, 0.05)
    last = now
    ctx.clearRect(0, 0, innerWidth, innerHeight)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'

    waves.forEach((w) => (w.age += dt))
    waves = waves.filter((w) => w.age < 0.7)
    for (const w of waves) {
      if (w.age < 0) continue
      const p = w.age / 0.7
      const radius = 10 + (1 - (1 - p) ** 3) * w.size
      ctx.globalAlpha = 1 - p
      ctx.fillStyle = w.color
      // A ring made of separate blocks.
      for (let i = 0; i < 32; i++) {
        const a = (i / 32) * Math.PI * 2 + p
        square(w.x + Math.cos(a) * radius, w.y + Math.sin(a) * radius, PIXEL * (p < 0.5 ? 2 : 1))
      }
      // A short cross-shaped flash at the very start.
      if (w.flash && w.age < 0.18) {
        const reach = 10 + w.age * 180
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) square(w.x + dx * reach, w.y + dy * reach, PIXEL * 3)
        square(w.x, w.y, PIXEL * 5)
      }
    }

    bits.forEach((b) => (b.age += dt))
    bits = bits.filter((b) => b.age < b.life)
    for (const b of bits) {
      if (b.age < 0) continue
      b.vy += b.gravity * dt
      b.vx *= 1 - 1.6 * dt // air drag
      b.x += b.vx * dt
      b.y += b.vy * dt
      const left = 1 - b.age / b.life
      ctx.globalAlpha = Math.min(1, left * 2)
      ctx.fillStyle = b.color
      if (b.token) {
        const pop = Math.min(1, b.age * 8)
        ctx.font = `${Math.max(1, Math.round(10 * pop))}px 'Press Start 2P', monospace`
        ctx.fillText(b.token, b.x + Math.sin(b.age * 8 + b.phase) * 12, b.y)
      } else {
        square(b.x, b.y, left > 0.5 ? PIXEL * 2 : PIXEL)
      }
    }
    ctx.globalAlpha = 1
    frame = bits.length || waves.length ? requestAnimationFrame(draw) : null
  }

  function launch(x, y, speed, extra) {
    const angle = Math.random() * Math.PI * 2
    const v = speed * (0.4 + Math.random() * 0.6)
    bits.push({ x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v, color: pick(COLORS), ...extra })
  }

  addEventListener('click', (e) => {
    if (e.detail === 0 || e.target.closest('.intro, .theme-switch, .card, .bars, .stats li, .gh-stats li, .grid article')) return // keyboard, skipping the intro, day/night, or a card (the burst would cover its text)
    const { clientX: x, clientY: y } = e
    const now = performance.now()
    combo = now - clicked < 700 ? combo + 1 : 0
    clicked = now
    pop(combo)
    if (combo) bits.push({ x, y: y - 24, vx: 0, vy: -90, gravity: 0, age: 0, life: 0.8, phase: 0, color: '#cf492c', token: `x${combo + 1}` })
    waves.push({ x, y, age: 0, size: 70, color: '#0a7d3b', flash: true })
    waves.push({ x, y, age: -0.12, size: 130, color: '#cf492c' })
    for (let i = 0; i < 28; i++) launch(x, y, 420, { age: 0, life: 0.5 + Math.random() * 0.4, gravity: 500 })
    for (let i = 0; i < 12; i++) launch(x, y - 6, 260, { age: -i * 0.02, life: 1.4, gravity: 420, phase: i, token: pick(TOKENS) })
    bits = bits.slice(-300) // keeps rapid clicking smooth
    if (!frame) {
      last = performance.now()
      frame = requestAnimationFrame(draw)
    }
  })
}
