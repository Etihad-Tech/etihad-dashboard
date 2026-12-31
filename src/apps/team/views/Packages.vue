<template>
  <AppShell>
    <div class="page">
      <div class="page-head">
        <h1 class="page-title">Paket shablonlari</h1>
        <div class="flex items-center gap-3">
          <label v-if="data" class="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
            <ToggleSwitch :model-value="data.enabled" :disabled="busy" @update:model-value="toggle" />
            Yangi safarlarga avtomatik
          </label>
          <button class="icon-btn" title="Yangilash" :disabled="loading || syncing" @click="refresh">
            <font-awesome-icon icon="rotate-right" class="w-3.5 h-3.5" :class="syncing ? 'animate-spin' : ''" />
          </button>
        </div>
      </div>

      <div v-if="loading" class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        <div v-for="i in 6" :key="i" class="card p-4 space-y-3">
          <div class="h-4 w-28 rounded bg-gray-100"></div>
          <div class="h-3 w-48 rounded bg-gray-100"></div>
          <div class="h-8 rounded-lg bg-gray-100"></div>
        </div>
      </div>
      <p v-else-if="loadError" class="card empty text-rose-600">{{ loadError }}</p>

      <template v-else-if="data">
        <p class="text-xs -mt-2" :class="data.configured ? 'text-gray-500' : 'text-rose-600'">
          {{ !data.configured ? "AI bot bilan aloqa yo'q" : data.synced_at ? `Sinxron: ${fmtDateTime(data.synced_at)}` : 'Sinxronlanmagan' }}
        </p>

        <div v-if="data.packages.length === 0" class="card empty">Paketlar yo'q</div>

        <div v-else class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          <div v-for="pk in data.packages" :key="pk.name" class="card p-4 flex flex-col gap-3"
            :class="hasTemplates(pk) ? '' : 'border-rose-200'">
            <div class="flex items-start justify-between gap-3">
              <p class="min-w-0 text-base font-semibold text-gray-900 leading-tight truncate">{{ pk.name }}</p>
              <div class="flex flex-col items-end gap-1 shrink-0">
                <span class="chip" :class="hasTemplates(pk) ? 'chip-green' : 'chip-red'">{{ hasTemplates(pk) ? 'shablon bor' : "shablon yo'q" }}</span>
                <span v-if="!pk.in_crm" class="chip chip-amber">CRMda yo'q</span>
              </div>
            </div>

            <div v-if="pk.templates.length" class="-my-1 divide-y divide-gray-100 text-sm">
              <div v-for="t in pk.templates" :key="t.id" class="flex items-center gap-2 py-1">
                <router-link :to="`/team/templates/${t.id}`" class="flex-1 min-w-0 truncate font-medium text-gray-800 hover:underline">{{ t.name }}</router-link>
                <span class="text-xs tabular-nums shrink-0" :class="t.post_count ? 'text-gray-400' : 'text-rose-600'">{{ t.post_count }} post</span>
                <button class="icon-btn icon-btn-danger shrink-0" title="Paketdan olib tashlash" :disabled="busy" @click="remove(pk, t.id)">
                  <font-awesome-icon icon="xmark" class="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <p class="text-xs text-gray-500">
              {{ pk.trips.length }} safar<template v-if="pk.trips.length">:
                <template v-for="(c, i) in tripCounts(pk)" :key="c.key"><template v-if="i"> · </template><span :class="c.cls">{{ c.n }} {{ c.label }}</span></template>
              </template>
            </p>

            <div v-if="open === pk.name + ':add'" class="-mx-1 max-h-48 overflow-y-auto divide-y divide-gray-100 border-y border-gray-100">
              <button v-for="t in choices(pk)" :key="t.id" type="button" :disabled="busy"
                class="w-full flex items-center gap-2 px-1 py-1.5 text-left text-xs hover:bg-gray-50 disabled:opacity-50" @click="add(pk, t.id)">
                <span class="flex-1 min-w-0 truncate text-gray-800">{{ t.name }}</span>
                <font-awesome-icon icon="plus" class="w-3 h-3 text-gray-400" />
              </button>
            </div>
            <div v-if="open === pk.name + ':trips' && pk.trips.length" class="-mx-1 max-h-48 overflow-y-auto divide-y divide-gray-100 border-y border-gray-100">
              <router-link v-for="tr in pk.trips" :key="tr.trip_id" :to="`/team/trips/${tr.trip_id}`"
                class="flex items-center gap-2 px-1 py-1.5 text-xs hover:bg-gray-50">
                <span class="flex-1 min-w-0 truncate text-gray-800">{{ tr.name }}</span>
                <span v-if="tr.start_date" class="text-gray-400 tabular-nums">{{ fmtDate(parseDate(tr.start_date)) }}</span>
                <span class="shrink-0" :class="stateOf(tr).cls">{{ stateOf(tr).label }}</span>
              </router-link>
            </div>

            <div class="flex flex-wrap items-center gap-1 mt-auto">
              <button v-if="choices(pk).length" class="btn btn-sm" :class="hasTemplates(pk) ? 'btn-secondary' : 'btn-primary'" :disabled="busy"
                @click="toggleOpen(pk.name + ':add')">
                <font-awesome-icon icon="plus" class="w-3 h-3" /> Shablon qo'shish
              </button>
              <button v-if="pk.trips.length" class="btn btn-ghost btn-sm" @click="toggleOpen(pk.name + ':trips')">
                Safarlar <font-awesome-icon icon="chevron-down" class="w-2.5 h-2.5 transition-transform" :class="open === pk.name + ':trips' ? 'rotate-180' : ''" />
              </button>
            </div>
          </div>
        </div>

        <div v-if="data.unknown_trips.length" class="space-y-2">
          <h2 class="section-title pt-2">Paketi noma'lum safarlar ({{ data.unknown_trips.length }})</h2>
          <div class="card divide-y divide-gray-100">
            <router-link v-for="tr in data.unknown_trips" :key="tr.trip_id" :to="`/team/trips/${tr.trip_id}`"
              class="flex items-center gap-2 px-4 py-2 text-sm hover:bg-gray-50">
              <span class="flex-1 min-w-0 truncate text-gray-800">{{ tr.name }}</span>
              <span v-if="tr.start_date" class="text-xs text-gray-400 tabular-nums">{{ fmtDate(parseDate(tr.start_date)) }}</span>
            </router-link>
          </div>
        </div>
      </template>
    </div>
  </AppShell>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import AppShell from '../../../components/AppShell.vue'
