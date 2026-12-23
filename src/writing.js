// The blog. Posts are the Markdown files in src/posts; the file name is the address.
import './style.css'
import './polish.css'
import './theme.css'
import './type.css'
import './writing.css'
import { profile } from './content.js'
import { startDots } from './dots.js'
import { markdown } from './markdown.js'

const files = import.meta.glob('./posts/*.md', { query: '?raw', import: 'default', eager: true })

function read([path, text]) {
  const [, header = '', body = text] = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/) ?? []
  const meta = Object.fromEntries(header.split(/\r?\n/).filter((l) => l.includes(':')).map((l) => {
    const at = l.indexOf(':')
    return [l.slice(0, at).trim(), l.slice(at + 1).trim()]
  }))
  const slug = path.split('/').pop().replace(/\.md$/, '')
  const minutes = Math.max(1, Math.round(body.split(/\s+/).length / 200))
  return { title: slug, date: '', summary: '', tags: '', ...meta, slug, body, minutes }
}

// Drafts show while you work locally and are left out of the published list.
const posts = Object.entries(files)
  .map(read)
  .filter((p) => p.draft !== 'true' || import.meta.env.DEV)
  .sort((a, b) => b.date.localeCompare(a.date))

const escape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
const details = (p) => [
  p.draft === 'true' ? '<b>Draft</b>' : '',
  p.date && new Date(`${p.date}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }),
  `${p.minutes} min read`,
  escape(p.tags),
].filter(Boolean).join(' · ')

// Set to false when you are ready to show your posts.
const COMING_SOON = true

const slug = decodeURIComponent(location.pathname.split('/')[2] ?? '')
const post = posts.find((p) => p.slug === slug)

let page
if (COMING_SOON) {
  document.title = `Writing — ${profile.name}`
  page = `<header class="soon">
    <h1>Coming soon</h1>
    <p>Technical blogs are on the way. Check back later.</p>
    <a class="btn" href="/">Back to portfolio</a>
  </header>`
} else if (post) {
  document.title = `${post.title} — ${profile.name}`
  page = `<article class="post">
    <a class="back" href="/writing">← All writing</a>
    <h1>${escape(post.title)}</h1>
    <p class="details">${details(post)}</p>
    ${markdown(post.body)}
  </article>`
} else {
  document.title = `Writing — ${profile.name}`
  const list = posts.map((p) => `<li><a class="card" href="/writing/${encodeURIComponent(p.slug)}">
    <h2>${escape(p.title)}</h2>
    <p class="details">${details(p)}</p>
    <p>${escape(p.summary)}</p>
  </a></li>`).join('')
  page = `<header class="heading">
      <h1>Writing</h1>
      <p>${slug ? 'That post was not found. Here is everything else.' : 'Technical notes on what I build and learn'}</p>
    </header>
    <ul class="posts">${list || '<li class="details">No posts yet. Check back soon.</li>'}</ul>`
}

document.body.classList.add('writing')
document.querySelector('#scene').remove()
document.querySelector('#app').innerHTML = `${page}<footer><a href="/">← Portfolio</a><a href="/writing">Writing</a></footer>`
startDots()
