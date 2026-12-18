// The office types Telegram's marks (**bold**, __italic__ …); the bot sends them as
// Telegram HTML. The same steps as the bot's card_html (bot services/ellikboshi_intro.py),
// so a preview on the page reads like the post in the group.
const MARKS: [RegExp, string][] = [
  [/```([\s\S]+?)```/g, 'pre'],
  [/`([^`\n]+?)`/g, 'code'],
  [/\*\*(?=\S)([\s\S]+?)(?<=\S)\*\*/g, 'b'],
  [/__(?=\S)([\s\S]+?)(?<=\S)__/g, 'i'],
  [/~~(?=\S)([\s\S]+?)(?<=\S)~~/g, 's'],
  [/\|\|(?=\S)([\s\S]+?)(?<=\S)\|\|/g, 'tg-spoiler'],
]

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

export function cardHtml(text: string | null | undefined): string {
  let out = escapeHtml(text || '')
  for (const [pattern, tag] of MARKS) out = out.replace(pattern, `<${tag}>$1</${tag}>`)
  return out
}

/** What a reader sees of Telegram HTML — and what Telegram counts against a caption. */
export function htmlText(html: string | null | undefined): string {
  if (!html) return ''
  return new DOMParser().parseFromString(html, 'text/html').body.textContent || ''
}

// Telegram's HTML parse mode, for a preview of a post stored as HTML (Turon's posts): its
// tags kept, every other tag dropped to its text, no attribute but a link's address.
const TG_TAGS: Record<string, string> = {
  b: 'b', strong: 'b', i: 'i', em: 'i', u: 'u', ins: 'u', s: 's', strike: 's', del: 's',
  code: 'code', pre: 'pre', blockquote: 'blockquote', 'tg-spoiler': 'span', a: 'a',
}

export function telegramHtml(html: string | null | undefined): string {
  if (!html) return ''
  const body = new DOMParser().parseFromString(html, 'text/html').body
  const walk = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) return escapeHtml(node.textContent || '')
    if (node.nodeType !== Node.ELEMENT_NODE) return ''
    const el = node as Element
    const inner = Array.from(el.childNodes).map(walk).join('')
    const tag = TG_TAGS[el.tagName.toLowerCase()]
    if (!tag) return inner
    if (tag === 'a') {
      const href = el.getAttribute('href') || ''
      if (!/^(https?:|tg:)/i.test(href)) return inner
      return `<a href="${escapeHtml(href).replace(/"/g, '&quot;')}" target="_blank" rel="noopener">${inner}</a>`
    }
    return `<${tag}>${inner}</${tag}>`
  }
  return Array.from(body.childNodes).map(walk).join('')
}
