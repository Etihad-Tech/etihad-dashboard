<template>
  <AppShell>
    <div class="page">
      <div class="page-head">
        <h1 class="page-title">Majlislar</h1>
        <button class="btn btn-secondary" :disabled="loading" @click="load">
          <font-awesome-icon icon="arrows-rotate" class="w-3.5 h-3.5" />
          Yangilash
        </button>
      </div>

      <div v-if="loading && !days.length" class="flex justify-center py-12"><div class="spinner"></div></div>

      <div v-else-if="loadError" class="card empty">{{ loadError }}</div>

      <div v-else-if="!days.length" class="card empty">Yaqin kunlarda majlis yo'q</div>

      <div v-else class="space-y-4">
        <div v-for="d in days" :key="d.majlis_date" class="card p-4 sm:p-5 space-y-4">
          <div class="flex flex-wrap items-center gap-x-3 gap-y-2">
            <div class="w-9 h-9 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
              <font-awesome-icon icon="users" class="w-4 h-4" />
            </div>
            <div class="min-w-0 mr-auto">
              <h3 class="section-title">{{ dayLabel(d.majlis_date) }}</h3>
              <p class="text-xs text-gray-500 mt-0.5">Reys: {{ dayLabel(d.departure_date) }}</p>
            </div>
            <span class="chip chip-gray" :title="`${d.pax_booked} / ${d.pax_capacity}`">
              {{ peopleTotal(d) }} kishi<template v-if="d.fill_pct !== null"> · {{ d.fill_pct }}%</template>
            </span>
            <span v-if="d.announced_at" class="chip chip-green">
              <font-awesome-icon icon="circle-check" class="w-3 h-3" />
              E'lon qilindi
            </span>
            <span v-else-if="!d.bot_announces" class="chip chip-gray">Ofis e'lon qiladi</span>
            <template v-else>
              <span v-if="d.needs_confirm && !d.pending && d.confirmed_by" class="chip chip-green"
                :title="d.confirmed_by">
                <font-awesome-icon icon="check" class="w-3 h-3" />
                Tasdiqlandi
              </span>
              <span v-if="d.announce_on" class="chip chip-blue">
                <font-awesome-icon icon="paper-plane" class="w-3 h-3" />
                E'lon: {{ dayLabel(d.announce_on) }}
              </span>
            </template>
            <button v-if="d.bot_announces && d.needs_confirm && d.pending > 0" class="btn btn-primary btn-sm"
              :disabled="confirmingDate === d.majlis_date" @click="confirmDay(d)">
              <font-awesome-icon icon="check" class="w-3.5 h-3.5" />
              Tasdiqlash
            </button>
          </div>

          <p v-if="d.over > 0" class="text-xs text-rose-700 bg-rose-50 rounded-lg px-3 py-2">
            {{ d.over }} kishiga joy yetmadi
          </p>

          <div class="grid gap-3 max-md:grid-cols-1 md:grid-cols-2 2xl:grid-cols-4">
            <div v-for="s in d.slots" :key="s.time" class="rounded-xl border border-gray-100 p-3 space-y-2.5">
              <div class="flex items-baseline gap-2">
                <span class="text-lg font-semibold text-gray-900 tabular-nums">{{ s.time }}</span>
                <span class="text-xs tabular-nums ml-auto" :class="s.people > s.seats ? 'text-rose-600 font-semibold' : 'text-gray-500'">
                  {{ s.people }} / {{ s.seats }}
                </span>
              </div>
              <div class="h-1.5 rounded-full bg-gray-100 overflow-hidden">
                <div class="h-full rounded-full" :class="s.people > s.seats ? 'bg-rose-500' : 'bg-brand-600'"
                  :style="{ width: Math.min(100, Math.round(s.people * 100 / Math.max(1, s.seats))) + '%' }"></div>
              </div>

              <div v-for="g in s.groups" :key="g.id" class="space-y-1.5 py-1">
                <div class="flex items-center gap-2">
                  <div class="min-w-0 flex-1">
                    <div class="flex items-center gap-1.5">
                      <span class="text-sm font-medium text-gray-900 tabular-nums">{{ g.label ? `#${g.label}` : 'Raqamsiz guruh' }}</span>
                      <span class="text-xs text-gray-500 tabular-nums whitespace-nowrap">{{ g.people }} kishi</span>
                      <font-awesome-icon v-if="g.announce_status === 'sent'" icon="circle-check"
                        class="w-3.5 h-3.5 text-emerald-600 shrink-0" title="E'lon yuborildi" />
                      <font-awesome-icon v-else-if="g.confirmed && !g.announced_at" icon="check"
                        class="w-3.5 h-3.5 text-sky-600 shrink-0" title="Tasdiqlangan" />
                    </div>
                    <p v-if="g.package" class="text-xs text-gray-400 truncate">{{ g.package }}</p>
                  </div>
                  <select class="input input-sm w-28 shrink-0"
                    :value="g.decided_by === 'bot' && !g.announced_at ? '' : g.time"
                    :disabled="!!g.announced_at || savingId === g.id"
                    :title="g.announced_at ? 'E\'lon yuborilgan' : ''"
                    @change="setTime(g, ($event.target as HTMLSelectElement).value)">
                    <option value="">Avtomatik</option>
                    <option v-for="t in timeChoices(g)" :key="t" :value="t">{{ t }}</option>
                  </select>
                </div>
                <div v-if="g.comfort || g.is_open || !g.has_chat || g.announce_status === 'absent' || g.announce_status === 'failed'"
                  class="flex flex-wrap gap-1">
                  <span v-if="g.comfort" class="chip chip-violet">Comfort</span>
                  <span v-if="g.is_open" class="chip chip-amber">Sotuvda</span>
                  <span v-if="!g.has_chat" class="chip chip-gray">Guruh ulanmagan</span>
                  <span v-if="g.announce_status === 'absent'" class="chip chip-red">Bot guruhda yo'q</span>
                  <span v-else-if="g.announce_status === 'failed'" class="chip chip-red">Yuborilmadi</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </AppShell>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import AppShell from '../../../components/AppShell.vue'
