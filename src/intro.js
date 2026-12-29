// Opening sequence: warp speed, particles form the name, then burst to reveal the page.
import { isDark } from './themeswitch.js'
import * as THREE from 'three'

const FOV = 50
const COLORS = [0x0a7d3b, 0x00a843, 0x1d5fc4, 0x7a32c9, 0x1f2420]
const WARP = 1.1 // seconds of hyperspace
const FORM = 2.5 // the name is complete
const BURST = 3.3 // hold ends
const END = 4.2

const clamp = (v) => Math.min(1, Math.max(0, v))

// Points covering the letters of the name, in screen pixels around the centre.
function namePoints(name) {
  const lines = innerWidth < 700 ? name.split(' ') : [name]
  const width = Math.min(innerWidth * 0.9, 1000)
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.font = "100px 'Press Start 2P', monospace"
  const size = Math.floor((100 * width) / Math.max(...lines.map((l) => ctx.measureText(l).width)))
  canvas.width = Math.ceil(width)
  canvas.height = Math.ceil(size * 1.2 * lines.length)
  ctx.font = `${size}px 'Press Start 2P', monospace`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#fff'
  lines.forEach((line, i) => ctx.fillText(line, canvas.width / 2, size * 1.2 * (i + 0.5)))
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data
  const points = []
  const step = Math.max(3, Math.round(size / 30))
  for (let y = 0; y < canvas.height; y += step) {
    for (let x = 0; x < canvas.width; x += step) {
      if (data[(y * canvas.width + x) * 4 + 3] > 128) points.push([x - canvas.width / 2, canvas.height / 2 - y])
    }
  }
  return points
}

export function playIntro(name, done) {
  // Skip for reduced motion, and when the visitor arrives part-way down the page.
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || scrollY > 50) return done()
  // Once per visit: a refresh in the same tab goes straight to the page.
  if (sessionStorage.getItem('intro-seen')) return done()

  let renderer
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  } catch {
    return done()
  }

  sessionStorage.setItem('intro-seen', '1')
  const overlay = document.createElement('div')
  overlay.className = 'intro'
  overlay.innerHTML = '<p>Full Stack Developer</p><button type="button">Skip</button>'
  overlay.prepend(renderer.domElement)
  document.body.append(overlay)

  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.setSize(innerWidth, innerHeight)
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(FOV, innerWidth / innerHeight, 1, 6000)
  const eye = innerHeight / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2))
  camera.position.z = eye

  const targets = namePoints(name)
  const count = targets.length + 500 // the extra ones stay as stars
  const color = new THREE.Color()
  const colors = new Float32Array(count * 3)
  const lineColors = new Float32Array(count * 6)
  const particles = Array.from({ length: count }, (_, i) => {
    const angle = Math.random() * Math.PI * 2
    const radius = 60 + Math.random() * Math.max(innerWidth, innerHeight)
    const tone = COLORS[i % COLORS.length]
    color.setHex(isDark() && tone === 0x1f2420 ? 0xe8ecff : tone)
    color.toArray(colors, i * 3)
    color.toArray(lineColors, i * 6)
    color.setHex(isDark() ? 0x080a1a : 0xfaf6e3).toArray(lineColors, i * 6 + 3) // the tail fades into the paper
    return {
      x: Math.cos(angle) * radius,
      y: Math.sin(angle) * radius,
      z: -Math.random() * 3000,
      target: targets[i],
      delay: Math.random() * 0.35,
    }
  })

  const positions = new Float32Array(count * 3)
  const trails = new Float32Array(count * 6)
  const attribute = (array) => new THREE.BufferAttribute(array, 3)
  const dots = new THREE.BufferGeometry()
  dots.setAttribute('position', attribute(positions))
  dots.setAttribute('color', attribute(colors))
  const lines = new THREE.BufferGeometry()
  lines.setAttribute('position', attribute(trails))
  lines.setAttribute('color', attribute(lineColors))
  const points = new THREE.Points(dots, new THREE.PointsMaterial({ size: 3, vertexColors: true, sizeAttenuation: false }))
  const streaks = new THREE.LineSegments(lines, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true }))
  points.frustumCulled = streaks.frustumCulled = false
  scene.add(points, streaks)

  // Shockwave ring that fires with the burst.
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.97, 1, 128),
    new THREE.MeshBasicMaterial({ color: 0x00c950, transparent: true, opacity: 0 }),
  )
  scene.add(ring)

  let finished = false
  function finish() {
    if (finished) return
    finished = true
    renderer.setAnimationLoop(null)
    scene.traverse((o) => {
      o.geometry?.dispose()
      o.material?.dispose()
    })
    renderer.dispose()
    renderer.forceContextLoss()
    overlay.remove()
    for (const type of ['keydown', 'wheel', 'touchstart']) removeEventListener(type, finish)
    done()
  }
  for (const type of ['keydown', 'wheel', 'touchstart']) addEventListener(type, finish, { passive: true })
  overlay.addEventListener('click', finish)

  let start
  renderer.setAnimationLoop((ms) => {
    start ??= ms
    const t = (ms - start) / 1000
    if (t >= END) return finish()

    const burst = clamp((t - BURST) / (END - BURST))
    particles.forEach((p, i) => {
      const travel = Math.min(t, WARP)
      // Fly towards the camera, accelerating, and wrap back to the far end.
      let x = p.x
      let y = p.y
      let z = ((p.z + 900 * travel + 1300 * travel * travel + 3000) % 3300) - 3000
      let tail = t < WARP ? 40 + 300 * travel : 0
      if (p.target) {
        const k = clamp((t - WARP - p.delay) / (FORM - WARP - 0.35))
        const e = 1 - (1 - k) ** 4
        x = THREE.MathUtils.lerp(x, p.target[0], e)
        y = THREE.MathUtils.lerp(y, p.target[1], e)
        z = THREE.MathUtils.lerp(z, Math.sin(t * 5 + p.target[0] * 0.02) * 8, e)
        tail *= 1 - e
      } else if (t > WARP) {
        z += (t - WARP) * 60
        tail = 6
      }
      const scatter = 1 + burst * burst * 5
      x *= scatter
      y *= scatter
      z += burst * burst * (p.target ? 500 + p.delay * 1500 : 900)
      if (burst > 0) tail = burst * 220
      positions.set([x, y, z], i * 3)
      trails.set([x, y, z, x, y, z - tail], i * 6)
    })
    dots.attributes.position.needsUpdate = true
    lines.attributes.position.needsUpdate = true

    // A slight swing while the name holds shows that it has depth.
    camera.position.x = Math.sin(clamp((t - WARP) / (BURST - WARP)) * Math.PI) * 120
    camera.lookAt(0, 0, 0)
    ring.scale.setScalar(1 + burst * Math.max(innerWidth, innerHeight))
    ring.material.opacity = burst ? 1 - burst : 0

    overlay.classList.toggle('named', t > FORM - 0.4 && t < BURST)
    // The black backdrop clears during the burst, revealing the page.
    overlay.style.backgroundColor = `rgb(${isDark() ? '8 10 26' : '250 246 227'} / ${1 - clamp(burst * 1.6)})`
    renderer.domElement.style.opacity = 1 - clamp((burst - 0.6) / 0.4)
    renderer.render(scene, camera)
  })
}
