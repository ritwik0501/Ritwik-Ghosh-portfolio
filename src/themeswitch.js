// The day / night switch. index.html applies the saved choice before the first paint.
export const isDark = () => document.documentElement.dataset.theme === 'dark'

// A pixel-art sun or moon, painted cell by cell on a 20 x 20 grid.
function celestial(kind) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 20
  canvas.className = `celestial ${kind}`
  const ctx = canvas.getContext('2d')
  const inside = (x, y, cx, cy, r) => Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= r
  for (let y = 0; y < 20; y++) {
    for (let x = 0; x < 20; x++) {
      let color = null
      if (kind === 'sun') {
        const dx = x - 9.5
        const dy = y - 9.5
        const ray = Math.hypot(dx, dy) > 7.5 && Math.hypot(dx, dy) < 10 && (Math.abs(dx) < 1 || Math.abs(dy) < 1 || Math.abs(Math.abs(dx) - Math.abs(dy)) < 0.5)
        if (inside(x, y, 10, 10, 6)) color = inside(x, y, 8.5, 8.5, 3.5) ? '#ffe36b' : '#ffc21f'
        else if (ray) color = '#ff9d2e'
      } else if (inside(x, y, 10, 10, 8) && !inside(x, y, 14.5, 7, 6.5)) {
        const crater = inside(x, y, 6, 9, 1.5) || inside(x, y, 9, 15, 1.8) || inside(x, y, 5, 13.5, 0.8)
        color = crater ? '#b9c2e6' : '#eef1ff'
      }
      if (!color) continue
      ctx.fillStyle = color
      ctx.fillRect(x, y, 1, 1)
    }
  }
  const orbit = document.createElement('div')
  orbit.append(canvas)
  return orbit
}

const clearSky = () => document.querySelector('.sky-swap')?.remove()

// One sinks to the right while the other climbs up from the left.
function swapSunAndMoon(toNight) {
  clearSky()
  const sky = document.createElement('div')
  sky.className = 'sky-swap'
  sky.setAttribute('aria-hidden', 'true')
  const setting = celestial(toNight ? 'sun' : 'moon')
  const rising = celestial(toNight ? 'moon' : 'sun')
  setting.className = 'orbit setting'
  rising.className = 'orbit rising'
  sky.append(setting, rising)
  rising.addEventListener('animationend', () => sky.remove())
  document.body.append(sky)
}

export function addThemeSwitch() {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'btn theme-switch'
  const show = () => {
    button.textContent = isDark() ? '☀ Day' : '☾ Night'
    button.setAttribute('aria-label', isDark() ? 'Switch to light mode' : 'Switch to dark mode')
    document.querySelector('meta[name="theme-color"]').content = isDark() ? '#080a1a' : '#faf6e3'
  }
  const apply = (theme) => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('theme', theme)
    show()
    dispatchEvent(new Event('themechange'))
  }
  button.addEventListener('click', () => {
    const theme = isDark() ? 'light' : 'dark'
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return apply(theme)
    // Where the browser can, the new sky also spreads out from where the
    // sun or moon comes up, so the light and its source are on the same side (see dark.css).
    if (!document.startViewTransition) {
      apply(theme)
      return swapSunAndMoon(theme === 'dark')
    }
    clearSky()
    const x = Math.max(0, innerWidth / 2 - innerHeight * 0.78) // the left end of the arc, on the horizon
    const y = innerHeight
    const root = document.documentElement.style
    root.setProperty('--sun-x', `${x}px`)
    root.setProperty('--sun-y', `${y}px`)
    root.setProperty('--sun-far', `${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px`)
    document.startViewTransition(() => {
      apply(theme)
      swapSunAndMoon(theme === 'dark')
    })
  })
  show()
  document.body.append(button)
}
