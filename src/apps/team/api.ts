import { teamApi as api } from '../../api'

// Everything the «E'lonlar» section asks of the Turon bot's API, in one place. The screens
// keep their own state; these only talk to the server and return its rows.

export interface Trip {
  id: number
  trip_id: string
  name: string
  group_invite_link: string | null
  group_chat_id: string | null
  topic_id: number | null
  topic_id_2: number | null
  start_date: string | null
  end_date: string | null
  is_active: boolean
  registration_open: boolean
  created_at: string
  participant_count?: number
}

export interface TripCounts { participants: number; posts: number; pending: number }

/** null = every topic of the group, 1 / 2 = that topic, 0 = the pilgrim cabinet only. */
export type TopicSlot = null | 0 | 1 | 2
export const CABINET_ONLY: TopicSlot = 0

/** A template post's part of the trip (Turon template_sections, owner 2026-12-09): before
 *  the flight, Madina, Makka, the way home. null = «Kun bo'yicha», an absolute day. */
export type Section = 'oldin' | 'madina' | 'makka' | 'qaytish'

/** A trip's or a template's city days: which trip days are Madina and which Makka. */
export interface DayMap {
  madina_start_day: number
  madina_end_day: number
  makka_start_day: number
  makka_end_day: number
}

export interface Post {
  id: number
  trip_id?: string
  template_id?: number
  day_number: number
  message_text: string
  media_path: string | null
  media_type: string | null
  scheduled_time: string
  send_mode: 'scheduled' | 'now'
  pin_message: boolean
  is_active: boolean
  topic_slot: TopicSlot
  /** A template post: null = follow the template's own switch. */
  to_cabinet: boolean | null
  poll_options: string | null
  sort_order: number
  // template posts, on a Turon that knows sections (absent on an older one)
  section?: Section | null
  /** The day inside the section: «oldin» 0 = the flight day, N = N days before; else 1+. */
  section_day?: number | null
  // trip posts only
  is_sent?: boolean
  delay_minutes?: number
  cabinet_sent_at?: string | null
}

export interface PostButton { position: number; name: string; link: string | null; is_skip?: boolean }

/** A group poll's answers by name — for us only, the group never sees them (Turon #141). */
export interface PollResults {
  total: number
  options: { text: string; count: number; voters: { name: string | null; username: string | null; voted_at: string }[] }[]
}

export interface Template extends Partial<DayMap> {
  id: number
  name: string
  description: string | null
  to_cabinet: boolean | null
  created_at: string
  post_count?: number
  /** Posts still «Kun bo'yicha». Absent = a Turon without sections: their UI stays hidden. */
  by_day_count?: number
}

/** What «Bo'limlarga ajratish» does (or, as a dry run, would do) to a template's
 *  «Kun bo'yicha» posts; `left` stay by day (a day no section holds). */
export interface SectionSplit {
  counts: Record<Section, number>
  left: number
  changed: number
  dry_run: boolean
}

export interface Participant {
  id: number
  user_id: number
  username: string | null
  first_name: string | null
  last_name: string | null
  respondent_name?: string | null
  phone_number: string | null
  registered_at: string
}

export interface PollQuestion {
  id: number
  question_text: string
  question_type: 'rating' | 'text' | 'choice' | 'multiple_choice'
  options: string | null
  order_index: number
}

export interface PollResponse {
  id: number
  user_id: number
  question_id: number
  question_text?: string
  response_text: string | null
  response_rating: number | null
  submitted_at: string
  first_name?: string | null
  last_name?: string | null
  respondent_name?: string | null
  username?: string | null
}

/** What a selection did: the ids changed, and the ones skipped with the reason. */
export interface BulkResult { done: number[]; skipped: { id: number; reason: string }[] }

export type PostKind = 'trip' | 'template'
export type PostFields = Partial<Pick<Post,
  'day_number' | 'message_text' | 'scheduled_time' | 'send_mode' | 'topic_slot' | 'to_cabinet' | 'pin_message' | 'is_active'
  | 'section' | 'section_day'>>

/** The server's own words for a refused request, or a plain fallback. */
export function errorText(e: unknown, fallback = 'Xatolik yuz berdi'): string {
  const detail = (e as { response?: { data?: { detail?: unknown } } })?.response?.data?.detail
  return typeof detail === 'string' && detail ? detail : fallback
}