import api from '../../../api'
import { useToast } from '../../../composables/useToast'

// The pre-flight meeting the support bot plans from the CRM and announces in the groups
// itself (bot services/majlis_auto.py, owner 29.11.2026 — «Majlis tartibi»). The office
// moves a group to another time, or back to «Avtomatik», until its invite is sent.
// Owner 05.12.2026: with «E'londan oldin tasdiqlash» on, only a confirmed plan goes out —
// «Tasdiqlash» here, or the same button under the list the bot sends the admins
// (bot services/majlis_confirm.py). Moving a group takes its confirmation off.

interface MajlisGroup {
  id: number
  label: string | null
  package: string | null
  people: number
  comfort: boolean
  is_open: boolean
  has_chat: boolean
  time: string | null
  decided_by: 'bot' | 'office' | 'guruhlar'
  announced_at: string | null
  announce_status: 'sending' | 'sent' | 'failed' | 'absent' | null
  confirmed: boolean
}

interface MajlisSlot { time: string; people: number; seats: number; groups: MajlisGroup[] }

interface MajlisDay {
  majlis_date: string
  departure_date: string
  pax_capacity: number
  pax_booked: number
  fill_pct: number | null
  over: number
  announce_on: string | null
  announced_at: string | null
  bot_announces: boolean
  needs_confirm: boolean
  pending: number
  pending_sig: string | null
  confirmed_by: string | null
  slots: MajlisSlot[]
}

const toast = useToast()
const days = ref<MajlisDay[]>([])
const times = ref<string[]>([])
const loading = ref(false)
const loadError = ref('')
const savingId = ref<number | null>(null)
const confirmingDate = ref<string | null>(null)

const WEEKDAYS = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba']
const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr']

function parseISO(s: string) { const [y, m, d] = s.split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1) }
function dayLabel(iso: string) { const d = parseISO(iso); return `${WEEKDAYS[d.getDay()]}, ${d.getDate()}-${MONTHS[d.getMonth()]}` }
function peopleTotal(d: MajlisDay) { return d.slots.reduce((n, s) => n + s.people, 0) }

/** The day's times plus the group's own one (set by the office, or announced). */
function timeChoices(g: MajlisGroup) {
  const out = [...times.value]
  if (g.time && (g.decided_by !== 'bot' || g.announced_at) && !out.includes(g.time)) out.push(g.time)
  return out.sort()
}

async function load() {
  loading.value = true
  loadError.value = ''
  try {
    const { data } = await api.get('/majlis/days')
    times.value = data.times
    days.value = data.days
  } catch {
    loadError.value = "Yuklab bo'lmadi"
  } finally {
    loading.value = false
  }
}

async function setTime(g: MajlisGroup, value: string) {
  savingId.value = g.id
  try {
    await api.put(`/majlis/groups/${g.id}`, { time: value || null })
    await load()
  } catch (e: any) {
    toast.error(e?.response?.data?.detail || 'Xatolik yuz berdi')
    await load()
  } finally {
    savingId.value = null
  }
}

/** The day's plan as shown: the server refuses it (409) if it changed meanwhile. */
async function confirmDay(d: MajlisDay) {
  confirmingDate.value = d.majlis_date
  try {
    const { data } = await api.post(`/majlis/days/${d.majlis_date}/confirm`, { signature: d.pending_sig })
    toast.success(data.sent ? `Tasdiqlandi · ${data.sent} ta guruhga e'lon yuborildi` : 'Tasdiqlandi')
    // The staff group did not take the confirmed schedule (null = no group is chosen).
    if (data.schedule === false) {
      toast.error('Jadval xodimlar guruhiga yuborilmadi — Safar sozlamalarini tekshiring')
    }
  } catch (e: any) {
    toast.error(e?.response?.data?.detail || 'Xatolik yuz berdi')
  } finally {
    confirmingDate.value = null
    await load()
  }
}

onMounted(load)
</script>