import ToggleSwitch from '../../../components/ToggleSwitch.vue'
import { useToast } from '../../../composables/useToast'
import {
  errorText, packages as packagesApi, templates as templatesApi,
  type PackageCard, type PackagesOverview, type PackageTrip, type Template,
} from '../api'
import { fmtDate, parseDate } from '../format'

// «Paketlar» (owner, 2026-11-30): the office ties templates to a CRM package; a new trip
// of that package gets them by itself (Turon's package_templates.py), like Umra dasturi's
// programme per package. A chip per upcoming trip says where it stands.
const toast = useToast()

const data = ref<PackagesOverview | null>(null)
const templateList = ref<Template[]>([])
const loading = ref(true)
const loadError = ref('')
const busy = ref(false)
const syncing = ref(false)

const STATES = {
  done: { cls: 'text-emerald-600', label: "qo'shilgan" },
  waiting: { cls: 'text-amber-600', label: 'navbatda' },
  old: { cls: 'text-gray-400', label: 'avtomatikdan oldin' },
  none: { cls: 'text-rose-600', label: 'shablonsiz' },
  off: { cls: 'text-gray-400', label: "avtomatik o'chiq" },
} as const
type StateKey = keyof typeof STATES

function stateKey(tr: PackageTrip): StateKey {
  return tr.state === 'waiting' && !data.value?.enabled ? 'off' : tr.state
}
const stateOf = (tr: PackageTrip) => STATES[stateKey(tr)]

/** «3 safar: 1 qo'shilgan · 1 navbatda · 1 avtomatikdan oldin» — in this order. */
function tripCounts(pk: PackageCard) {
  const order: StateKey[] = ['done', 'waiting', 'off', 'none', 'old']
  return order
    .map(key => ({ key, n: pk.trips.filter(t => stateKey(t) === key).length, ...STATES[key] }))
    .filter(c => c.n)
}

const hasTemplates = (pk: PackageCard) => pk.templates.some(t => t.post_count > 0)

function choices(pk: PackageCard): Template[] {
  const taken = new Set(pk.templates.map(t => t.id))
  return templateList.value.filter(t => !taken.has(t.id)).sort((a, b) => a.name.localeCompare(b.name))
}

const open = ref<string | null>(null)
function toggleOpen(key: string) {
  open.value = open.value === key ? null : key
}

const MONTHS = ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avg', 'sen', 'okt', 'noy', 'dek']
function fmtDateTime(iso: string): string {
  // Turon writes UTC without a zone mark.
  const d = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(iso) ? iso : `${iso}Z`)
  if (Number.isNaN(d.getTime())) return iso
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${hh}:${mm}`
}

// After a change the pass runs in the background: look again a few times while a trip
// still waits, so its chip turns green without a manual refresh.
let timer: ReturnType<typeof setTimeout> | null = null
let polls = 0
function watchWaiting(fresh = false) {
  if (fresh) polls = 0
  if (timer) clearTimeout(timer)
  const waiting = data.value?.enabled && data.value.packages.some(p => p.trips.some(t => t.state === 'waiting'))
  if (!waiting || polls >= 8) return
  polls += 1
  timer = setTimeout(async () => {
    try {
      data.value = await packagesApi.overview()
    } catch { /* the next look or a manual refresh */ }
    watchWaiting()
  }, 3000)
}
onBeforeUnmount(() => { if (timer) clearTimeout(timer) })

async function load() {
  try {
    const [ov, list] = await Promise.all([packagesApi.overview(), templatesApi.list()])
    data.value = ov
    templateList.value = list
    loadError.value = ''
  } catch (e) {
    loadError.value = errorText(e, "Paketlarni yuklab bo'lmadi")
  } finally {
    loading.value = false
  }
}
onMounted(async () => {
  await load()
  watchWaiting(true)
})

async function act(run: () => Promise<PackagesOverview>, fallback: string) {
  busy.value = true
  try {
    data.value = await run()
    watchWaiting(true)
  } catch (e) {
    toast.error(errorText(e, fallback))
  } finally {
    busy.value = false
  }
}

function add(pk: PackageCard, templateId: number) {
  open.value = null
  act(() => packagesApi.addTemplate(pk.name, templateId), "Qo'shib bo'lmadi")
}

function remove(pk: PackageCard, templateId: number) {
  act(() => packagesApi.removeTemplate(pk.name, templateId), "Olib tashlab bo'lmadi")
}

function toggle(on: boolean) {
  act(() => packagesApi.setEnabled(on), "Saqlab bo'lmadi")
}

async function refresh() {
  if (!data.value?.configured) {
    loading.value = !data.value
    await load()
    return
  }
  syncing.value = true
  try {
    const [ov, list] = await Promise.all([packagesApi.sync(), templatesApi.list()])
    data.value = ov
    templateList.value = list
    watchWaiting(true)
  } catch (e) {
    toast.error(errorText(e, "Yangilab bo'lmadi"))
  } finally {
    syncing.value = false
  }
}
</script>
