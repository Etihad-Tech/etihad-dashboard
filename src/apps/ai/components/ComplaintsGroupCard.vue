<template>
  <div v-if="available" class="card p-5 space-y-4">
    <h2 class="section-title">Shikoyatlar guruhi</h2>
    <div class="flex flex-wrap items-end gap-x-6 gap-y-3">
      <label class="flex items-center gap-3 h-9 text-sm text-gray-700 cursor-pointer">
        <ToggleSwitch v-model="enabled" :disabled="!loaded" />
        Shikoyatlarni guruhga yuborish
      </label>
      <div class="w-full sm:w-72">
        <label class="label" for="complaints-chat">Guruh</label>
        <select id="complaints-chat" v-model="chat" class="input" :disabled="!loaded">
          <option :value="null">Tanlanmagan</option>
          <option v-for="c in choices" :key="c.chat_id" :value="c.chat_id">
            {{ c.title || c.chat_id }}
          </option>
        </select>
      </div>
      <div>
        <label class="label" for="complaints-topic">Mavzu (topic) ID</label>
        <input id="complaints-topic" v-model.trim="topic" type="text" inputmode="numeric"
          placeholder="ixtiyoriy" class="input w-32" :disabled="!loaded || !chat"
          @change="takeTopicLink" />
      </div>
      <template v-if="byCity">
        <div v-for="c in CITIES" :key="c.key">
          <label class="label" :for="`complaints-topic-${c.key}`">{{ c.label }} mavzusi ID</label>
          <input :id="`complaints-topic-${c.key}`" v-model.trim="cityTopics[c.key]" type="text"
            inputmode="numeric" placeholder="ixtiyoriy" class="input w-32" :disabled="!loaded || !chat"
            @change="takeCityTopicLink(c.key)" />
        </div>
      </template>
    </div>
    <p v-if="!topicValid" class="error-text">Mavzu ID son bo'lsin</p>

    <div class="flex flex-wrap items-center justify-end gap-3">
      <span v-if="message" class="text-sm" :class="messageType === 'success' ? 'text-emerald-600' : 'text-rose-600'">
        {{ message }}
      </span>
      <button class="btn btn-primary" :disabled="saving || !loaded || !topicValid" @click="save">
        {{ saving ? 'Saqlanmoqda...' : 'Saqlash' }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
// Where the bot sends the pilgrims' complaints (bot services/complaints_group.py, wishlist
// item 5, owner 16.12.2026). The same choice as «Ellikboshi tayinlanishi»: only groups that
// are not pilgrim groups; the chosen one becomes a group the bot never answers in.
// Makka and Madina may each have a topic of it (owner, 30.12.2026); empty = the common one.
import { computed, onMounted, reactive, ref } from 'vue'
import ToggleSwitch from '../../../components/ToggleSwitch.vue'
import api from '../../../api'

interface Chat { chat_id: number; title: string | null }
interface Settings {
  is_enabled: boolean; chat_id: number | null; chat_title: string | null; topic_id: number | null
  topic_makka?: number | null; topic_madina?: number | null
}

const CITIES = [{ key: 'makka', label: 'Makka' }, { key: 'madina', label: 'Madina' }] as const
type City = (typeof CITIES)[number]['key']

// A topic's link (t.me/c/<chat>/<topic>) pasted instead of the bare number is understood too.
const TOPIC_LINK = /t\.me\/c\/(\d+)\/(\d+)/

const available = ref(true)
const enabled = ref(true)
const chat = ref<number | null>(null)
const topic = ref('')
const cityTopics = reactive<Record<City, string>>({ makka: '', madina: '' })
const byCity = ref(false) // an API that does not know the city topics yet: the fields are not shown
const chats = ref<Chat[]>([])
const savedChat = ref<Chat | null>(null)
const loaded = ref(false)
const saving = ref(false)
const message = ref('')
const messageType = ref<'success' | 'error'>('success')

const topicValid = computed(() => [topic.value, cityTopics.makka, cityTopics.madina]
  .every((v) => v === '' || /^[1-9]\d{0,9}$/.test(v)))
const choices = computed(() => {
  const saved = savedChat.value
  return saved && !chats.value.some((c) => c.chat_id === saved.chat_id) ? [saved, ...chats.value] : chats.value
})

function takeTopicLink() {
  const m = TOPIC_LINK.exec(topic.value)
  if (!m) return
  topic.value = m[2]
  const id = Number(`-100${m[1]}`)
  if (choices.value.some((c) => c.chat_id === id)) chat.value = id
}

function takeCityTopicLink(city: City) {
  const m = TOPIC_LINK.exec(cityTopics[city])
  if (!m) return
  if (Number(`-100${m[1]}`) !== chat.value) {
    cityTopics[city] = ''
    message.value = 'Bu mavzu boshqa guruhniki'
    messageType.value = 'error'
    return
  }
  cityTopics[city] = m[2]
  message.value = ''
}

const topicOf = (value: string) => (chat.value && value ? Number(value) : null)

function show(data: Settings) {
  enabled.value = data.is_enabled
  chat.value = data.chat_id
  topic.value = data.topic_id ? String(data.topic_id) : ''
  byCity.value = 'topic_makka' in data
  cityTopics.makka = data.topic_makka ? String(data.topic_makka) : ''
  cityTopics.madina = data.topic_madina ? String(data.topic_madina) : ''
  savedChat.value = data.chat_id ? { chat_id: data.chat_id, title: data.chat_title } : null
}

async function load() {
  try {
    const [settings, list] = await Promise.all([
      api.get('/complaints-group'),
      api.get('/complaints-group/chats'),
    ])
    chats.value = list.data
    show(settings.data)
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
    const { data } = await api.put('/complaints-group', {
      is_enabled: enabled.value,
      chat_id: chat.value,
      topic_id: topicOf(topic.value),
      ...(byCity.value && { topic_makka: topicOf(cityTopics.makka), topic_madina: topicOf(cityTopics.madina) }),
    })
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
