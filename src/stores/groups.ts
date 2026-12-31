import { defineStore } from 'pinia'
import { ref } from 'vue'
import { aiApi, teamApi } from '../api'
import { phaseNote, tripPhase, type TripPhase } from '../apps/team/format'
import { factsOf, issuesOf, ISSUE_LABEL, type GroupFacts, type Issue } from '../utils/groupIssues'

export interface GroupInfo {
  chat_id: string
  title: string
  ai_bot: boolean
  turon_bot: boolean
  trip_id: string | null
  trip_name: string | null
  is_activated: boolean
  hotel_tier: string | null  // '' = avtomatik (nomdan aniqlanadi) | 'comfort' | 'premium'
  ellikboshi_username: string | null  // LEGACY single leader; fallback when no city is set
  // Per-CITY leaders (owner, 2026-08-16): a group may be led by one person in Makka and
  // another in Madina, so who is DM'd depends on where the group is standing today. Set
  // on the Ellikboshilar screen; shown here read-only.
  ellikboshi_makka: string | null
  ellikboshi_madina: string | null
  trip_start_date: string | null  // 'YYYY-MM-DD' departure date; drives the exact flight answer
  hotel_makka: string | null  // this group's Makka hotel (per-hotel facility answers)
  hotel_madina: string | null  // this group's Madina hotel
  phase: TripPhase       // where the trip stands today, by Turon's own dates
  phase_note: string     // «8 kundan keyin», «Safarda · 3-kun»
  facts: GroupFacts
  issues: Issue[]        // what is still missing (utils/groupIssues)
}

export const useGroupsStore = defineStore('groups', () => {
  const items = ref<GroupInfo[]>([])
  const loading = ref(false)
  const sending = ref<string | null>(null)
  // The servers that did not answer the last load, by name — the page says so instead of
  // showing an empty list or groups «without a bot».
  const failed = ref<string[]>([])

  async function fetchGroups() {
    loading.value = true
    try {
      const [tripsResult, teamGroupsResult, aiGroupsResult] = await Promise.allSettled([
        teamApi.get('/api/trips'),
        teamApi.get('/api/group-chats'),
        aiApi.get('/groups'),
      ])

      failed.value = [
        ...(tripsResult.status === 'rejected' || teamGroupsResult.status === 'rejected' ? ['Turon bot'] : []),
        ...(aiGroupsResult.status === 'rejected' ? ['AI bot'] : []),
      ]
      // Without the trips there is no list: keep what is on the screen.
      if (tripsResult.status === 'rejected') return

      const turonGroupIds = new Set<string>()
      if (teamGroupsResult.status === 'fulfilled') {
        for (const g of teamGroupsResult.value.data) {
          turonGroupIds.add(String(g.chat_id))
        }
      }

      // AI-bot membership AND the per-group settings (tier/ellikboshi/date/hotels)
      // both come from /groups — the AI endpoint the qa role can call. (/messages/groups
      // is admin-only, so a qa login would get an empty ai_bot set and the Start button
      // would stay locked.) /groups is already Turon-filtered to trip-bound groups.
      const aiRows = new Map<string, any>()
      if (aiGroupsResult.status === 'fulfilled') {
        for (const g of aiGroupsResult.value.data) aiRows.set(String(g.id), g)
      }

      const merged: GroupInfo[] = []
      if (tripsResult.status === 'fulfilled') {
        for (const trip of tripsResult.value.data) {
          if (!trip.group_chat_id) continue
          const chatId = String(trip.group_chat_id)
          const row = aiRows.get(chatId)
          const ai_bot = !!row
          const turon_bot = turonGroupIds.has(chatId)
          const facts = factsOf(row ?? {})
          const phase = tripPhase(trip)
          // Without the AI bot nothing is known about the group's settings, so only the
          // missing bot is named; a trip that is over needs nothing any more.
          const issues: Issue[] = []
          if (phase !== 'over') {
            // A bot is missing only when its list arrived without this group.
            if (!ai_bot && !failed.value.includes('AI bot')) issues.push({ key: 'ai_bot', label: ISSUE_LABEL.ai_bot })
            if (!turon_bot && !failed.value.includes('Turon bot')) issues.push({ key: 'turon_bot', label: ISSUE_LABEL.turon_bot })
            if (ai_bot) issues.push(...issuesOf(facts))
          }
          merged.push({
            chat_id: chatId,
            title: trip.name,
            ai_bot,
            turon_bot,
            trip_id: trip.trip_id,
            trip_name: trip.name,
            is_activated: !!trip.is_activated,
            hotel_tier: row?.hotel_tier || '',
            ellikboshi_username: row?.ellikboshi_username || '',
            ellikboshi_makka: row?.ellikboshi_makka || '',
            ellikboshi_madina: row?.ellikboshi_madina || '',
            trip_start_date: row?.trip_start_date || '',
            hotel_makka: row?.hotel_makka || '',
            hotel_madina: row?.hotel_madina || '',
            phase,
            phase_note: phaseNote(trip),
            facts,
            issues,
          })
        }
      }

      items.value = merged
    } finally {
      loading.value = false
    }
  }

  async function sendNowPosts(tripId: string, chatId: string) {
    sending.value = chatId
    try {
      const { data } = await teamApi.post(`/api/trips/${tripId}/send-now-posts`)
      const { data: trip } = await teamApi.get(`/api/trips/${tripId}`)
      // The DATE only. Turon owns the departure date; ai/Guruhlar owns the trip's
      // SHAPE, and this button must not write any part of it.
      //
      // It used to push the Turon trip's day map too. Turon has no Jidda leg and its
      // template default is a 10-day Madina-first map (Madina 1-5 / Makka 6-10) that is
      // wrong for every package on the Shanba plane — and planting it does more than
      // put wrong days in: it also sets the Marshrut that every later edit in Guruhlar
      // inherits, so the office corrects the night COUNTS and the route stays backwards.
      // That is what the audit trail for -1004342086945 shows: a correct Makka-first map
      // saved at 2026-07-31 17:56:57, Turon's Madina-first template over it 44s later,
      // and the 08-10 edits still Madina-first. #56 stopped it OVERWRITING a map; a
      // group with none still got one, which is how it starts.
      //
      // A group with no map is visible and safe: Guruhlar flags it in red ("Kechalar
      // kiritilmagan — bot shaharni bilmaydi"), and the bot with no city tags no crew
      // rather than the wrong city's crew.
      if (trip.start_date) {
        await aiApi.put(`/groups/${chatId}/location/public`, { trip_start_date: trip.start_date })
      }

      const idx = items.value.findIndex(g => g.chat_id === chatId)
      if (idx !== -1) items.value[idx].is_activated = true
      return data
    } finally {
      sending.value = null
    }
  }






  return { items, loading, sending, failed, fetchGroups, sendNowPosts }
})
