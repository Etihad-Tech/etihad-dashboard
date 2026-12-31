<template>
  <BaseModal :open="open" :title="pkg ? `Telegram-guruhlar · ${pkg.name}` : 'Telegram-guruhlar'" width="sm:max-w-4xl" @close="emit('close')">
    <div v-if="loading" class="flex justify-center py-10"><div class="spinner"></div></div>

    <template v-else>
      <div class="flex flex-wrap items-center gap-2">
        <div class="seg mr-auto">
          <button type="button" class="seg-btn" :class="{ 'seg-btn-on': tab === 'pending' }" @click="tab = 'pending'">
            Kutilmoqda<span v-if="pending.length" class="ml-1 tabular-nums text-gray-400">{{ pending.length }}</span>
          </button>
          <button type="button" class="seg-btn" :class="{ 'seg-btn-on': tab === 'done' }" @click="tab = 'done'">
            Yaratilgan<span class="ml-1 tabular-nums text-gray-400">{{ created.length }}</span>
          </button>
        </div>
        <button v-if="tab === 'done'" type="button" class="btn btn-secondary btn-sm"
          :disabled="exporting || created.length === 0" @click="exportXlsx">
          <div v-if="exporting" class="spinner w-3.5 h-3.5 border-[1.5px]"></div>
          <font-awesome-icon v-else icon="file-excel" class="w-3.5 h-3.5 text-emerald-600" />
          Excel'ga yuklash
        </button>
        <button type="button" class="icon-btn" :class="{ 'bg-gray-100 text-gray-900': tab === 'settings' }"
          title="Sozlamalar" @click="tab = 'settings'">
          <font-awesome-icon icon="gear" class="w-4 h-4" />
        </button>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_15rem] gap-4 items-start">
        <div class="min-w-0">
          <!-- Kutilmoqda -->
          <template v-if="tab === 'pending'">
            <p v-if="pending.length === 0" class="empty" :class="{ 'text-rose-600': pendingFailed }">
              {{ pendingFailed ? LOAD_ERROR : "Telegram-guruh ochilishi kerak bo'lgan guruh yo'q" }}
            </p>
            <div v-else class="max-h-[22rem] overflow-y-auto rounded-xl border border-gray-100">
              <table class="table">
                <thead>
                  <tr>
                    <th class="w-10 !pr-0">
                      <input type="checkbox" class="checkbox" :checked="allSelected"
                        :disabled="status?.running" @change="toggleAll" />
                    </th>
                    <th>Guruh raqami</th>
                    <th>Daraja</th>
                    <th>Reys sanasi</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="row in pending" :key="keyOf(row)" class="cursor-pointer"
                    :class="{ 'cursor-not-allowed': status?.running }" @click="toggleRow(row)">
                    <td class="!pr-0" @click.stop>
                      <input type="checkbox" class="checkbox" :checked="selected.has(keyOf(row))"
                        :disabled="status?.running" @change="toggleRow(row)" />
                    </td>
                    <td class="font-medium text-gray-900 tabular-nums">#{{ row.groupLabel }}</td>
                    <td class="text-gray-700">{{ row.levelName ?? '—' }}</td>
                    <td class="text-gray-500 tabular-nums whitespace-nowrap">{{ dateLabel(row.departureDate) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </template>

          <!-- Yaratilgan -->
          <template v-else-if="tab === 'done'">
            <p v-if="created.length === 0" class="empty" :class="{ 'text-rose-600': createdFailed }">
              {{ createdFailed ? LOAD_ERROR : "Bu paket uchun hali birorta Telegram-guruh yaratilmagan" }}
            </p>
            <div v-else class="max-h-[22rem] overflow-y-auto rounded-xl border border-gray-100">
              <table class="table">
                <thead>
                  <tr>
                    <th>Guruh raqami</th>
                    <th>Nomi</th>
                    <th>Havola</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="item in created" :key="item.key">
                    <td class="font-medium text-gray-900 tabular-nums">#{{ item.groupLabel }}</td>
                    <td class="text-gray-700">{{ item.title }}</td>
                    <td class="whitespace-nowrap">
                      <div v-if="item.inviteLink" class="flex items-center gap-1">
                        <button type="button" class="btn btn-ghost btn-sm" title="Nusxalash" @click="copyLink(item.inviteLink)">
                          <font-awesome-icon icon="link" class="w-3 h-3" />
                          <span class="max-sm:hidden">Nusxalash</span>
                        </button>
                        <a :href="item.inviteLink" target="_blank" rel="noopener noreferrer" class="btn btn-ghost btn-sm text-sky-700" title="Ochish">
                          <font-awesome-icon icon="arrow-up-right-from-square" class="w-3 h-3" />
                          <span class="max-sm:hidden">Ochish</span>
                        </a>
                      </div>
                      <span v-else class="text-gray-400">—</span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </template>

          <!-- Sozlamalar -->
          <template v-else>
            <div v-if="settingsLoading" class="flex justify-center py-8"><div class="spinner"></div></div>
            <p v-else-if="!settings" class="empty text-rose-600">{{ LOAD_ERROR }}</p>
            <div v-else class="space-y-5">
              <div>
                <p class="label">Botlar va a'zolar</p>
                <div class="space-y-1.5 max-h-60 overflow-y-auto">
                  <div v-for="bot in bots" :key="bot.username"
                    class="flex items-center gap-2 rounded-xl border border-gray-100 pl-3 pr-1.5 h-10">
                    <span class="flex-1 min-w-0 truncate text-sm font-mono text-gray-800" :title="'@' + bot.username">@{{ bot.username }}</span>
                    <template v-if="isDefaultBot(bot.username)">
                      <span class="chip chip-brand" title="Tizim uchun zarur bot — bu yerdan o'chirib bo'lmaydi">E’TIQOD</span>
                    </template>
                    <template v-else>
                      <label class="flex items-center gap-1.5 text-xs text-gray-500 select-none">
                        Admin
                        <ToggleSwitch :model-value="bot.admin" @update:model-value="toggleAdmin(bot.username)" />
                      </label>
                      <button type="button" class="icon-btn icon-btn-danger" title="O'chirish" @click="removeBot(bot.username)">
                        <font-awesome-icon icon="trash" class="w-3.5 h-3.5" />
                      </button>
                    </template>
                  </div>
                </div>
                <div class="flex items-center gap-2 mt-2">
                  <input v-model="newBot" type="text" class="input" placeholder="username" @keydown.enter.prevent="addBot" />
                  <button type="button" class="btn btn-secondary shrink-0" :disabled="!newBot.trim()" @click="addBot">
                    <font-awesome-icon icon="plus" class="w-3.5 h-3.5" />
                  </button>
                </div>
                <p v-if="bots.length === 0" class="error-text mt-1.5">Kamida bitta bot bo'lishi kerak</p>
              </div>

              <div>
                <p class="label">Guruhlar orasidagi vaqt (daqiqa)</p>
                <div class="flex items-center gap-2">
                  <input v-model="minMinutes" type="number" :min="floorMinutes" class="input w-24" aria-label="Min" />
                  <span class="text-gray-400">–</span>
                  <input v-model="maxMinutes" type="number" :min="floorMinutes" class="input w-24" aria-label="Maks" />
                </div>
                <p class="text-xs text-gray-400 mt-1.5">Xavfsizlik chegarasi: {{ floorMinutes }} daqiqadan kam bo'lmaydi</p>
                <p v-if="settingsError" class="error-text mt-1">{{ settingsError }}</p>
              </div>

              <div class="flex items-center gap-3">
                <button type="button" class="btn btn-primary" :disabled="saving || bots.length === 0 || !!settingsError" @click="saveSettings">
                  <div v-if="saving" class="spinner w-3.5 h-3.5 border-[1.5px] border-white border-t-transparent"></div>
                  Saqlash
                </button>
                <span v-if="settingsDirty" class="text-xs font-medium text-amber-700">Saqlanmagan o'zgarishlar bor</span>
              </div>
            </div>
          </template>
        </div>

        <!-- Progress / start -->
        <div class="rounded-xl border border-gray-100 bg-gray-50/60 p-3.5 space-y-3">
          <div v-if="status && status.total > 0" class="space-y-2">
            <div class="flex items-center gap-2">
              <span class="text-sm font-medium text-gray-900 mr-auto tabular-nums">Tayyor {{ status.done }} / {{ status.total }}</span>
              <span class="chip" :class="status.running ? 'chip-green' : 'chip-gray'">
                {{ status.running ? 'Yaratilmoqda' : "To'xtatilgan" }}
              </span>
            </div>
            <div class="h-1.5 rounded-full bg-gray-200 overflow-hidden">
              <div class="h-full rounded-full bg-brand-600 transition-all duration-300" :style="{ width: progress + '%' }"></div>
            </div>
            <p v-if="status.currentKey" class="text-xs text-gray-500 break-words">
              Hozir: {{ titleOf(status.currentKey) }}<template v-if="status.currentStep"> ({{ stepLabel(status.currentStep) }})</template>
            </p>
            <div v-if="status.errors.length" class="space-y-1.5">
              <p class="text-xs font-medium text-rose-600">Xatolar</p>
              <p v-for="e in status.errors" :key="e.key" class="text-xs text-rose-700 bg-rose-50 rounded-lg px-2.5 py-1.5 break-words">
                <template v-if="groupTitleOf(e.key)"><span class="font-medium">{{ groupTitleOf(e.key) }}</span> — </template>{{ errorText(e) }}
              </p>
            </div>
            <button v-if="status.running" type="button" class="btn btn-danger btn-sm w-full"
              :disabled="stopping || status.stopRequested" @click="stop">
              <font-awesome-icon icon="stop" class="w-3 h-3" />
              {{ status.stopRequested ? "To'xtatilmoqda…" : "To'xtatish" }}
            </button>
          </div>

          <div v-if="!status?.running && pending.length > 0"
            :class="{ 'pt-3 border-t border-gray-200': status && status.total > 0 }">
            <p class="label">Tanlangan guruhlar</p>
            <p class="text-2xl font-semibold text-gray-900 tabular-nums">{{ selected.size }}</p>
            <p class="label mt-2">Taxminiy vaqt</p>
            <p class="text-sm font-medium text-gray-700">{{ estimate }}</p>
            <button type="button" class="btn btn-primary w-full mt-3"
              :disabled="starting || selected.size === 0 || settingsDirty" @click="start">
              <div v-if="starting" class="spinner w-3.5 h-3.5 border-[1.5px] border-white border-t-transparent"></div>
              <font-awesome-icon v-else icon="play" class="w-3 h-3" />
              Yaratishni boshlash
            </button>
            <p v-if="settingsDirty" class="text-xs font-medium text-amber-700 mt-2">Avval sozlamalarni saqlang</p>
          </div>

          <p v-if="(!status || status.total === 0) && pending.length === 0" class="text-xs text-gray-400">—</p>
        </div>
      </div>

      <p v-if="loadError" class="error-text bg-rose-50 rounded-xl px-3 py-2">{{ loadError }}</p>
    </template>
  </BaseModal>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import BaseModal from '../../../components/BaseModal.vue'
import ToggleSwitch from '../../../components/ToggleSwitch.vue'
import api from '../../../api'
import { useToast } from '../../../composables/useToast'
import { useConfirm } from '../../../composables/useConfirm'
import { crmErrorText } from './telegramGroupsErrors'

// The CRM's «Telegram-guruhlar» window of one package (CRM TelegramGroupsModal.vue), on
// the dashboard (owner, 02.12.2026). Every call goes through the AI API to the CRM, so a
// run started here and one started in the CRM are the same run, with the same list.

interface Pending {
  departureId: string
  groupIndex: number
  seasonNo: number
  subNo: number
  groupLabel: string
  departureDate: string
  levelName: string | null
  suggestedTitle: string
}
interface Created { key: string; groupNo: number; subNo: number; groupLabel: string; title: string; inviteLink: string }
interface StatusItem { key: string; title: string; groupNo: number | null; done: boolean; inviteLink: string | null; error: string | null }
interface RunError { key: string; error: string; retryAt?: string | null }
interface Status {
  total: number
  done: number
  pending: number
  currentKey: string | null
  currentStep: string | null
  errors: RunError[]
  running: boolean
  stopRequested: boolean
  items: StatusItem[]
}
interface Bot { username: string; admin: boolean }
interface Settings { bots: Bot[]; createMinGap: number; createMaxGap: number; minSafeCreateGap: number }

const props = defineProps<{ open: boolean; pkg: { id: string; name: string } | null }>()
const emit = defineEmits<{ close: []; changed: [] }>()

const toast = useToast()
const { confirm } = useConfirm()
const LOAD_ERROR = "Ma'lumotlarni yuklab bo'lmadi. Qayta urinib ko'ring"
const BASE = '/crm-telegram-groups'
const POLL_MS = 8000

const loading = ref(false)
const loadError = ref('')
const pendingFailed = ref(false)
const createdFailed = ref(false)
const pending = ref<Pending[]>([])
const created = ref<Created[]>([])
const status = ref<Status | null>(null)
const tab = ref<'pending' | 'done' | 'settings'>('pending')
const selected = ref<Set<string>>(new Set())
const starting = ref(false)
const stopping = ref(false)
const exporting = ref(false)

const params = () => ({ templateId: props.pkg?.id })
const keyOf = (r: Pending) => `${r.departureId}:${r.groupIndex}`
const allSelected = computed(() => pending.value.length > 0 && selected.value.size === pending.value.length)
const progress = computed(() => (status.value && status.value.total ? Math.round(status.value.done * 100 / status.value.total) : 0))

function toggleRow(r: Pending) {
  if (status.value?.running) return
  const next = new Set(selected.value)
  const k = keyOf(r)
  if (next.has(k)) next.delete(k)
  else next.add(k)
  selected.value = next
}
function toggleAll() {
  selected.value = allSelected.value ? new Set() : new Set(pending.value.map(keyOf))
}

const MONTHS = ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avg', 'sen', 'okt', 'noy', 'dek']
function dateLabel(iso: string) {
  const [y, m, d] = iso.split('-').map(Number)
  return y && m && d ? `${d}-${MONTHS[m - 1]} ${y}` : iso
}

// ── Estimate: the gap sits BETWEEN groups, so N groups take N-1 gaps ──
const gapMin = computed(() => Math.round((settings.value?.createMinGap ?? 780) / 60))
const gapMax = computed(() => Math.round((settings.value?.createMaxGap ?? 1020) / 60))
function duration(total: number) {
  if (total < 60) return `~${total} daqiqa`
  const h = Math.floor(total / 60)
  const m = total % 60
  return m > 0 ? `${h} soat ${m} daqiqa` : `~${h} soat`
}
const estimate = computed(() => {
  const gaps = Math.max(selected.value.size - 1, 0)
  if (gaps === 0) return duration(5)
  return `${duration(gaps * gapMin.value)} – ${duration(gaps * gapMax.value)}`
})

// ── Progress lines ──
const STEPS: Record<string, string> = {
  waiting: 'yaratish oldidan kutilmoqda',
  create: 'guruh ochilmoqda',
  bots: "botlar va a'zolar qo'shilmoqda",
  admin: 'adminlik berilmoqda',
  topics: 'mavzular sozlanmoqda',
  member_rights: "a'zolar huquqlari sozlanmoqda",
  history: 'tarix ochilmoqda',
  photo: "rasm qo'yilmoqda",
  settings: "tarix ochilmoqda va rasm qo'yilmoqda",
  invite: 'havola olinmoqda',
  invite_qr: 'havola QR kodi joylanmoqda va qadalmoqda',
  cleanup: "xizmat xabarlari o'chirilmoqda",
  admin_audit: 'adminlar tekshirilmoqda',
  plain_chat: "guruhlar oddiy chatga o'tkazilmoqda",
}
const stepLabel = (s: string) => STEPS[s] ?? s
const titleOf = (key: string) => status.value?.items.find((i) => i.key === key)?.title ?? key
function groupTitleOf(key: string) {
  if (key.startsWith('_')) return ''
  return titleOf(key.split('#')[0] ?? key)
}

const STEP_ERRORS: Record<string, string> = {
  run: "Guruh yaratish to'xtadi. Qayta ishga tushiring",
  member_rights: "A'zolar huquqlari o'rnatilmadi. Guruh yaratilgan",
  photo: "Guruh rasmi qo'yilmadi. Guruh yaratilgan",
  members: "Guruhga hamma qo'shilmadi. Guruh yaratilgan",
  invite_qr: "Taklif QR-kodi to'liq joylanmadi. Keyingi ishga tushirishda tugaydi",
  group: 'Bu guruh yaratilmadi. Qayta ishga tushiring',
}
function tashkentTime(iso: string) {
  const ms = Date.parse(iso)
  if (Number.isNaN(ms)) return ''
  const at = new Date(Math.ceil(ms / 60_000) * 60_000)
  const fmt = (d: Date, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('ru-RU', { timeZone: 'Asia/Tashkent', ...o }).format(d)
  const clock = fmt(at, { hour: '2-digit', minute: '2-digit' })
  const day = fmt(at, { day: '2-digit', month: '2-digit' })
  return day === fmt(new Date(), { day: '2-digit', month: '2-digit' }) ? clock : `${day} ${clock}`
}
function errorText(e: RunError) {
  if (/FloodWait/i.test(e.error)) {
    const at = e.retryAt ? tashkentTime(e.retryAt) : ''
    return at ? `Telegram limiti. ${at} dan keyin qayta ishga tushiring` : 'Telegram vaqtincha chekladi. Keyinroq qayta ishga tushiring'
  }
  const step = e.key.startsWith('_') ? e.key.slice(1) : (e.key.split('#')[1] ?? 'group')
  return STEP_ERRORS[step] ?? STEP_ERRORS.group
}

// ── Loading + polling ──
let timer: ReturnType<typeof setInterval> | null = null
function stopPolling() {
  if (timer) clearInterval(timer)
  timer = null
}
function startPolling() {
  stopPolling()
  timer = setInterval(async () => {
    try {
      status.value = (await api.get(`${BASE}/status`)).data
      pending.value = (await api.get(`${BASE}/pending`, { params: params() })).data
      created.value = (await api.get(`${BASE}/created`, { params: params() })).data
      pendingFailed.value = false
      createdFailed.value = false
      if (!status.value?.running) {
        stopPolling()
        emit('changed')
      }
    } catch {
      // The last known state stays on screen; the next tick tries again.
    }
  }, POLL_MS)
}

async function loadAll() {
  if (!props.pkg) return
  loading.value = true
  loadError.value = ''
  pendingFailed.value = false
  createdFailed.value = false
  selected.value = new Set()
  tab.value = 'pending'
  newBot.value = ''
  // Settled, not all: the runner can be down while the CRM's own lists are fine.
  const [p, s, c, st] = await Promise.allSettled([
    api.get(`${BASE}/pending`, { params: params() }),
    api.get(`${BASE}/status`),
    api.get(`${BASE}/created`, { params: params() }),
    api.get(`${BASE}/settings`),
  ])
  if (p.status === 'fulfilled') pending.value = p.value.data
  else { pending.value = []; pendingFailed.value = true; loadError.value = crmErrorText(p.reason, LOAD_ERROR) }
  if (s.status === 'fulfilled') {
    status.value = s.value.data
    if (status.value?.running) startPolling()
  } else {
    status.value = null
    if (!loadError.value) loadError.value = crmErrorText(s.reason, LOAD_ERROR)
  }
  if (c.status === 'fulfilled') created.value = c.value.data
  else { created.value = []; createdFailed.value = true; if (!loadError.value) loadError.value = crmErrorText(c.reason, LOAD_ERROR) }
  if (st.status === 'fulfilled') applySettings(st.value.data)
  else settings.value = null
  if (pending.value.length === 0 && created.value.length > 0) tab.value = 'done'
  loading.value = false
}

watch(() => [props.open, props.pkg?.id], ([isOpen]) => {
  if (isOpen) void loadAll()
  else stopPolling()
}, { immediate: true })
onBeforeUnmount(stopPolling)

// ── Actions ──
async function start() {
  const n = selected.value.size
  if (n === 0) return
  const ok = await confirm({
    title: 'Telegram-guruhlar yaratish',
    message: `${n} ta guruh yaratiladi, taxminan ${estimate.value}. Bu haqiqiy va orqaga qaytarib bo'lmaydi`,
    confirmText: 'Ha, boshlash',
    icon: 'triangle-exclamation',
  })
  if (!ok) return
  starting.value = true
  try {
    status.value = (await api.post(`${BASE}/start`, { keys: Array.from(selected.value) })).data
    selected.value = new Set()
    pending.value = (await api.get(`${BASE}/pending`, { params: params() })).data
    created.value = (await api.get(`${BASE}/created`, { params: params() })).data
    if (status.value?.running) startPolling()
    emit('changed')
  } catch (e) {
    toast.error(crmErrorText(e, "Guruhlarni yaratishni boshlab bo'lmadi"))
  } finally {
    starting.value = false
  }
}

async function stop() {
  stopping.value = true
  try {
    status.value = (await api.post(`${BASE}/stop`)).data
  } catch (e) {
    toast.error(crmErrorText(e, "Guruhlarni yaratishni to'xtatib bo'lmadi"))
  } finally {
    stopping.value = false
  }
}

async function copyLink(link: string) {
  try {
    await navigator.clipboard.writeText(link)
    toast.success('Havola nusxalandi')
  } catch {
    toast.error("Havolani nusxalab bo'lmadi")
  }
}

function fileName(header: unknown) {
  const fallback = `telegram-guruhlar-${(props.pkg?.name || 'paket').replace(/[\\/:*?"<>|]+/g, '-')}.xlsx`
  if (typeof header !== 'string') return fallback
  const m = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(header)
  const raw = m?.[1]?.trim().replace(/[\\/]/g, '').replace(/^\.+/, '')
  return raw ? decodeURIComponent(raw) : fallback
}

async function exportXlsx() {
  if (exporting.value || created.value.length === 0) return
  exporting.value = true
  try {
    const res = await api.get(`${BASE}/created.xlsx`, { params: params(), responseType: 'blob' })
    const blob = res.data as Blob
    const head = new Uint8Array(await blob.slice(0, 2).arrayBuffer())
    if (head[0] !== 0x50 || head[1] !== 0x4b) throw new Error('not xlsx')
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = fileName(res.headers?.['content-disposition'])
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  } catch {
    toast.error("Faylni yuklab bo'lmadi")
  } finally {
    exporting.value = false
  }
}

// ── Settings: the bots invited into every new group, and the pace ──
const settings = ref<Settings | null>(null)
const settingsLoading = ref(false)
const saving = ref(false)
const bots = ref<Bot[]>([])
const newBot = ref('')
const minMinutes = ref<string | number>(13)
const maxMinutes = ref<string | number>(17)

// Turon's bot posts in every new group's closed topic: always there, always admin.
const DEFAULT_BOTS = new Set(['etihad_safari_bot'])
const isDefaultBot = (u: string) => DEFAULT_BOTS.has(u)
const toNum = (v: string | number) => { const n = Number(String(v).trim()); return Number.isFinite(n) ? n : 0 }
const floorMinutes = computed(() => Math.round((settings.value?.minSafeCreateGap ?? 780) / 60))

function applySettings(s: Settings) {
  settings.value = s
  bots.value = s.bots.map((b) => ({ ...b }))
  minMinutes.value = Math.round(s.createMinGap / 60)
  maxMinutes.value = Math.round(s.createMaxGap / 60)
}

const settingsError = computed(() => {
  if (!settings.value) return ''
  const lo = toNum(minMinutes.value)
  const hi = toNum(maxMinutes.value)
  if (lo < floorMinutes.value) return `Minimal vaqt ${floorMinutes.value} daqiqadan kam bo'la olmaydi`
  if (hi < lo) return "Maksimal vaqt minimaldan kam bo'la olmaydi"
  return ''
})

// A bot added on screen but not saved is NOT used by a run (owner, CRM 24.09) — Start waits.
const settingsDirty = computed(() => {
  if (newBot.value.trim()) return true
  const s = settings.value
  if (!s) return false
  const pairs = (l: Bot[]) => JSON.stringify(l.map((b) => [b.username, b.admin]))
  return pairs(bots.value) !== pairs(s.bots)
    || toNum(minMinutes.value) !== Math.round(s.createMinGap / 60)
    || toNum(maxMinutes.value) !== Math.round(s.createMaxGap / 60)
})

watch(tab, async (t) => {
  if (t !== 'settings' || settings.value || settingsLoading.value) return
  settingsLoading.value = true
  try {
    applySettings((await api.get(`${BASE}/settings`)).data)
  } catch {
    settings.value = null
  } finally {
    settingsLoading.value = false
  }
})

function addBot() {
  const u = newBot.value.trim().replace(/^@/, '')
  if (!u) return
  if (!bots.value.some((b) => b.username === u)) bots.value = [...bots.value, { username: u, admin: true }]
  newBot.value = ''
}
function removeBot(u: string) {
  if (isDefaultBot(u)) return
  bots.value = bots.value.filter((b) => b.username !== u)
}
function toggleAdmin(u: string) {
  if (isDefaultBot(u)) return
  bots.value = bots.value.map((b) => (b.username === u ? { ...b, admin: !b.admin } : b))
}

async function saveSettings() {
  if (newBot.value.trim()) addBot()
  if (bots.value.length === 0 || settingsError.value) return
  saving.value = true
  try {
    const { data } = await api.post(`${BASE}/settings`, {
      bots: bots.value.map((b) => (isDefaultBot(b.username) ? { ...b, admin: true } : b)),
      createMinGap: toNum(minMinutes.value) * 60,
      createMaxGap: toNum(maxMinutes.value) * 60,
    })
    applySettings(data)
    toast.success('Sozlamalar saqlandi')
  } catch (e) {
    toast.error(crmErrorText(e, "Sozlamalarni saqlab bo'lmadi"))
  } finally {
    saving.value = false
  }
}
</script>
