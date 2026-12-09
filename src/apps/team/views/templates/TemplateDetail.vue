<template>
  <AppShell>
    <div class="page">
      <div class="page-head">
        <router-link to="/team/templates" class="icon-btn" title="Shablonlar">
          <font-awesome-icon icon="arrow-left" class="w-4 h-4" />
          <span class="sr-only">Shablonlar</span>
        </router-link>
        <div class="min-w-0 mr-auto">
          <h1 class="text-xl font-semibold tracking-tight text-gray-900 truncate">{{ tpl?.name || 'Shablon' }}</h1>
          <p v-if="tpl?.description" class="text-sm text-gray-500 truncate">{{ tpl.description }}</p>
          <p v-if="hasMap" class="text-xs text-gray-500 truncate tabular-nums">
            <font-awesome-icon icon="route" class="w-3 h-3 mr-1 text-gray-400" />{{ mapLine(dayMap) }}<span class="text-gray-400"> (CRM xaritasi bo'lmasa)</span>
          </p>
        </div>
        <template v-if="tpl">
          <label class="flex items-center gap-2 text-sm text-gray-700 mr-1" title="«Shablon bo'yicha» qoldirilgan postlar uchun">
            <ToggleSwitch :model-value="!!tpl.to_cabinet" @update:model-value="setCabinet" />Kabinetga ham
          </label>
          <button class="btn btn-primary" @click="importOpen = true">
            <font-awesome-icon icon="plane-arrival" class="w-3.5 h-3.5" />Safarlarga qo'shish
          </button>
          <button class="icon-btn" title="Tahrirlash" @click="openEdit">
            <font-awesome-icon icon="pen" class="w-3.5 h-3.5" /><span class="sr-only">Tahrirlash</span>
          </button>
        </template>
      </div>

      <p v-if="loadError" class="card empty text-rose-600">{{ loadError }}</p>
      <PostList v-else kind="template" :posts="rows" :template-cabinet="tpl?.to_cabinet" :loading="loading"
        :sections="sectionsOn" :day-map="dayMap" @open="openPost" @changed="loadPosts">
        <template #actions>
          <button v-if="sectionsOn && byDayCount" class="btn btn-secondary" :disabled="split.busy" @click="openSplit">
            <font-awesome-icon icon="list-ul" class="w-3.5 h-3.5" />Bo'limlarga ajratish
          </button>
          <button class="btn btn-secondary" @click="openPost(null)">
            <font-awesome-icon icon="plus" class="w-3.5 h-3.5" />Post
          </button>
        </template>
      </PostList>
    </div>

    <PostForm :open="postOpen" kind="template" :owner-id="tplId" :post="editing" :template-cabinet-default="tpl?.to_cabinet"
      :sections="sectionsOn" :day-map="dayMap" @close="postOpen = false" @saved="loadPosts" />

    <BaseModal :open="split.open" title="Bo'limlarga ajratish" @close="split.open = false">
      <div v-if="!split.result" class="flex justify-center py-6"><div class="spinner"></div></div>
      <template v-else>
        <div class="rounded-xl border border-gray-200 divide-y divide-gray-100">
          <div v-for="r in splitRows" :key="r.key" class="flex items-center gap-3 px-4 h-10 text-sm">
            <span class="w-2 h-2 rounded-full shrink-0" :class="r.dot"></span>
            <span class="text-gray-800 mr-auto">{{ r.label }}</span>
            <span class="tabular-nums font-medium" :class="r.muted ? 'text-gray-400' : 'text-gray-900'">{{ r.count }} ta</span>
          </div>
        </div>
        <p class="flex items-center gap-2 text-xs text-gray-500 tabular-nums">
          <font-awesome-icon icon="route" class="w-3 h-3 text-gray-400" />{{ mapLine(dayMap) }}
          <button type="button" class="btn btn-sm btn-ghost ml-auto" @click="split.open = false; openEdit()">
            <font-awesome-icon icon="pen" class="w-3 h-3" />Xarita
          </button>
        </p>
      </template>
      <template #footer>
        <button type="button" class="btn btn-secondary" @click="split.open = false">Bekor qilish</button>
        <button type="button" class="btn btn-primary" :disabled="!split.result?.changed || split.busy" @click="applySplit">
          {{ split.busy ? 'Ajratilmoqda…' : `${split.result?.changed ?? 0} ta postni ajratish` }}
        </button>
      </template>
    </BaseModal>
    <ImportDialog :open="importOpen" mode="trips" :template="tpl" @close="importOpen = false" />

    <BaseModal :open="editOpen" title="Shablonni tahrirlash" @close="editOpen = false">
      <form id="tpl-edit" class="space-y-4" @submit.prevent="saveEdit">
        <div>
          <label class="label" for="te-name">Nomi</label>
          <input id="te-name" v-model="draft.name" class="input" required />
        </div>
        <div>
          <label class="label" for="te-desc">Izoh</label>
          <input id="te-desc" v-model="draft.description" class="input" />
        </div>
        <div v-if="hasMap" class="grid grid-cols-2 gap-3">
          <div v-for="c in MAP_CITIES" :key="c.key">
            <span class="label">{{ c.label }} kunlari</span>
            <div class="flex items-center gap-1.5">
              <input v-model.number="draft[`${c.key}_start_day`]" type="number" min="1" max="90" class="input tabular-nums"
                :aria-label="`${c.label}: birinchi kun`" required />
              <span class="text-gray-400">–</span>
              <input v-model.number="draft[`${c.key}_end_day`]" type="number" min="1" max="90" class="input tabular-nums"
                :aria-label="`${c.label}: oxirgi kun`" required />
            </div>
          </div>
        </div>
        <p v-if="editError" class="error-text">{{ editError }}</p>
      </form>
      <template #footer>
        <button type="button" class="btn btn-secondary" @click="editOpen = false">Bekor qilish</button>
        <button type="submit" form="tpl-edit" class="btn btn-primary">Saqlash</button>
      </template>
    </BaseModal>
  </AppShell>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import AppShell from '../../../../components/AppShell.vue'
import BaseModal from '../../../../components/BaseModal.vue'
import ToggleSwitch from '../../../../components/ToggleSwitch.vue'
import { useToast } from '../../../../composables/useToast'
import {
  errorText, posts as postsApi, templates as templatesApi, type DayMap, type Post, type SectionSplit, type Template,
} from '../../api'
import ImportDialog from '../../components/ImportDialog.vue'
import PostForm from '../../components/PostForm.vue'
import PostList from '../../components/PostList.vue'
import { SECTION_LABEL, knowsSections, mapLine, mapOf, sectionOrder } from '../../sections'

// A template's posts, edited the same way as a trip's, and put into any number of trips.
// On a Turon that knows sections (owner, 2026-12-09) the posts are written by section —
// before the flight, Madina, Makka, the way home — and each trip gets them on its own
// route; the template's own map is what a trip without the CRM's map falls back to.
const route = useRoute()
const toast = useToast()
const tplId = Number(route.params.id)

const tpl = ref<Template | null>(null)
const rows = ref<Post[]>([])
const loading = ref(true)
const loadError = ref('')
const postOpen = ref(false)
const editing = ref<Post | null>(null)
const importOpen = ref(false)
const editOpen = ref(false)
const draft = reactive({ name: '', description: '', madina_start_day: 1, madina_end_day: 4, makka_start_day: 5, makka_end_day: 9 })
const editError = ref('')

const sectionsOn = computed(() => knowsSections(tpl.value))
/** The map line and its fields come with sections; on an older Turon the page stays as it was. */
const hasMap = computed(() => sectionsOn.value && tpl.value?.madina_start_day != null)
const dayMap = computed(() => mapOf(tpl.value))
const byDayCount = computed(() => rows.value.filter(p => !p.section).length)
const MAP_CITIES = [{ key: 'madina', label: 'Madina' }, { key: 'makka', label: 'Makka' }] as const
const DOT: Record<string, string> = { oldin: 'bg-sky-500', madina: 'bg-emerald-500', makka: 'bg-amber-500', qaytish: 'bg-violet-500' }

// «Bo'limlarga ajratish»: what goes where is shown first (a dry run), then applied.
const split = reactive({ open: false, busy: false, result: null as SectionSplit | null })
const splitRows = computed(() => {
  const r = split.result
  if (!r) return []
  const list: { key: string; label: string; count: number; dot: string; muted: boolean }[] = sectionOrder(dayMap.value)
    .filter(s => r.counts[s])
    .map(s => ({ key: s, label: SECTION_LABEL[s], count: r.counts[s], dot: DOT[s], muted: false }))
  if (r.left) list.push({ key: 'kun', label: `${SECTION_LABEL.kun} qoladi`, count: r.left, dot: 'bg-gray-400', muted: true })
  return list
})

async function openSplit() {
  split.result = null
  split.open = true
  try {
    split.result = await templatesApi.splitSections(tplId, true)
  } catch (e) {
    split.open = false
    toast.error(errorText(e))
  }
}

async function applySplit() {
  split.busy = true
  try {
    const r = await templatesApi.splitSections(tplId, false)
    split.open = false
    toast.success(`${r.changed} ta post bo'limlarga ajratildi`)
    await loadTemplate()
    await loadPosts()
  } catch (e) {
    toast.error(errorText(e))
  } finally {
    split.busy = false
  }
}

async function loadPosts() {
  try {
    rows.value = await postsApi.list('template', tplId)
  } catch (e) {
    toast.error(errorText(e, "Postlarni yuklab bo'lmadi"))
  }
}

async function loadTemplate() {
  tpl.value = (await templatesApi.list()).find(t => t.id === tplId) ?? null
}

onMounted(async () => {
  try {
    await loadTemplate()
    if (!tpl.value) loadError.value = 'Shablon topilmadi'
    else await loadPosts()
  } catch (e) {
    loadError.value = errorText(e, "Shablonni yuklab bo'lmadi")
  } finally {
    loading.value = false
  }
})

function openPost(p: Post | null) {
  editing.value = p
  postOpen.value = true
}

async function setCabinet(v: boolean) {
  try {
    tpl.value = await templatesApi.update(tplId, { to_cabinet: v })
  } catch (e) {
    toast.error(errorText(e))
  }
}

function openEdit() {
  draft.name = tpl.value?.name ?? ''
  draft.description = tpl.value?.description ?? ''
  Object.assign(draft, dayMap.value)
  editError.value = ''
  editOpen.value = true
}

/** Why the typed map cannot be a trip's, or ''. */
function mapError(m: DayMap): string {
  const ok = (a: number, b: number) => Number.isInteger(a) && Number.isInteger(b) && a >= 1 && a <= b
  if (!ok(m.madina_start_day, m.madina_end_day) || !ok(m.makka_start_day, m.makka_end_day)) {
    return "Har bir shahar uchun birinchi kun oxirgisidan katta bo'lmasin"
  }
  if (m.madina_start_day <= m.makka_end_day && m.makka_start_day <= m.madina_end_day) {
    return 'Madina va Makka kunlari ustma-ust tushmasin'
  }
  return ''
}

async function saveEdit() {
  const body: Partial<Template> = { name: draft.name.trim(), description: draft.description.trim() }
  if (hasMap.value) {
    const m: DayMap = {
      madina_start_day: Number(draft.madina_start_day), madina_end_day: Number(draft.madina_end_day),
      makka_start_day: Number(draft.makka_start_day), makka_end_day: Number(draft.makka_end_day),
    }
    editError.value = mapError(m)
    if (editError.value) return
    if ((Object.keys(m) as (keyof DayMap)[]).some(k => m[k] !== dayMap.value[k])) Object.assign(body, m)
  }
  try {
    const mapChanged = 'madina_start_day' in body
    tpl.value = await templatesApi.update(tplId, body)
    editOpen.value = false
    toast.success('Saqlandi')
    // a post in a section now sits on the new map's days
    if (mapChanged && sectionsOn.value) await loadPosts()
  } catch (e) {
    editError.value = errorText(e, "Saqlab bo'lmadi")
  }
}
</script>