// ── trips ────────────────────────────────────────────────────────────────────────
export const trips = {
  active: async () => (await api.get<Trip[]>('/api/trips')).data,
  archived: async () => (await api.get<Trip[]>('/api/trips/inactive')).data,
  counts: async () => (await api.get<Record<string, TripCounts>>('/api/trips/counts')).data,
  get: async (tripId: string) => (await api.get<Trip>(`/api/trips/${tripId}`)).data,
  create: async (body: Partial<Trip>) => (await api.post<Trip>('/api/trips', body)).data,
  update: async (tripId: string, body: Partial<Trip>) => (await api.put<Trip>(`/api/trips/${tripId}`, body)).data,
  setRegistration: async (tripId: string, open: boolean) =>
    (await api.put<Trip>(`/api/trips/${tripId}/registration`, { registration_open: open })).data,
  setActive: async (tripId: string, active: boolean) =>
    (await api.put<Trip>(`/api/trips/${tripId}/status`, { is_active: active })).data,
  remove: async (tripId: string) => { await api.delete(`/api/trips/${tripId}`) },
  participants: async (tripId: string) => (await api.get<Participant[]>(`/api/trips/${tripId}/users`)).data,
  responses: async (tripId: string) => (await api.get<PollResponse[]>(`/api/trips/${tripId}/responses`)).data,
}

// ── posts of a trip or of a template, through the same calls ─────────────────────
const base = (kind: PostKind) => (kind === 'trip' ? '/api/posts' : '/api/templates/posts')

export const posts = {
  list: async (kind: PostKind, ownerId: string | number) =>
    (await api.get<Post[]>(kind === 'trip' ? `/api/trips/${ownerId}/posts` : `/api/templates/${ownerId}/posts`)).data,
  create: async (kind: PostKind, ownerId: string | number, body: PostFields) =>
    (await api.post<Post>(kind === 'trip' ? `/api/trips/${ownerId}/posts` : `/api/templates/${ownerId}/posts`, body)).data,
  update: async (kind: PostKind, id: number, body: PostFields) =>
    (await api.put<Post>(`${base(kind)}/${id}`, body)).data,
  bulk: async (kind: PostKind, body: { ids: number[]; action: 'set' | 'shift' | 'reset_delay' | 'delete'; fields?: PostFields; minutes?: number }) =>
    (await api.post<BulkResult>(`${base(kind)}/bulk`, body)).data,
  buttons: async (kind: PostKind, id: number) => (await api.get<PostButton[]>(`${base(kind)}/${id}/buttons`)).data,
  saveButtons: async (kind: PostKind, id: number, buttons: PostButton[]) =>
    (await api.post<PostButton[]>(`${base(kind)}/${id}/buttons`, buttons)).data,
  sendNow: async (id: number) => (await api.post<Post>(`/api/posts/${id}/send-now`)).data,
  pollResults: async (id: number) => (await api.get<PollResults>(`/api/posts/${id}/poll-results`)).data,
}

// ── templates ────────────────────────────────────────────────────────────────────
export const templates = {
  list: async () => (await api.get<Template[]>('/api/templates')).data,
  create: async (body: { name: string; description?: string }) => (await api.post<Template>('/api/templates', body)).data,
  update: async (id: number, body: Partial<Template>) => (await api.put<Template>(`/api/templates/${id}`, body)).data,
  copy: async (id: number, name: string) => (await api.post<Template>(`/api/templates/${id}/copy`, { name })).data,
  remove: async (id: number) => { await api.delete(`/api/templates/${id}`) },
  importTo: async (id: number, tripId: string) => { await api.post(`/api/templates/${id}/import/${tripId}`) },
  splitSections: async (id: number, dryRun: boolean) =>
    (await api.post<SectionSplit>(`/api/templates/${id}/sections/split`, { dry_run: dryRun })).data,
}

// ── the feedback questionnaire ───────────────────────────────────────────────────
export const questions = {
  list: async () => (await api.get<PollQuestion[]>('/api/polls')).data,
  create: async (body: Partial<PollQuestion>) => (await api.post<PollQuestion>('/api/polls', body)).data,
  update: async (id: number, body: Partial<PollQuestion>) => (await api.put<PollQuestion>(`/api/polls/${id}`, body)).data,
  remove: async (id: number) => { await api.delete(`/api/polls/${id}`) },
}

export const exportSheet = async (path: string) => { await api.post(`/api/export/${path}`) }

// ── «Shaxsiy kabinet»: what went to the pilgrim cabinet bot (user, 2026-11-14) ──────
/** One post the pilgrim bot was handed and still has: a trip's post, or a mass post
 *  («Ommaviy post · Faqat kabinetga») that went to every cabinet user. */
export interface CabinetItem {
  kind: 'post' | 'broadcast' | 'announcement'
  id: number
  trip_id: string | null
  trip_name: string | null
  /** The trip's departure day, YYYY-MM-DD; null for a mass post or a trip with no date. */
  trip_start_date: string | null
  day_number: number | null
  /** Telegram HTML, as the bot sent it. */
  text: string
  media_type: string | null
  media_count: number
  /** The trip's group got it too; deleting it here leaves the group's copy. */
  also_group: boolean
  /** When the pilgrim bot took it, UTC. */
  sent_at: string
}

