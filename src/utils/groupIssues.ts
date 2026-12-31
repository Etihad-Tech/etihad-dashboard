// What is missing on a group, said the same way on «Guruhlar» and «Guruh sozlamalari».
// Only what stops the bot or the pilgrim's cabinet from working: a group with none of
// these needs nobody's hands.
export type IssueKey = 'date' | 'nights' | 'hotel' | 'leader' | 'crm' | 'ai_bot' | 'turon_bot'
export interface Issue { key: IssueKey; label: string }

export const ISSUE_LABEL: Record<IssueKey, string> = {
  date: "Sana yo'q",
  nights: "Kechalar yo'q",
  hotel: "Mehmonxona yo'q",
  leader: "Ellikboshi yo'q",
  crm: "CRMga bog'lanmagan",
  ai_bot: "AI bot yo'q",
  turon_bot: "Turon bot yo'q",
}

type Day = number | string | null | undefined

/** The group's row as the AI API's /groups gives it. */
export interface GroupRow {
  trip_start_date?: string | null
  jidda_start_day?: Day; madina_start_day?: Day; makka_start_day?: Day
  hotel_makka?: string | null; hotel_madina?: string | null; hotel_jidda?: string | null
  ellikboshi_username?: string | null
  ellikboshi_makka?: string | null
  ellikboshi_madina?: string | null
  crm_link?: unknown
}

export interface GroupFacts {
  date: boolean
  stays: { city: 'jidda' | 'madina' | 'makka'; hotel: string }[]
  makkaLead: string
  madinaLead: string
  crm: boolean
}

export function factsOf(g: GroupRow): GroupFacts {
  const legacy = g.ellikboshi_username || ''
  const stays: GroupFacts['stays'] = []
  if (Number(g.jidda_start_day) > 0) stays.push({ city: 'jidda', hotel: g.hotel_jidda || '' })
  if (Number(g.madina_start_day) > 0) stays.push({ city: 'madina', hotel: g.hotel_madina || '' })
  if (Number(g.makka_start_day) > 0) stays.push({ city: 'makka', hotel: g.hotel_makka || '' })
  return {
    date: !!g.trip_start_date,
    stays,
    makkaLead: g.ellikboshi_makka || legacy,
    madinaLead: g.ellikboshi_madina || legacy,
    crm: !!g.crm_link,
  }
}

export function issuesOf(f: GroupFacts): Issue[] {
  const keys: IssueKey[] = []
  if (!f.date) keys.push('date')
  // A night in Jidda is the arrival stop: a group without a hotel there is still in order.
  const holy = f.stays.filter(s => s.city !== 'jidda')
  if (!holy.length) keys.push('nights')
  else if (holy.some(s => !s.hotel)) keys.push('hotel')
  const needMakka = !holy.length || holy.some(s => s.city === 'makka')
  const needMadina = !holy.length || holy.some(s => s.city === 'madina')
  if ((needMakka && !f.makkaLead) || (needMadina && !f.madinaLead)) keys.push('leader')
  if (!f.crm) keys.push('crm')
  return keys.map(key => ({ key, label: ISSUE_LABEL[key] }))
}
