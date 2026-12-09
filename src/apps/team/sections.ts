import type { DayMap, Post, Section, Template } from './api'

// A template's posts by SECTION (owner, 2026-12-09: «bo'limlarga bo'lish — Makkadagi reja,
// Madinadagi reja…»). The Turon bot puts each section on a trip's own route when the
// template goes into the trip; here the office writes and reads them. The day math is
// Turon's template_sections.py, mirrored for the screen only: the server always decides.

export const SECTIONS: Section[] = ['oldin', 'madina', 'makka', 'qaytish']

/** null = «Kun bo'yicha». */
export const SECTION_LABEL: Record<Section | 'kun', string> = {
  oldin: 'Uchishdan oldin',
  madina: 'Madina',
  makka: 'Makka',
  qaytish: 'Qaytish',
  kun: "Kun bo'yicha",
}

export const DEFAULT_MAP: DayMap = { madina_start_day: 1, madina_end_day: 4, makka_start_day: 5, makka_end_day: 9 }

/** The template's own map, the Payshanba default for what it lacks. */
export function mapOf(tpl: Partial<DayMap> | null | undefined): DayMap {
  return {
    madina_start_day: tpl?.madina_start_day ?? DEFAULT_MAP.madina_start_day,
    madina_end_day: tpl?.madina_end_day ?? DEFAULT_MAP.madina_end_day,
    makka_start_day: tpl?.makka_start_day ?? DEFAULT_MAP.makka_start_day,
    makka_end_day: tpl?.makka_end_day ?? DEFAULT_MAP.makka_end_day,
  }
}

type City = 'madina' | 'makka'
const range = (m: DayMap, c: City): [number, number] => {
  const start = c === 'madina' ? m.madina_start_day : m.makka_start_day
  const end = c === 'madina' ? m.madina_end_day : m.makka_end_day
  return [start, Math.max(start, end)]
}

/** The two cities in the order the map visits them — Madina first unless Makka starts earlier. */
export function cityOrder(m: DayMap): City[] {
  return m.makka_start_day < m.madina_start_day ? ['makka', 'madina'] : ['madina', 'makka']
}

/** The sections in trip order for this map. */
export function sectionOrder(m: DayMap): Section[] {
  return ['oldin', ...cityOrder(m), 'qaytish']
}

/** The trip day of a section's day on a map (Turon's trip_day). */
export function tripDay(section: Section, k: number, m: DayMap): number {
  if (section === 'oldin') return 1 - k
  const last = Math.max(range(m, 'madina')[1], range(m, 'makka')[1])
  if (section === 'qaytish') return last + Math.max(k, 1) - 1
  const [start, end] = range(m, section)
  return Math.min(start + Math.max(k, 1) - 1, end)
}

/** The section an absolute day falls in on a map, the same day kept (Turon's classify). */
export function classify(day: number, m: DayMap): { section: Section; k: number } | null {
  for (const c of cityOrder(m)) {
    const [start, end] = range(m, c)
    if (day >= start && day <= end) return { section: c, k: day - start + 1 }
  }
  const last = Math.max(range(m, 'madina')[1], range(m, 'makka')[1])
  if (day > last) return { section: 'qaytish', k: day - last + 1 }
  if (day <= 1) return { section: 'oldin', k: 1 - day }
  return null
}

/** A section's smallest day: the flight day (0) before it, day 1 in the others. */
export const minDay = (section: Section) => (section === 'oldin' ? 0 : 1)

/** The day's name inside its section: «Uchish kuni», «3 kun oldin», «2-kun». */
export function sectionDayLabel(section: Section, k: number): string {
  if (section === 'oldin') return k === 0 ? 'Uchish kuni' : `${k} kun oldin`
  return `${k}-kun`
}

/** «Madina 2-kun», «Uchish kuni», «3 kun oldin», «Qaytish 1-kun». */
export function sectionText(section: Section, k: number): string {
  return section === 'oldin' ? sectionDayLabel(section, k) : `${SECTION_LABEL[section]} ${k}-kun`
}

/** A template post's day as the office wrote it. */
export function postDayText(p: Pick<Post, 'day_number' | 'section' | 'section_day'>): string {
  return p.section ? sectionText(p.section, p.section_day ?? 0) : `${p.day_number}-kun`
}

/** «Madina 1–4 · Makka 5–9», in the order the map visits them. */
export function mapLine(m: DayMap): string {
  return cityOrder(m).map(c => `${SECTION_LABEL[c]} ${range(m, c)[0]}–${range(m, c)[1]}`).join(' · ')
}

/** Does this Turon know sections? An older one sends no `by_day_count`. */
export const knowsSections = (tpl: Template | null | undefined) => typeof tpl?.by_day_count === 'number'
