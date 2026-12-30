<template>
  <div class="mt-2 space-y-1.5">
    <p class="text-xs text-gray-500 leading-relaxed">
      <template v-for="(g, i) in listed" :key="g.trip_id">
        <RouterLink :to="`/team/trips/${g.trip_id}`" class="hover:text-amber-700 transition-colors">{{ groupTitle(g.name) }}</RouterLink>{{ i < listed.length - 1 ? ' · ' : '' }}
      </template>
      <button v-if="hidden" type="button" class="ml-1 font-medium text-amber-700 hover:text-amber-800" @click="all = true">
        yana {{ hidden }} ta
      </button>
    </p>
    <p v-if="item.running" class="flex items-center gap-2 text-xs font-medium text-amber-700 tabular-nums">
      <span class="spinner w-3 h-3 border-[1.5px]"></span>Yuborilmoqda: {{ sent.length }} / {{ item.groups.length }} guruh
    </p>
    <template v-else-if="!item.deleting">
      <p v-if="sent.length" class="text-xs font-medium text-emerald-700 tabular-nums">{{ result }}</p>
      <div v-if="missed.length" class="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <p class="text-xs font-medium text-rose-600">Yuborilmadi: {{ missed.map(g => groupTitle(g.name)).join(', ') }}</p>
        <button type="button" class="btn btn-sm btn-secondary" @click="emit('retry')">
          <font-awesome-icon icon="rotate-right" class="w-3 h-3" />Qayta yuborish
        </button>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import type { Announcement } from '../api'
import { groupTitle } from '../format'

// An announcement's groups and how it went, inside its card on «Shaxsiy kabinet».
const props = defineProps<{ item: Announcement }>()
const emit = defineEmits<{ retry: [] }>()

const SHOWN = 8
const all = ref(false)
const listed = computed(() => (all.value ? props.item.groups : props.item.groups.slice(0, SHOWN)))
const hidden = computed(() => props.item.groups.length - listed.value.length)

const sent = computed(() => props.item.groups.filter(g => g.sent))
const missed = computed(() => props.item.groups.filter(g => !g.sent))

const result = computed(() => {
  const total = sent.value.reduce((n, g) => n + (g.recipients || 0), 0)
  // Files go out after the pilgrim bot has answered: how many arrived it does not say.
  const got = sent.value.reduce((n, g) => n + (g.delivered ?? g.recipients ?? 0), 0)
  return got < total ? `${got} kishiga yetdi, ${total - got} kishiga yetmadi` : `${total} kishiga yuborildi`
})
</script>
