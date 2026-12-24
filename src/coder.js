// A small voxel version of Ritwik, sitting on the front edge of the contribution graph, coding.
import * as THREE from 'three'

const HAIR = '#1b1411'
const SKIN = '#dc9d70'
const BEARD = '#33211a'
const NOSE = '#c98659'
const WHITE = '#fff6ee'
const SHIRT = '#cf332e'
const JEANS = '#31508a'
const SHOE = '#23282a'
const METAL = '#aab4c2'
const GLOW = '#4dff9a'

const cube = new THREE.BoxGeometry(1, 1, 1)
const materials = new Map()
function material(color, glow = 0.18) {
  const key = color + glow
  if (!materials.has(key)) materials.set(key, new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: glow, roughness: 0.75 }))
  return materials.get(key)
}

function block(parent, color, size, position, glow) {
  const mesh = new THREE.Mesh(cube, material(color, glow))
  mesh.scale.set(...size)
  mesh.position.set(...position)
  parent.add(mesh)
  return mesh
}

function buildHead() {
  const head = new THREE.Group()
  block(head, SKIN, [2.8, 2.8, 2.6], [0, 1.5, 0])

  for (const side of [-1, 1]) {
    block(head, SKIN, [0.3, 0.7, 0.6], [side * 1.52, 1.5, 0]) // ear
    block(head, WHITE, [0.75, 0.5, 0.1], [side * 0.68, 1.75, 1.32], 0.35) // eye
    block(head, HAIR, [0.4, 0.5, 0.1], [side * 0.6, 1.75, 1.38])
    block(head, WHITE, [0.14, 0.14, 0.05], [side * 0.53, 1.87, 1.45], 0.8) // glint
    block(head, HAIR, [0.9, 0.22, 0.14], [side * 0.68, 2.24, 1.34]) // eyebrow
    block(head, BEARD, [0.3, 1.5, 1.5], [side * 1.4, 0.75, 0.55]) // beard along the jaw
    block(head, BEARD, [0.55, 0.85, 0.2], [side * 1.12, 0.6, 1.3])
    block(head, HAIR, [0.34, 1.1, 2.1], [side * 1.45, 2.45, -0.25]) // short sides
  }
  block(head, NOSE, [0.42, 0.7, 0.35], [0, 1.35, 1.42])
  block(head, BEARD, [1.5, 0.28, 0.2], [0, 0.88, 1.38]) // moustache
  block(head, WHITE, [0.8, 0.22, 0.1], [0, 0.62, 1.33], 0.35) // smile
  block(head, BEARD, [2.6, 0.55, 0.3], [0, 0.22, 1.28]) // chin

  block(head, HAIR, [3.1, 0.6, 2.9], [0, 3.1, -0.05])
  block(head, HAIR, [3.1, 2.3, 0.7], [0, 1.95, -1.35])
  block(head, HAIR, [2.95, 0.4, 0.35], [0, 2.85, 1.25]) // hairline
  block(head, HAIR, [2.7, 0.6, 1.9], [0.1, 3.65, 0.35]) // swept-up quiff
  block(head, HAIR, [1.8, 0.5, 1.2], [0.4, 4.15, 0.7])
  return head
}

// Built in voxels, facing +z, with the seat at the origin so the legs hang below it.
export function createCoder() {
  const group = new THREE.Group()
  const hands = []

  for (const side of [-1, 1]) {
    block(group, JEANS, [1.3, 1.2, 3.2], [side * 0.8, 0.6, 1.4])
    block(group, JEANS, [1.2, 2.8, 1.2], [side * 0.8, -1, 2.9])
    block(group, SHOE, [1.3, 0.8, 1.8], [side * 0.8, -2.7, 3.2])
    block(group, SHIRT, [0.9, 2.6, 1.1], [side * 2.15, 3.5, 0.2])
    block(group, SHIRT, [0.9, 0.9, 2.2], [side * 1.85, 2.4, 1.3])
    hands.push(block(group, SKIN, [0.8, 0.6, 0.8], [side * 1.2, 2, 2.5]))
  }

  block(group, SHIRT, [3.4, 3.8, 2], [0, 3, 0])
  block(group, SKIN, [1.2, 0.8, 1.2], [0, 5.2, 0])
  const head = buildHead()
  head.position.y = 5.35
  head.scale.setScalar(1.15) // a slightly big head keeps the face readable when tiny
  group.add(head)

  // Laptop on the lap, the screen facing its owner and a lit logo on the back.
  block(group, METAL, [3.4, 0.3, 2.1], [0, 1.4, 2.6])
  const lid = new THREE.Group()
  lid.position.set(0, 1.5, 3.6)
  lid.rotation.x = 0.28
  block(lid, METAL, [3.4, 2.2, 0.25], [0, 1.1, 0])
  block(lid, GLOW, [3, 1.8, 0.05], [0, 1.1, -0.16], 0.9)
  block(lid, GLOW, [0.7, 0.7, 0.05], [0, 1.1, 0.16], 0.9)
  group.add(lid)

  // Bits of code drifting up from the screen.
  const bits = [0, 1, 2].map(() => block(group, GLOW, [0.45, 0.45, 0.45], [0, 0, 0], 0.7))

  group.rotation.y = 0.95 // turned so the profile and the laptop both show

  return {
    group,
    update(t) {
      // Mostly facing you, glancing down at the screen now and then.
      const glance = Math.max(0, Math.sin(t * 0.7)) ** 3
      head.rotation.set(glance * 0.3, -0.85 + glance * 0.55, 0)
      hands.forEach((hand, i) => (hand.position.y = 2 + Math.max(0, Math.sin(t * 13 + i * Math.PI)) * 0.4))
      bits.forEach((bit, i) => {
        const p = (t * 0.45 + i / 3) % 1
        bit.position.set((i - 1) * 1.1, 4 + p * 5, 3.4)
        bit.scale.setScalar(0.5 * Math.sin(p * Math.PI))
      })
    },
  }
}
