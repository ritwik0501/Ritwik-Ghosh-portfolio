// A small Markdown renderer: headings, paragraphs, lists, quotes, code blocks,
// images, links, bold, italic and inline code. Raw HTML is shown as text.
const escape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const safe = (url) => (/^(https?:|mailto:|\/|#)/i.test(url) ? url : '#')

function inline(text) {
  // Set inline code aside first so nothing inside it is treated as formatting.
  const codes = []
  return escape(text)
    .replace(/`([^`]+)`/g, (_, code) => `\u0000${codes.push(code) - 1}\u0000`)
    .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, alt, url) => `<img src="${safe(url)}" alt="${alt}" loading="lazy">`)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, url) => `<a href="${safe(url)}">${label}</a>`)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${codes[i]}</code>`)
}

export function markdown(source) {
  const lines = source.split(/\r?\n/)
  const html = []
  const startsBlock = /^(```|#{1,4}\s|>\s?|[-*]\s|\d+\.\s)/
  // Collects the run of lines that match, with the marker removed.
  let i = 0
  const run = (marker) => {
    const found = []
    while (i < lines.length && marker.test(lines[i])) found.push(lines[i++].replace(marker, ''))
    return found
  }
  const list = (tag, marker) => `<${tag}>${run(marker).map((item) => `<li>${inline(item)}</li>`).join('')}</${tag}>`

  while (i < lines.length) {
    const line = lines[i]
    const heading = line.match(/^(#{1,4})\s+(.*)/)
    if (line.startsWith('```')) {
      const code = []
      for (i++; i < lines.length && !lines[i].startsWith('```'); i++) code.push(lines[i])
      i++
      html.push(`<pre><code>${escape(code.join('\n'))}</code></pre>`)
    } else if (heading) {
      const level = Math.max(2, heading[1].length) // the post title is the only h1
      html.push(`<h${level}>${inline(heading[2])}</h${level}>`)
      i++
    } else if (/^>\s?/.test(line)) html.push(`<blockquote>${inline(run(/^>\s?/).join(' '))}</blockquote>`)
    else if (/^[-*]\s+/.test(line)) html.push(list('ul', /^[-*]\s+/))
    else if (/^\d+\.\s+/.test(line)) html.push(list('ol', /^\d+\.\s+/))
    else if (!line.trim()) i++
    else {
      const paragraph = [lines[i++]]
      while (i < lines.length && lines[i].trim() && !startsBlock.test(lines[i])) paragraph.push(lines[i++])
      html.push(`<p>${inline(paragraph.join(' '))}</p>`)
    }
  }
  return html.join('\n')
}
