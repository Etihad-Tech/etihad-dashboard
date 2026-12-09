<template>
  <AppShell>
    <div class="page">
      <div class="page-head">
        <h1 class="page-title">Maqtov shablonlari</h1>
        <button class="btn btn-primary" @click="openAdd">
          <font-awesome-icon icon="plus" class="w-3.5 h-3.5" />
          Qo'shish
        </button>
      </div>

      <div v-if="tripAvailable" class="seg self-start">
        <button v-for="t in TABS" :key="t.id" type="button" class="seg-btn"
          :class="{ 'seg-btn-on': tab === t.id }" @click="setTab(t.id)">
          {{ t.label }}
        </button>
      </div>

      <!-- A long thanks gets the Shablon on any day of the trip (owner, 09.12.2026: «пусть
           длинные ответы … для тех, кто тоже написал длинную благодарность»). -->
      <div v-if="tab === 'end' && longLoaded" class="card flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3">
        <label class="flex items-center gap-3 text-sm text-gray-700 cursor-pointer">
          <ToggleSwitch :model-value="longOn" :disabled="longSaving" @update:model-value="setLongOn" />
          Uzun rahmatga safar davomida ham
        </label>
        <label class="flex items-center gap-2 text-sm text-gray-600" :class="{ 'opacity-50': !longOn }">
          <input v-model.number="longWords" type="number" min="3" max="200" class="input w-20"
            :disabled="!longOn || longSaving" @change="saveLong" />
          so'z va undan uzun
        </label>
      </div>

      <div v-if="loading" class="flex justify-center py-12"><div class="spinner"></div></div>

      <div v-else-if="templates.length === 0" class="card empty">{{ kind.empty }}</div>

      <div v-else-if="missingScripts.length"
        class="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-800">
        <font-awesome-icon icon="triangle-exclamation" class="w-3.5 h-3.5 shrink-0" />
        <span>{{ kind.missing }}: <b>{{ missingScripts.map(scriptLabel).join(', ') }}</b></span>
      </div>

      <div v-if="!loading && templates.length" class="card divide-y divide-gray-100">
        <div v-for="tpl in templates" :key="tpl.id" class="flex items-start gap-3 px-4 py-3">
          <div class="min-w-0 flex-1" :class="{ 'opacity-50': !tpl.is_active }">
            <span class="chip mb-1.5" :class="scriptClass(tpl.script)">
              <font-awesome-icon icon="language" class="w-3 h-3" />
              {{ scriptLabel(tpl.script) }}
            </span>
            <p class="text-sm text-gray-700 whitespace-pre-wrap">{{ tpl.text }}</p>
          </div>
          <div class="flex items-center gap-1 shrink-0">
            <ToggleSwitch class="mr-1" :model-value="tpl.is_active" :title="tpl.is_active ? 'Faol' : 'Nofaol'"
              @update:model-value="toggleActive(tpl)" />
            <button class="icon-btn" title="Tahrirlash" @click="openEdit(tpl)">
              <font-awesome-icon icon="pen" class="w-3.5 h-3.5" />
            </button>
            <button class="icon-btn icon-btn-danger" title="O'chirish" @click="askDelete(tpl.id)">
              <font-awesome-icon icon="trash" class="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>

    <BaseModal :open="modalOpen" :title="modalEditId ? 'Tahrirlash' : kind.add" @close="closeModal">
      <textarea v-model="modalText" :rows="kind.rows" class="input resize-y" :placeholder="kind.placeholder"></textarea>
      <template #footer>
        <button class="btn btn-ghost" @click="closeModal">Bekor qilish</button>
        <button class="btn btn-primary" :disabled="!modalText.trim() || saving" @click="saveModal">
          {{ saving ? 'Saqlanmoqda...' : 'Saqlash' }}
        </button>
      </template>
    </BaseModal>
  </AppShell>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppShell from '../../../components/AppShell.vue'
import BaseModal from '../../../components/BaseModal.vue'
import ToggleSwitch from '../../../components/ToggleSwitch.vue'
import api from '../../../api'
import { useConfirm } from '../../../composables/useConfirm'
import { useToast } from '../../../composables/useToast'

interface Template {
  id: number
  text: string
  is_active: boolean
  // Which language the text is WRITTEN in, as the bot reads it: it only answers a
  // pilgrim with a shablon in the language that pilgrim wrote in.
  script: 'latin' | 'uzbek_cyrillic' | 'russian'
  created_at: string | null
}

// Two lists of what the bot answers a pilgrim's thanks with (owner, 07.12.2026):
//  * trip — the short replies it gives all THROUGH the trip, cycled in the order entered;
//  * end  — the company's closing message of the trip's last days (the Shablon).
// Same rule for both: only a text written in the pilgrim's language is used.
type Tab = 'trip' | 'end'

const TABS: { id: Tab; label: string }[] = [
  { id: 'trip', label: 'Safar davomida' },
  { id: 'end', label: 'Safar oxirida' },
]

const KINDS: Record<Tab, {
  url: string; empty: string; missing: string; add: string; placeholder: string
  remove: string; rows: number; newestFirst: boolean
}> = {
  trip: {
    url: '/thanks-phrases', empty: "Javoblar yo'q", missing: "Faol javob yo'q", add: 'Yangi javob',
    placeholder: 'Javob matni', remove: "Javobni o'chirish", rows: 3, newestFirst: false,
  },
  end: {
    url: '/templates', empty: "Shablonlar yo'q", missing: "Faol shablon yo'q", add: 'Yangi shablon',
    placeholder: 'Shablon matni', remove: "Shablonni o'chirish", rows: 5, newestFirst: true,
  },
}

