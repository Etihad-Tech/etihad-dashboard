<template>
  <div v-if="available" class="card p-5 space-y-4">
    <h2 class="section-title">Guruhga taklif xabari</h2>
    <div class="flex flex-wrap items-end gap-x-6 gap-y-3">
      <label class="flex items-center gap-3 h-9 text-sm text-gray-700 cursor-pointer">
        <ToggleSwitch v-model="enabled" :disabled="!loaded" />
        Guruhga qo'shilmagan ziyoratchiga yozish
      </label>
      <div>
        <label class="label" for="invite-days">Uchishdan oldin, kun</label>
        <input id="invite-days" v-model.number="days" type="number" min="1" max="30"
          class="input w-32" :disabled="!loaded" />
      </div>
    </div>
    <p v-if="loaded && !daysValid" class="error-text">1 dan 30 gacha kun</p>

    <div class="flex flex-wrap items-center justify-end gap-3">
      <span v-if="message" class="text-sm" :class="messageType === 'success' ? 'text-emerald-600' : 'text-rose-600'">
        {{ message }}
      </span>
      <button class="btn btn-primary" :disabled="saving || !loaded || !daysValid" @click="save">
        {{ saving ? 'Saqlanmoqda...' : 'Saqlash' }}
      </button>
    </div>

    <GroupInviteSend />
  </div>
</template>

<script setup lang="ts">
// The cabinet's bot calls a pilgrim who is not in their group's chat yet into it, this many
// days before the flight (bot services/group_invites.py, owner 22.12.2026).
import { computed, onMounted, ref } from 'vue'
import ToggleSwitch from '../../../components/ToggleSwitch.vue'
import GroupInviteSend from './GroupInviteSend.vue'
import api from '../../../api'

const available = ref(true)
const enabled = ref(true)
const days = ref<number | ''>('')
const loaded = ref(false)
const saving = ref(false)
const message = ref('')
const messageType = ref<'success' | 'error'>('success')

const daysValid = computed(() => typeof days.value === 'number' && Number.isInteger(days.value)
  && days.value >= 1 && days.value <= 30)

function show(data: any) {
  enabled.value = !!data.is_enabled
  days.value = data.days_before
}

async function load() {
  try {
    const { data } = await api.get('/group-invites')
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
  }
}

async function save() {
  saving.value = true
  message.value = ''
  try {
    const { data } = await api.put('/group-invites', { is_enabled: enabled.value, days_before: days.value })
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
