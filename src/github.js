// GitHub activity: headline numbers and the classic heatmap. The 3D skyline is in scene.js.
import './github.css'

export const LEVEL_COLORS = ['#d8d0ae', '#9be9a8', '#40c463', '#30a14e', '#216e39']

// GitHub has no public browser API for this without a token, so use this free mirror of the profile graph.
const API = 'https://github-contributions-api.jogruber.de/v4/'

const format = (date) => new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`

function summarise(days) {
  let run = 0
  let longest = 0
  for (const day of days) {
    run = day.count ? run + 1 : 0
    longest = Math.max(longest, run)
  }
  const best = days.reduce((a, b) => (b.count > a.count ? b : a))
  return { longest, best, active: days.filter((d) => d.count).length }
}

export async function loadActivity(root, profileUrl, onDays) {
  const user = profileUrl.split('/').pop()
  try {
    const response = await fetch(`${API}${user}?y=last`)
    if (!response.ok) throw new Error(response.statusText)
    const { total, contributions: days } = await response.json()
    const { longest, best, active } = summarise(days)

    root.querySelector('.gh-stats').innerHTML = [
      [total.lastYear, 'Contributions in the last year'],
      [active, 'Active days'],
      [plural(longest, 'day'), 'Longest streak'],
      [best.count, `Best day, ${format(best.date)}`],
    ].map(([n, label]) => `<li><b>${n}</b>${label}</li>`).join('')

    // Columns are weeks starting on Sunday, so pad the first one.
    const offset = new Date(`${days[0].date}T00:00:00Z`).getUTCDay()
    const cells = days.map((d) => `<i data-level="${d.level}" title="${plural(d.count, 'contribution')} on ${format(d.date)}"></i>`)
    root.querySelector('.gh-grid').innerHTML = '<i></i>'.repeat(offset) + cells.join('')
    const scroller = root.querySelector('.gh-scroll')
    scroller.scrollLeft = scroller.scrollWidth // start at the most recent weeks
    onDays(days, offset)
  } catch {
    root.querySelector('.gh-body').innerHTML = `<p class="center">The activity graph could not load. <a href="${profileUrl}" target="_blank" rel="noreferrer">See it on GitHub</a>.</p>`
  }
}
