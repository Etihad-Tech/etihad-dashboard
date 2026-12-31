<template>
  <Transition name="modal">
    <div
      v-if="s.visible"
      class="fixed inset-0 z-[60] flex items-center justify-center bg-gray-900/30 backdrop-blur-[2px] px-4"
      @click.self="dismiss"
    >
      <div class="modal-panel bg-white rounded-2xl w-full max-w-sm shadow-xl p-5">
        <div class="flex items-start gap-3">
          <div class="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
            :class="s.tone === 'primary' ? 'bg-brand-50' : 'bg-rose-50'">
            <font-awesome-icon :icon="s.icon" class="w-4 h-4" :class="s.tone === 'primary' ? 'text-brand-600' : 'text-rose-600'" />
          </div>
          <div class="min-w-0 pt-0.5">
            <h3 class="font-semibold text-gray-900">{{ s.title }}</h3>
            <p v-if="s.message" class="text-sm text-gray-500 mt-1">{{ s.message }}</p>
          </div>
        </div>
        <div v-if="s.checks.length" class="mt-4 space-y-1">
          <label v-for="c in s.checks" :key="c.key"
            class="flex items-start gap-3 rounded-xl px-3 py-2.5 text-sm text-gray-700 cursor-pointer hover:bg-gray-50">
            <input type="checkbox" class="checkbox mt-0.5 shrink-0" :checked="c.on"
              @change="_setCheck(c.key, ($event.target as HTMLInputElement).checked)" />
            {{ c.label }}
          </label>
        </div>
        <div class="flex justify-end gap-2 mt-5">
          <!-- Cancel is focused by default, so a reflexive Enter never confirms a delete. -->
          <button ref="cancelBtn" @click="cancel" class="btn btn-secondary">{{ s.cancelText }}</button>
          <button @click="ok" class="btn" :class="s.tone === 'primary' ? 'btn-primary' : 'btn-danger'">{{ s.confirmText }}</button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { confirmState, _setCheck, _settleConfirm } from '../composables/useConfirm'

const s = confirmState
const cancelBtn = ref<HTMLButtonElement | null>(null)

function ok() { _settleConfirm(true) }
function cancel() { _settleConfirm(false) }
function dismiss() { _settleConfirm(null) }

// Focus Cancel when the dialog opens (safe default + keyboard reachable).
watch(() => s.visible, v => { if (v) nextTick(() => cancelBtn.value?.focus()) })

// Escape closes; Enter is intentionally NOT bound to confirm.
function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape' && s.visible) dismiss()
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

