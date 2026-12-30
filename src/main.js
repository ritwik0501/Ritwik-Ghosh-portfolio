import './styles.css'
import { profile, stats, skills, projects } from './content.js'
import { createScene } from './scene.js'
import { playIntro } from './intro.js'
import { enableCodeRain } from './coderain.js'
import { loadActivity } from './github.js'
import { polish, countUp } from './polish.js'
import { startDots } from './dots.js'
import { addPet } from './pet.js'
import { addFestive } from './festive.js'
import { addThemeSwitch } from './themeswitch.js'

const external = 'target="_blank" rel="noreferrer"'
const heading = (plain, accent, sub) =>
  `<header class="heading"><h2>${plain} <span>${accent}</span></h2><p>${sub}</p></header>`

document.querySelector('#app').innerHTML = `
  <section class="hero">
    <div class="portrait" data-actor="portrait">
      <div class="photo"><img src="${profile.avatar}" alt="${profile.name}" /></div>
    </div>
    <p class="badge"><i></i>${profile.availability}</p>
    <h1>${profile.name}</h1>
    <p class="role">${profile.title}</p>
    <p class="tagline">${profile.tagline}</p>
    <ul class="stats">${stats.map(([n, label]) => `<li><b>${n}</b>${label}</li>`).join('')}</ul>
    <div class="actions">
      <a class="btn primary" href="${profile.linkedin}" ${external}>Get In Touch</a>
      <a class="btn" href="${profile.resume}" ${external}>Download Resume</a>
    </div>
    <ul class="meta">
      <li>${profile.location}</li>
      <li><a href="mailto:${profile.email}">${profile.email}</a></li>
      <li><a href="tel:+${profile.phoneIntl}">${profile.phone}</a></li>
    </ul>
  </section>

  <section>
    ${heading('About', 'Me', 'How I think and what I build')}
    <div class="split">
      <div>
        <p class="bio">${profile.bio}</p>
        <ul class="chips"><li>Techno-curious</li><li>Problem Solver</li><li>Pixel Perfectionist</li></ul>
        <p class="socials">
          <a href="${profile.github}" ${external}>GitHub</a>
          <a href="${profile.linkedin}" ${external}>LinkedIn</a>
        </p>
      </div>
      <div class="slot" data-actor="network"></div>
    </div>
    <pre class="card code"><code><em>const</em> developer = {
  name: <s>'${profile.name}'</s>,
  title: <s>'${profile.title}'</s>,
  location: <s>'${profile.location}'</s>,
  available: <em>true</em>,
  skills: [<s>'React'</s>, <s>'Node.js'</s>, <s>'Docker'</s>],
  passion: <s>'Scalable System'</s>
}</code></pre>
  </section>

  <section>
    ${heading('My', 'Skills', 'Technologies and tools I use to bring ideas to life')}
    <div class="tabs">
      ${Object.keys(skills).map((k) => `<button type="button" data-tab="${k}">${k}</button>`).join('')}
    </div>
    <div class="split">
      <div class="slot" data-actor="orbit"></div>
      <ul class="bars"></ul>
    </div>
  </section>

  <section>
    ${heading('My', 'Projects', 'A showcase of my recent work and creative solutions')}
    <div class="grid">
      ${projects.map((p) => `
        <article class="card">
          <div class="slot small" data-actor="${p.model}"></div>
          <small>${p.category}</small>
          <h3>${p.title}</h3>
          <p>${p.description}</p>
          <ul class="chips">${p.tech.map((t) => `<li>${t}</li>`).join('')}</ul>
          ${p.code ? `<a class="btn" href="${p.code}" ${external}>View Code</a>` : ''}
        </article>`).join('')}
    </div>
    <p class="center"><a class="btn" href="${profile.github}" ${external}>View All Projects</a></p>
  </section>

  <section class="github">
    ${heading('GitHub', 'Activity', 'My last year of contributions, live from my profile')}
    <div class="gh-body">
      <ul class="gh-stats"></ul>
      <div class="gh-skyline" data-actor="skyline"></div>
      <div class="card gh-map">
        <div class="gh-scroll"><div class="gh-grid"></div></div>
        <p class="gh-legend">Less <i></i><i></i><i></i><i></i><i></i> More</p>
      </div>
    </div>
    <p class="center"><a class="btn" href="${profile.github}" ${external}>Open GitHub Profile</a></p>
  </section>

  <section class="contact">
    ${heading("Let's Work", 'Together', "Ready to bring your ideas to life? Let's discuss your next project and create something amazing together.")}
    <div class="slot" data-actor="globe"></div>
    <h3>Ready to Start a Project?</h3>
    <p>I'm currently available for new projects. Let's discuss how we can work together to achieve your goals.</p>
    <div class="actions">
      <a class="btn primary" href="https://wa.me/${profile.phoneIntl}" ${external}>Send Message</a>
      <a class="btn" href="tel:+${profile.phoneIntl}">Schedule Call</a>
    </div>
    <ul class="meta"><li>Quick Response</li><li>Free Consultation</li><li>Flexible Rates</li></ul>
  </section>
`

// The 3D labels and intro draw text on canvases, so wait (briefly) for the font first.
await Promise.race([
  document.fonts.load("40px 'Press Start 2P'"),
  new Promise((resolve) => setTimeout(resolve, 2000)),
]).catch(() => {})

startDots()
const scene = createScene(document.querySelector('#scene'))

const tabs = [...document.querySelectorAll('[data-tab]')]
function showSkills(name) {
  tabs.forEach((t) => t.setAttribute('aria-pressed', String(t.dataset.tab === name)))
  document.querySelector('.bars').innerHTML = skills[name]
    .map(([skill, level]) => `<li><span>${skill}</span><span>${level}%</span><i style="--level:${level}%"></i></li>`)
    .join('')
  scene?.setSkills(skills[name])
}
tabs.forEach((t) => t.addEventListener('click', () => showSkills(t.dataset.tab)))
showSkills('Frontend')

// The photo tilts towards the mouse.
const photo = document.querySelector('.photo')
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  addEventListener('pointermove', (e) => {
    photo.style.setProperty('--ry', `${(e.clientX / innerWidth - 0.5) * 30}deg`)
    photo.style.setProperty('--rx', `${(0.5 - e.clientY / innerHeight) * 30}deg`)
  })
}

document.body.classList.add('loading')
polish(profile.name)
playIntro(profile.name, () => {
  document.body.classList.replace('loading', 'entered')
  countUp()
})

enableCodeRain()

loadActivity(document.querySelector('.github'), profile.github, (days, offset) => scene?.setActivity(days, offset))
addPet()
addFestive()
addThemeSwitch()

// Browser tab icon: the profile picture, cropped to a circle.
const face = new Image()
face.crossOrigin = 'anonymous' // lets the canvas export the cropped result
face.onload = () => {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const ctx = canvas.getContext('2d')
  ctx.arc(32, 32, 32, 0, Math.PI * 2)
  ctx.clip()
  ctx.drawImage(face, 0, 0, 64, 64)
  document.querySelector('link[rel="icon"]').href = canvas.toDataURL()
}
face.src = profile.avatar

// Repository count, live from GitHub (public repositories only). If GitHub is
// unreachable or rate limits the visitor, the number in content.js stays.
fetch(`https://api.github.com/users/${profile.github.split('/').pop()}`)
  .then((response) => (response.ok ? response.json() : Promise.reject(response.status)))
  .then(({ public_repos: count }) => {
    const box = document.querySelector('.stats li:last-child b')
    box.dataset.count = count // picked up by the count-up if it is still running
    box.textContent = count
  })
  .catch(() => {})
