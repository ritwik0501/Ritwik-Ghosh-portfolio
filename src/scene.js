import { isDark } from './themeswitch.js'
import { createCoder } from './coder.js'
import * as THREE from 'three'
import { LEVEL_COLORS } from './github.js'

const GREEN = 0x00c950
const BLUE = 0x51a2ff
const PURPLE = 0xc27aff
const FOV = 35

const solid = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.2 })
const glow = (color, opacity = 0.5) => new THREE.LineBasicMaterial({ color, transparent: true, opacity })

// Dark details (labels, dots) that must turn pale on the night background.
const inkMaterials = []
function inked(material) {
  inkMaterials.push(material)
  material.color.set(isDark() ? 0xe8ecff : 0x1f2420)
  return material
}
addEventListener('themechange', () => inkMaterials.forEach((m) => m.color.set(isDark() ? 0xe8ecff : 0x1f2420)))

// Without a colour of its own a label follows the theme.
function textSprite(text, color) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 128
  const ctx = canvas.getContext('2d')
  ctx.font = "40px 'Press Start 2P', monospace"
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = color ?? '#fff' // white takes the material's tint
  ctx.fillText(text, 256, 64, 500)
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  const material = new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false })
  return new THREE.Sprite(color ? material : inked(material))
}

// Every actor is modelled in a 2 x 2 box, then scaled to fit its slot on the page.

// Glowing orbit rings and sparks around the flat photo.
function haloActor() {
  const group = new THREE.Group()
  const rings = [[GREEN, 1.02, 1.15, 0.45], [BLUE, 1.12, -1.2, -0.55], [PURPLE, 1.22, 1.35, 1.7]].map(([color, radius, tiltX, tiltZ], i) => {
    const ring = new THREE.Group()
    ring.rotation.set(tiltX, 0, tiltZ)
    ring.add(new THREE.Mesh(new THREE.TorusGeometry(radius, 0.006, 8, 128), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55 })))
    // A comet: one bright head followed by a shrinking tail.
    const comet = Array.from({ length: 14 }, (_, k) => {
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.045 * (1 - k / 16), 12, 8), k ? new THREE.MeshBasicMaterial({ color }) : inked(new THREE.MeshBasicMaterial()))
      ring.add(dot)
      return dot
    })
    group.add(ring)
    return { ring, comet, radius, speed: 1.1 - i * 0.22 }
  })
  return {
    group,
    update(t, pointer) {
      group.rotation.set(-pointer.ny * 0.25, pointer.nx * 0.35, 0)
      rings.forEach(({ ring, comet, radius, speed }, i) => {
        ring.rotation.y = Math.sin(t * 0.4 + i * 2) * 0.35
        comet.forEach((dot, k) => {
          const a = t * speed + i * 2 - k * 0.055
          dot.position.set(Math.cos(a) * radius, Math.sin(a) * radius, 0)
        })
      })
    },
  }
}

// System-architecture graph: services as nodes, packets travelling between them.
function networkActor() {
  const group = new THREE.Group()
  const names = ['Client', 'API', 'Auth', 'Socket', 'Cache', 'DB', 'Docker']
  const points = [
    [-0.95, 0.15, 0], [-0.25, 0.1, 0.3], [0.1, 0.8, -0.2], [0.05, -0.75, 0.1],
    [0.75, 0.45, 0.35], [0.85, -0.25, -0.35], [0.4, 0.05, -0.7],
  ].map((p) => new THREE.Vector3(...p))
  const links = [[0, 1], [1, 2], [1, 3], [1, 4], [1, 5], [3, 5], [4, 5], [1, 6], [6, 5]]
  const geometry = new THREE.IcosahedronGeometry(0.11, 0)
  points.forEach((p, i) => {
    const node = new THREE.Mesh(geometry, solid([GREEN, BLUE, PURPLE][i % 3]))
    node.position.copy(p)
    const label = textSprite(names[i])
    label.scale.set(0.6, 0.15, 1)
    label.position.copy(p).y += 0.2
    group.add(node, label)
  })
  const edges = links.flatMap(([a, b]) => [points[a], points[b]])
  group.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(edges), glow(GREEN, 0.35)))
  const packets = links.map(() => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.028), inked(new THREE.MeshBasicMaterial()))
    group.add(m)
    return m
  })
  return {
    group,
    update(t, pointer) {
      group.rotation.y = Math.sin(t * 0.25) * 0.6 + pointer.nx * 0.3
      packets.forEach((m, i) => m.position.lerpVectors(points[links[i][0]], points[links[i][1]], (t * 0.45 + i * 0.37) % 1))
    },
  }
}

