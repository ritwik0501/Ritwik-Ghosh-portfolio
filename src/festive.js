// Christmas season only: falling snow, and Santa flying past in a sleigh, dropping presents.
const SCALE = 4
const PALETTE = { R: '#d62f2f', W: '#ffffff', S: '#f0b48c', K: '#1f2420', B: '#8a5a2b', D: '#5e3b1a', Y: '#e8b422', G: '#0a7d3b' }

const REINDEER = [
  '.......D.D.',
  '........D..',
  '.......BBB.',
  '.......BKBR',
  '.BBBBBBBB..',
  'BBBBBBBBB..',
  '.BBBBBBBB..',
  '.B.B..B.B..',
  'B...B.B..B.',
]
const SLEIGH = [
  '.........RRW......',
  '........RRRR......',
  '..GG....SSSS......',
  '.GGGG..WSKSK......',
  '.GYGG..WWWWW......',
  '.GGGGRRRWWWRR.....',
  'RRRRRRRRRRRRRR...R',
  'RRRRRRRRRRRRRRRRRR',
  '.RRRRRRRRRRRRRRRR.',
  '..Y........Y......',
  'YYYYYYYYYYYYYYYY..',
]

// Turns a letter map into an image, with a dark outline so it reads on the pale page.
function sprite(rows) {
  const canvas = document.createElement('canvas')
  canvas.width = (rows[0].length + 2) * SCALE
  canvas.height = (rows.length + 2) * SCALE
  const ctx = canvas.getContext('2d')
  const filled = (x, y) => rows[y]?.[x] !== undefined && rows[y][x] !== '.'
  for (let y = -1; y <= rows.length; y++) {
    for (let x = -1; x <= rows[0].length; x++) {
      const edge = !filled(x, y) && (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1))
      if (!filled(x, y) && !edge) continue
      ctx.fillStyle = edge ? PALETTE.K : PALETTE[rows[y][x]]
      ctx.fillRect((x + 1) * SCALE, (y + 1) * SCALE, SCALE, SCALE)
    }
  }
  return canvas
}

// Snowflakes are drawn once and reused: soft powder for the distance, crystals up close.
function softFlake() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 32
  const ctx = canvas.getContext('2d')
  const glow = ctx.createRadialGradient(16, 16, 0, 16, 16, 16)
  glow.addColorStop(0, 'rgb(255 255 255 / 1)')
  glow.addColorStop(0.35, 'rgb(190 215 245 / .85)') // a cool tint shows up on the pale page
  glow.addColorStop(1, 'rgb(150 190 235 / 0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, 32, 32)
  return canvas
}

function crystalFlake() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const ctx = canvas.getContext('2d')
  ctx.translate(32, 32)
  ctx.strokeStyle = '#8db8e8'
  ctx.lineWidth = 3
  ctx.lineCap = 'round'
  for (let arm = 0; arm < 6; arm++) {
    ctx.rotate(Math.PI / 3)
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(0, -28)
    for (const [at, reach] of [[-12, 8], [-20, 6]]) {
      ctx.moveTo(-reach, at - reach * 0.7)
      ctx.lineTo(0, at)
      ctx.lineTo(reach, at - reach * 0.7)
    }
    ctx.stroke()
  }
  return canvas
}

