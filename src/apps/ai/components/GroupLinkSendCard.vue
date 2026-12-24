<template>
  <div v-if="available" class="card p-5 space-y-4">
    <h2 class="section-title">Havolalarni sana bo'yicha yuborish</h2>

    <p v-if="loaded && !dates.length" class="empty">Uchadigan guruh yo'q</p>
    <div v-else-if="dates.length" class="max-h-[32rem] overflow-y-auto rounded-xl border border-gray-100 divide-y divide-gray-100">
      <label v-for="d in dates" :key="d.date"
        class="flex items-start gap-3 px-4 py-3 cursor-pointer hover:bg-gray-50">
        <input type="checkbox" class="checkbox mt-0.5 shrink-0" :checked="selected.has(d.date)"
          :disabled="sending" @change="toggle(d.date)" />
        <span class="min-w-0 flex-1 space-y-1">
          <span class="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span class="text-sm font-medium text-gray-900 tabular-nums">{{ dayLabel(d.date) }}</span>
            <span class="text-sm text-gray-500 tabular-nums">{{ d.groups.length }} ta guruh</span>
            <span class="chip" :class="state(d).chip">{{ state(d).text }}</span>
          </span>
          <span class="flex flex-wrap gap-x-1.5 text-sm text-gray-600">
            <span v-for="(g, i) in d.groups" :key="i">{{ name(g) }}{{ i < d.groups.length - 1 ? ' ·' : '' }}</span>
          </span>
        </span>
      </label>
    </div>

    <div class="flex flex-wrap items-center justify-end gap-3">
      <span v-if="message" class="text-sm" :class="messageType === 'success' ? 'text-emerald-600' : 'text-rose-600'">
        {{ message }}
      </span>
      <button class="btn btn-primary" :disabled="sending || !chosen.length" @click="send">
        {{ sending ? 'Yuborilmoqda...' : chosen.length ? `Yuborish: ${chosen.length} ta sana, ${linkCount} ta havola` : 'Yuborish' }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
// The groups' join links sent to the staff group now, for the flight dates the office picks
// (bot services/group_link_post.py send_dates, owner 24.12.2026). A date goes as one whole
// list, also when the automatic posting is switched off; the bot does not repeat it later.
import { computed, onMounted, ref } from 'vue'
import api from '../../../api'

interface LinkGroup { title: string | null; posted_at: string | null }
interface LinkDate { date: string; groups: LinkGroup[] }

const available = ref(true)
const loaded = ref(false)
const dates = ref<LinkDate[]>([])
const selected = ref(new Set<string>())
const sending = ref(false)
const message = ref('')
const messageType = ref<'success' | 'error'>('success')

const chosen = computed(() => dates.value.filter((d) => selected.value.has(d.date)))
const linkCount = computed(() => chosen.value.reduce((n, d) => n + d.groups.length, 0))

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
function name(g: LinkGroup): string {
  return (g.title ?? '—').replace(/\s*\([^()]*\)\s*$/, '')
}

function state(d: LinkDate): { chip: string; text: string } {
  const posted = d.groups.map((g) => g.posted_at).filter((x): x is string => !!x)
  const left = d.groups.length - posted.length
  if (!posted.length) return { chip: 'chip-gray', text: 'Yuborilmagan' }
  if (left) return { chip: 'chip-amber', text: `${left} tasi yuborilmagan` }
  const last = posted.map((x) => new Date(x)).sort((a, b) => b.getTime() - a.getTime())[0]
  const day = new Intl.DateTimeFormat('ru-RU', {
    timeZone: 'Asia/Tashkent', day: '2-digit', month: '2-digit',
  }).format(last)
  return { chip: 'chip-green', text: `Yuborilgan ${day}` }
}

async function load() {
  try {
    const { data } = await api.get('/group-link-post/dates')
    dates.value = data
    loaded.value = true
  } catch (e: any) {
    // An API without it yet (the bot is deployed first): the card is not shown.
    if (e?.response?.status === 404) {
      available.value = false
      return
    }
    message.value = "Yuklab bo'lmadi"
    messageType.value = 'error'
  }
}

async function send() {
  sending.value = true
  message.value = ''
  try {
    const { data } = await api.post('/group-link-post/send', { dates: chosen.value.map((d) => d.date) })
    dates.value = data.dates
    const problems: string[] = []
    if (data.error) problems.push(`Telegram qabul qilmadi: ${data.error}`)
    if (data.missing.length) problems.push(`Havolasi yo'q: ${data.missing.join(', ')}`)
    const done = `Yuborildi: ${data.sent.length} ta sana, ${data.links} ta havola`
    message.value = [...(data.sent.length ? [done] : []), ...problems].join('. ')
    messageType.value = problems.length ? 'error' : 'success'
    // What did not go stays ticked, to press again.
    selected.value = data.error
      ? new Set([...selected.value].filter((d) => !data.sent.includes(d)))
      : new Set()
  } catch (e: any) {
    const detail = e?.response?.data?.detail
    message.value = typeof detail === 'string' ? detail : 'Xatolik yuz berdi'
    messageType.value = 'error'
  } finally {
    sending.value = false
  }
}

onMounted(load)
</script>
