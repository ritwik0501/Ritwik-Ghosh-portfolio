// Snow piled on the top edge of the cards: a lumpy drift with a few drips over the edge.
const CARDS = '.stats li, .gh-stats li, .card'
const HEIGHT = 26
const EDGE = 12 // where the card's top edge falls inside the drawing

function drift(width) {
  // Lumps along the top, then drips along the underside on the way back.
  let d = `M2 ${EDGE}`
  let x = 2
  while (x < width - 2) {
    const next = Math.min(width - 2, x + 18 + Math.random() * 30)
    const nearEnd = next > width - 24 || x < 24
    d += ` Q${(x + next) / 2} ${EDGE - (nearEnd ? 7 : 8 + Math.random() * 7)} ${next} ${EDGE - (next >= width - 2 ? 0 : 3 + Math.random() * 3)}`
    x = next
  }
  while (x > 2) {
    const next = Math.max(2, x - 14 - Math.random() * 26)
    const drip = Math.random() < 0.3 ? 10 + Math.random() * 10 : 3 + Math.random() * 4
    d += ` Q${(x + next) / 2} ${EDGE + drip} ${next} ${EDGE + (next <= 2 ? 0 : 2)}`
    x = next
  }
  return `${d} Z`
}

function cap(card) {
  if (card.querySelector(':scope > .snowcap')) return
  const style = getComputedStyle(card)
  if (style.position === 'static') card.style.position = 'relative'
  // The code card scrolls sideways, which would cut the snow off: scroll its contents instead.
  if (style.overflow !== 'visible' && card.firstElementChild) {
    card.style.overflow = 'visible'
    card.firstElementChild.style.cssText += ';display:block;overflow-x:auto'
  }
  const inset = Math.min(22, parseFloat(style.borderTopLeftRadius) || 0) * 0.5
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.classList.add('snowcap')
  svg.setAttribute('aria-hidden', 'true')
  svg.style.cssText = `position:absolute;left:${inset}px;top:-${EDGE}px;width:calc(100% - ${inset * 2}px);height:${HEIGHT}px;overflow:visible;pointer-events:none;z-index:2;filter:drop-shadow(0 2px 2px rgb(70 115 180 / .45))`
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  path.setAttribute('fill', '#fff')
  svg.append(path)
  card.append(svg)
  // Redrawn when the card changes width, so the lumps never look stretched.
  let drawn = 0
  new ResizeObserver(() => {
    const width = Math.round(card.offsetWidth - inset * 2)
    if (width > 0 && width !== drawn) path.setAttribute('d', drift((drawn = width)))
  }).observe(card)
}

export function addSnowCaps(root) {
  const capAll = () => root.querySelectorAll(CARDS).forEach(cap)
  capAll()
  // The GitHub cards arrive later, once the activity data has loaded.
  new MutationObserver(capAll).observe(root, { childList: true, subtree: true })
}
