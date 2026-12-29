// Text copied with its look — from Telegram, Word, Google Docs, a web page — as Telegram
// HTML (owner, 2026-12-29: a pasted announcement keeps its bold, italic and links). A
// textarea takes only the plain half of the clipboard, and the look was lost.
//
// The WORDS AND LINES are the plain half's, exactly what an ordinary paste gives; the HTML
// half only says which of them are bold or a link. So the source's own line breaks, bullets
// and page styles never get into the text. Font and size are left out: Telegram has none.

type Mark = 'blockquote' | 'u' | 'b' | 'i' | 's' | 'tg-spoiler'
/** From the outermost in: a quote or a link is not cut in two by a bold word inside it. */
const ORDER: Mark[] = ['blockquote', 'u', 'b', 'i', 's', 'tg-spoiler']
const OF_TAG: Record<string, Mark> = {
  b: 'b', strong: 'b', h1: 'b', h2: 'b', h3: 'b', h4: 'b', h5: 'b', h6: 'b', th: 'b',
  i: 'i', em: 'i', u: 'u', ins: 'u', s: 's', strike: 's', del: 's',
  blockquote: 'blockquote', 'tg-spoiler': 'tg-spoiler',
}
const SKIPPED = new Set(['style', 'script', 'title', 'meta', 'link', 'xml'])
/** Text that is Telegram HTML already is pasted as it is. */
const HAS_TAGS = /<\/?(b|strong|i|em|u|ins|s|strike|del|a|code|pre|blockquote|tg-spoiler)(\s[^<>]*)?>/i
/** How far ahead a word may be: a bullet or an address between two words is stepped over. */
const REACH = 200

interface Look { marks: Mark[]; link: HTMLAnchorElement | null }
interface Run extends Look { text: string }

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** An address Telegram makes a link of; anything else stays text. */
export function linkAddress(value: string): string | null {
  const v = value.trim()
  if (!v || /\s/.test(v)) return null
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(v) ? v : `https://${v}`)
    if (url.protocol === 'tg:') return url.href
    return /^https?:$/.test(url.protocol) && url.hostname.includes('.') ? url.href : null
  } catch {
    return null
  }
}

export const linkTag = (address: string) => `<a href="${escape(address).replace(/"/g, '&quot;')}">`

/** What the element itself says. Its style wins over its name: Google Docs wraps the whole
 *  text in a <b> that is not bold. */
function marksOf(el: HTMLElement, inherited: Mark[]): Mark[] {
  const marks = new Set(inherited)
  const own = OF_TAG[el.tagName.toLowerCase()]
  if (own) marks.add(own)
  const { fontWeight, fontStyle } = el.style
  const line = `${el.style.textDecoration} ${el.style.textDecorationLine}`
  if (fontWeight) {
    if (/^bold/.test(fontWeight) || Number(fontWeight) >= 600) marks.add('b')
    else marks.delete('b')
  }
  if (fontStyle) {
    if (/^(italic|oblique)/.test(fontStyle)) marks.add('i')
    else marks.delete('i')
  }
  if (line.includes('underline')) marks.add('u')
  if (line.includes('line-through')) marks.add('s')
  return ORDER.filter(m => marks.has(m))
}

function runsOf(html: string): Run[] {
  const runs: Run[] = []
  const walk = (node: Node, look: Look) => {
    if (node.nodeType === Node.TEXT_NODE) {
      runs.push({ ...look, text: node.textContent || '' })
      return
    }
    if (!(node instanceof HTMLElement) || SKIPPED.has(node.tagName.toLowerCase())) return
    if (node instanceof HTMLImageElement) {
      runs.push({ ...look, text: node.alt })      // Telegram Web's emoji
      return
    }
    const link = node instanceof HTMLAnchorElement && linkAddress(node.getAttribute('href') || '') ? node : look.link
    // A link is underlined by itself.
    const marks = marksOf(node, look.marks).filter(m => !(link && m === 'u'))
    node.childNodes.forEach(child => walk(child, { marks, link }))
  }
  const body = new DOMParser().parseFromString(html, 'text/html').body
  // Not the body's own style: a page's or a mail's default is no one's choice.
  body.childNodes.forEach(child => walk(child, { marks: [], link: null }))
  return runs
}

/** The pasted text as Telegram HTML, or null when there is no look to keep. */
export function richToTelegram(html: string, plainText: string): string | null {
  const plain = plainText.replace(/\r\n?/g, '\n')
  if (!html || !plain.trim() || HAS_TAGS.test(plain)) return null
  const runs = runsOf(html)
  if (!runs.some(r => r.text.trim() && (r.marks.length || r.link))) return null

  const looks: (Look | null)[] = new Array(plain.length).fill(null)
  const dropped = new Set<number>()
  let pos = 0
  runs.forEach((run, i) => {
    for (const word of run.text.split(/\s+/)) {
      if (!word) continue
      const at = plain.slice(pos, pos + REACH + word.length).indexOf(word)
      if (at === -1) continue
      looks.fill(run, pos + at, pos + at + word.length)
      pos += at + word.length
    }
    if (!run.link || runs[i + 1]?.link === run.link) return
    // Telegram writes the address after a link's words in the plain half: «words (address)».
    const tail = /^ \((\S+)\)/.exec(plain.slice(pos))
    if (tail && linkAddress(tail[1]) === linkAddress(run.link.getAttribute('href')!)) {
      for (let k = 0; k < tail[0].length; k++) dropped.add(pos + k)
      pos += tail[0].length
    }
  })

  const tagsAt = (look: Look | null): string[] => {
    if (!look) return []
    const [quote, rest] = [look.marks.filter(m => m === 'blockquote'), look.marks.filter(m => m !== 'blockquote')]
    const address = look.link && linkAddress(look.link.getAttribute('href')!)
    // An address written out is a link in Telegram without a tag.
    const bare = address && linkAddress(look.link!.textContent || '') === address
    return [...quote.map(m => `<${m}>`), ...(address && !bare ? [linkTag(address)] : []), ...rest.map(m => `<${m}>`)]
  }
  const closing = (tag: string) => tag.replace(/^<([a-z-]+).*$/, '</$1>')
  const shared = (a: string[], b: string[]) => {
    let n = 0
    while (n < a.length && a[n] === b[n]) n++
    return n
  }

  let out = ''
  let open: string[] = []
  let gap = ''
  const turnTo = (next: string[]) => {
    // The space between two words is inside only the tags both have.
    const keep = shared(open, next)
    out += open.slice(keep).reverse().map(closing).join('') + escape(gap) + next.slice(keep).join('')
    gap = ''
    open = next
  }
  for (let k = 0; k < plain.length; k++) {
    if (dropped.has(k)) continue
    if (/\s/.test(plain[k])) {
      gap += plain[k]
      continue
    }
    const next = tagsAt(looks[k])
    if (gap || next.length !== open.length || shared(open, next) !== open.length) turnTo(next)
    out += escape(plain[k])
  }
  turnTo([])
  return /<[a-z]/.test(out) ? out : null
}