function orbitActor() {
  const group = new THREE.Group()
  const tilt = new THREE.Group()
  tilt.rotation.x = 0.45
  group.add(tilt)
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 1), new THREE.MeshBasicMaterial({ color: GREEN, wireframe: true }))
  tilt.add(core)
  let planets = []

  function setSkills(list) {
    planets.forEach(({ holder }) => {
      tilt.remove(holder)
      holder.traverse((o) => {
        o.geometry?.dispose()
        o.material?.map?.dispose()
        o.material?.dispose()
      })
    })
    planets = list.map(([name, level], i) => {
      const radius = 0.5 + (i % 3) * 0.22
      const holder = new THREE.Group()
      const ball = new THREE.Mesh(new THREE.SphereGeometry(level / 1000, 24, 16), solid([GREEN, BLUE, PURPLE][i % 3]))
      const label = textSprite(name)
      label.scale.set(0.72, 0.18, 1)
      label.position.y = level / 1000 + 0.1
      holder.add(ball, label)
      const circle = new THREE.EllipseCurve(0, 0, radius, radius).getPoints(96).map((p) => new THREE.Vector3(p.x, 0, p.y))
      const path = new THREE.Line(new THREE.BufferGeometry().setFromPoints(circle), glow(0x1f2420, 0.18))
      tilt.add(holder, path)
      return { holder, path, radius, phase: (i / list.length) * Math.PI * 2 }
    })
  }

  // Orbit paths are removed together with their planets.
  const reset = (list) => {
    planets.forEach(({ path }) => {
      tilt.remove(path)
      path.geometry.dispose()
      path.material.dispose()
    })
    setSkills(list)
  }

  return {
    group,
    setSkills: reset,
    update(t, pointer) {
      group.rotation.y = pointer.nx * 0.3
      core.rotation.set(t * 0.3, t * 0.4, 0)
      planets.forEach(({ holder, radius, phase }) => {
        const a = phase + t * 0.3
        holder.position.set(Math.cos(a) * radius, 0, Math.sin(a) * radius)
      })
    },
  }
}

function chatActor() {
  const group = new THREE.Group()
  const bubbles = [[-0.3, 0.35, GREEN, 1], [0.35, -0.35, BLUE, -1]].map(([x, y, color, side]) => {
    const g = new THREE.Group()
    const w = 0.55, h = 0.32, r = 0.2
    const shape = new THREE.Shape()
      .moveTo(-w + r, -h)
      .lineTo(w - r, -h).quadraticCurveTo(w, -h, w, -h + r)
      .lineTo(w, h - r).quadraticCurveTo(w, h, w - r, h)
      .lineTo(-w + r, h).quadraticCurveTo(-w, h, -w, h - r)
      .lineTo(-w, -h + r).quadraticCurveTo(-w, -h, -w + r, -h)
    const body = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.16, bevelSize: 0.04, bevelThickness: 0.04 }), solid(color))
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.3, 3), solid(color))
    tail.position.set(-0.35 * side, -h - 0.08, 0.08)
    tail.rotation.z = Math.PI + 0.5 * side
    const dots = [-0.22, 0, 0.22].map((dx) => {
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.065), solid(0xffffff))
      dot.position.set(dx, 0, 0.23)
      g.add(dot)
      return dot
    })
    g.add(body, tail)
    g.position.set(x, y, 0)
    group.add(g)
    return { g, y, dots, side }
  })
  return {
    group,
    update(t) {
      group.rotation.y = Math.sin(t * 0.7) * 0.35
      bubbles.forEach(({ g, y, dots, side }) => {
        g.position.y = y + Math.sin(t * 1.6 + side) * 0.05
        dots.forEach((d, i) => (d.position.y = Math.max(0, Math.sin(t * 5 - i * 0.8 + side)) * 0.07))
      })
    },
  }
}

