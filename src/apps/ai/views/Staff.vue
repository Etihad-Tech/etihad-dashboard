<template>
  <AppShell>
    <div class="page">
      <div class="page-head">
        <h1 class="page-title">Xodimlar ro'yxati</h1>
        <SearchInput v-if="staff.length > 8" v-model="search" placeholder="Ism, username, lavozim, telefon" class="order-last sm:order-none sm:w-72" />
        <button class="btn btn-primary" @click="openAdd">
          <font-awesome-icon icon="plus" class="w-3.5 h-3.5" />
          Qo'shish
        </button>
      </div>

      <div v-if="loading" class="flex justify-center py-12"><div class="spinner"></div></div>

      <div v-else-if="staff.length === 0" class="card empty">Xodimlar yo'q</div>

      <div v-else-if="!grouped.length" class="card empty">Topilmadi</div>

      <div v-else class="space-y-4">
        <div v-for="group in grouped" :key="group.location" class="card overflow-hidden">
          <div class="flex items-center gap-2 px-4 h-11 border-b border-gray-100">
            <font-awesome-icon icon="location-dot" class="w-3.5 h-3.5 text-gray-400" />
            <span class="section-title">{{ locationLabel(group.location) }}</span>
            <span class="chip chip-gray">{{ group.items.length }}</span>
          </div>
          <div class="divide-y divide-gray-100">
            <div v-for="s in group.items" :key="s.id" class="flex items-center gap-3 px-4 py-2.5">
              <div class="w-9 h-9 rounded-full overflow-hidden flex items-center justify-center shrink-0"
                :class="[thumbs[s.id] ? 'bg-gray-100' : roleMeta(s.role).bg, { 'opacity-50': !s.is_active }]">
                <img v-if="thumbs[s.id]" :src="thumbs[s.id]" alt="" class="w-full h-full object-cover" />
                <font-awesome-icon v-else :icon="roleMeta(s.role).icon" class="w-3.5 h-3.5" :class="roleMeta(s.role).fg" />
              </div>
              <div class="min-w-0 flex-1" :class="{ 'opacity-50': !s.is_active }">
                <p class="text-sm font-medium text-gray-900 truncate">
                  {{ s.username }}
                  <span v-if="s.name" class="text-gray-400 font-normal">· {{ s.name }}</span>
                </p>
                <p class="text-xs text-gray-500 truncate">
                  {{ roleMeta(s.role).label }}<span v-if="s.phone"> · {{ s.phone }}</span><span v-if="s.work_hours"> · {{ s.work_hours }}</span><span v-if="s.hotel"> · {{ s.hotel }}</span><span v-if="s.telegram_id"> · ID {{ s.telegram_id }}</span>
                </p>
              </div>
              <ToggleSwitch :model-value="s.is_active" :title="s.is_active ? 'Faol' : 'Nofaol'" @update:model-value="toggleActive(s)" />
              <button class="icon-btn" title="Tahrirlash" @click="openEdit(s)">
                <font-awesome-icon icon="pen" class="w-3.5 h-3.5" />
              </button>
              <button class="icon-btn icon-btn-danger" title="O'chirish" @click="askDelete(s.id)">
                <font-awesome-icon icon="trash" class="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <BaseModal :open="modalOpen" :title="modalEditId ? 'Tahrirlash' : 'Yangi xodim'" @close="closeModal">
      <div v-if="photoOn" class="flex items-center gap-4">
        <div class="w-20 h-20 rounded-full bg-gray-100 overflow-hidden flex items-center justify-center shrink-0">
          <img v-if="photo.previewUrl" :src="photo.previewUrl" alt="" class="w-full h-full object-cover" />
          <font-awesome-icon v-else icon="user" class="w-7 h-7 text-gray-300" />
        </div>
        <div class="flex flex-col items-start gap-2">
          <button type="button" class="btn btn-secondary btn-sm" :disabled="photo.reading" @click="fileEl?.click()">
            <font-awesome-icon icon="image" class="w-3 h-3" />
            {{ photo.previewUrl ? 'Rasmni almashtirish' : "Rasm qo'shish" }}
          </button>
          <button v-if="photo.previewUrl" type="button" class="btn btn-ghost btn-sm" @click="dropPhoto">
            <font-awesome-icon icon="trash" class="w-3 h-3" />
            Rasmni o'chirish
          </button>
        </div>
        <input ref="fileEl" type="file" accept="image/jpeg,image/png,image/webp" class="hidden" @change="onPhoto" />
      </div>
      <div>
        <label class="label">Telegram username</label>
        <input v-model="form.username" type="text" placeholder="@username" class="input" />
      </div>
      <div>
        <label class="label">Ism</label>
        <input v-model="form.name" type="text" class="input" />
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="label">Turi</label>
          <select v-model="form.role" class="input">
            <option v-for="r in ROLES" :key="r.value" :value="r.value">{{ r.label }}</option>
          </select>
        </div>
        <div>
          <label class="label">Joylashuv</label>
          <select v-model="form.location" class="input">
            <option v-for="l in LOCATIONS" :key="l.value" :value="l.value">{{ l.label }}</option>
          </select>
        </div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div v-if="phoneOn">
          <label class="label">Telefon</label>
          <input v-model="form.phone" type="tel" placeholder="+966 50 123 45 67" class="input" />
        </div>
        <div v-if="photoOn">
          <label class="label">Ish vaqti</label>
          <input v-model="form.work_hours" type="text" maxlength="32" placeholder="10:00–03:00" class="input" />
        </div>
        <div>
          <label class="label">Telegram ID</label>
          <input v-model.number="form.telegram_id" type="number" placeholder="123456789" class="input" />
        </div>
        <div v-if="hotelOn">
          <label class="label">Mehmonxona</label>
          <input v-model="form.hotel" type="text" maxlength="64" list="staff-hotels" class="input" />
          <datalist id="staff-hotels"><option v-for="h in hotels" :key="h" :value="h" /></datalist>
        </div>
      </div>
      <p v-if="formError" class="error-text">{{ formError }}</p>
      <template #footer>
        <button class="btn btn-ghost" @click="closeModal">Bekor qilish</button>
        <button class="btn btn-primary" :disabled="!form.username.trim() || saving || photo.reading" @click="saveModal">
          {{ saving ? 'Saqlanmoqda...' : 'Saqlash' }}
        </button>
      </template>
    </BaseModal>
  </AppShell>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import AppShell from '../../../components/AppShell.vue'
