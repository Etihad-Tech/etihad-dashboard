<template>
  <div class="min-h-screen bg-canvas text-gray-900">
    <Transition name="fade">
      <div v-if="sidebarOpen" class="fixed inset-0 z-40 bg-brand-950/50 lg:hidden" @click="sidebarOpen = false"></div>
    </Transition>

    <aside
      class="on-forest fixed inset-y-0 left-0 z-50 w-60 bg-brand-800 text-ivory flex flex-col transition-transform duration-200"
      :class="sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'"
    >
      <div class="h-[4.5rem] px-5 flex items-center shrink-0">
        <img src="/brand/logo-h-gold.svg" alt="E’TIQOD" width="160" height="44" class="w-40 h-auto" />
      </div>

      <div v-if="foldable" class="px-3 pb-2 shrink-0">
        <div class="relative">
          <font-awesome-icon icon="magnifying-glass" class="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-ivory/60 pointer-events-none" />
          <input
            ref="searchEl"
            v-model="query"
            type="search"
            placeholder="Bo'limni topish"
            aria-label="Bo'limni topish"
            class="w-full h-9 rounded-xl bg-white/[0.08] pl-9 pr-3 text-sm text-ivory placeholder:text-ivory/75 transition-colors hover:bg-white/[0.12] focus:outline-none focus:bg-white/[0.14] focus:ring-2 focus:ring-gold-300/70"
            @keydown.enter="openFirst"
            @keydown.esc="query = ''"
          />
        </div>
      </div>

      <nav class="flex-1 overflow-y-auto px-3 pb-4" aria-label="Menyu">
        <template v-if="query.trim()">
          <router-link
            v-for="(h, i) in hits"
            :key="h.item.to"
            :to="h.item.to"
            class="nav-link h-auto min-h-9 py-1.5"
            :class="{ 'nav-link-on': i === 0 }"
            @click="leaveSearch"
          >
            <font-awesome-icon :icon="h.item.icon" class="nav-icon" />
            <span class="min-w-0">
              <span class="block truncate">{{ h.item.label }}</span>
              <span v-if="h.via" class="block text-xs font-normal text-ivory/80 truncate">{{ h.via }}</span>
            </span>
          </router-link>
          <p v-if="!hits.length" class="px-2.5 py-3 text-sm text-ivory/70">Topilmadi</p>
        </template>

        <template v-for="group in visibleGroups" v-else :key="group.title">
          <!-- A folded menu: each block's title opens it (one at a time); folded, it
               says how many links it holds, and lights up when the open page is in it. -->
          <button
            v-if="group.title && foldable"
            type="button"
            class="w-full flex items-center gap-2.5 h-9 mt-1 px-2.5 rounded-lg text-sm font-semibold transition-colors hover:bg-white/[0.07]"
            :class="!isOpen(group) && group.title === activeGroup ? 'text-gold-300' : 'text-ivory'"
            :aria-expanded="isOpen(group)"
            @click="toggleGroup(group.title)"
          >
            <span class="w-4 flex justify-center shrink-0">
              <font-awesome-icon icon="chevron-right" class="w-2.5 h-2.5 opacity-70 transition-transform motion-reduce:transition-none" :class="isOpen(group) ? 'rotate-90' : ''" />
            </span>
            <span class="truncate">{{ group.title }}</span>
            <span v-if="!isOpen(group)" class="ml-auto text-xs font-medium text-ivory/60 tabular-nums">{{ group.items.length }}</span>
          </button>
          <p v-else-if="group.title" class="px-2.5 pt-4 pb-1 text-xs font-semibold text-ivory/65">{{ group.title }}</p>
          <router-link
            v-for="item in isOpen(group) ? group.items : []"
            :key="item.to"
            :to="item.to"
            class="nav-link"
            :class="{ 'nav-link-on': isActive(item.to) }"
            :aria-current="isActive(item.to) ? 'page' : undefined"
            @click="sidebarOpen = false"
          >
            <font-awesome-icon :icon="item.icon" class="nav-icon" />
            <span class="truncate">{{ item.label }}</span>
          </router-link>
          <div v-if="!group.title && foldable" class="mx-2.5 my-2 h-px bg-white/10"></div>
        </template>
      </nav>

      <div class="p-3 border-t border-white/10 shrink-0">
        <div class="flex items-center gap-2.5 px-2 py-1">
          <div class="w-8 h-8 rounded-full bg-gold-300 flex items-center justify-center shrink-0">
            <span class="text-xs font-semibold text-brand-800">{{ displayInitial }}</span>
          </div>
          <span class="text-sm font-medium truncate flex-1">{{ displayName }}</span>
          <button class="icon-btn text-ivory/70 hover:text-white hover:bg-white/10" title="Chiqish" @click="handleLogout">
            <font-awesome-icon icon="right-from-bracket" class="w-4 h-4" />
            <span class="sr-only">Chiqish</span>
          </button>
        </div>
      </div>
    </aside>

    <header
      v-if="!hideMobileChrome"
      class="on-forest sticky top-0 z-30 h-14 flex items-center gap-2 bg-brand-800 text-ivory px-3 lg:hidden"
    >
      <button class="icon-btn w-10 h-10 text-ivory hover:text-white hover:bg-white/10" @click="sidebarOpen = true">
        <font-awesome-icon icon="bars" class="w-4 h-4" />
        <span class="sr-only">Menyu</span>
      </button>
      <span class="text-sm font-semibold truncate mr-auto">{{ currentLabel }}</span>
      <img src="/brand/symbol-gold.svg" alt="" class="w-8 h-8 mr-1 shrink-0" />
    </header>

    <main class="lg:ml-60 lg:p-8" :class="hideMobileChrome ? 'lg:pt-8' : 'p-4 sm:p-6'">
      <div class="mx-auto max-w-[1400px]">
        <slot />
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { NAV_GROUPS, searchNav } from '../nav'
import { useAuthStore } from '../stores/auth'
import { roleAllows } from '../router'