function coursesActor() {
  const group = new THREE.Group()
  const books = [GREEN, BLUE, PURPLE].map((color, i) => {
    const book = new THREE.Group()
    const cover = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.26, 0.85), solid(color))
    const pages = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.18, 0.86), solid(0xf1f5f9))
    pages.position.set(0.05, 0, 0.01)
    book.add(cover, pages)
    book.position.y = -0.55 + i * 0.3
    group.add(book)
    return book
  })
  const cap = new THREE.Group()
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.05, 0.8), solid(0x334155))
  board.rotation.y = Math.PI / 4
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.2, 24), solid(0x334155))
  base.position.y = -0.11
  cap.add(board, base)
  group.add(cap)
  return {
    group,
    update(t) {
      group.rotation.set(0.3, t * 0.45, 0)
      books.forEach((b, i) => (b.rotation.y = Math.sin(t + i * 2) * 0.18))
      cap.position.y = 0.6 + Math.sin(t * 2) * 0.07
    },
  }
}

function ticketActor() {
  const group = new THREE.Group()
  const shape = new THREE.Shape()
    .moveTo(-0.95, -0.5)
    .lineTo(0.95, -0.5).lineTo(0.95, -0.14)
    .absarc(0.95, 0, 0.14, -Math.PI / 2, Math.PI / 2, true)
    .lineTo(0.95, 0.5).lineTo(-0.95, 0.5).lineTo(-0.95, 0.14)
    .absarc(-0.95, 0, 0.14, Math.PI / 2, -Math.PI / 2, true)
  group.add(new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: false }), solid(GREEN)))
  for (const [z, turn] of [[0.1, 0], [-0.02, Math.PI]]) {
    const label = textSprite('BOOKED · A12', '#04210f')
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(1.4, 0.35),
      new THREE.MeshBasicMaterial({ map: label.material.map, transparent: true }),
    )
    face.position.z = z
    face.rotation.y = turn
    group.add(face)
  }
  return {
    group,
    update(t) {
      group.rotation.set(Math.sin(t * 0.8) * 0.25, Math.sin(t * 0.6) * 0.7, 0.15)
    },
  }
}

function globeActor() {
  const group = new THREE.Group()
  const spin = new THREE.Group()
  group.add(spin)
  const onSphere = (lat, lon, r = 1) =>
    new THREE.Vector3().setFromSphericalCoords(r, THREE.MathUtils.degToRad(90 - lat), THREE.MathUtils.degToRad(lon))

  const dots = []
  for (let i = 0; i < 1400; i++) {
    const y = 1 - (i / 1399) * 2
    const r = Math.sqrt(1 - y * y)
    const a = i * 2.39996
    dots.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r))
  }
  spin.add(new THREE.Points(new THREE.BufferGeometry().setFromPoints(dots), new THREE.PointsMaterial({ color: 0x2f7d54, size: 2.4, sizeAttenuation: false })))

  const home = onSphere(23, 88)
  const marker = new THREE.Mesh(new THREE.SphereGeometry(0.05), new THREE.MeshBasicMaterial({ color: GREEN }))
  marker.position.copy(home)
  const label = textSprite('West Bengal')
  label.scale.set(0.8, 0.2, 1)
  label.position.copy(home).multiplyScalar(1.2)
  spin.add(marker, label)

  const arcs = [[51, 0], [40, -74], [1, 104], [35, 139], [-34, 151], [25, 55]].map(([lat, lon]) => {
    const end = onSphere(lat, lon)
    const mid = home.clone().add(end).normalize().multiplyScalar(1 + home.distanceTo(end) * 0.35)
    const curve = new THREE.QuadraticBezierCurve3(home, mid, end)
    spin.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(48)), glow(BLUE)))
    const packet = new THREE.Mesh(new THREE.SphereGeometry(0.022), inked(new THREE.MeshBasicMaterial()))
    spin.add(packet)
    return { curve, packet }
  })

  return {
    group,
    update(t, pointer) {
      group.rotation.x = 0.35
      // Sway around the angle that keeps India facing the viewer.
      spin.rotation.y = -THREE.MathUtils.degToRad(88) + Math.sin(t * 0.25) * 0.9 + pointer.nx * 0.4
      arcs.forEach(({ curve, packet }, i) => curve.getPoint((t * 0.3 + i * 0.17) % 1, packet.position))
    },
  }
}

