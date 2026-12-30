// Christmas season only: a cap on the photo, falling snow, and Santa flying past in a sleigh.
import { addSnowCaps } from './snowcaps.js'
import { isDark } from './themeswitch.js'

const SCALE = 4
const PALETTE = { R: '#d62f2f', W: '#ffffff', S: '#f0b48c', K: '#1f2420', B: '#8a5a2b', D: '#5e3b1a', Y: '#e8b422', G: '#0a7d3b', M: '#a81f24' }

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

// What a flake melts into: a faint haze with no solid middle, so it never reads as a ball.
function mistFlake() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const ctx = canvas.getContext('2d')
  const haze = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  haze.addColorStop(0, 'rgb(215 232 255 / .6)')
  haze.addColorStop(0.4, 'rgb(180 208 243 / .3)')
  haze.addColorStop(0.7, 'rgb(160 195 238 / .1)')
  haze.addColorStop(1, 'rgb(150 190 235 / 0)')
  ctx.fillStyle = haze
  ctx.fillRect(0, 0, 64, 64)
  return canvas
}

// Each crystal has six identical arms. The designs differ in branches, tips and centre.
const CRYSTALS = [
  { branches: [[-12, 8], [-20, 6]] }, // fern
  { branches: [[-18, 10]], hub: 9 }, // star with a hexagon centre
  { branches: [], tips: 4.5 }, // spokes ending in dots
  { branches: [[-8, 5], [-15, 8], [-22, 4]] }, // feathery
  { branches: [[-22, 7]], tips: 3, hub: 15 }, // wheel
  { branches: [], weight: 9 }, // chunky asterisk
]