import BaseModal from '../../../components/BaseModal.vue'
import SearchInput from '../../../components/SearchInput.vue'
import ToggleSwitch from '../../../components/ToggleSwitch.vue'
import api from '../../../api'
import { useConfirm } from '../../../composables/useConfirm'
import { useToast } from '../../../composables/useToast'
import { blobToB64, shrinkPhoto } from '../../../utils/photo'

interface Staff {
  id: number
  role: string
  location: string
  username: string
  name: string | null
  // Optional numeric id. The @mention always uses the username, but the bot's PRIVATE
  // messages (the Nazorat accountability cards) need an id — filling this in makes the
  // DM work even when the bot has never seen this person post, and survives a username
  // change. Without it the bot can only reach people who pressed /start themselves.
  telegram_id: number | null
  // The number the bot posts to every group before its flight (Sozlamalar «Xodimlar
  // telefonlari», bot #382). Absent on an older API -> the field is hidden.
  phone?: string | null
  // The photo and working hours the same post draws into its collage (owner 09.12.2026).
  // Absent on an older API -> hidden.
  work_hours?: string | null
  has_photo?: boolean
  // The hotel he stands at: the crew's announcement lists them hotel by hotel (Turon
  // staff_cards.py, owner 30.12.2026). Absent on an older API -> hidden.
  hotel?: string | null
  is_active: boolean
}

const ROLES = [
  { value: 'ishchi_guruh', label: 'Tashkiliy guruh' },
  { value: 'doctor', label: 'Shifokor' },
  { value: 'airport', label: 'Aeroport' },
]

