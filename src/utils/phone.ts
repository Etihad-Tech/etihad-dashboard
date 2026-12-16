/** A stored phone (digits only, «998901234567») as people read it: «+998 90 123 45 67».
 *  For the screen only — what is copied or dialled stays the bare digits.
 *
 *  A bare 9-digit number is an Uzbek one without the country code; the server stores
 *  it as 998 + the nine (queries._norm_phone), so it is shown the same way here. */
export function phoneLabel(phone: string | null | undefined): string {
   let d = (phone || '').replace(/\D/g, '')
   if (!d) return ''
   if (d.length === 9) d = '998' + d
   const tail = (s: string) => `${s.slice(0, -4)} ${s.slice(-4, -2)} ${s.slice(-2)}`   // 1234567 → 123 45 67
   if (d.length === 11 && d[0] === '7') return `+7 ${d.slice(1, 4)} ${tail(d.slice(4))}`
   if (d.length >= 10) return `+${d.slice(0, -9)} ${d.slice(-9, -7)} ${tail(d.slice(-7))}`
   if (d.length >= 8) return `+${d.slice(0, -7)} ${tail(d.slice(-7))}`
   if (d.length === 7) return '+' + tail(d)
   return '+' + d
}
