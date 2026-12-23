// A pixel pet goat. It trots after the pointer, runs to eat the carrots dropped by
// your clicks, enjoys being stroked, naps when ignored, and backflips when spoiled.
const SCALE = 4
const LINES = ['meh!', 'feed me code', 'git push? meh.', 'hire my human!', '*chews CSS*']

// H horn, W coat, S shade, E eye, N nose, P ear, B beard, L leg/hoof. The goat faces right.
const BODY = [
  '............H..H..',
  '...........H..H...',
  '...........HWWW...',
  '..........PPWEWW..',
  'W..........PWWWWN.',
  '.W.........WWWWWW.',
  '..WWWWWWWWWWWW.BB.',
  '..WWWWWWWWWWWW..B.',
  '..WWWWWWWWWWWS....',
  '..SWWWWWWWWWSS....',
]
const LEGS = [
  ['...W.W....W.W.....', '...W.W....W.W.....', '...L.L....L.L.....'],
  ['...W..W..W..W.....', '..W....W.W...W....', '..L....L.L...L....'],
]
const PALETTE = { H: '#a8792f', W: '#ffffff', S: '#d9d2c0', E: '#1f2420', N: '#e88a86', P: '#e8b4a0', B: '#cfc6b0', L: '#4a3f35' }
const OUTLINE = '#1f2420'

// Turns the letter maps into one outlined frame.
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
      ctx.fillStyle = edge ? OUTLINE : PALETTE[rows[y][x]]
      ctx.fillRect((x + 1) * SCALE, (y + 1) * SCALE, SCALE, SCALE)
    }
  }
  return canvas
}

const quiet = () => localStorage.getItem('muted') !== '0' // off unless turned on
let audioContext
function getAudio() {
  audioContext ??= new AudioContext()
  audioContext.resume()
  return audioContext
}

// One short blip; used for the crunch of eating and the purr of being stroked.
function blip(frequency, length, loudness, type, delay = 0) {
  if (quiet()) return
  const audio = getAudio()
  const start = audio.currentTime + delay
  const tone = audio.createOscillator()
  const volume = audio.createGain()
  tone.type = type
  tone.frequency.setValueAtTime(frequency, start)
  tone.frequency.exponentialRampToValueAtTime(frequency / 2, start + length)
  volume.gain.setValueAtTime(loudness, start)
  volume.gain.exponentialRampToValueAtTime(0.0001, start + length)
  tone.connect(volume).connect(audio.destination)
  tone.start(start)
  tone.stop(start + length)
}
const crunch = () => [0, 0.13, 0.26].forEach((delay) => blip(190, 0.07, 0.1, 'square', delay))
const purr = () => [0, 0.08, 0.16].forEach((delay) => blip(150, 0.07, 0.07, 'triangle', delay))

// "Mahhh": two detuned voices through mouth-shaped filters. The lips are closed for
// the m, then open for the ahh, while pitch and loudness tremble together like a goat.
function bleat() {
  if (quiet()) return
  const audio = getAudio()
  const now = audio.currentTime
  const length = 0.95 + Math.random() * 0.35
  const pitch = 0.9 + Math.random() * 0.2 // no two calls sound quite the same
  const open = now + 0.13

  const source = audio.createGain()
  const lips = audio.createBiquadFilter()
  const tremolo = audio.createGain()
  const volume = audio.createGain()
  const wobble = audio.createOscillator()
  wobble.frequency.setValueAtTime(9, now)
  wobble.frequency.linearRampToValueAtTime(13, now + length) // the quaver speeds up

  const voices = [['sawtooth', 1, 0.6], ['square', 1.008, 0.25]].map(([type, detune, level]) => {
    const voice = audio.createOscillator()
    const mix = audio.createGain()
    const depth = audio.createGain()
    const base = 400 * pitch * detune
    voice.type = type
    voice.frequency.setValueAtTime(base * 0.85, now)
    voice.frequency.linearRampToValueAtTime(base * 1.15, now + 0.25)
    voice.frequency.linearRampToValueAtTime(base * 0.8, now + length)
    mix.gain.value = level
    depth.gain.value = 45
    wobble.connect(depth).connect(voice.frequency)
    voice.connect(mix).connect(source)
    return voice
  })

  // Closed mouth: muffled and humming. It opens quickly into the vowel.
  lips.type = 'lowpass'
  lips.frequency.setValueAtTime(320, now)
  lips.frequency.setValueAtTime(320, open - 0.03)
  lips.frequency.exponentialRampToValueAtTime(5000, open + 0.06)
  source.connect(lips)

  // Breath noise gives the throat its rasp.
  const noise = audio.createBufferSource()
  noise.buffer = audio.createBuffer(1, Math.ceil(audio.sampleRate * length), audio.sampleRate)
  noise.buffer.getChannelData(0).forEach((_, i, data) => (data[i] = Math.random() * 2 - 1))
  const breath = audio.createGain()
  breath.gain.value = 0.3
  noise.connect(breath).connect(source)

  // Nasal resonances that slide from "aa" towards a goaty "eh".
  for (const [from, to, q, level] of [[950, 750, 5, 0.9], [1600, 1950, 8, 1], [2900, 3000, 9, 0.6]]) {
    const formant = audio.createBiquadFilter()
    const mix = audio.createGain()
    formant.type = 'bandpass'
    formant.frequency.setValueAtTime(from, open)
    formant.frequency.linearRampToValueAtTime(to, now + length)
    formant.Q.value = q
    mix.gain.value = level
    lips.connect(formant).connect(mix).connect(tremolo)
  }
  const hum = audio.createGain()
  hum.gain.setValueAtTime(0.35, now)
  hum.gain.linearRampToValueAtTime(0.05, open + 0.06)
  lips.connect(hum).connect(tremolo)

  const swing = audio.createGain()
  swing.gain.setValueAtTime(0, now)
  swing.gain.linearRampToValueAtTime(0.85, open + 0.15) // deep enough to stutter
  wobble.connect(swing).connect(tremolo.gain)

  volume.gain.setValueAtTime(0.0001, now)
  volume.gain.exponentialRampToValueAtTime(0.3, now + 0.07)
  volume.gain.exponentialRampToValueAtTime(0.75, open + 0.08)
  volume.gain.setValueAtTime(0.75, now + length - 0.35)
  volume.gain.exponentialRampToValueAtTime(0.0001, now + length)
  tremolo.connect(volume).connect(audio.destination)

  for (const node of [...voices, wobble, noise]) {
    node.start(now)
    node.stop(now + length)
  }
}

