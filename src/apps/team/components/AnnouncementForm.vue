<template>
  <BaseModal :open="open" title="E'lon yuborish" width="sm:max-w-5xl" @close="emit('close')">
    <div class="grid gap-x-6 gap-y-5 md:grid-cols-2">
      <div class="min-w-0 space-y-4">
        <div>
          <div class="flex items-end gap-1 mb-1">
            <label class="label mb-0 mr-auto" for="an-text">Matn</label>
            <span v-if="length > TEXT_MAX - 500" class="text-xs tabular-nums mb-1 mr-1"
              :class="length > TEXT_MAX ? 'text-rose-600 font-medium' : 'text-gray-400'">{{ length }} / {{ TEXT_MAX }}</span>
            <button type="button" class="icon-btn w-7 h-7" title="Qalin" @click="wrap('b')"><font-awesome-icon icon="bold" class="w-3 h-3" /></button>
            <button type="button" class="icon-btn w-7 h-7" title="Kursiv" @click="wrap('i')"><font-awesome-icon icon="italic" class="w-3 h-3" /></button>
            <button type="button" class="icon-btn w-7 h-7" title="Tagi chizilgan" @click="wrap('u')"><font-awesome-icon icon="underline" class="w-3 h-3" /></button>
            <button type="button" class="icon-btn w-7 h-7" title="Havola" :aria-expanded="!!link" @click="toggleLink"><font-awesome-icon icon="link" class="w-3 h-3" /></button>
          </div>
          <form v-if="link" class="flex gap-2 mb-2" @submit.prevent="addLink">
            <input ref="linkBox" v-model="link.url" class="input" inputmode="url" placeholder="https://" aria-label="Havola" />
            <button type="submit" class="btn btn-secondary" :disabled="!linkAddress(link.url)">Qo'shish</button>
          </form>
          <textarea id="an-text" ref="textBox" v-model="text" rows="8" class="input resize-y" @paste="onPaste"></textarea>
        </div>

        <div class="space-y-2">
          <ul v-if="files.length" class="space-y-1.5">
            <li v-for="f in files" :key="f.key" class="flex items-center gap-2.5 rounded-xl border border-gray-200 pl-1.5 pr-1 py-1.5">
              <img v-if="f.thumb" :src="f.thumb" alt="" class="w-9 h-9 rounded-lg object-cover shrink-0" />
              <span v-else class="w-9 h-9 rounded-lg bg-gray-100 text-gray-400 flex items-center justify-center shrink-0">
                <font-awesome-icon :icon="f.video ? 'video' : 'paperclip'" class="w-3.5 h-3.5" />
              </span>
              <span class="min-w-0 flex-1">
                <span class="block text-sm text-gray-800 truncate">{{ f.name }}</span>
                <span v-if="f.error" class="block text-xs text-rose-600">{{ f.error }}</span>
                <span v-else-if="!f.id" class="mt-1 block h-1 rounded-full bg-gray-100 overflow-hidden">
                  <span class="block h-full rounded-full bg-amber-500" :style="{ width: Math.round(f.share * 100) + '%' }"></span>
                </span>
              </span>
              <button type="button" class="icon-btn icon-btn-danger" :title="`${f.name}: olib tashlash`" @click="drop(f)">
                <font-awesome-icon icon="xmark" class="w-3.5 h-3.5" />
              </button>
            </li>
          </ul>
          <button v-if="files.length < FILES_MAX" type="button" class="btn btn-secondary" @click="picker?.click()">
            <font-awesome-icon icon="paperclip" class="w-3.5 h-3.5" />Rasm, video yoki fayl
          </button>
          <input ref="picker" type="file" multiple class="hidden" @change="pick" />
        </div>

        <div v-if="bubbles.length">
          <p class="label">Ko'rinishi</p>
          <div class="rounded-xl bg-sky-50 p-3 space-y-1.5 max-h-80 overflow-y-auto">
            <div v-for="(b, i) in bubbles" :key="i" class="max-w-sm rounded-2xl rounded-bl-md bg-white shadow-[0_1px_2px_rgba(16,24,40,0.08)] overflow-hidden">
              <div v-if="b.files.length" class="grid gap-0.5" :class="b.visual && b.files.length > 1 ? 'grid-cols-2' : ''">
                <template v-for="f in b.files" :key="f.key">
                  <img v-if="f.thumb" :src="f.thumb" alt="" class="w-full object-cover" :class="b.files.length > 1 ? 'aspect-square' : 'max-h-60'" />
                  <span v-else class="flex items-center gap-2 px-3.5 py-2.5 text-sm text-gray-700 min-w-0">
                    <font-awesome-icon :icon="f.video ? 'video' : 'paperclip'" class="w-3.5 h-3.5 text-sky-600 shrink-0" />
                    <span class="truncate">{{ f.name }}</span>
                  </span>
                </template>
              </div>
              <div v-if="b.text" class="px-3.5 py-2.5 text-sm text-gray-800 whitespace-pre-wrap break-words [&_a]:text-sky-600 [&_a]:underline" v-html="preview"></div>
            </div>
          </div>
        </div>
      </div>

      <div class="min-w-0">
        <div class="flex items-end gap-3 min-h-7 mb-1">
          <p class="label mb-0 mr-auto">Kimga</p>
          <button v-if="selected.size" type="button" class="text-xs font-medium text-amber-700 hover:text-amber-800" @click="selected = new Set()">
            Tozalash
          </button>
        </div>
        <input v-if="targets.length > 8" v-model.trim="query" type="search" class="input mb-2" placeholder="Guruhni qidirish" aria-label="Guruhni qidirish" />

        <div v-if="loading && !targets.length" class="rounded-xl border border-gray-200 divide-y divide-gray-100">
          <div v-for="i in 4" :key="i" class="px-3 py-3 space-y-2">
            <div class="h-3.5 w-32 rounded bg-gray-100"></div>
            <div class="h-7 w-48 rounded-lg bg-gray-100"></div>
          </div>
        </div>
        <p v-else-if="loadError" class="empty text-rose-600">{{ loadError }}</p>
        <p v-else-if="!dates.length" class="empty">{{ query ? 'Topilmadi' : "Guruh yo'q" }}</p>
        <div v-else class="rounded-xl border border-gray-200 divide-y divide-gray-100 md:max-h-[30rem] md:overflow-y-auto">
          <div v-for="d in dates" :key="d.iso" class="px-3 py-2.5">
            <label class="flex items-center gap-2.5 cursor-pointer">
              <TickBox :state="d.state" :label="d.label" @tick="toggleDate(d)" />
              <span class="text-sm font-semibold text-gray-900 tabular-nums">{{ d.label }}</span>
              <span class="text-xs text-gray-500">{{ d.note }}</span>
              <span v-if="d.people !== null" class="ml-auto text-xs text-gray-500 tabular-nums whitespace-nowrap">{{ d.people }} kishi</span>
            </label>
            <div class="mt-2 flex flex-wrap gap-1.5">
              <button v-for="g in d.groups" :key="g.trip_id" type="button" class="filter-chip" :aria-pressed="selected.has(g.trip_id)"
                :class="{ 'filter-chip-on': selected.has(g.trip_id) }" @click="toggleGroup(g.trip_id)">
                {{ groupTitle(g.name) }}<span v-if="g.people" class="ml-1.5 tabular-nums opacity-60">{{ g.people.length }}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <template #footer>
      <p v-if="error" class="error-text mr-auto min-w-0">{{ error }}</p>
      <button type="button" class="btn btn-secondary max-sm:hidden" @click="emit('close')">Bekor qilish</button>
      <button type="button" class="btn btn-primary tabular-nums" :disabled="!ready || sending" @click="send">
        <font-awesome-icon icon="paper-plane" class="w-3.5 h-3.5" />{{ sending ? 'Yuborilmoqda…' : selected.size ? `Yuborish: ${whom}` : 'Yuborish' }}
      </button>
    </template>
  </BaseModal>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, reactive, ref, watch } from 'vue'
