<template>
  <AppShell>
    <div class="page">
      <div class="page-head">
        <h1 class="page-title">Guruhlarni ochish</h1>
        <button class="btn btn-secondary" :disabled="loading" @click="load">
          <font-awesome-icon icon="arrows-rotate" class="w-3.5 h-3.5" />
          Yangilash
        </button>
      </div>

      <div v-if="loading && !packages.length" class="flex justify-center py-12"><div class="spinner"></div></div>

      <div v-else-if="loadError && !packages.length" class="card empty text-rose-600">{{ loadError }}</div>

      <div v-else-if="!packages.length" class="card empty">Paketlar yo'q</div>

      <div v-else class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <button v-for="p in packages" :key="p.id" type="button"
          class="card p-4 text-left flex items-center gap-3 transition-colors hover:border-brand-300"
          @click="openPkg(p)">
          <div class="w-9 h-9 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
            <font-awesome-icon icon="paper-plane" class="w-4 h-4" />
          </div>
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-2">
              <h3 class="section-title truncate">{{ p.name }}</h3>
              <span v-if="p.status !== 'ACTIVE'" class="chip chip-gray shrink-0">{{ STATUS[p.status] ?? p.status }}</span>
            </div>
            <div class="flex flex-wrap gap-1.5 mt-1.5">
              <span class="chip" :class="p.pending > 0 ? 'chip-amber' : 'chip-gray'">Kutilmoqda {{ p.pending }}</span>
              <span class="chip" :class="p.created > 0 ? 'chip-green' : 'chip-gray'">Yaratilgan {{ p.created }}</span>
            </div>
          </div>
          <font-awesome-icon icon="chevron-right" class="w-3.5 h-3.5 text-gray-300 shrink-0" />
        </button>
      </div>
    </div>

    <TelegramGroupsWindow :open="!!current" :pkg="current" @close="current = null" @changed="load" />
  </AppShell>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import AppShell from '../../../components/AppShell.vue'
import TelegramGroupsWindow from '../components/TelegramGroupsWindow.vue'
import api from '../../../api'
import { crmErrorText } from '../components/telegramGroupsErrors'

// The CRM's «Mavsumiy reyslar» packages that have group numbers, each opening the
// CRM's «Telegram-guruhlar» window (owner, 02.12.2026: only that window).

interface PackageRow { id: string; name: string; status: string; pending: number; created: number }

const STATUS: Record<string, string> = {
  DRAFT: 'Qoralama', READY_FOR_REVIEW: "Ko'rib chiqilmoqda", APPROVED: 'Tasdiqlangan',
  REJECTED: 'Rad etilgan', ARCHIVED: 'Arxiv', ACTIVE: 'Faol',
  REVISION_REQUESTED: 'Qayta ishlashda', SUSPENDED: "To'xtatilgan",
}

const packages = ref<PackageRow[]>([])
const loading = ref(false)
const loadError = ref('')
const current = ref<{ id: string; name: string } | null>(null)

async function load() {
  loading.value = true
  try {
    packages.value = (await api.get('/crm-telegram-groups/packages')).data
    loadError.value = ''
  } catch (e) {
    loadError.value = crmErrorText(e, "Yuklab bo'lmadi")
  } finally {
    loading.value = false
  }
}

function openPkg(p: PackageRow) {
  current.value = { id: p.id, name: p.name }
}

onMounted(load)
</script>