const CARROT = ['..GG.G', '...GG.', '..OOG.', '.OOO..', 'OOO...', 'OO....']

function carrot() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = CARROT.length * SCALE
  const ctx = canvas.getContext('2d')
  CARROT.forEach((row, y) => [...row].forEach((cell, x) => {
    if (cell === '.') return
    ctx.fillStyle = cell === 'G' ? '#0a7d3b' : '#e8701a'
    ctx.fillRect(x * SCALE, y * SCALE, SCALE, SCALE)
  }))
  canvas.className = 'snack'
  return canvas
}

export function addPet() {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const frames = LEGS.map((legs) => sprite([...BODY, ...legs]))
  // Same goat with its eye shut, for blinking, napping and being stroked.
  const shut = sprite([...BODY.map((row) => row.replace('E', 'S')), ...LEGS[0]])

  const pet = document.createElement('button')
  pet.type = 'button'
  pet.className = 'pet'
  pet.setAttribute('aria-label', 'Pet the goat')
  pet.innerHTML = '<span class="pet-say" aria-live="polite"></span><canvas></canvas>'
  document.body.append(pet)
  const canvas = pet.querySelector('canvas')
  const bubble = pet.querySelector('.pet-say')
  canvas.width = frames[0].width
  canvas.height = frames[0].height
  const ctx = canvas.getContext('2d')

  let x = 20
  let target = 20
  let facing = 1
  let jump = 0
  let flip = false
  let land = 0
  let chewing = 0
  let stroked = 0
  let strokeDistance = 0
  let busy = performance.now() // last time anything happened, for napping
  let line = 0
  let eaten = 0
  let streak = 0
  let petted = 0
  let hush
  let snacks = []

  const show = (image) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(image, 0, 0)
  }
  show(frames[0])

  function say(text) {
    bubble.textContent = text
    pet.classList.add('talking')
    clearTimeout(hush)
    hush = setTimeout(() => pet.classList.remove('talking'), 1600)
  }

  // Hearts, dust and sleepy z's: little marks that float off and remove themselves.
  function puff(symbol, kind, spread, count = 1) {
    for (let i = 0; i < count; i++) {
      const mark = document.createElement('i')
      mark.textContent = symbol
      mark.className = kind
      mark.style.setProperty('--x', `${(i - (count - 1) / 2) * spread}px`)
      mark.style.animationDelay = `${i * 0.06}s`
      mark.addEventListener('animationend', () => mark.remove())
      pet.append(mark)
    }
  }

  pet.addEventListener('click', () => {
    const now = performance.now()
    streak = now - petted < 900 ? streak + 1 : 1
    petted = busy = now
    flip = streak % 3 === 0 // three quick pets earn a backflip
    jump = 0.0001
    bleat()
    say(flip ? 'WHEEE!' : LINES[line++ % LINES.length])
    puff('\u2665', 'heart', 16, flip ? 9 : 5)
  })

  // Every so often the goat calls out on its own. Browsers only allow sound
  // after the visitor has clicked or pressed something on the page.
  function callOut() {
    setTimeout(() => {
      if (!document.hidden && navigator.userActivation?.hasBeenActive) {
        bleat()
        say('mahhh!')
      }
      callOut()
    }, 9000 + Math.random() * 14000)
  }
  callOut()

  if (calm) return

  addEventListener('pointermove', (e) => {
    target = e.clientX - canvas.width / 2
    busy = performance.now()
  })

  // Stroking: rub the pointer back and forth over the goat.
  pet.addEventListener('pointermove', (e) => {
    strokeDistance += Math.abs(e.movementX) + Math.abs(e.movementY)
    if (strokeDistance < 90) return
    strokeDistance = 0
    stroked = 0.9
    purr()
    puff('\u2665', 'heart', 0)
    say('prrr...')
  })

  // Every click on the page drops a carrot at the bottom for the goat.
  addEventListener('click', (e) => {
    if (e.detail === 0 || e.target.closest('.intro, .pet, a, button')) return
    const at = Math.max(30, Math.min(e.clientX, innerWidth - 170))
    const node = carrot()
    node.style.left = `${at - 12}px`
    node.style.setProperty('--fall', `${e.clientY - innerHeight + 30}px`)
    document.body.append(node)
    snacks.push({ at, node, ready: performance.now() + 450 })
    if (snacks.length > 4) snacks.shift().node.remove()
    busy = performance.now()
  })

  let last = 0
  let nextZ = 0
  function tick(now) {
    const dt = Math.min((now - last) / 1000, 0.05)
    last = now
    const snack = snacks[0]
    const limit = innerWidth - canvas.width - 130 // clear of the sound button
    // The mouth is at the front, so aim to put the front end over the carrot.
    const goal = snack
      ? snack.at - (snack.at > x + canvas.width / 2 ? canvas.width - 12 : 12)
      : Math.max(8, Math.min(target, limit))
    const gap = goal - x
    const still = chewing > 0 || stroked > 0
    const walking = !still && Math.abs(gap) > (snack ? 3 : 40)
    if (walking) {
      facing = Math.sign(gap)
      const speed = snack ? 320 : 150 // hurries for food
      x += facing * Math.min(speed * dt, Math.abs(gap))
      if (snack && Math.random() < dt * 9) puff('\u25aa', 'dust', -facing * 20)
      busy = now
    }

    if (snack && !walking && !chewing && now > snack.ready && Math.abs(gap) <= 3) {
      chewing = 0.6
      crunch()
    }
    if (chewing) {
      chewing = Math.max(0, chewing - dt)
      if (!chewing && snacks.length) {
        snacks.shift().node.remove()
        eaten++
        puff('\u2665', 'heart', 18, 3)
        if (eaten % 5 === 0) {
          say('*BURP*')
          bleat()
        } else say(`yum! x${eaten}`)
      }
    }
    stroked = Math.max(0, stroked - dt)

    if (jump) {
      jump += dt
      if (jump >= (flip ? 0.75 : 0.5)) {
        jump = 0
        flip = false
        land = 0.22
        puff('\u25aa', 'dust', 22, 4)
      }
    }
    const p = jump / (flip ? 0.75 : 0.5)
    const height = jump ? Math.sin(p * Math.PI) * (flip ? 100 : 46) : 0

    // Squash on landing, stretch in the air, bounce while chewing, breathe at rest.
    land = Math.max(0, land - dt)
    const squash = land ? Math.sin((land / 0.22) * Math.PI) * 0.25 : 0
    const asleep = !snack && !jump && now - busy > 12000
    const breathe = Math.sin(now / (asleep ? 600 : 300)) * 0.02
    const sx = 1 + squash - (jump && !flip ? 0.08 : 0)
    const sy = 1 - squash + (jump && !flip ? 0.1 : 0) + breathe - (asleep ? 0.12 : 0)
    const nod = chewing ? 8 + Math.sin(now / 45) * 7 : stroked ? -6 : 0
    const spin = flip && jump ? -360 * p : 0

    const blink = now % 3200 < 130
    show(walking ? frames[Math.floor(now / (snack ? 80 : 160)) % 2] : asleep || stroked || blink ? shut : frames[0])
    if (asleep && now > nextZ) {
      nextZ = now + 900
      puff('z', 'sleep', 30)
    }
    pet.style.translate = `${x}px ${-height}px`
    canvas.style.transform = `scale(${facing * sx}, ${sy}) rotate(${nod + spin}deg)`
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}