// The one frame around every screen: the group overview, the AI bot's panels and the
// Turon bot's panels share a single sidebar. The menu itself is src/nav.ts; which links a
// login sees is decided by the router's own rule.
const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const sidebarOpen = ref(false)

const visibleGroups = computed(() =>
  NAV_GROUPS
    .map(g => ({ title: g.title, items: g.items.filter(i => roleAllows(i.to, auth.role)) }))
    .filter(g => g.items.length > 0),
)

/** The item a path belongs to: the longest link it starts with, so /team/trips/7 lights
 *  «Safarlar» and /ai/nazorat/kpi lights «Nazorat», while «/» and «/ai» match only
 *  themselves. */
const activeTo = computed(() => {
  let best = ''
  for (const g of NAV_GROUPS) for (const i of g.items) {
    const hit = i.to === '/' || i.to === '/ai' || i.to === '/team'
      ? route.path === i.to
      : route.path === i.to || route.path.startsWith(i.to + '/')
    if (hit && i.to.length > best.length) best = i.to
  }
  return best
})
const isActive = (to: string) => activeTo.value === to

// FOLDED BLOCKS (owner, 2026-12-04: «сделай вид дашборда компактным так как с лево очень
// много вкладок стало»; picked «блоки сворачиваются» over tabs on top and an icon rail):
// the untitled top links always show, each titled block folds to its title, and the
// block of the open page is unfolded — one block at a time. A login with a short menu
// (qa, mingboshi…) keeps it flat: folding a handful of links only hides them.
const FOLD_FROM = 10
const foldable = computed(() => visibleGroups.value.reduce((n, g) => n + g.items.length, 0) > FOLD_FROM)

const activeGroup = computed(() =>
  visibleGroups.value.find(g => g.title && g.items.some(i => i.to === activeTo.value))?.title ?? null)
// Every screen mounts its own shell, so this starts at the open page's block on each
// navigation; a block opened by hand stays open until another is.
const openGroup = ref<string | null>(activeGroup.value)
watch(activeGroup, (t) => { if (t) openGroup.value = t })

function isOpen(group: { title: string }) {
  return !foldable.value || !group.title || openGroup.value === group.title
}
function toggleGroup(title: string) {
  openGroup.value = openGroup.value === title ? null : title
}

// The menu's search box: 27 links stand in folded blocks, and many settings are cards
// inside a page, so typing finds a link by its name or by what its page holds. Ctrl+K (or
// «/») puts the cursor there from any screen, Enter opens the first match.
const query = ref('')
const searchEl = ref<HTMLInputElement | null>(null)
const hits = computed(() => searchNav(visibleGroups.value, query.value))

function leaveSearch() {
  query.value = ''
  sidebarOpen.value = false
}
function openFirst() {
  const first = hits.value[0]
  if (!first) return
  leaveSearch()
  router.push(first.item.to)
}
function onHotkey(e: KeyboardEvent) {
  const el = e.target as HTMLElement | null
  const typing = !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))
  if (!(((e.ctrlKey || e.metaKey) && e.code === 'KeyK') || (e.key === '/' && !typing))) return
  if (!searchEl.value) return
  e.preventDefault()
  sidebarOpen.value = true
  searchEl.value.focus()
  searchEl.value.select()
}
onMounted(() => window.addEventListener('keydown', onHotkey))
onBeforeUnmount(() => window.removeEventListener('keydown', onHotkey))

const currentLabel = computed(() => {
  for (const g of NAV_GROUPS) for (const i of g.items) if (i.to === activeTo.value) return i.label
  return 'E’TIQOD'
})

const displayName = computed(() => {
  const u = auth.username
  if (!u) return 'Admin'
  return u.includes('@') ? u.split('@')[0] : u
})
const displayInitial = computed(() => (displayName.value?.[0] || 'A').toUpperCase())

// A controller's whole app is the Nazorat panel, which draws its own title bar and
// bottom tabs on a phone — a hamburger opening a drawer with one link would be dead
// weight there. The desktop sidebar stays.
const hideMobileChrome = computed(() => !!auth.role && auth.role.startsWith('nazoratchi'))

function handleLogout() {
  auth.logout()
  router.push('/login')
}
</script>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.15s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