import BaseModal from '../../../components/BaseModal.vue'
import { useConfirm } from '../../../composables/useConfirm'
import { shrinkPhoto } from '../../../utils/photo'
import { linkAddress, linkTag, richToTelegram } from '../../../utils/pasteTelegram'
import { htmlText, telegramHtml } from '../../../utils/telegramMarks'
import { announcements, errorText, type Announcement, type AnnouncementTarget } from '../api'
import { fmtDate, groupTitle, parseDate, phaseNote } from '../format'
import TickBox from './TickBox.vue'

// «E'lon yuborish» (owner, 2026-12-29): the text and files on the left, whom on the right —
// a tick takes a flight date whole, a button takes one group. The draft stays when the
// window is closed; it goes once it is sent.
const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{ close: []; sent: [item: Announcement] }>()
const { confirm } = useConfirm()

/** Turon's own limits (api/routes/announcements.py). */
const TEXT_MAX = 4000
const FILES_MAX = 10
const FILE_MAX = 20 * 1024 * 1024
/** Longer than this beside a file, the text comes as a message of its own (Telegram). */
const CAPTION_MAX = 1024
/** What a Telegram photo keeps at most. */
const PHOTO_SIDE = 2560

// ── text ──────────────────────────────────────────────────────────────────────────
const text = ref('')
const textBox = ref<HTMLTextAreaElement | null>(null)
const preview = computed(() => telegramHtml(text.value.trim()))
const length = computed(() => htmlText(text.value.trim()).length)