function crystalFlake({ branches, tips, hub, weight = 3 }, color) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const ctx = canvas.getContext('2d')
  ctx.translate(32, 32)
  ctx.strokeStyle = ctx.fillStyle = color
  ctx.lineWidth = weight
  ctx.lineCap = ctx.lineJoin = 'round'
  for (let arm = 0; arm < 6; arm++) {
    ctx.rotate(Math.PI / 3)
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(0, -27)
    for (const [at, reach] of branches) {
      ctx.moveTo(-reach, at - reach * 0.7)
      ctx.lineTo(0, at)
      ctx.lineTo(reach, at - reach * 0.7)
    }
    if (hub) {
      ctx.moveTo(0, -hub)
      ctx.lineTo(hub * 0.866, -hub / 2)
    }
    ctx.stroke()
    if (tips) {
      ctx.beginPath()
      ctx.arc(0, -27, tips, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  return canvas
}

// The Santa cap on the profile photo: smooth shapes (in a 120 x 90 box) sampled into pixels.
const CAP_SHAPES = [
  ['R', 'M14 66 C18 30 40 6 66 8 C90 10 106 30 108 56 L97 58 C93 42 86 34 78 33 C88 44 92 54 94 66 Z'],
  ['M', 'M66 8 C90 10 106 30 108 56 L97 58 C95 36 84 18 66 8 Z'],
  ['W', 'M16.5 60 H91.5 A10.5 10.5 0 0 1 91.5 81 H16.5 A10.5 10.5 0 0 1 16.5 60 Z'],
  ['W', 'M92 62 A12 12 0 1 0 116 62 A12 12 0 1 0 92 62 Z'],
]

function capPixels(columns = 26, rows = 18) {
  const ctx = document.createElement('canvas').getContext('2d')
  const cell = 120 / columns
  const shapes = CAP_SHAPES.map(([letter, path]) => [letter, new Path2D(path)])
  return Array.from({ length: rows }, (_, y) =>
    Array.from({ length: columns }, (_, x) => {
      // Later shapes sit on top of earlier ones.
      const hit = shapes.findLast(([, path]) => ctx.isPointInPath(path, (x + 0.5) * cell, (y + 0.5) * cell))
      return hit ? hit[0] : '.'
    }).join(''),
  )
}

// It sits on the photo, so it moves and tilts with it.
function wearCap() {
  const photo = document.querySelector('.photo')
  if (!photo) return
  const cap = sprite(capPixels())
  cap.className = 'santa-cap'
  cap.setAttribute('aria-hidden', 'true')
  cap.style.cssText = 'position:absolute;z-index:2;left:18.5%;top:-19.5%;width:71%;pointer-events:none;image-rendering:pixelated;filter:drop-shadow(0 4px 4px rgb(0 0 0 / .35))'
  photo.append(cap)
}

// Flakes are wiped from these, so the snow seems to fall behind them and their text stays clear.
const SOLID = '.card, .bars, .stats li, .gh-stats li, .grid article, .nav'

function wipeSnow(ctx) {
  ctx.save()
  ctx.globalCompositeOperation = 'destination-out'
  ctx.fillStyle = '#000'
  for (const el of document.querySelectorAll(SOLID)) {
    const box = el.getBoundingClientRect()
    if (!box.width || box.bottom < 0 || box.top > innerHeight) continue
    ctx.beginPath()
    ctx.roundRect(box.left, box.top, box.width, box.height, parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0)
    ctx.fill()
  }
  ctx.restore()
}

// 0 before `from`, 1 after `to`, easing in and out very gently between.
const ramp = (from, to, value) => {
  const x = Math.min(Math.max((value - from) / (to - from), 0), 1)
  return x * x * x * (x * (x * 6 - 15) + 10)
}

export function addFestive() {
  const today = new Date()
  const season = today.getMonth() === 11 || (today.getMonth() === 0 && today.getDate() <= 6)
  if (!season) return
  wearCap()
  addSnowCaps(document.querySelector('#app'))
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return // cap only: nothing moving

  const canvas = document.createElement('canvas')
  canvas.className = 'festive'
  canvas.setAttribute('aria-hidden', 'true')
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:11;pointer-events:none'
  document.body.append(canvas)
  const ctx = canvas.getContext('2d')

  const soft = softFlake()
  const mist = mistFlake()
  // Each design twice: blue for the pale page, near white for the night one.
  const crystals = CRYSTALS.map((design) => ['#7fade4', '#eaf2ff'].map((color) => crystalFlake(design, color)))
  // Three sizes: [share of all flakes, smallest, range, fall speed, opacity].
  const SIZES = [
    [0.55, 2, 3, 24, 0.6], // small: soft specks
    [0.33, 6, 4, 36, 0.85], // medium
    [0.12, 12, 7, 48, 1], // big
  ]
  const flake = (anywhere) => {
    let pick = Math.random()
    const size = SIZES.find(([share]) => (pick -= share) < 0) ?? SIZES[0]
    const [, smallest, range, speed, alpha] = size
    const isSmall = size === SIZES[0]
    return {
      x: Math.random() * innerWidth,
      y: anywhere ? Math.random() * innerHeight : -40 - Math.random() * 40,
      size: smallest + Math.random() * range,
      speed: speed + Math.random() * 14,
      sway: 8 + Math.random() * 18,
      rate: 0.4 + Math.random() * 0.7,
      phase: Math.random() * 7,
      spin: (Math.random() - 0.5) * 0.9,
      alpha: alpha * (0.4 + Math.random() * 0.6), // some close and bright, some faint
      // A few of the small ones are tiny asterisks rather than specks.
      image: isSmall ? (Math.random() < 0.3 ? crystals.at(-1) : [soft, soft]) : crystals[Math.floor(Math.random() * (crystals.length - 1))],
    }
  }
  let flakes = []
  let gifts = []

  function resize() {
    const ratio = Math.min(devicePixelRatio, 2)
    canvas.width = innerWidth * ratio
    canvas.height = innerHeight * ratio
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    flakes = Array.from({ length: Math.min(180, Math.round(innerWidth / 7)) }, () => flake(true))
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
      if (f.y > innerHeight + 40) flakes[i] = flake(false)
      else if (f.x < -20) f.x += innerWidth + 40
      else if (f.x > innerWidth + 20) f.x -= innerWidth + 40
      // On the way down a flake loses its sharp arms, turns into a soft puff and melts into the page.
      const depth = f.y / innerHeight
      const melt = ramp(0.15, 0.95, depth)
      const alpha = f.alpha * ramp(-0.05, 0.15, depth) * (1 - ramp(0.3, 1.05, depth))
      if (alpha <= 0.01) continue
      const tone = isDark() ? 1 : 0
      const image = f.image[tone]
      ctx.save()
      ctx.translate(f.x + Math.sin(t * f.rate + f.phase) * f.sway, f.y)
      ctx.rotate(t * f.spin + f.phase)
      ctx.globalAlpha = alpha * (1 - melt)
      ctx.drawImage(image, -f.size / 2, -f.size / 2, f.size, f.size)
      const puff = f.size * (1 + melt * 1.2)
      ctx.globalAlpha = alpha * melt
      ctx.drawImage(mist, -puff / 2, -puff / 2, puff, puff)
      ctx.restore()
    }
    wipeSnow(ctx) // before Santa, who still flies in front of everything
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
