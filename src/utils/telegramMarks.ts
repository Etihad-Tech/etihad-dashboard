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