const LOCATIONS = [
  { value: 'all', label: 'Ikkala shahar' },
  { value: 'makka', label: 'Makka' },
  { value: 'madina', label: 'Madina' },
]

function roleMeta(role: string) {
  switch (role) {
    case 'doctor':
      return { label: 'Shifokor', icon: 'user-doctor', bg: 'bg-rose-50', fg: 'text-rose-600' }
    case 'airport':
      return { label: 'Aeroport', icon: 'plane-arrival', bg: 'bg-sky-50', fg: 'text-sky-600' }
    default:
      return { label: 'Tashkiliy guruh', icon: 'broom', bg: 'bg-gold-100', fg: 'text-gold-700' }
  }
}

function locationLabel(loc: string) {
  return LOCATIONS.find(l => l.value === loc)?.label || loc
}

const staff = ref<Staff[]>([])
const loading = ref(false)
const saving = ref(false)

const search = ref('')
const grouped = computed(() => {
  const order = ['all', 'makka', 'madina']
  const map: Record<string, Staff[]> = {}
  const words = search.value.toLowerCase().split(/\s+/).filter(Boolean)
  for (const s of staff.value) {
    const text = [s.username, s.name, roleMeta(s.role).label, s.phone, s.hotel, s.telegram_id].join(' ').toLowerCase()
    if (!words.every(w => text.includes(w))) continue
    ;(map[s.location] ||= []).push(s)
  }
  const keys = Object.keys(map).sort((a, b) => {
    const ia = order.indexOf(a), ib = order.indexOf(b)
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib)
  })
  return keys.map(location => ({ location, items: map[location] ?? [] }))
})

// Photos are behind the login, so an <img src> cannot fetch them: each is read once as a
// blob and shown from an object URL (as on the Ellikboshilar page).
const thumbs = ref<Record<number, string>>({})
function setThumb(id: number, url: string | null) {
  const old = thumbs.value[id]
  if (old) URL.revokeObjectURL(old)
  const next = { ...thumbs.value }
  if (url) next[id] = url
  else delete next[id]
  thumbs.value = next
}
async function loadThumbs() {
  await Promise.all(staff.value.filter(s => s.has_photo && !thumbs.value[s.id]).map(async (s) => {
    try {
      const { data } = await api.get(`/staff/${s.id}/photo`, { responseType: 'blob' })
      setThumb(s.id, URL.createObjectURL(data))
    } catch { /* no picture shown — the row still works */ }
  }))
}

const modalOpen = ref(false)
const modalEditId = ref<number | null>(null)
const formError = ref('')
const form = ref<{
  username: string; name: string; role: string; location: string; telegram_id: number | null
  phone: string; work_hours: string; hotel: string
}>({ username: '', name: '', role: 'ishchi_guruh', location: 'all', telegram_id: null, phone: '', work_hours: '', hotel: '' })
const phoneOn = computed(() => staff.value.length === 0 || staff.value.some(s => 'phone' in s))
const photoOn = computed(() => staff.value.length === 0 || staff.value.some(s => 'has_photo' in s))
const hotelOn = computed(() => staff.value.length === 0 || staff.value.some(s => 'hotel' in s))
const hotels = computed(() => [...new Set(staff.value.map(s => s.hotel || '').filter(Boolean))].sort())

const fileEl = ref<HTMLInputElement | null>(null)
const photo = reactive({
  previewUrl: '',
  newPhoto: null as { b64: string; blob: Blob } | null,
  remove: false,
  reading: false,
})
function dropPreview() {
  // Only a URL made for THIS dialog is ours to revoke; the row thumbnail stays.
  if (photo.newPhoto && photo.previewUrl) URL.revokeObjectURL(photo.previewUrl)
}
function resetPhoto(url = '') {
  dropPreview()
  photo.previewUrl = url
  photo.newPhoto = null
  photo.remove = false
}
async function onPhoto(ev: Event) {
  const input = ev.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  photo.reading = true
  formError.value = ''
  try {
    const blob = await shrinkPhoto(file)
    const b64 = await blobToB64(blob)
    dropPreview()
    photo.newPhoto = { b64, blob }
    photo.previewUrl = URL.createObjectURL(blob)
    photo.remove = false
  } catch {
    formError.value = "Rasm o'qilmadi — JPG yoki PNG tanlang"
  } finally {
    photo.reading = false
  }
}
function dropPhoto() {
  dropPreview()
  photo.newPhoto = null
  photo.previewUrl = ''
  photo.remove = true
}

