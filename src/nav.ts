// The menu, in the order of the work: a trip is prepared, its posts are written, the bot
// answers, people stand behind it, and their work is checked. A name in the menu is the
// title of the page it opens. Which links a login sees is the router's roleAllows().
//
// `find` = what a page holds that its name does not say (the cards of a settings page,
// the word people use for it). The menu's search box looks there too and shows the match.
export interface NavItem { to: string; label: string; icon: string; find?: string[] }
export interface NavGroup { title: string; items: NavItem[] }

export const NAV_GROUPS: NavGroup[] = [
  { title: '', items: [
    { to: '/', label: 'Guruhlar', icon: 'home', find: ['Botlarni ishga tushirish', 'Kamchiliklar'] },
    { to: '/ai/messages', label: 'Murojaatlar', icon: 'comments', find: ['Xabarlar', 'Muammo', "E'tiroz"] },
    { to: '/ai', label: 'Statistika', icon: 'chart-line' },
  ] },
  { title: 'Safar', items: [
    { to: '/ai/telegram-guruhlar', label: 'Guruhlarni ochish', icon: 'paper-plane', find: ['Telegram guruhlar', 'CRM paketlari'] },
    { to: '/ai/groups', label: 'Guruh sozlamalari', icon: 'location-dot', find: ['Kechalar', 'Marshrut', 'Daraja', "CRM bog'lanishi", 'Taklif havolasi', 'Bot mavzusi', "Jo'nash sanasi"] },
    { to: '/ai/majlis', label: 'Majlislar', icon: 'users', find: ['Majlis vaqti', 'Tasdiqlash'] },
    { to: '/ai/umra-dasturi', label: 'Umra dasturi', icon: 'route', find: ['Ziyorat', 'Kunlik reja', 'Joylar'] },
    { to: '/ai/reyslar', label: 'Reyslar', icon: 'plane', find: ['Uchish vaqti', 'Parvoz', "Reys o'zgarishi"] },
    { to: '/ai/hotels', label: 'Mehmonxonalar', icon: 'hotel', find: ['Wi-Fi', 'Nonushta', 'Qavatlar'] },
    { to: '/ai/safar-sozlamalari', label: 'Safar sozlamalari', icon: 'gear', find: ['Guruhlarni oyma-oy ochish', 'Yangi guruh havolalari', "Havolalarni sana bo'yicha yuborish", 'Guruhga taklif xabari', 'Safar oldi majlisi', 'Ertalabki namoz vaqtlari', 'Qaytgandan keyin guruhdan chiqish', 'Guruh himoyasi'] },
  ] },
  { title: "E'lonlar", items: [
    { to: '/team/trips', label: 'Safar postlari', icon: 'plane-arrival', find: ['Safarlar', 'Ishtirokchilar', 'Javoblar', "Ro'yxatdan o'tish"] },
    { to: '/team/templates', label: 'Post shablonlari', icon: 'clone' },
    { to: '/team/paketlar', label: 'Paket shablonlari', icon: 'boxes-stacked', find: ['Paketlar'] },
    { to: '/team/kabinet', label: 'Shaxsiy kabinet', icon: 'id-card', find: ["E'lon yuborish"] },
    { to: '/team/polls', label: "So'rovnomalar", icon: 'list-ul' },
    { to: '/team/export', label: 'Eksport', icon: 'file-export', find: ['Google Sheets', 'Analitika'] },
  ] },
  { title: 'Bot javoblari', items: [
    { to: '/ai/qa', label: 'Bilimlar bazasi', icon: 'circle-question', find: ['Savol-javob'] },
    { to: '/ai/templates', label: 'Maqtov shablonlari', icon: 'file-lines', find: ['Shablonlar', 'Rahmat javoblari'] },
    { to: '/ai/videos', label: 'Videolar', icon: 'video' },
    { to: '/ai/yonaltirish', label: "Murojaat yo'naltirish", icon: 'tag', find: ["Mas'ul xodim"] },
    { to: '/ai/bot-sozlamalari', label: 'Bot sozlamalari', icon: 'gear', find: ['System prompt', 'Javobdan oldin kutish', 'Rahmatlar kanali'] },
  ] },
  { title: 'Xodimlar', items: [
    { to: '/ai/staff', label: "Xodimlar ro'yxati", icon: 'users', find: ['Ishchi guruh', 'Shifokor', 'Tashkiliy guruh', 'Ish vaqti'] },
    { to: '/ai/ellikboshi', label: 'Ellikboshilar', icon: 'user', find: ['Guruhga tayinlash', "Ellikboshi ma'lumoti"] },
    { to: '/ai/admins', label: 'Adminlar', icon: 'user-shield' },
    { to: '/ai/qora-royxat', label: "Qora ro'yxat", icon: 'user-slash' },
    { to: '/ai/xodimlar-sozlamalari', label: 'Xodimlar sozlamalari', icon: 'gear', find: ['Shikoyatlar guruhi', 'Ellikboshi tayinlanishi', 'Xodimlar telefonlari'] },
  ] },
  { title: 'Nazorat', items: [
    { to: '/ai/nazorat', label: 'Nazorat paneli', icon: 'eye', find: ['KPI', 'Reyting', 'Oyni yopish', 'Chiqishlar'] },
    { to: '/survey', label: 'Sifat nazorati', icon: 'star', find: ["Ziyoratchilar so'rovnomasi", 'Baholar'] },
  ] },
  { title: 'Tizim', items: [
    { to: '/ai/audit-log', label: 'Audit jurnali', icon: 'clock-rotate-left', find: ["Kim nimani o'zgartirdi"] },
    { to: '/ai/redis', label: 'Redis', icon: 'database' },
  ] },
]

const plain = (s: string) => s.toLowerCase().replace(/[’‘ʻʼ`']/g, '')

export interface NavHit { item: NavItem; group: string; via: string }

/** The links a search finds: by their own name first, then by what the page holds. */
export function searchNav(groups: NavGroup[], query: string): NavHit[] {
  const q = plain(query.trim())
  if (!q) return []
  const byName: NavHit[] = []
  const byContent: NavHit[] = []
  for (const g of groups) for (const item of g.items) {
    if (plain(item.label).includes(q)) { byName.push({ item, group: g.title, via: '' }); continue }
    const via = item.find?.find(f => plain(f).includes(q))
    if (via) byContent.push({ item, group: g.title, via })
    else if (plain(g.title).includes(q)) byContent.push({ item, group: g.title, via: '' })
  }
  return [...byName, ...byContent]
}
