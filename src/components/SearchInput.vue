<template>
  <div class="search">
    <font-awesome-icon icon="magnifying-glass" class="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
    <input
      :value="modelValue"
      type="search"
      class="input pl-9"
      :placeholder="placeholder"
      :aria-label="placeholder"
      @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
      @keydown.esc="emit('update:modelValue', '')"
    />
  </div>
</template>

<script setup lang="ts">
// The one search box of every list. Escape empties it.
withDefaults(defineProps<{ modelValue: string; placeholder?: string }>(), { placeholder: 'Qidirish' })
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()
</script>