/** Puts the text in place of the selection, as typing does: Ctrl+Z takes it back. */
function insert(value: string) {
  const el = textBox.value!
  el.focus()
  if (document.execCommand('insertText', false, value)) return
  el.setRangeText(value, el.selectionStart, el.selectionEnd, 'end')
  el.dispatchEvent(new Event('input', { bubbles: true }))
}

/** A tag around the selected words, which stay selected. */
function surround(open: string, close: string, empty = '') {
  const el = textBox.value!
  const { selectionStart: a, selectionEnd: b } = el
  const inner = el.value.slice(a, b) || empty
  insert(open + inner + close)
  el.setSelectionRange(a + open.length, a + open.length + inner.length)
}
const wrap = (tag: 'b' | 'i' | 'u') => surround(`<${tag}>`, `</${tag}>`)

const link = ref<{ url: string } | null>(null)
const linkBox = ref<HTMLInputElement | null>(null)
function toggleLink() {
  link.value = link.value ? null : { url: '' }
  if (link.value) nextTick(() => linkBox.value?.focus())
}
function addLink() {
  const address = linkAddress(link.value?.url || '')
  if (!address) return
  link.value = null
  // The textarea keeps its selection while the address is typed.
  surround(linkTag(address), '</a>', address)
}

/** Pasted from Telegram, Word or a page: the words keep their bold, italic and links. */
function onPaste(e: ClipboardEvent) {
  const data = e.clipboardData
  const rich = data && richToTelegram(data.getData('text/html'), data.getData('text/plain'))
  if (!rich) return
  e.preventDefault()
  insert(rich)
}

// ── files: uploaded as they are picked ────────────────────────────────────────────
interface Picked { key: number; name: string; thumb: string; video: boolean; share: number; id: number | null; error: string }
const files = reactive<Picked[]>([])
const picker = ref<HTMLInputElement | null>(null)
let seq = 0

/** The messages a pilgrim gets: neighbouring pictures and videos are one album, documents
 *  another, the text is under the first — or a message of its own when it is long. */
const bubbles = computed(() => {
  const out: { visual: boolean; files: Picked[]; text: boolean }[] = []
  for (const f of files) {
    const visual = !!f.thumb || f.video
    const last = out[out.length - 1]
    if (last?.visual === visual) last.files.push(f)
    else out.push({ visual, files: [f], text: false })
  }
  if (!preview.value) return out
  if (out.length && length.value <= CAPTION_MAX) out[0].text = true
  else out.push({ visual: false, files: [], text: true })
  return out
})

function pick(e: Event) {
  const input = e.target as HTMLInputElement
  const chosen = Array.from(input.files || []).slice(0, FILES_MAX - files.length)
  input.value = ''
  for (const file of chosen) add(file)
}

async function add(file: File) {
  files.push({ key: ++seq, name: file.name, thumb: '', video: file.type.startsWith('video/'), share: 0, id: null, error: '' })
  const f = files[files.length - 1]
  let body: Blob = file
  if (/^image\/(jpeg|png|webp)$/.test(file.type)) {
    // A picture the browser cannot read goes as the file it is.
    try { body = await shrinkPhoto(file, PHOTO_SIDE) } catch { /* as it is */ }
    f.thumb = URL.createObjectURL(body)
  }
  if (body.size > FILE_MAX) {
    f.error = '20 MB dan katta'
    return
  }
  try {
    f.id = (await announcements.upload(body, file.name, share => { f.share = share })).id
  } catch (e) {
    f.error = errorText(e, "Yuklab bo'lmadi")
  }
}