export function addFestive() {
  const today = new Date()
  const season = today.getMonth() === 11 || (today.getMonth() === 0 && today.getDate() <= 6)
  if (!season || matchMedia('(prefers-reduced-motion: reduce)').matches) return

  const canvas = document.createElement('canvas')
  canvas.className = 'festive'
  canvas.setAttribute('aria-hidden', 'true')
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:11;pointer-events:none'
  document.body.append(canvas)
  const ctx = canvas.getContext('2d')

  const soft = softFlake()
  const crystal = crystalFlake()
  // depth runs from 0 (far: tiny, slow, faint) to 1 (near: larger and faster).
  const flake = (anywhere) => {
    const depth = Math.random() ** 2 // mostly distant flakes
    const isCrystal = depth > 0.55
    return {
      x: Math.random() * innerWidth,
      y: anywhere ? Math.random() * innerHeight : -20 - Math.random() * 40,
      size: isCrystal ? 9 + depth * 9 : 4 + depth * 7,
      speed: 22 + depth * 42,
      sway: 8 + Math.random() * 18,
      rate: 0.4 + Math.random() * 0.7,
      phase: Math.random() * 7,
      spin: (Math.random() - 0.5) * 0.9,
      alpha: 0.55 + depth * 0.45,
      image: isCrystal ? crystal : soft,
    }
  }
  let flakes = []
  let gifts = []

  function resize() {
    const ratio = Math.min(devicePixelRatio, 2)
    canvas.width = innerWidth * ratio
    canvas.height = innerHeight * ratio
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    flakes = Array.from({ length: Math.min(220, Math.round(innerWidth / 6)) }, () => flake(true))
  }
  addEventListener('resize', resize)
  resize()

  const deer = sprite(REINDEER)
  const sleigh = sprite(SLEIGH)
  const length = sleigh.width + 3 * (deer.width + 8)
  let flight = null
  let wait = 3 // seconds until the first visit

  let last = performance.now()
  function draw(now) {
    const dt = Math.min((now - last) / 1000, 0.05)
    const t = now / 1000
    last = now
    ctx.clearRect(0, 0, innerWidth, innerHeight)

    ctx.imageSmoothingEnabled = true
    const wind = Math.sin(t * 0.13) * 14 // a slow breeze shared by every flake
    for (const [i, f] of flakes.entries()) {
      f.y += f.speed * dt
      f.x += wind * (f.speed / 60) * dt
      if (f.y > innerHeight + 20) flakes[i] = flake(false)
      else if (f.x < -20) f.x += innerWidth + 40
      else if (f.x > innerWidth + 20) f.x -= innerWidth + 40
      ctx.save()
      ctx.globalAlpha = f.alpha
      ctx.translate(f.x + Math.sin(t * f.rate + f.phase) * f.sway, f.y)
      ctx.rotate(t * f.spin + f.phase)
      ctx.drawImage(f.image, -f.size / 2, -f.size / 2, f.size, f.size)
      ctx.restore()
    }
    ctx.imageSmoothingEnabled = false // Santa stays crisp pixel art

    if (!flight && (wait -= dt) <= 0) flight = { x: -length, drop: 0 }
    if (flight) {
      flight.x += 170 * dt
      const y = 116 + Math.sin(t * 1.6) * 20 // below the menu
      const tail = flight.x + sleigh.width
      // Reins, then three reindeer galloping in a wave.
      ctx.strokeStyle = PALETTE.D
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(tail - 8, y + 30)
      ctx.lineTo(tail + 3 * (deer.width + 8) - 24, y + 22)
      ctx.stroke()
      ctx.drawImage(sleigh, Math.round(flight.x), Math.round(y))
      for (let i = 0; i < 3; i++) ctx.drawImage(deer, Math.round(tail + 8 + i * (deer.width + 8)), Math.round(y + 4 + Math.sin(t * 9 - i) * 5))

      ctx.font = "10px 'Press Start 2P', monospace"
      ctx.fillStyle = PALETTE.R
      ctx.fillText('HO HO HO!', flight.x, y - 8)

      if ((flight.drop -= dt) <= 0 && flight.x > 0 && flight.x < innerWidth) {
        gifts.push({ x: flight.x + 16, y: y + 40, speed: 40, color: [PALETTE.R, PALETTE.G, '#1d5fc4'][gifts.length % 3] })
        flight.drop = 0.9
      }
      if (flight.x > innerWidth) {
        flight = null
        wait = 18
      }
    }

    gifts = gifts.filter((g) => g.y < innerHeight + 30)
    for (const g of gifts) {
      g.speed += 140 * dt
      g.y += g.speed * dt
      ctx.fillStyle = g.color
      ctx.fillRect(g.x, g.y, 16, 14)
      ctx.fillStyle = PALETTE.Y // ribbon and bow
      ctx.fillRect(g.x + 6, g.y - 4, 4, 18)
      ctx.fillRect(g.x, g.y + 5, 16, 3)
    }
    requestAnimationFrame(draw)
  }
  requestAnimationFrame(draw)
}
