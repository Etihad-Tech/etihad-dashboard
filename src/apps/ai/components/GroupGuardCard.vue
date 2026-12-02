<template>
  <div class="card p-5 space-y-4">
    <h2 class="section-title">Guruh himoyasi</h2>
    <div class="flex flex-wrap items-center gap-x-8 gap-y-3">
      <label class="flex items-center gap-3 h-9 text-sm text-gray-700 cursor-pointer">
        <ToggleSwitch v-model="deleteApk" :disabled="!loaded" />
        APK fayllarni o'chirish
      </label>
      <label class="flex items-center gap-3 h-9 text-sm text-gray-700 cursor-pointer">
        <ToggleSwitch v-model="removeBots" :disabled="!loaded" />
        Begona botlarni chiqarish
      </label>
    </div>

    <div class="space-y-2">
      <div class="label">Bizning botlar</div>
      <div class="flex flex-wrap items-center gap-2">
        <span v-for="b in crmBots" :key="'crm-' + b" class="chip chip-blue" title="CRM har bir yangi guruhga qo'shadi">
          @{{ b }} <span class="opacity-60">CRM</span>
        </span>
        <span v-for="b in allowed" :key="b" class="chip chip-gray pr-1">
          @{{ b }}
          <button type="button" class="inline-flex items-center justify-center w-4 h-4 rounded-full hover:bg-gray-200 hover:text-rose-600"
            :aria-label="`@${b} ni olib tashlash`" :disabled="!loaded" @click="removeBot(b)">
            <font-awesome-icon icon="xmark" class="text-[10px]" />
          </button>
        </span>
        <span v-if="loaded && crmBots === null" class="chip chip-red">CRM ro'yxati o'qilmadi — botlar chiqarilmaydi</span>
      </div>
      <form class="flex flex-wrap items-center gap-2" @submit.prevent="addBot">
        <input v-model="newBot" class="input w-60" placeholder="@username" aria-label="Bot username"
          autocomplete="off" spellcheck="false" :disabled="!loaded" />
        <button type="submit" class="btn btn-secondary" :disabled="!loaded || !newBotValid">
          <font-awesome-icon icon="plus" /> Qo'shish
        </button>
        <span v-if="newBot.trim() && !newBotValid" class="text-xs text-rose-600">Noto'g'ri username</span>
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
  </div>
</template>

<script setup lang="ts">
// Pilgrim groups: APK files deleted, bots that are not the company's removed (bot
// services/group_guard.py, owner 02.12.2026). The CRM's bots — the ones it puts into every
// new group — are always ours; the office adds any other company bot here. When the CRM's
// list cannot be read the bot removes nobody.
import { computed, onMounted, ref } from 'vue'
import ToggleSwitch from '../../../components/ToggleSwitch.vue'
import api from '../../../api'

const USERNAME = /^[a-z][a-z0-9_]{3,31}$/

const deleteApk = ref(true)
const removeBots = ref(true)
const allowed = ref<string[]>([])
const crmBots = ref<string[] | null>([])
const newBot = ref('')
const loaded = ref(false)
const saving = ref(false)
const message = ref('')
const messageType = ref<'success' | 'error'>('success')

const clean = (raw: string) => raw.trim().replace(/^@+/, '').toLowerCase()
const newBotValid = computed(() => USERNAME.test(clean(newBot.value)))

function apply(data: any) {
  deleteApk.value = !!data.delete_apk
  removeBots.value = !!data.remove_bots
  allowed.value = Array.isArray(data.allowed_bots) ? data.allowed_bots : []
  crmBots.value = Array.isArray(data.crm_bots) ? data.crm_bots : null
}

async function load() {
  try {
    const { data } = await api.get('/group-guard')
    apply(data)
    loaded.value = true
  } catch {
    message.value = 'Yuklab bo\'lmadi'
    messageType.value = 'error'
  }
}

function addBot() {
  const name = clean(newBot.value)
  if (!USERNAME.test(name)) return
  if (!allowed.value.includes(name) && !(crmBots.value ?? []).includes(name)) {
    allowed.value = [...allowed.value, name]
  }
  newBot.value = ''
}

function removeBot(name: string) {
  allowed.value = allowed.value.filter((b) => b !== name)
}

async function save() {
  saving.value = true
  message.value = ''
  try {
    const { data } = await api.put('/group-guard', {
      delete_apk: deleteApk.value,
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
