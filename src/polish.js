// Site-wide finishing touches: navigation, scroll progress, reveals, card spotlight and footer.
import './polish.css'

const SECTIONS = [['top', 'Home'], ['about', 'About'], ['skills', 'Skills'], ['projects', 'Projects'], ['github', 'GitHub'], ['contact', 'Contact']]
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches

export function polish(name) {
  const sections = [...document.querySelectorAll('#app > section')]
  sections.forEach((section, i) => (section.id = SECTIONS[i][0]))

  const nav = document.createElement('nav')
  nav.className = 'nav'
  nav.setAttribute('aria-label', 'Sections')
  nav.innerHTML = SECTIONS.map(([id, label]) => `<a href="#${id}">${label}</a>`).join('') + '<a href="/writing">Writing</a><i></i>'
  document.body.append(nav)

  const footer = document.createElement('footer')
  footer.innerHTML = `<p>© ${new Date().getFullYear()} ${name}. Built with Three.js.</p><a href="#top">Back to top ↑</a>`
  document.querySelector('#app').append(footer)

  // Highlight the section in view and fill the progress line.
  const links = [...nav.querySelectorAll('a')]
  function onScroll() {
    const limit = document.documentElement.scrollHeight - innerHeight
    nav.style.setProperty('--progress', limit > 0 ? scrollY / limit : 0)
    let current = sections.findLastIndex((s) => s.getBoundingClientRect().top < innerHeight * 0.45)
    if (limit - scrollY < 4) current = sections.length - 1
    links.forEach((a, i) => a.toggleAttribute('aria-current', i === Math.max(0, current)))
  }
  addEventListener('scroll', onScroll, { passive: true })
  onScroll()

  if (!calm) {
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        entry.target.classList.add('seen')
        observer.unobserve(entry.target)
      }
    }, { threshold: 0.12 })
    document.querySelectorAll('.heading, .bio, .code, .bars, .grid article, .gh-stats, .gh-map, .contact > h3').forEach((el) => {
      el.classList.add('reveal')
      observer.observe(el)
    })
  }

  // A soft light follows the pointer across the cards.
  document.querySelectorAll('.card').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const box = card.getBoundingClientRect()
      card.style.setProperty('--mx', `${e.clientX - box.left}px`)
      card.style.setProperty('--my', `${e.clientY - box.top}px`)
    })
  })
}

// Hero numbers count up once the intro has finished.
export function countUp() {
  if (calm) return
  document.querySelectorAll('.stats b').forEach((el) => {
    const [, number, suffix] = el.textContent.match(/^(\d+)(.*)$/)
    el.dataset.count = number // may be replaced while counting, by live data
    let start
    const step = (now) => {
      start ??= now
      const p = Math.min(1, (now - start) / 1400)
      el.textContent = Math.round(el.dataset.count * (1 - (1 - p) ** 3)) + suffix
      if (p < 1) requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  })
}