const SCRIPTS = ['latin', 'uzbek_cyrillic', 'russian'] as const

const SCRIPT_LABELS: Record<string, string> = {
  latin: "O'zbekcha (lotin)",
  uzbek_cyrillic: 'Ўзбекча (кирилл)',
  russian: 'Русский',
}

const SCRIPT_CLASSES: Record<string, string> = {
  latin: 'chip-blue',
  uzbek_cyrillic: 'chip-green',
  russian: 'chip-violet',
}

const scriptLabel = (s: string) => SCRIPT_LABELS[s] || s
const scriptClass = (s: string) => SCRIPT_CLASSES[s] || 'chip-gray'

const route = useRoute()
const router = useRouter()

// The trip list needs the bot's /thanks-phrases; until that is deployed the page is the
// Shablon list alone, exactly as it was.
const tripAvailable = ref(true)
const wanted = ref<Tab>(route.query.tab === 'end' ? 'end' : 'trip')
const tab = computed<Tab>(() => (tripAvailable.value ? wanted.value : 'end'))
const kind = computed(() => KINDS[tab.value])

function setTab(t: Tab) {
  wanted.value = t
  router.replace({ query: { ...route.query, tab: t === 'trip' ? undefined : t } })
}

const lists = reactive<Record<Tab, Template[]>>({ trip: [], end: [] })
const templates = computed(() => lists[tab.value])
const loading = ref(false)
const saving = ref(false)

/** Languages with no ACTIVE text. A pilgrim writing in one of these gets the bot's own
 *  short reply instead — the right outcome, but a gap the office should be able to see
 *  and close. */
const missingScripts = computed(() =>
  SCRIPTS.filter(s => !templates.value.some(t => t.is_active && t.script === s)),
)

const modalOpen = ref(false)
const modalText = ref('')
const modalEditId = ref<number | null>(null)

function openAdd() {
  modalEditId.value = null
  modalText.value = ''
  modalOpen.value = true
}

function openEdit(tpl: Template) {
  modalEditId.value = tpl.id
  modalText.value = tpl.text
  modalOpen.value = true
}

function closeModal() {
  modalOpen.value = false
  modalText.value = ''
  modalEditId.value = null
}

function replaceRow(list: Template[], row: Template) {
  const idx = list.findIndex(t => t.id === row.id)
  if (idx !== -1) list[idx] = row
}

async function saveModal() {
  if (!modalText.value.trim()) return
  saving.value = true
  const k = kind.value
  const list = lists[tab.value]
  try {
    if (modalEditId.value) {
      const { data } = await api.put(`${k.url}/${modalEditId.value}`, { text: modalText.value.trim() })
      replaceRow(list, data)
    } else {
      const { data } = await api.post(k.url, { text: modalText.value.trim() })
      // In the order the bot goes through them: a Shablon list shows the newest first,
      // the trip replies in the order they were entered.
      if (k.newestFirst) list.unshift(data)
      else list.push(data)
    }
    toast.success(modalEditId.value ? 'Yangilandi' : "Qo'shildi")
    closeModal()
  } catch {
    toast.error('Saqlanmadi')
  }
  finally { saving.value = false }
}

async function loadList(t: Tab) {
  const { data } = await api.get(KINDS[t].url)
  lists[t] = data
}

async function loadTemplates() {
  loading.value = true
  try {
    await Promise.all([
      loadList('end').catch(() => { lists.end = [] }),
      loadList('trip').catch((e) => {
        lists.trip = []
        if (e?.response?.status === 404) tripAvailable.value = false
      }),
    ])
  } finally {
    loading.value = false
  }
}

async function toggleActive(tpl: Template) {
  const k = kind.value
  const list = lists[tab.value]
  try {
    const { data } = await api.put(`${k.url}/${tpl.id}`, { is_active: !tpl.is_active })
    replaceRow(list, data)
  } catch { /* ignore */ }
}

const { confirm } = useConfirm()
const toast = useToast()

async function askDelete(id: number) {
  const k = kind.value
  const t = tab.value
  if (!(await confirm({ title: k.remove }))) return
  try {
    await api.delete(`${k.url}/${id}`)
    lists[t] = lists[t].filter(x => x.id !== id)
    toast.success("O'chirildi")
  } catch {
    toast.error("O'chirilmadi")
  }
}

// ── A long thanks gets the Shablon on any day (bot /thanks-long, owner 09.12.2026) ──
// Not shown against an older API (no /thanks-long): the page is as it was.
const longLoaded = ref(false)
const longOn = ref(true)
const longWords = ref(12)
const longSaving = ref(false)

async function loadLong() {
  try {
    const { data } = await api.get('/thanks-long')
    longOn.value = !!data.is_enabled
    longWords.value = data.min_words
    longLoaded.value = true
  } catch { /* older API — no switch */ }
}

async function saveLong() {
  const n = Math.round(Number(longWords.value))
  if (!Number.isFinite(n) || n < 3 || n > 200) {
    toast.error("3 dan 200 gacha so'z")
    return
  }
  longSaving.value = true
  try {
    const { data } = await api.put('/thanks-long', { is_enabled: longOn.value, min_words: n })
    longOn.value = !!data.is_enabled
    longWords.value = data.min_words
    toast.success('Saqlandi')
  } catch {
    toast.error('Saqlanmadi')
  } finally {
    longSaving.value = false
  }
}

function setLongOn(v: boolean) {
  longOn.value = v
  void saveLong()
}

onMounted(() => { void loadTemplates(); void loadLong() })
</script>
