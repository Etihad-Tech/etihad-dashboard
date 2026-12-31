<template>
  <div class="flex flex-wrap items-center gap-2">
    <div class="seg scroll-x">
      <button v-for="t in TABS" :key="t.value" type="button" class="seg-btn whitespace-nowrap"
        :class="{ 'seg-btn-on': phase === t.value }" :aria-pressed="phase === t.value" @click="emit('update:phase', t.value)">
        {{ t.label }} <span class="ml-1 text-xs tabular-nums text-gray-500">{{ counts[t.value] ?? 0 }}</span>
      </button>
    </div>
    <button v-if="todoCount || todo" type="button" class="filter-chip" :class="{ 'filter-chip-on': todo }"
      :aria-pressed="!!todo" @click="emit('update:todo', todo ? '' : '1')">
      <font-awesome-icon icon="triangle-exclamation" class="w-3 h-3 mr-1" :class="todo ? '' : 'text-amber-600'" />
      {{ todoLabel }} <span class="ml-1 tabular-nums">{{ todoCount }}</span>
    </button>
  </div>
</template>

<script setup lang="ts">
// The filter over every list of groups: where the trip stands today, and «only those that
// still need something». The same on «Guruhlar», «Guruh sozlamalari» and «Ellikboshilar».
withDefaults(defineProps<{
  phase: string; todo: string; counts: Record<string, number>; todoCount: number; todoLabel?: string
}>(), { todoLabel: 'Kamchiligi bor' })
const emit = defineEmits<{ 'update:phase': [value: string]; 'update:todo': [value: string] }>()

const TABS = [
  { value: '', label: 'Hammasi' },
  { value: 'upcoming', label: "Jo'naydi" },
  { value: 'ontrip', label: 'Safarda' },
  { value: 'over', label: 'Qaytgan' },
]
</script>