function drop(f: Picked) {
  if (f.thumb) URL.revokeObjectURL(f.thumb)
  files.splice(files.indexOf(f), 1)
}
onBeforeUnmount(() => files.forEach(f => f.thumb && URL.revokeObjectURL(f.thumb)))

// ── whom ──────────────────────────────────────────────────────────────────────────
const targets = ref<AnnouncementTarget[]>([])
const loading = ref(false)
const loadError = ref('')
const query = ref('')
const selected = ref(new Set<string>())

async function load() {
  loading.value = true
  loadError.value = ''
  try {
    targets.value = (await announcements.targets()).groups
    // A group gone to the archive meanwhile is no longer chosen.
    const there = new Set(targets.value.map(g => g.trip_id))
    selected.value = new Set([...selected.value].filter(id => there.has(id)))
  } catch (e) {
    loadError.value = errorText(e, "Guruhlarni yuklab bo'lmadi")
  } finally {
    loading.value = false
  }
}
watch(() => props.open, open => { if (open) load() })

/** The people of these groups, one of two groups once; null when a group's are not known. */
function peopleOf(groups: AnnouncementTarget[]): number | null {
  if (groups.some(g => !g.people)) return null
  return new Set(groups.flatMap(g => g.people!)).size
}

interface FlightDate {
  iso: string; label: string; note: string; groups: AnnouncementTarget[]; people: number | null; state: 'all' | 'some' | 'none'
}
const dates = computed<FlightDate[]>(() => {
  const q = query.value.toLowerCase()
  const by = new Map<string, AnnouncementTarget[]>()
  for (const g of targets.value) {
    if (q && !g.name.toLowerCase().includes(q)) continue
    by.set(g.start_date || '', [...(by.get(g.start_date || '') || []), g])
  }
  return [...by.entries()].map(([iso, groups]) => {
    const on = groups.filter(g => selected.value.has(g.trip_id)).length
    const end = groups.map(g => g.end_date || '').sort().pop() || null
    return {
      iso, groups, people: peopleOf(groups),
      label: iso ? fmtDate(parseDate(iso), true) : 'Sanasiz',
      note: iso ? phaseNote({ is_active: true, start_date: iso, end_date: end }) : '',
      state: on === groups.length ? 'all' : on ? 'some' : 'none',
    }
  })
})

function toggleDate(d: FlightDate) {
  const next = new Set(selected.value)
  for (const g of d.groups) {
    if (d.state === 'all') next.delete(g.trip_id)
    else next.add(g.trip_id)
  }
  selected.value = next
}

function toggleGroup(id: string) {
  const next = new Set(selected.value)
  if (!next.delete(id)) next.add(id)
  selected.value = next
}

const whom = computed(() => {
  const chosen = targets.value.filter(g => selected.value.has(g.trip_id))
  const people = peopleOf(chosen)
  return `${chosen.length} ta guruh` + (people === null ? '' : `, ${people} kishi`)
})

// ── sending ───────────────────────────────────────────────────────────────────────
const sending = ref(false)
const error = ref('')
// One draft = one key: pressed again after a lost answer, it is not sent twice.
let key = crypto.randomUUID()

const ready = computed(() => selected.value.size > 0 && length.value <= TEXT_MAX
  && (text.value.trim() !== '' || files.length > 0) && files.every(f => f.id !== null))

async function send() {
  const ok = await confirm({
    title: "E'lonni yuborish", message: `${whom.value}. Kabinet boti orqali hozir yuboriladi.`,
    confirmText: 'Yuborish', icon: 'paper-plane',
  })
  if (!ok) return
  sending.value = true
  error.value = ''
  try {
    const item = await announcements.send({
      // «5 < 6» is not a tag, and Telegram would refuse the whole text's look for it.
      key, text: text.value.trim().replace(/<(?![a-z/])/gi, '&lt;'), files: files.map(f => f.id!), trip_ids: [...selected.value],
    })
    text.value = ''
    while (files.length) drop(files[0])
    selected.value = new Set()
    query.value = ''
    key = crypto.randomUUID()
    emit('sent', item)
  } catch (e) {
    error.value = errorText(e, "Yuborib bo'lmadi. Yana bosing: ikki marta yuborilmaydi")
  } finally {
    sending.value = false
  }
}
</script>