// The contribution graph as a city: one tower per day, taller for busier days.
function skylineActor() {
  const group = new THREE.Group()
  const city = new THREE.Group()
  group.add(city)
  const coder = createCoder()
  coder.group.scale.setScalar(0.34) // about four days of the graph tall
  coder.group.visible = false // until there is a graph to sit on
  city.add(coder.group)
  const box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0) // grows upwards from the floor
  let towers = []
  let weeks = 53
  let born = null

  function setDays(days, offset) {
    const max = Math.max(1, ...days.map((d) => d.count))
    weeks = Math.ceil((days.length + offset) / 7)
    towers = days.map((day, i) => {
      const week = Math.floor((i + offset) / 7)
      const material = solid(LEVEL_COLORS[day.level])
      material.emissive.set(LEVEL_COLORS[day.level])
      material.emissiveIntensity = day.level ? 0.35 : 0
      const mesh = new THREE.Mesh(box, material)
      mesh.position.set(week - (weeks - 1) / 2, 0, ((i + offset) % 7) - 3)
      city.add(mesh)
      // Square root keeps quiet days visible next to the busiest one.
      return { mesh, week, height: day.count ? 1 + Math.sqrt(day.count / max) * 9 : 0.25 }
    })
    // Front corner of the graph, at the newest week.
    coder.group.position.set((weeks - 1) / 2 - 1.5, 0.25, 3.5)
    coder.group.visible = true
  }

  return {
    group,
    setDays,
    update(t, pointer, slot) {
      // This actor is wide, so it sizes itself to the slot's width instead of the square box.
      const width = Math.min(slot.width * 0.92, 1000)
      city.scale.setScalar(width / weeks / group.scale.x)
      city.rotation.set(0.62, -0.28 + pointer.nx * 0.22 + Math.sin(t * 0.3) * 0.06, 0, 'XYZ')
      city.position.y = -0.25
      if (!towers.length) return
      born ??= t
      coder.update(t)
      for (const { mesh, week, height } of towers) {
        // Towers rise in a sweep from the oldest week, then a gentle wave runs across them.
        const p = clamp01((t - born - week * 0.025) / 0.8)
        const wave = 1 + Math.sin(t * 2.2 - week * 0.3) * 0.08
        mesh.scale.set(0.78, Math.max(0.05, height * (1 - (1 - p) ** 3) * wave), 0.78)
      }
    },
  }
}

const clamp01 = (v) => Math.min(1, Math.max(0, v))

export function createScene(canvas) {
  let renderer
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  } catch {
    return null // No WebGL: the page still works, with the plain avatar image.
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 10000)
  scene.add(new THREE.AmbientLight(0xffffff, 1.4))
  const key = new THREE.DirectionalLight(0xffffff, 2)
  key.position.set(1, 1, 2)
  scene.add(key)

  const actors = {
    portrait: haloActor(),
    network: networkActor(),
    orbit: orbitActor(),
    chat: chatActor(),
    courses: coursesActor(),
    ticket: ticketActor(),
    globe: globeActor(),
    skyline: skylineActor(),
  }
  const slots = Object.entries(actors).map(([name, actor]) => {
    scene.add(actor.group)
    return [document.querySelector(`[data-actor="${name}"]`), actor]
  })

  const pointer = { x: 1e6, y: 1e6, nx: 0, ny: 0 }
  window.addEventListener('pointermove', (e) => {
    pointer.x = e.clientX - innerWidth / 2
    pointer.y = innerHeight / 2 - e.clientY
    pointer.nx = (e.clientX / innerWidth) * 2 - 1
    pointer.ny = 1 - (e.clientY / innerHeight) * 2
  })

  function resize() {
    renderer.setSize(innerWidth, innerHeight, false)
    camera.aspect = innerWidth / innerHeight
    // At this distance one world unit on the z = 0 plane equals one CSS pixel.
    camera.position.z = innerHeight / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2))
    camera.updateProjectionMatrix()
  }
  window.addEventListener('resize', resize)
  resize()

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  renderer.setAnimationLoop((ms) => {
    // With reduced motion, hold the scene still.
    const t = still ? 10 : ms / 1000
    for (const [slot, actor] of slots) {
      const box = slot.getBoundingClientRect()
      actor.group.visible = box.bottom > -100 && box.top < innerHeight + 100
      if (!actor.group.visible) continue
      actor.group.position.set(box.left + box.width / 2 - innerWidth / 2, innerHeight / 2 - box.top - box.height / 2, 0)
      actor.group.scale.setScalar(Math.min(box.width, box.height) / 2.3)
      actor.update(t, pointer, box)
    }
    renderer.render(scene, camera)
  })

  return { setSkills: actors.orbit.setSkills, setActivity: actors.skyline.setDays }
}
