<template>
  <div v-if="available" class="card p-5 space-y-4">
    <h2 class="section-title">Xodimlar telefonlari</h2>
    <div class="grid gap-5 md:grid-cols-2">
      <div class="min-w-0">
        <div class="flex items-end gap-1 mb-1">
          <label class="label mb-0 mr-auto" for="contacts-text">Matn</label>
          <button type="button" class="icon-btn w-7 h-7" title="Qalin" :disabled="!loaded" @click="wrap('b')">
            <font-awesome-icon icon="bold" class="w-3 h-3" />
          </button>
          <button type="button" class="icon-btn w-7 h-7" title="Kursiv" :disabled="!loaded" @click="wrap('i')">
            <font-awesome-icon icon="italic" class="w-3 h-3" />
          </button>
        </div>
        <textarea id="contacts-text" ref="textBox" v-model="text" rows="22"
          class="input resize-y font-mono text-xs leading-relaxed" :disabled="!loaded"></textarea>
      </div>
      <div class="min-w-0">
        <p class="label">Ko'rinishi</p>
        <div class="rounded-lg bg-gray-50 border border-gray-100 px-4 py-3 text-sm text-gray-800 whitespace-pre-wrap break-words max-h-[34rem] overflow-y-auto [&_a]:text-sky-600 [&_a]:underline"
          v-html="preview"></div>
      </div>
    </div>

    <div class="flex flex-wrap items-center justify-end gap-3">
      <span v-if="message" class="text-sm" :class="messageType === 'success' ? 'text-emerald-600' : 'text-rose-600'">
        {{ message }}
      </span>
      <button class="btn btn-primary" :disabled="saving || !loaded || !text.trim() || text === saved" @click="save">
        {{ saving ? 'Saqlanmoqda...' : 'Saqlash' }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
// The «📞 Масъуллар билан боғланиш» post — leaders, ellikboshi, doctors and both cities'
// crews with their numbers — in ONE place (Turon api/routes/contacts_post.py, owner
// 18.12.2026: «что если номера или сотрудники поменяются?» → «1 вариант»). Turon sends it
// as a day-1 post of every package; saving here rewrites every template copy and every
// trip post not sent yet. Turon HTML, edited as in «Post shablonlari».
import { computed, nextTick, onMounted, ref } from 'vue'
import { teamApi as api } from '../../../api'
import { telegramHtml } from '../../../utils/telegramMarks'

interface Copies { templates: number; trips: number }
// from_cards: a number typed here differed from the worker's card, and the card's stands
// (Turon staff_cards.py, owner 30.12.2026).
interface State { message_text: string; copies: Copies; updated?: Copies; from_cards?: boolean }

const available = ref(true)
const text = ref('')
const saved = ref('')
const loaded = ref(false)
const saving = ref(false)
const message = ref('')
const messageType = ref<'success' | 'error'>('success')
const textBox = ref<HTMLTextAreaElement | null>(null)

const preview = computed(() => telegramHtml(text.value))

/** Bold / italic around the selected words, as in «Post shablonlari». */
function wrap(tag: 'b' | 'i') {
  const el = textBox.value
  if (!el) return
  const { selectionStart: a, selectionEnd: b } = el
  const v = text.value
  text.value = `${v.slice(0, a)}<${tag}>${v.slice(a, b)}</${tag}>${v.slice(b)}`
  nextTick(() => {
    el.focus()
    el.setSelectionRange(a + tag.length + 2, b + tag.length + 2)
  })
}

function show(data: State) {
  text.value = data.message_text || ''
  saved.value = text.value
}

async function load() {
  try {
    const { data } = await api.get('/api/contacts-post')
    show(data)
    loaded.value = true
  } catch (e: any) {
    // A Turon API without the card yet: the card is not shown.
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
    const { data } = await api.put('/api/contacts-post', { message_text: text.value })
    show(data)
    const n = data.updated || { templates: 0, trips: 0 }
    message.value = `Saqlandi · ${n.templates} shablon, ${n.trips} guruh yangilandi`
      + (data.from_cards ? " · raqamlar xodimlar kartasidan olindi" : '')
    messageType.value = 'success'
    setTimeout(() => (message.value = ''), data.from_cards ? 10000 : 5000)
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
