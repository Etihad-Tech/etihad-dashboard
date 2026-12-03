<template>
  <div class="card p-5 space-y-4">
    <h2 class="section-title">Guruh himoyasi</h2>
    <div class="flex flex-wrap items-center gap-x-8 gap-y-3">
      <label class="flex items-center gap-3 h-9 text-sm text-gray-700 cursor-pointer">
        <ToggleSwitch v-model="deleteFiles" :disabled="!loaded" />
        APK va EXE fayllarni o'chirish
      </label>
      <label class="flex items-center gap-3 h-9 text-sm text-gray-700 cursor-pointer">
        <ToggleSwitch v-model="deleteScam" :disabled="!loaded" />
        Firibgar xabarlarni o'chirish
      </label>
      <label class="flex items-center gap-3 h-9 text-sm text-gray-700 cursor-pointer">
        <ToggleSwitch v-model="removeBots" :disabled="!loaded" />
        Begona botlarni chiqarish
      </label>
      <span v-if="loaded && !modelReady" class="chip chip-red">AI ulanmagan — firibgar xabarlar o'chirilmaydi</span>
    </div>

    <div class="space-y-2">
      <div class="label">Bizning botlar</div>
      <div v-if="allowed.length" class="flex flex-wrap items-center gap-2">
        <span v-for="b in allowed" :key="b" class="chip chip-gray pr-1">
          @{{ b }}
          <button type="button" class="inline-flex items-center justify-center w-4 h-4 rounded-full hover:bg-gray-200 hover:text-rose-600"
            :aria-label="`@${b} ni olib tashlash`" :disabled="!loaded" @click="removeBot(b)">
            <font-awesome-icon icon="xmark" class="text-[10px]" />
          </button>
        </span>
      </div>
      <form class="flex flex-wrap items-center gap-2" @submit.prevent="addBot">
        <input v-model="newBot" class="input w-60" placeholder="@username_bot" aria-label="Bot username"
          autocomplete="off" spellcheck="false" :disabled="!loaded" />
        <button type="submit" class="btn btn-secondary" :disabled="!loaded || !newBotValid">
          <font-awesome-icon icon="plus" /> Qo'shish
        </button>
        <span v-if="newBot.trim() && !newBotValid" class="text-xs text-rose-600">Noto'g'ri bot username</span>
      </form>
    </div>

    <div class="flex flex-wrap items-center justify-end gap-3">
      <span v-if="message" class="text-sm" :class="messageType === 'success' ? 'text-emerald-600' : 'text-rose-600'">
        {{ message }}
      </span>
      <button class="btn btn-primary" :disabled="saving || !loaded" @click="save">
        {{ saving ? 'Saqlanmoqda...' : 'Saqlash' }}
      </button>
    </div>

    <div v-if="loaded" class="space-y-2">
      <div class="label">Oxirgi o'chirilganlar</div>
      <p v-if="events.length === 0" class="empty">Hali hech narsa o'chirilmagan</p>
      <div v-else class="max-h-[22rem] overflow-auto rounded-xl border border-gray-100">
        <table class="table">
          <thead>
            <tr>
              <th>Vaqt</th>
              <th>Guruh</th>
              <th>Nima</th>
              <th>Kim</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="e in events" :key="e.id">
              <td class="text-gray-500 tabular-nums whitespace-nowrap">{{ e.at ? fmtMoment(e.at) : '—' }}</td>
              <td class="text-gray-700 min-w-[10rem]">{{ e.chat_title || e.chat_id }}</td>
              <td class="min-w-[14rem]">
                <div class="font-medium text-gray-900">{{ KIND[e.kind] ?? e.kind }}</div>
                <div v-if="e.detail" class="text-xs text-gray-500 line-clamp-2 break-all" :title="e.detail">{{ e.detail }}</div>
              </td>
              <td class="text-gray-700 whitespace-nowrap">{{ e.user_name || '—' }}</td>
              <td class="whitespace-nowrap">
                <span v-if="!e.ok" class="chip chip-red" :title="e.error || ''">O'chirilmadi</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
// Groups: dangerous files, scam notices and foreign bots removed — by the Turon bot, which
// stays in every group after the trip (Turon group_guard.py, owner 03.12.2026). Turon's API.
import { computed, onMounted, ref } from 'vue'
import ToggleSwitch from '../../../components/ToggleSwitch.vue'
import { teamApi } from '../../../api'
import { fmtMoment } from '../../team/format'

interface GuardEvent {
  id: number
  at: string | null
  chat_id: string
  chat_title: string | null
  kind: string
  detail: string | null
  user_name: string | null
  ok: boolean
  error: string | null
}

const KIND: Record<string, string> = { file: 'Fayl', scam: 'Firibgar xabar', bot: 'Bot' }
const USERNAME = /^[a-z][a-z0-9_]{3,31}$/

const deleteFiles = ref(true)
const deleteScam = ref(true)
const removeBots = ref(true)
const allowed = ref<string[]>([])
const modelReady = ref(true)
const events = ref<GuardEvent[]>([])
const newBot = ref('')
const loaded = ref(false)
const saving = ref(false)
const message = ref('')
const messageType = ref<'success' | 'error'>('success')

const clean = (raw: string) => raw.trim().replace(/^@+/, '').toLowerCase()
const isBotName = (name: string) => USERNAME.test(name) && name.endsWith('bot')
const newBotValid = computed(() => isBotName(clean(newBot.value)))

function apply(data: any) {
  deleteFiles.value = !!data.delete_files
  deleteScam.value = !!data.delete_scam
  removeBots.value = !!data.remove_bots
  allowed.value = Array.isArray(data.allowed_bots) ? data.allowed_bots : []
  modelReady.value = !!data.model_ready
  events.value = Array.isArray(data.events) ? data.events : []
}

async function load() {
  try {
    const { data } = await teamApi.get('/api/group-guard')
    apply(data)
    loaded.value = true
  } catch {
    message.value = 'Yuklab bo\'lmadi'
    messageType.value = 'error'
  }
}

function addBot() {
  const name = clean(newBot.value)
  if (!isBotName(name)) return
  if (!allowed.value.includes(name)) allowed.value = [...allowed.value, name]
  newBot.value = ''
}

function removeBot(name: string) {
  allowed.value = allowed.value.filter((b) => b !== name)
}

async function save() {
  saving.value = true
  message.value = ''
  try {
    const { data } = await teamApi.put('/api/group-guard', {
      delete_files: deleteFiles.value,
      delete_scam: deleteScam.value,
      remove_bots: removeBots.value,
      allowed_bots: allowed.value,
    })
    apply(data)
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