function openAdd() {
  modalEditId.value = null
  formError.value = ''
  form.value = { username: '', name: '', role: 'ishchi_guruh', location: 'all', telegram_id: null, phone: '', work_hours: '', hotel: '' }
  resetPhoto()
  modalOpen.value = true
}

function openEdit(s: Staff) {
  modalEditId.value = s.id
  formError.value = ''
  form.value = {
    username: s.username, name: s.name || '', role: s.role, location: s.location,
    telegram_id: s.telegram_id ?? null, phone: s.phone || '', work_hours: s.work_hours || '', hotel: s.hotel || '',
  }
  resetPhoto(thumbs.value[s.id] || '')
  modalOpen.value = true
}

function closeModal() {
  if (saving.value) return
  dropPreview()
  modalOpen.value = false
  modalEditId.value = null
}

async function saveModal() {
  if (!form.value.username.trim()) return
  saving.value = true
  formError.value = ''
  const payload = {
    username: form.value.username.trim(),
    name: form.value.name.trim() || null,
    role: form.value.role,
    location: form.value.location,
    // 0 clears it on the server ("send a value to set, 0 to clear"), so an emptied
    // field removes the stored id instead of silently keeping the old one.
    telegram_id: form.value.telegram_id || 0,
    // "" clears it on the server, like the id's 0.
    ...(phoneOn.value ? { phone: form.value.phone.trim() } : {}),
    ...(photoOn.value ? {
      work_hours: form.value.work_hours.trim(),
      photo_b64: photo.newPhoto?.b64 ?? null,
      photo_mime: photo.newPhoto ? 'image/jpeg' : null,
      remove_photo: photo.remove,
    } : {}),
    ...(hotelOn.value ? { hotel: form.value.hotel.trim() } : {}),
  }
  try {
    let saved: Staff
    if (modalEditId.value) {
      const { data } = await api.put(`/staff/${modalEditId.value}`, payload)
      saved = data
      const idx = staff.value.findIndex(s => s.id === modalEditId.value)
      if (idx !== -1) staff.value[idx] = data
    } else {
      const { data } = await api.post('/staff', payload)
      saved = data
      staff.value.push(data)
    }
    if (photo.newPhoto) setThumb(saved.id, URL.createObjectURL(photo.newPhoto.blob))
    else if (!saved.has_photo) setThumb(saved.id, null)
    toast.success(modalEditId.value ? 'Yangilandi' : "Qo'shildi")
    saving.value = false
    closeModal()
  } catch (e: any) {
    const detail = e?.response?.data?.detail
    formError.value = typeof detail === 'string' ? detail : 'Saqlanmadi'
  } finally {
    saving.value = false
  }
}

async function toggleActive(s: Staff) {
  try {
    const { data } = await api.put(`/staff/${s.id}`, { is_active: !s.is_active })
    const idx = staff.value.findIndex(x => x.id === s.id)
    if (idx !== -1) staff.value[idx] = data
  } catch { /* ignore */ }
}

const { confirm } = useConfirm()
const toast = useToast()

async function askDelete(id: number) {
  if (!(await confirm({ title: "Xodimni o'chirish" }))) return
  try {
    await api.delete(`/staff/${id}`)
    staff.value = staff.value.filter(s => s.id !== id)
    setThumb(id, null)
    toast.success("O'chirildi")
  } catch {
    toast.error("O'chirilmadi")
  }
}

async function loadStaff() {
  loading.value = true
  try {
    const { data } = await api.get('/staff')
    staff.value = data
  } catch {
    staff.value = []
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  await loadStaff()
  loadThumbs()
})
onBeforeUnmount(() => Object.values(thumbs.value).forEach(u => URL.revokeObjectURL(u)))
</script>
