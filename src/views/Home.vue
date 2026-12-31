<template>
  <AppShell>
    <div class="page">
      <div class="page-head">
        <h1 class="page-title">Guruhlar</h1>
        <SearchInput v-model="f.q" placeholder="Raqam, nom, ellikboshi, mehmonxona" class="order-last sm:order-none sm:w-80" />
        <button class="btn btn-secondary" :disabled="groupsStore.loading" @click="groupsStore.fetchGroups()">
          <font-awesome-icon icon="arrows-rotate" class="w-3.5 h-3.5" />
          Yangilash
        </button>
      </div>

      <GroupFilter v-if="groupsStore.items.length" v-model:phase="f.holat" v-model:todo="f.kamchilik" :counts="counts" :todo-count="todoCount" />

      <div v-if="groupsStore.failed.length && !groupsStore.loading" class="card flex flex-wrap items-center gap-3 px-4 py-3 text-sm text-gray-800" role="alert">
        <font-awesome-icon icon="circle-exclamation" class="w-4 h-4 text-rose-600" />
        <span class="mr-auto">{{ groupsStore.failed.join(' va ') }} serveri javob bermadi</span>
        <button type="button" class="btn btn-secondary btn-sm" @click="groupsStore.fetchGroups()">Qayta urinish</button>
      </div>

      <div v-if="groupsStore.loading && !groupsStore.items.length" class="flex justify-center py-12"><div class="spinner"></div></div>

      <div v-else-if="groupsStore.items.length === 0 && !groupsStore.failed.length" class="card empty">Guruh yo'q</div>

      <div v-else-if="groupsStore.items.length && !shown.length" class="card empty">
        <p>Topilmadi</p>
        <button type="button" class="btn btn-secondary btn-sm mt-3" @click="reset">Hammasini ko'rsatish</button>
      </div>

      <div v-else-if="shown.length" class="card">
        <!-- One line per group: when it leaves, who leads it, where it sleeps, what is
             still missing, and the way to each place its data is kept. -->
        <div class="grid-row hidden xl:grid text-xs font-medium text-gray-500 py-2.5 border-b border-gray-100 bg-gray-50/70 rounded-t-2xl">
          <span>Guruh</span><span>Jo'nash</span><span>Ellikboshi</span><span>Mehmonxona</span><span></span>
        </div>
        <ul class="divide-y divide-gray-100">
          <li v-for="g in shown" :key="g.chat_id" class="grid-row grid py-3 transition-colors hover:bg-gray-50/60">
            <div class="cell-wide min-w-0">
              <router-link v-if="canOpen('/ai/groups')" :to="settingsOf(g)" :title="g.title"
                class="block text-sm font-semibold text-gray-900 truncate hover:text-brand-600">{{ g.title }}</router-link>
              <p v-else class="text-sm font-semibold text-gray-900 truncate" :title="g.title">{{ g.title }}</p>
              <p class="text-xs text-gray-400 truncate">
                <span class="font-mono">{{ g.chat_id }}</span> · {{ tierLabel(g.hotel_tier) }}
              </p>
              <div v-if="g.issues.length" class="flex flex-wrap gap-1 mt-1.5">
                <span v-for="i in g.issues" :key="i.key" class="chip chip-amber h-5">{{ i.label }}</span>
              </div>
            </div>

            <div class="text-sm">
              <p class="text-gray-900 tabular-nums">{{ dateOf(g) }}</p>
              <p class="text-xs" :class="g.phase === 'ontrip' ? 'text-emerald-700 font-medium' : 'text-gray-500'">
                {{ g.phase_note }}<span v-if="offRotation(g)" class="text-amber-700"> · Reys yo'q</span>
              </p>
            </div>

            <!-- One name while one person runs the whole trip, two when the group is split
                 between the cities. -->
            <dl class="cell-wide cell-lead pair">
              <template v-if="!isSplit(g)">
                <dt class="xl:sr-only">Ellikboshi</dt>
                <dd :class="{ 'text-gray-400': !g.facts.makkaLead }">{{ g.facts.makkaLead || '—' }}</dd>
              </template>
              <template v-else>
                <dt>Makka</dt><dd :class="{ 'text-gray-400': !g.facts.makkaLead }">{{ g.facts.makkaLead || '—' }}</dd>
                <dt>Madina</dt><dd :class="{ 'text-gray-400': !g.facts.madinaLead }">{{ g.facts.madinaLead || '—' }}</dd>
              </template>
            </dl>

            <dl class="pair">
              <dt>Makka</dt><dd :class="{ 'text-gray-400': !g.hotel_makka }">{{ g.hotel_makka || '—' }}</dd>
              <dt>Madina</dt><dd :class="{ 'text-gray-400': !g.hotel_madina }">{{ g.hotel_madina || '—' }}</dd>
            </dl>

            <div class="cell-wide cell-act flex items-center gap-1 xl:justify-end">
              <span v-if="g.is_activated" class="chip chip-green mr-auto xl:mr-1">
                <font-awesome-icon icon="circle-check" class="w-3 h-3" />Aktiv
              </span>
              <button v-else-if="canSend(g)" type="button" class="btn btn-primary btn-sm mr-auto xl:mr-1"
                title="Botlarni ishga tushirish" :disabled="groupsStore.sending === g.chat_id" @click="handleSendNow(g)">
                <font-awesome-icon icon="paper-plane" class="w-3 h-3" />
                {{ groupsStore.sending === g.chat_id ? "Jo'natilmoqda..." : 'Ishga tushirish' }}
              </button>
              <span v-else class="chip chip-gray mr-auto xl:mr-1" title="Ikkala bot kerak">
                <font-awesome-icon icon="lock" class="w-2.5 h-2.5" />Aktiv emas
              </span>
              <router-link v-for="l in linksOf(g)" :key="l.icon" :to="l.to" class="icon-btn" :title="l.label">
                <font-awesome-icon :icon="l.icon" class="w-3.5 h-3.5" /><span class="sr-only">{{ l.label }}</span>
              </router-link>
            </div>
          </li>
        </ul>
      </div>
    </div>
  </AppShell>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import type { RouteLocationRaw } from 'vue-router'
