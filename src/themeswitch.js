// The day / night switch. index.html applies the saved choice before the first paint.
export const isDark = () => document.documentElement.dataset.theme === 'dark'

export function addThemeSwitch() {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'btn theme-switch'
  const show = () => {
    button.textContent = isDark() ? '☀ Day' : '☾ Night'
    button.setAttribute('aria-label', isDark() ? 'Switch to light mode' : 'Switch to dark mode')
    document.querySelector('meta[name="theme-color"]').content = isDark() ? '#080a1a' : '#faf6e3'
  }
  button.addEventListener('click', () => {
    const theme = isDark() ? 'light' : 'dark'
    document.documentElement.dataset.theme = theme
    localStorage.setItem('theme', theme)
    show()
    dispatchEvent(new Event('themechange'))
  })
  show()
  document.body.append(button)
}
