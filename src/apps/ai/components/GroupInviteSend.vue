<template>
  <div v-if="available" class="border-t border-gray-100 pt-4 space-y-4">
    <h3 class="text-sm font-medium text-gray-900">Sana bo'yicha yuborish</h3>

    <p v-if="loaded && !dates.length" class="empty">Uchadigan guruh yo'q</p>
    <div v-else-if="dates.length" class="max-h-[32rem] overflow-y-auto rounded-xl border border-gray-100 divide-y divide-gray-100">
      <label v-for="d in dates" :key="d.date"
        class="flex items-start gap-3 px-4 py-3" :class="canPick(d) ? 'cursor-pointer hover:bg-gray-50' : ''">
        <input type="checkbox" class="checkbox mt-0.5 shrink-0" :checked="selected.has(d.date)"
          :disabled="running || !canPick(d)" @change="toggle(d.date)" />
        <span class="min-w-0 flex-1 space-y-1">
          <span class="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span class="text-sm font-medium text-gray-900 tabular-nums">{{ dayLabel(d.date) }}</span>
            <span class="text-sm text-gray-500 tabular-nums">{{ d.groups.length }} ta guruh</span>
            <span class="chip" :class="state(d).chip">{{ state(d).text }}</span>
            <span v-if="written(d)" class="text-sm text-gray-500 tabular-nums">{{ written(d) }}</span>
          </span>
          <span class="flex flex-wrap gap-x-1.5 text-sm text-gray-600">
            <span v-for="(g, i) in d.groups" :key="i">{{ name(g) }}{{ i < d.groups.length - 1 ? ' ·' : '' }}</span>
          </span>
          <span v-if="counts[d.date]?.unreadable.length" class="block text-sm text-rose-600">
            Bot ko'ra olmayapti: {{ counts[d.date]!.unreadable.map(name).join(', ') }}
          </span>
        </span>
      </label>
    </div>

    <div class="flex flex-wrap items-center justify-end gap-3">
      <span v-if="message" class="text-sm" :class="messageType === 'success' ? 'text-emerald-600' : 'text-rose-600'">
        {{ message }}
      </span>
      <button class="btn btn-primary" :disabled="running || !people" @click="send">
        {{ running ? `Yuborilmoqda: ${sentNow} kishiga` : people ? `Yuborish: ${chosen.length} ta sana, ${people} kishi` : 'Yuborish' }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
// «Join your group» sent now to the pilgrims of the chosen flight dates who are not in their
// group's chat, also to whom it went before, once a day (bot services/group_invites.py
// send_dates, owner 25.12.2026). The bot works through them in the background, a person a
// second: this asks how far it is, and finds a sending under way when the page is reopened.
import { computed, onMounted, onUnmounted, ref } from 'vue'
import api from '../../../api'

interface InviteDate { date: string; groups: string[] }
interface Counts { outside: number; left: number; written: number; today: number; unreadable: string[] }
interface Run {
  running: boolean; dates: string[]; sent: number; refused: number; unreadable: string[]; error: string | null
}

const POLL_MS = 2000

const available = ref(true)
const loaded = ref(false)
const dates = ref<InviteDate[]>([])
// Absent = being counted, null = could not be counted.
const counts = ref<Record<string, Counts | null>>({})
const selected = ref(new Set<string>())
const running = ref(false)
const sentNow = ref(0)
const message = ref('')
const messageType = ref<'success' | 'error'>('success')
let timer: ReturnType<typeof setTimeout> | null = null
let closed = false

// Whom a press writes to: not in the chat, and not tried today.
function left(d: InviteDate): number {
  return counts.value[d.date]?.left ?? 0
}
const canPick = (d: InviteDate) => left(d) > 0
const chosen = computed(() => dates.value.filter((d) => selected.value.has(d.date) && canPick(d)))
const people = computed(() => chosen.value.reduce((n, d) => n + left(d), 0))

function toggle(date: string) {
  const next = new Set(selected.value)
  if (!next.delete(date)) next.add(date)
  selected.value = next
  message.value = ''
}

function dayLabel(iso: string): string {
  const [y, m, d] = iso.split('-')
  return `${d}.${m}.${y}`
}

// «#281 SAJA 10 (07.01-16.01)»: the row already shows the date.
function name(title: string): string {
  return title.replace(/\s*\([^()]*\)\s*$/, '')
}

function state(d: InviteDate): { chip: string; text: string } {
  const c = counts.value[d.date]
  if (c === undefined) return { chip: 'chip-gray', text: 'Sanalmoqda...' }
  if (c === null) return { chip: 'chip-gray', text: "Sanab bo'lmadi" }
  if (c.outside) return { chip: 'chip-amber', text: `${c.outside} kishi guruhda emas` }
  return c.unreadable.length
    ? { chip: 'chip-gray', text: "Sanab bo'lmadi" }
    : { chip: 'chip-green', text: 'Hamma guruhda' }
}

function written(d: InviteDate): string {
  const c = counts.value[d.date]
  if (!c || !c.written) return ''
  return `${c.written} kishiga yozilgan` + (c.today ? `, bugun ${c.today}` : '')
}

// One date after another: Telegram is asked about every person.
async function count(list: string[]) {
  for (const date of list) {
    if (closed) return
    try {
      const { data } = await api.get(`/group-invites/dates/${date}`)
      counts.value = { ...counts.value, [date]: data }
    } catch {
      counts.value = { ...counts.value, [date]: null }
    }
  }
}

function show(run: Run) {
  const problems: string[] = []
  if (run.error) problems.push(run.error)
  if (run.refused) problems.push(`${run.refused} kishi botni bloklagan`)
  if (run.unreadable.length) problems.push(`Yuborib bo'lmadi: ${run.unreadable.map(name).join(', ')}`)
  message.value = [`Yuborildi: ${run.sent} kishiga`, ...problems].join('. ')
  messageType.value = run.error || run.unreadable.length || !run.sent ? 'error' : 'success'
}

async function follow(run: Run) {
  running.value = run.running
  sentNow.value = run.sent
  if (closed) return
  if (run.running) {
    timer = setTimeout(poll, POLL_MS)
    return
  }
  selected.value = new Set()
  if (!run.dates.length) {
    // The API was restarted in the middle and remembers nothing of it.
    message.value = "Yuborish to'xtab qoldi, qolganlari uchun qayta bosing"
    messageType.value = 'error'
    await count(dates.value.map((d) => d.date))
    return
  }
  show(run)
  await count(run.dates)
}

async function poll() {
  try {
    const { data } = await api.get('/group-invites/send')
    await follow(data)
  } catch {
    // The bot goes on without the page; ask again.
    if (!closed) timer = setTimeout(poll, POLL_MS)
  }
}

async function send() {
  running.value = true
  sentNow.value = 0
  message.value = ''
  try {
    const { data } = await api.post('/group-invites/send', { dates: chosen.value.map((d) => d.date) })
    await follow(data)
  } catch (e: any) {
    const detail = e?.response?.data?.detail
    message.value = typeof detail === 'string' ? detail : 'Xatolik yuz berdi'
    messageType.value = 'error'
    running.value = false
    // Somebody else's sending: show how far it is.
    if (e?.response?.status === 409) await poll()
  }
}

async function load() {
  try {
    const { data } = await api.get('/group-invites/dates')
    dates.value = data
    loaded.value = true
  } catch (e: any) {
    // An API without it yet (the bot is deployed first): nothing is shown.
    if (e?.response?.status === 404) {
      available.value = false
      return
    }
    const detail = e?.response?.data?.detail
    message.value = typeof detail === 'string' ? detail : "Yuklab bo'lmadi"
    messageType.value = 'error'
    return
  }
  try {
    const { data } = await api.get('/group-invites/send')
    if (data.running) await follow(data)
  } catch {
    // Only the progress of a sending started elsewhere.
  }
  await count(dates.value.map((d) => d.date))
}

onMounted(load)
onUnmounted(() => {
  closed = true
  if (timer) clearTimeout(timer)
})
</script>