import AppShell from '../components/AppShell.vue'
import GroupFilter from '../components/GroupFilter.vue'
import SearchInput from '../components/SearchInput.vue'
import { fmtDate, parseDate } from '../apps/team/format'
import { useGroupFilter } from '../composables/useGroupFilter'
import { useToast } from '../composables/useToast'
import { roleAllows } from '../router'
import { useAuthStore } from '../stores/auth'
import { useGroupsStore, type GroupInfo } from '../stores/groups'
import { byGroupNumber } from '../utils/groupOrder'

const groupsStore = useGroupsStore()
const auth = useAuthStore()
const toast = useToast()

// Groups are numbered in their title (#001, #002…) — show them in that order.
const { f, shown, counts, todoCount, reset } = useGroupFilter(() => [...groupsStore.items].sort(byGroupNumber), {
  text: g => [g.title, g.chat_id, g.trip_id, g.facts.makkaLead, g.facts.madinaLead, g.hotel_makka, g.hotel_madina].join(' '),
  phase: g => g.phase,
  todo: g => g.issues.length > 0,
})

// Tier / ellikboshi / departure / hotels are shown read-only on this overview; they
// are edited in the AI panel's «Guruh sozlamalari» page. The majlis time is set on the
// «Majlislar» page only (owner 16.12.2026: the copy here was a duplicate that skipped
// its re-confirmation and dated the meeting by the old «3 days before» rule).
function tierLabel(tier: string | null): string {
  return tier === 'comfort' ? 'Komfort' : tier === 'premium' ? 'Premium / Lux' : 'Avto'
}

function isSplit(g: GroupInfo): boolean {
  return g.facts.makkaLead.trim().toLowerCase() !== g.facts.madinaLead.trim().toLowerCase()
}

const dateOf = (g: GroupInfo) => (g.trip_start_date ? fmtDate(parseDate(g.trip_start_date), true) : "Sana yo'q")

/** The company flies on Thursday (Payshanba) and Saturday (Shanba): any other day has no
 *  flight behind it, so the bot has none to tell about. */
function offRotation(g: GroupInfo): boolean {
  const day = parseDate(g.trip_start_date)?.getDay()
  return day !== undefined && day !== 4 && day !== 6
}

const canOpen = (path: string) => roleAllows(path, auth.role)
const settingsOf = (g: GroupInfo): RouteLocationRaw => ({ path: '/ai/groups', query: { group: g.chat_id } })

/** Where the rest of the group is kept — only the pages this login may open. */
function linksOf(g: GroupInfo): { to: RouteLocationRaw; icon: string; label: string }[] {
  const links = []
  if (canOpen('/ai/messages')) links.push({ to: { path: '/ai/messages', query: { group: g.chat_id } }, icon: 'comments', label: 'Murojaatlar' })
  if (canOpen('/team/trips') && g.trip_id) links.push({ to: `/team/trips/${g.trip_id}`, icon: 'plane-arrival', label: 'Safar postlari' })
  if (canOpen('/ai/groups')) links.push({ to: settingsOf(g), icon: 'gear', label: 'Guruh sozlamalari' })
  return links
}

function canSend(group: GroupInfo): boolean {
  return group.ai_bot && group.turon_bot && !!group.trip_id
}

async function handleSendNow(group: GroupInfo) {
  if (!group.trip_id || !canSend(group)) return
  try {
    await groupsStore.sendNowPosts(group.trip_id, group.chat_id)
  } catch {
    toast.error("Jo'natilmadi")
  }
}

onMounted(() => { groupsStore.fetchGroups() })
</script>

<style scoped>
/* Up to a desktop a group is a small card: its name, then the date beside the hotels, then
   the leader and the actions. On a desktop all of it is one line. */
.grid-row {
  grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
  gap: 0.5rem 1rem;
  padding-inline: 1rem;
  align-items: start;
}
.cell-wide {
  grid-column: 1 / -1;
}
.cell-lead {
  order: 1;
}
.cell-act {
  order: 2;
}
@media (min-width: 1280px) {
  .grid-row {
    grid-template-columns: minmax(0, 2.1fr) 8.5rem minmax(0, 1.35fr) minmax(0, 1.35fr) 15rem;
    column-gap: 1.25rem;
  }
  .cell-wide {
    grid-column: auto;
    order: 0;
  }
}
/* A city and what stands for it, line by line. */
.pair {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 0.125rem 0.625rem;
  font-size: 0.8125rem;
  line-height: 1.25rem;
}
.pair dt {
  color: var(--color-gray-500);
}
.pair dd {
  color: var(--color-gray-800);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
