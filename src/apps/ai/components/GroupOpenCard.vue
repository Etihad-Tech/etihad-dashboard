<template>
  <div v-if="available" class="card p-5 space-y-4">
    <h2 class="section-title">Guruhlarni oyma-oy ochish</h2>
    <label class="flex items-center gap-3 h-9 text-sm text-gray-700 cursor-pointer">
      <ToggleSwitch v-model="form.is_enabled" :disabled="!loaded" />
      Keyingi oy guruhlarini ochishga tasdiq so'raydi
    </label>
    <div class="flex flex-wrap items-end gap-x-6 gap-y-3">
      <div>
        <label class="label" for="group-open-day">Oyning kuni</label>
        <input id="group-open-day" v-model.number="form.day_of_month" type="number" min="1" max="28"
          class="input w-28" :disabled="!loaded" />
      </div>
      <div>
        <label class="label" for="group-open-time">Vaqt</label>
        <input id="group-open-time" v-model="form.ask_time" type="time" class="input w-32" :disabled="!loaded" />
      </div>
    </div>
    <p v-if="!dayValid" class="error-text">1 dan 28 gacha kun</p>
    <div v-if="admins.length">
      <p class="label">Ro'yxat kimga boradi</p>
      <div class="flex flex-wrap gap-x-5 gap-y-2">
        <label v-for="a in admins" :key="a.telegram_id"
          class="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
          <input type="checkbox" class="checkbox" :disabled="!loaded"
            :checked="form.confirm_admin_ids.includes(a.telegram_id)"
            @change="toggleAdmin(a.telegram_id)" />
          {{ a.name || a.username || ('ID ' + a.telegram_id) }}
        </label>
      </div>
    </div>

    <div v-if="lastRun" class="flex flex-wrap items-center gap-2 text-sm text-gray-700">
      <span class="font-medium text-gray-900">{{ lastRun.month_title }}</span>
      <span class="chip" :class="STATUS[lastRun.status]?.chip ?? 'chip-gray'">{{ statusText(lastRun) }}</span>
      <span v-if="lastRun.confirmed_by" class="text-gray-500">
        {{ lastRun.confirmed_by }}, {{ when(lastRun.confirmed_at) }}
      </span>
      <span v-else-if="lastRun.status === 'asked'" class="text-gray-500">{{ when(lastRun.asked_at) }}</span>
      <span v-if="lastRun.failed.length" class="chip chip-red">
        Ochilmadi: {{ lastRun.failed.map((x) => '#' + x).join(', ') }}
      </span>
    </div>

    <div class="flex flex-wrap items-center justify-end gap-3">
      <span v-if="message" class="text-sm" :class="messageType === 'success' ? 'text-emerald-600' : 'text-rose-600'">
        {{ message }}
      </span>
      <button class="btn btn-primary" :disabled="saving || !loaded || !dayValid" @click="save">
        {{ saving ? 'Saqlanmoqda...' : 'Saqlash' }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
// The next month's Telegram groups: on this day of the month the bot sends the ticked admins
// the CRM's groups still to open, and the CRM opens them on «✅ Ochish» (bot services/
// group_open_auto.py, wishlist item 7, owner 16.12.2026). The latest month's state is shown.
import { computed, onMounted, ref } from 'vue'
import ToggleSwitch from '../../../components/ToggleSwitch.vue'
import api from '../../../api'

interface Run {
  month_title: string
  status: 'asked' | 'opening' | 'done' | 'empty' | 'expired'
  groups: number
  opened: number
  failed: string[]
  asked_at: string | null
  confirmed_at: string | null
  confirmed_by: string | null
}
interface Admin { telegram_id: number; name: string | null; username: string | null; is_active?: boolean }

const STATUS: Record<Run['status'], { chip: string }> = {
  asked: { chip: 'chip-amber' },
  opening: { chip: 'chip-blue' },
  done: { chip: 'chip-green' },
  empty: { chip: 'chip-gray' },
  expired: { chip: 'chip-gray' },
}

const available = ref(true)
const form = ref({ is_enabled: true, day_of_month: 20, ask_time: '10:00', confirm_admin_ids: [] as number[] })
const lastRun = ref<Run | null>(null)
const admins = ref<Admin[]>([])
const loaded = ref(false)
const saving = ref(false)
const message = ref('')
const messageType = ref<'success' | 'error'>('success')

const dayValid = computed(() => Number.isInteger(form.value.day_of_month)
  && form.value.day_of_month >= 1 && form.value.day_of_month <= 28)

function statusText(r: Run): string {
  switch (r.status) {
    case 'asked': return `${r.groups} ta guruh — tasdiq kutilmoqda`
    case 'opening': return `Ochilmoqda: ${r.opened}/${r.groups}`
    case 'done': return `Ochildi: ${r.opened}/${r.groups}`
    case 'empty': return "Ochiladigan guruh yo'q"
    case 'expired': return 'Tasdiqlanmadi'
  }
}

function when(iso: string | null): string {
  if (!iso) return '—'
  return new Intl.DateTimeFormat('ru-RU', {
    timeZone: 'Asia/Tashkent', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
  }).format(new Date(iso))
}

function show(data: any) {
  form.value = {
    is_enabled: !!data.is_enabled,
    day_of_month: data.day_of_month,
    ask_time: data.ask_time,
    confirm_admin_ids: Array.isArray(data.confirm_admin_ids) ? data.confirm_admin_ids : [],
  }
  lastRun.value = data.last_run ?? null
}

function toggleAdmin(id: number) {
  const ids = form.value.confirm_admin_ids
  form.value.confirm_admin_ids = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]
}

async function load() {
  try {
    const { data } = await api.get('/group-open')
    show(data)
    loaded.value = true
  } catch (e: any) {
    // An API without the card yet (the bot is deployed first): the card is not shown.
    if (e?.response?.status === 404) {
      available.value = false
      return
    }
    message.value = "Yuklab bo'lmadi"
    messageType.value = 'error'
    return
  }
  // The active Adminlar, plus a ticked one switched off since — so it can be unticked.
  try {
    const { data } = await api.get('/admins')
    admins.value = (data || []).filter(
      (a: Admin) => a.is_active || form.value.confirm_admin_ids.includes(a.telegram_id))
  } catch {
    admins.value = []
  }
}

async function save() {
  saving.value = true
  message.value = ''
  try {
    const { data } = await api.put('/group-open', form.value)
    show(data)
    message.value = 'Saqlandi'
    messageType.value = 'success'
    setTimeout(() => (message.value = ''), 3000)
  } catch (e: any) {
    const detail = e?.response?.data?.detail
    message.value = typeof detail === 'string' ? detail : 'Xatolik yuz berdi'
    messageType.value = 'error'
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>