/** One group of an announcement. `sent` false: the pilgrim bot has not taken it (yet).
 *  `delivered` null: the group's files were still going out when it answered. */
export interface AnnouncementGroup {
  trip_id: string
  name: string
  start_date: string | null
  sent: boolean
  recipients: number | null
  delivered: number | null
}

/** «E'lon yuborish» (owner, 2026-12-29; Turon announcements.py): one text and its files to
 *  the groups chosen, listed as one card. Taken back everywhere, it has no groups left. */
export interface Announcement extends CabinetItem {
  kind: 'announcement'
  groups: AnnouncementGroup[]
  running: boolean
  deleting: boolean
  recall?: { known: boolean; chats: number; failed: number; unreachable: number } | null
}

/** A group it can go to. `people`: numbers standing for the accounts it would reach, one
 *  number per person in every group; null = the pilgrim bot could not say. */
export interface AnnouncementTarget {
  trip_id: string
  name: string
  start_date: string | null
  end_date: string | null
  people: number[] | null
}

export interface AnnouncementFile { id: number; name: string; media_type: string }

export const announcements = {
  targets: async () =>
    (await api.get<{ connected: boolean; groups: AnnouncementTarget[] }>('/api/announcements/groups')).data,
  upload: async (file: Blob, name: string, onProgress: (share: number) => void) =>
    (await api.post<AnnouncementFile>('/api/announcements/files', file, {
      params: { name },
      headers: { 'Content-Type': file.type || 'application/octet-stream' },
      onUploadProgress: e => onProgress(e.total ? e.loaded / e.total : 0),
    })).data,
  send: async (body: { key: string; text: string; files: number[]; trip_ids: string[] }) =>
    (await api.post<Announcement>('/api/announcements', body)).data,
  get: async (id: number) => (await api.get<Announcement>(`/api/announcements/${id}`)).data,
  retry: async (id: number) => (await api.post<Announcement>(`/api/announcements/${id}/retry`)).data,
  remove: async (id: number) => (await api.post<Announcement>(`/api/announcements/${id}/delete`)).data,
}

/** The pilgrim bot's count of what it deleted. `known` false: it no longer remembered
 *  the post (restarted) — only the cabinet's list dropped it. `deleting`: a mass post,
 *  still being deleted. */
export interface CabinetRecall { known: boolean; chats: number; deleted: number; failed: number; deleting: boolean }

export const cabinet = {
  sent: async () =>
    (await api.get<{ connected: boolean; items: (CabinetItem | Announcement)[] }>('/api/cabinet/sent')).data,
  remove: async (kind: 'post' | 'broadcast', id: number) =>
    (await api.post<CabinetRecall>(`/api/cabinet/sent/${kind}/${id}/delete`)).data,
}

// ── «Paketlar»: templates per CRM package, picked up by new trips (owner, 2026-11-30) ──
/** done — the package's templates are in; waiting — the next pass puts them in; old — the
 *  trip was made before the switch was on and is left as it is; none — the package has no
 *  template with posts. */
export type PackageTripState = 'done' | 'waiting' | 'old' | 'none'

export interface PackageTrip {
  trip_id: string
  name: string
  start_date: string | null
  state: PackageTripState
  imported: number[]
}

export interface PackageCard {
  name: string
  /** false: the CRM no longer sells it; its templates stay. */
  in_crm: boolean
  templates: { id: number; name: string; post_count: number }[]
  trips: PackageTrip[]
}

export interface PackagesOverview {
  /** The link to the AI bot (where the packages come from) is set up. */
  configured: boolean
  enabled: boolean
  enabled_since: string
  synced_at: string | null
  packages: PackageCard[]
  /** Upcoming trips whose package is not known — they get nothing by themselves. */
  unknown_trips: { trip_id: string; name: string; start_date: string | null }[]
}

export const packages = {
  overview: async () => (await api.get<PackagesOverview>('/api/packages')).data,
  setEnabled: async (isEnabled: boolean) =>
    (await api.put<PackagesOverview>('/api/packages/settings', { is_enabled: isEnabled })).data,
  addTemplate: async (pkg: string, templateId: number) =>
    (await api.post<PackagesOverview>('/api/packages/templates', { package: pkg, template_id: templateId })).data,
  removeTemplate: async (pkg: string, templateId: number) =>
    (await api.delete<PackagesOverview>('/api/packages/templates', { params: { package: pkg, template_id: templateId } })).data,
  sync: async () => (await api.post<PackagesOverview>('/api/packages/sync')).data,
}
