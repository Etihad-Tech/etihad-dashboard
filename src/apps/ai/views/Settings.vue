<template>
  <AppShell>
    <div class="page">
      <div class="page-head">
        <h1 class="page-title">{{ TITLES[section] }}</h1>
      </div>

      <template v-if="section === 'safar'">
        <GroupOpenCard />

        <div class="card p-5 space-y-4">
          <h2 class="section-title">Yangi guruh havolalari</h2>
          <div class="flex flex-wrap items-end gap-x-6 gap-y-3">
            <label class="flex items-center gap-3 h-9 text-sm text-gray-700 cursor-pointer">
              <ToggleSwitch v-model="linkEnabled" :disabled="!linkLoaded" />
              Yangi guruh havolasini yuborish
            </label>
            <div class="w-full sm:w-72">
              <label class="label" for="link-chat">Havola qaysi guruhga boradi</label>
              <select id="link-chat" v-model="linkChat" class="input" :disabled="!linkLoaded">
                <option :value="null">Tanlanmagan</option>
                <option v-for="c in linkChoices" :key="c.chat_id" :value="c.chat_id">
                  {{ c.title || c.chat_id }}
                </option>
              </select>
            </div>
            <div>
              <label class="label" for="link-topic">Mavzu (topic) ID</label>
              <input id="link-topic" v-model.trim="linkTopic" type="text" inputmode="numeric"
                placeholder="ixtiyoriy" class="input w-32" :disabled="!linkLoaded || !linkChat"
                @change="takeTopicLink" />
            </div>
            <div v-if="linkDays !== null">
              <label class="label" for="link-days">Ochilgandan keyin, kun</label>
              <input id="link-days" v-model.number="linkDays" type="number" min="0" max="60"
                class="input w-32" :disabled="!linkLoaded" />
            </div>
          </div>
          <p v-if="!linkTopicValid" class="error-text">Mavzu ID son bo'lsin</p>
          <p v-else-if="!linkDaysValid" class="error-text">0 dan 60 gacha kun</p>

          <div class="flex flex-wrap items-center justify-end gap-3">
            <span v-if="linkMessage" class="text-sm" :class="linkMessageType === 'success' ? 'text-emerald-600' : 'text-rose-600'">
              {{ linkMessage }}
            </span>
            <button class="btn btn-primary" :disabled="linkSaving || !linkLoaded || !linkTopicValid || !linkDaysValid" @click="saveLink">
              {{ linkSaving ? 'Saqlanmoqda...' : 'Saqlash' }}
            </button>
          </div>
        </div>

        <div class="card p-5 space-y-4">
          <h2 class="section-title">Safar oldi majlisi</h2>
          <label class="flex items-center gap-3 h-9 text-sm text-gray-700 cursor-pointer">
            <ToggleSwitch v-model="majlis.is_enabled" :disabled="!majlisLoaded" />
            Guruhlarga o'zi e'lon qiladi
          </label>
          <label class="flex items-center gap-3 h-9 text-sm text-gray-700 cursor-pointer">
            <ToggleSwitch v-model="majlis.needs_confirm" :disabled="!majlisLoaded" />
            E'londan oldin tasdiqlash
          </label>
          <div v-if="majlis.needs_confirm && majlisAdmins.length">
            <p class="label">Ro'yxat kimga boradi</p>
            <div class="flex flex-wrap gap-x-5 gap-y-2">
              <label v-for="a in majlisAdmins" :key="a.telegram_id"
                class="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                <input type="checkbox" class="checkbox" :disabled="!majlisLoaded"
                  :checked="majlis.confirm_admin_ids.includes(a.telegram_id)"
                  @change="toggleMajlisAdmin(a.telegram_id)" />
                {{ a.name || a.username || ('ID ' + a.telegram_id) }}
              </label>
            </div>
          </div>
          <div class="flex flex-wrap items-end gap-x-6 gap-y-3">
            <div class="w-full sm:w-72">
              <label class="label" for="majlis-slots">Majlis vaqtlari</label>
              <input id="majlis-slots" v-model="majlis.slots" type="text" class="input"
                placeholder="10:00, 11:30, 14:00, 15:30" :disabled="!majlisLoaded" />
            </div>
            <div>
              <label class="label" for="majlis-max">Bir majlisda</label>
              <input id="majlis-max" v-model.number="majlis.max_people" type="number" min="1" class="input w-28"
                :disabled="!majlisLoaded" />
            </div>
            <div>
              <label class="label" for="majlis-max-pm">Tushdan keyin</label>
              <input id="majlis-max-pm" v-model.number="majlis.max_afternoon" type="number" min="1" class="input w-28"
                :disabled="!majlisLoaded" />
            </div>
          </div>
          <div class="flex flex-wrap items-end gap-x-6 gap-y-3">
            <div>
              <label class="label" for="majlis-days">E'lon (kun oldin)</label>
              <input id="majlis-days" v-model.number="majlis.announce_days" type="number" min="1" class="input w-28"
                :disabled="!majlisLoaded" />
            </div>
            <div>
              <label class="label" for="majlis-early">To'lsa (kun oldin)</label>
              <input id="majlis-early" v-model.number="majlis.early_days" type="number" min="1" class="input w-28"
                :disabled="!majlisLoaded" />
            </div>
            <div>
              <label class="label" for="majlis-fill">To'lganlik, %</label>
              <input id="majlis-fill" v-model.number="majlis.early_fill_pct" type="number" min="1" max="100" class="input w-28"
                :disabled="!majlisLoaded" />
            </div>
            <div>
              <label class="label" for="majlis-time">E'lon vaqti</label>
              <input id="majlis-time" v-model="majlis.announce_time" type="time" class="input w-32"
                :disabled="!majlisLoaded" />
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-end gap-3">
            <span v-if="majlisMessage" class="text-sm" :class="majlisMessageType === 'success' ? 'text-emerald-600' : 'text-rose-600'">
              {{ majlisMessage }}
            </span>
            <button class="btn btn-primary" :disabled="majlisSaving || !majlisLoaded" @click="saveMajlis">
              {{ majlisSaving ? 'Saqlanmoqda...' : 'Saqlash' }}
            </button>
          </div>
        </div>

        <div class="card p-5 space-y-4">
          <h2 class="section-title">Ertalabki namoz vaqtlari</h2>
          <div class="flex flex-wrap items-end gap-x-6 gap-y-3">
            <label class="flex items-center gap-3 h-9 text-sm text-gray-700 cursor-pointer">
              <ToggleSwitch v-model="prayerEnabled" :disabled="!prayerLoaded" />
              Har kuni guruhlarga yuborish
            </label>
            <div>
              <label class="label" for="prayer-time">Vaqt (Makka)</label>
              <input id="prayer-time" v-model="prayerTime" type="time" class="input w-32"
                :disabled="!prayerLoaded" />
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-end gap-3">
            <span v-if="prayerMessage" class="text-sm" :class="prayerMessageType === 'success' ? 'text-emerald-600' : 'text-rose-600'">
              {{ prayerMessage }}
            </span>
            <button class="btn btn-primary" :disabled="prayerSaving || !prayerLoaded || !prayerTime" @click="savePrayer">
              {{ prayerSaving ? 'Saqlanmoqda...' : 'Saqlash' }}
            </button>
          </div>
        </div>

        <div class="card p-5 space-y-4">
          <h2 class="section-title">Qaytgandan keyin guruhdan chiqish</h2>
          <div class="flex flex-wrap items-end gap-x-6 gap-y-3">
            <label class="flex items-center gap-3 h-9 text-sm text-gray-700 cursor-pointer">
              <ToggleSwitch v-model="leaveEnabled" :disabled="!leaveLoaded" />
              Bot guruhdan o'zi chiqadi
            </label>
            <div>
              <label class="label" for="leave-days">Qaytgandan keyin, kun</label>
              <input id="leave-days" v-model.number="leaveDays" type="number" min="1" max="60"
                class="input w-32" :disabled="!leaveLoaded" />
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-end gap-3">
            <span v-if="leaveMessage" class="text-sm" :class="leaveMessageType === 'success' ? 'text-emerald-600' : 'text-rose-600'">
              {{ leaveMessage }}
            </span>
            <button class="btn btn-primary" :disabled="leaveSaving || !leaveLoaded || !leaveDaysValid" @click="saveLeave">
              {{ leaveSaving ? 'Saqlanmoqda...' : 'Saqlash' }}
            </button>
          </div>
        </div>

        <GroupGuardCard />
      </template>

      <template v-else-if="section === 'bot'">
        <!-- Not for the office login (owner, 2026-12-04): every other card is. -->
        <div v-if="canPrompt" class="card p-5 space-y-4">
          <h2 class="section-title">System prompt</h2>
          <textarea v-model="promptContent" rows="12" class="input resize-y" placeholder="System prompt"></textarea>

          <div class="flex flex-wrap items-center justify-end gap-3">
            <span v-if="savedAt" class="text-xs text-gray-400 mr-auto">{{ savedAt }}</span>
            <span v-if="message" class="text-sm" :class="messageType === 'success' ? 'text-emerald-600' : 'text-rose-600'">
              {{ message }}
            </span>
            <button class="btn btn-primary" :disabled="saving" @click="savePrompt">
              {{ saving ? 'Saqlanmoqda...' : 'Saqlash' }}
            </button>
          </div>
        </div>

        <div class="card p-5 space-y-4">
          <h2 class="section-title">Javobdan oldin kutish</h2>
          <div class="flex flex-wrap items-end gap-x-6 gap-y-3">
            <label class="flex items-center gap-3 h-9 text-sm text-gray-700 cursor-pointer">
              <ToggleSwitch v-model="waitEnabled" :disabled="!waitLoaded" />
              Ziyoratchi yozib bo'lguncha kutadi
            </label>
            <div>
              <label class="label" for="wait-seconds">Soniya</label>
              <input id="wait-seconds" v-model.number="waitSeconds" type="number" min="5" max="120"
                class="input w-32" :disabled="!waitLoaded" />
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-end gap-3">
            <span v-if="waitMessage" class="text-sm" :class="waitMessageType === 'success' ? 'text-emerald-600' : 'text-rose-600'">
              {{ waitMessage }}
            </span>
            <button class="btn btn-primary" :disabled="waitSaving || !waitLoaded || !waitSecondsValid" @click="saveWait">
              {{ waitSaving ? 'Saqlanmoqda...' : 'Saqlash' }}
            </button>
          </div>
        </div>

        <div class="card p-5 space-y-4">
          <h2 class="section-title">Rahmatlar kanali</h2>
          <div class="flex flex-wrap items-end gap-x-6 gap-y-3">
            <label class="flex items-center gap-3 h-9 text-sm text-gray-700 cursor-pointer">
              <ToggleSwitch v-model="thanksEnabled" :disabled="!thanksLoaded" />
              Kanalga yuborish
            </label>
            <div class="w-full sm:w-72">
              <label class="label" for="thanks-chat">Kanal</label>
              <select id="thanks-chat" v-model="thanksChat" class="input" :disabled="!thanksLoaded">
                <option :value="null">Tanlanmagan</option>
                <option v-for="c in thanksChoices" :key="c.chat_id" :value="c.chat_id">
                  {{ c.title || c.chat_id }}
                </option>
              </select>
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-end gap-3">
            <span v-if="thanksMessage" class="text-sm" :class="thanksMessageType === 'success' ? 'text-emerald-600' : 'text-rose-600'">
              {{ thanksMessage }}
            </span>
            <button class="btn btn-primary" :disabled="thanksSaving || !thanksLoaded" @click="saveThanks">
              {{ thanksSaving ? 'Saqlanmoqda...' : 'Saqlash' }}
            </button>
          </div>
        </div>

        <ComplaintsGroupCard />
      </template>

      <template v-else>
        <div v-if="noticeAvailable" class="card p-5 space-y-4">
          <h2 class="section-title">Ellikboshi tayinlanishi</h2>
          <div class="flex flex-wrap items-end gap-x-6 gap-y-3">
            <label class="flex items-center gap-3 h-9 text-sm text-gray-700 cursor-pointer">
              <ToggleSwitch v-model="noticeEnabled" :disabled="!noticeLoaded" />
              Ellikboshi tayinlanganda xabar yuborish
            </label>
            <div class="w-full sm:w-72">
              <label class="label" for="notice-chat">Xabar qaysi guruhga boradi</label>
              <select id="notice-chat" v-model="noticeChat" class="input" :disabled="!noticeLoaded">
                <option :value="null">Tanlanmagan</option>
                <option v-for="c in noticeChoices" :key="c.chat_id" :value="c.chat_id">
                  {{ c.title || c.chat_id }}
                </option>
              </select>
            </div>
            <div>
              <label class="label" for="notice-topic">Mavzu (topic) ID</label>
              <input id="notice-topic" v-model.trim="noticeTopic" type="text" inputmode="numeric"
                placeholder="ixtiyoriy" class="input w-32" :disabled="!noticeLoaded || !noticeChat"
                @change="takeNoticeTopicLink" />
            </div>
          </div>
          <p v-if="!noticeTopicValid" class="error-text">Mavzu ID son bo'lsin</p>

          <div class="flex flex-wrap items-center justify-end gap-3">
            <span v-if="noticeMessage" class="text-sm" :class="noticeMessageType === 'success' ? 'text-emerald-600' : 'text-rose-600'">
              {{ noticeMessage }}
            </span>
            <button class="btn btn-primary" :disabled="noticeSaving || !noticeLoaded || !noticeTopicValid" @click="saveNotice">
              {{ noticeSaving ? 'Saqlanmoqda...' : 'Saqlash' }}
            </button>
          </div>
        </div>

        <div v-if="phonesAvailable" class="card p-5 space-y-4">
          <h2 class="section-title">Xodimlar telefonlari</h2>
          <div class="flex flex-wrap items-end gap-x-6 gap-y-3">
            <label class="flex items-center gap-3 h-9 text-sm text-gray-700 cursor-pointer">
              <ToggleSwitch v-model="phonesEnabled" :disabled="!phonesLoaded" />
              Uchishdan oldin guruhlarga yuborish
            </label>
            <div>
              <label class="label" for="phones-days">Uchishdan oldin, kun</label>
              <input id="phones-days" v-model.number="phonesDays" type="number" min="0" max="30"
                class="input w-32" :disabled="!phonesLoaded" />
            </div>
            <div>
              <label class="label" for="phones-time">Vaqt (Toshkent)</label>
              <input id="phones-time" v-model="phonesTime" type="time" class="input w-32"
                :disabled="!phonesLoaded" />
            </div>
          </div>
          <p v-if="!phonesDaysValid" class="error-text">0 dan 30 gacha kun</p>
          <div class="seg">
            <button v-for="c in PHONE_CITIES" :key="c.value" type="button" class="seg-btn"
              :class="{ 'seg-btn-on': phonesCity === c.value }" @click="phonesCity = c.value">
              {{ c.label }}
              <span class="ml-1 tabular-nums text-gray-400">{{ cityPreview(c.value)?.people ?? 0 }}</span>
            </button>
          </div>
          <div class="grid gap-5 md:grid-cols-2">
            <div class="space-y-3">
              <div>
                <label class="label" for="phones-before">Xodimlar ro'yxati ustidagi matn</label>
                <textarea id="phones-before" v-model="phonesTexts[`${phonesCity}_before`]" rows="7"
                  class="input resize-y" :disabled="!phonesLoaded"></textarea>
              </div>
              <div>
                <label class="label" for="phones-after">Xodimlar ro'yxati ostidagi matn</label>
                <textarea id="phones-after" v-model="phonesTexts[`${phonesCity}_after`]" rows="4"
                  class="input resize-y" :disabled="!phonesLoaded"></textarea>
              </div>
            </div>
            <div class="min-w-0">
              <p class="label">Ko'rinishi</p>
              <div class="rounded-lg bg-gray-50 border border-gray-100 overflow-hidden">
                <img v-if="collageUrls[phonesCity]" :src="collageUrls[phonesCity]" alt="" class="block w-full" />
                <div class="px-4 py-3 text-sm text-gray-800 whitespace-pre-wrap break-words [&_a]:text-sky-600 [&_a]:underline" v-html="phonesPreviewHtml"></div>
              </div>
              <p v-if="collageUrls[phonesCity]" class="mt-1 text-xs text-right tabular-nums"
                :class="phonesCaptionLen > phonesCaptionLimit ? 'text-rose-600' : 'text-gray-400'">
                Rasm ostidagi matn: {{ phonesCaptionLen }} / {{ phonesCaptionLimit }}
              </p>
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-end gap-3">
            <span v-if="phonesMessage" class="text-sm" :class="phonesMessageType === 'success' ? 'text-emerald-600' : 'text-rose-600'">
              {{ phonesMessage }}
            </span>
            <button class="btn btn-primary" :disabled="phonesSaving || !phonesLoaded || !phonesDaysValid || !phonesTime" @click="savePhones">
              {{ phonesSaving ? 'Saqlanmoqda...' : 'Saqlash' }}
            </button>
          </div>
        </div>
      </template>
    </div>
  </AppShell>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import ComplaintsGroupCard from '../components/ComplaintsGroupCard.vue'
import GroupGuardCard from '../components/GroupGuardCard.vue'
import GroupOpenCard from '../components/GroupOpenCard.vue'
import AppShell from '../../../components/AppShell.vue'
import ToggleSwitch from '../../../components/ToggleSwitch.vue'
import api from '../../../api'
import { useAuthStore } from '../../../stores/auth'
import { cardHtml, htmlText } from '../../../utils/telegramMarks'

// One page per menu section (owner 16.12.2026: «все везде валяется … работники -> там все
// настройки касаемо им»; picked a «⚙ … sozlamalari» item in each section over settings on
// each page or tabs). The cards are the same; the route says which section's to show.
type Section = 'safar' | 'bot' | 'xodimlar'
const props = defineProps<{ section: Section }>()
const TITLES: Record<Section, string> = {
  safar: 'Safar sozlamalari',
  bot: 'Bot sozlamalari',
  xodimlar: 'Xodimlar sozlamalari',
}

// The office login sees and changes every card here but the system prompt (owner,
// 2026-12-04); the API refuses it /prompt too.
const auth = useAuthStore()
const canPrompt = computed(() => auth.role !== 'ofis')

// How long the bot waits for a pilgrim to finish writing before it answers all their
// messages once (bot services/pilgrim_wait.py, owner 02.12.2026). Off = every message is
// answered at once, as before.
const waitEnabled = ref(true)
const waitSeconds = ref<number | ''>('')
const waitLoaded = ref(false)
const waitSaving = ref(false)
const waitMessage = ref('')
const waitMessageType = ref<'success' | 'error'>('success')
const waitSecondsValid = computed(() =>
  typeof waitSeconds.value === 'number' && Number.isInteger(waitSeconds.value)
  && waitSeconds.value >= 5 && waitSeconds.value <= 120)

async function loadWait() {
  try {
    const { data } = await api.get('/reply-wait')
    waitEnabled.value = data.is_enabled
    waitSeconds.value = data.seconds
    waitLoaded.value = true
  } catch {
    waitMessage.value = 'Yuklab bo\'lmadi'
    waitMessageType.value = 'error'
  }
}

async function saveWait() {
  waitSaving.value = true
  waitMessage.value = ''
  try {
    const { data } = await api.put('/reply-wait', {
      is_enabled: waitEnabled.value,
      seconds: waitSeconds.value,
    })
    waitEnabled.value = data.is_enabled
    waitSeconds.value = data.seconds
    waitMessage.value = 'Saqlandi'
    waitMessageType.value = 'success'
    setTimeout(() => (waitMessage.value = ''), 3000)
  } catch {
    waitMessage.value = 'Xatolik yuz berdi'
    waitMessageType.value = 'error'
  } finally {
    waitSaving.value = false
  }
}

// The morning prayer-times post the bot sends to every group in Saudi (bot
// services/prayer_post.py). The time is on the Makka clock.
const prayerEnabled = ref(true)
const prayerTime = ref('')
const prayerLoaded = ref(false)
const prayerSaving = ref(false)
const prayerMessage = ref('')
const prayerMessageType = ref<'success' | 'error'>('success')

async function loadPrayer() {
  try {
    const { data } = await api.get('/prayer-post')
    prayerEnabled.value = data.is_enabled
    prayerTime.value = data.post_time
    prayerLoaded.value = true
  } catch {
    prayerMessage.value = 'Yuklab bo\'lmadi'
    prayerMessageType.value = 'error'
  }
}

async function savePrayer() {
  prayerSaving.value = true
  prayerMessage.value = ''
  try {
    const { data } = await api.put('/prayer-post', {
      is_enabled: prayerEnabled.value,
      post_time: prayerTime.value,
    })
    prayerEnabled.value = data.is_enabled
    prayerTime.value = data.post_time
    prayerMessage.value = 'Saqlandi'
    prayerMessageType.value = 'success'
    setTimeout(() => (prayerMessage.value = ''), 3000)
  } catch {
    prayerMessage.value = 'Xatolik yuz berdi'
    prayerMessageType.value = 'error'
  } finally {
    prayerSaving.value = false
  }
}

// The bot leaving a group N days after its flight home, so a finished trip costs no
// tokens (bot services/group_leave.py). Only the AI bot leaves; Turon stays.
const leaveEnabled = ref(true)
const leaveDays = ref<number | ''>('')
const leaveLoaded = ref(false)
const leaveSaving = ref(false)
const leaveMessage = ref('')
const leaveMessageType = ref<'success' | 'error'>('success')
const leaveDaysValid = computed(() =>
  typeof leaveDays.value === 'number' && Number.isInteger(leaveDays.value)
  && leaveDays.value >= 1 && leaveDays.value <= 60)

async function loadLeave() {
  try {
    const { data } = await api.get('/group-leave')
    leaveEnabled.value = data.is_enabled
    leaveDays.value = data.days_after_return
    leaveLoaded.value = true
  } catch {
    leaveMessage.value = 'Yuklab bo\'lmadi'
    leaveMessageType.value = 'error'
  }
}

async function saveLeave() {
  leaveSaving.value = true
  leaveMessage.value = ''
  try {
    const { data } = await api.put('/group-leave', {
      is_enabled: leaveEnabled.value,
      days_after_return: leaveDays.value,
    })
    leaveEnabled.value = data.is_enabled
    leaveDays.value = data.days_after_return
    leaveMessage.value = 'Saqlandi'
    leaveMessageType.value = 'success'
    setTimeout(() => (leaveMessage.value = ''), 3000)
  } catch {
    leaveMessage.value = 'Xatolik yuz berdi'
    leaveMessageType.value = 'error'
  } finally {
    leaveSaving.value = false
  }
}

// Where the bot posts every new group's invite link (bot services/group_link_post.py):
// the staff group and, optionally, its topic («Guruhlar ilovasi»). Only groups that are
// not pilgrim groups are offered; the chosen one becomes a group the bot never answers in.
interface LinkChat { chat_id: number; title: string | null }
const linkEnabled = ref(true)
const linkChat = ref<number | null>(null)
const linkTopic = ref('')
const linkChats = ref<LinkChat[]>([])
const linkSavedChat = ref<LinkChat | null>(null)
const linkLoaded = ref(false)
const linkSaving = ref(false)
const linkMessage = ref('')
const linkMessageType = ref<'success' | 'error'>('success')
// A topic's link (t.me/c/<chat>/<topic>) pasted instead of the bare number is understood too.
const TOPIC_LINK = /t\.me\/c\/(\d+)\/(\d+)/
const linkTopicValid = computed(() => linkTopic.value === '' || /^[1-9]\d{0,9}$/.test(linkTopic.value))
const linkChoices = computed(() => {
  const saved = linkSavedChat.value
  return saved && !linkChats.value.some((c) => c.chat_id === saved.chat_id)
    ? [saved, ...linkChats.value]
    : linkChats.value
})

function takeTopicLink() {
  const m = TOPIC_LINK.exec(linkTopic.value)
  if (!m) return
  linkTopic.value = m[2]
  const chat = Number(`-100${m[1]}`)
  if (linkChoices.value.some((c) => c.chat_id === chat)) linkChat.value = chat
}

// Days after a group opened before its link goes out (bot 096). null = an older API
// without it: the field is not shown and not sent.
const linkDays = ref<number | null>(null)
const linkDaysValid = computed(() => linkDays.value === null
  || (Number.isInteger(linkDays.value) && linkDays.value >= 0 && linkDays.value <= 60))

function showLink(data: { is_enabled: boolean; chat_id: number | null; chat_title: string | null; topic_id: number | null; delay_days?: number }) {
  linkEnabled.value = data.is_enabled
  linkDays.value = typeof data.delay_days === 'number' ? data.delay_days : null
  linkChat.value = data.chat_id
  linkTopic.value = data.topic_id ? String(data.topic_id) : ''
  linkSavedChat.value = data.chat_id ? { chat_id: data.chat_id, title: data.chat_title } : null
}

async function loadLink() {
  try {
    const [settings, chats] = await Promise.all([
      api.get('/group-link-post'),
      api.get('/group-link-post/chats'),
    ])
    linkChats.value = chats.data
    showLink(settings.data)
    linkLoaded.value = true
  } catch {
    linkMessage.value = 'Yuklab bo\'lmadi'
    linkMessageType.value = 'error'
  }
}

async function saveLink() {
  linkSaving.value = true
  linkMessage.value = ''
  try {
    const { data } = await api.put('/group-link-post', {
      is_enabled: linkEnabled.value,
      chat_id: linkChat.value,
      topic_id: linkChat.value && linkTopic.value ? Number(linkTopic.value) : null,
      ...(linkDays.value === null ? {} : { delay_days: linkDays.value }),
    })
    showLink(data)
    linkMessage.value = 'Saqlandi'
    linkMessageType.value = 'success'
    setTimeout(() => (linkMessage.value = ''), 3000)
  } catch (e: any) {
    const detail = e?.response?.data?.detail
    linkMessage.value = typeof detail === 'string' ? detail : 'Xatolik yuz berdi'
    linkMessageType.value = 'error'
  } finally {
    linkSaving.value = false
  }
}

// Where the bot tells the staff which ellikboshi was assigned to which group (bot
// services/ellikboshi_assign_notice.py, owner 09.12.2026). Same choice as the links card;
// hidden against an older API without the endpoint.
const noticeAvailable = ref(true)
const noticeEnabled = ref(true)
const noticeChat = ref<number | null>(null)
const noticeTopic = ref('')
const noticeChats = ref<LinkChat[]>([])
const noticeSavedChat = ref<LinkChat | null>(null)
const noticeLoaded = ref(false)
const noticeSaving = ref(false)
const noticeMessage = ref('')
const noticeMessageType = ref<'success' | 'error'>('success')
const noticeTopicValid = computed(() => noticeTopic.value === '' || /^[1-9]\d{0,9}$/.test(noticeTopic.value))
const noticeChoices = computed(() => {
  const saved = noticeSavedChat.value
  return saved && !noticeChats.value.some((c) => c.chat_id === saved.chat_id)
    ? [saved, ...noticeChats.value]
    : noticeChats.value
})

function takeNoticeTopicLink() {
  const m = TOPIC_LINK.exec(noticeTopic.value)
  if (!m) return
  noticeTopic.value = m[2]
  const chat = Number(`-100${m[1]}`)
  if (noticeChoices.value.some((c) => c.chat_id === chat)) noticeChat.value = chat
}

function showNotice(data: { is_enabled: boolean; chat_id: number | null; chat_title: string | null; topic_id: number | null }) {
  noticeEnabled.value = data.is_enabled
  noticeChat.value = data.chat_id
  noticeTopic.value = data.topic_id ? String(data.topic_id) : ''
  noticeSavedChat.value = data.chat_id ? { chat_id: data.chat_id, title: data.chat_title } : null
}

async function loadNotice() {
  try {
    const [settings, chats] = await Promise.all([
      api.get('/ellikboshi-assign-notice'),
      api.get('/ellikboshi-assign-notice/chats'),
    ])
    noticeChats.value = chats.data
    showNotice(settings.data)
    noticeLoaded.value = true
  } catch (e: any) {
    if (e?.response?.status === 404) {
      noticeAvailable.value = false
      return
    }
    noticeMessage.value = "Yuklab bo'lmadi"
    noticeMessageType.value = 'error'
  }
}

async function saveNotice() {
  noticeSaving.value = true
  noticeMessage.value = ''
  try {
    const { data } = await api.put('/ellikboshi-assign-notice', {
      is_enabled: noticeEnabled.value,
      chat_id: noticeChat.value,
      topic_id: noticeChat.value && noticeTopic.value ? Number(noticeTopic.value) : null,
    })
    showNotice(data)
    noticeMessage.value = 'Saqlandi'
    noticeMessageType.value = 'success'
    setTimeout(() => (noticeMessage.value = ''), 3000)
  } catch (e: any) {
    const detail = e?.response?.data?.detail
    noticeMessage.value = typeof detail === 'string' ? detail : 'Xatolik yuz berdi'
    noticeMessageType.value = 'error'
  } finally {
    noticeSaving.value = false
  }
}

// The staff posted to every group before its flight (bot services/staff_phones.py,
// wishlist 10, owner 09.12.2026): one message per city — the collage of the city's people
// with the list under it, between the office's text before and after it. Photos, hours
// and numbers are typed on the Xodimlar cards; hidden against an older API.
type PhoneCity = 'madina' | 'makka'
const PHONE_CITIES: { value: PhoneCity; label: string }[] = [
  { value: 'madina', label: 'Madina' },
  { value: 'makka', label: 'Makka' },
]
interface CityPreview {
  city: PhoneCity; people: number; with_photo: number; list: string | null
}
const phonesAvailable = ref(true)
const phonesEnabled = ref(false)
const phonesDays = ref<number | ''>(1)
const phonesTime = ref('10:00')
const phonesCity = ref<PhoneCity>('madina')
const phonesTexts = ref<Record<string, string>>({
  madina_before: '', madina_after: '', makka_before: '', makka_after: '',
})
const phonesCities = ref<CityPreview[]>([])
const phonesCaptionLimit = ref(1024)
const collageUrls = ref<Record<string, string>>({})
const phonesLoaded = ref(false)
const phonesSaving = ref(false)
const phonesMessage = ref('')
const phonesMessageType = ref<'success' | 'error'>('success')
const phonesDaysValid = computed(() => Number.isInteger(phonesDays.value)
  && (phonesDays.value as number) >= 0 && (phonesDays.value as number) <= 30)

const cityPreview = (city: PhoneCity) => phonesCities.value.find(c => c.city === city)
// What a group reads under the picture, as it is being typed: the texts around the list,
// built the way the bot builds it (its marks made into Telegram HTML; the list is the
// server's own HTML, names already escaped there). Nobody with a phone yet: the list's
// place is still shown between the two texts (owner, 18.12: the two boxes were unclear
// while the preview stayed empty), though the bot posts nothing for such a city.
const NO_PHONES_HTML = `<span class="text-gray-400">Telefoni bor xodim yo'q</span>`
const phonesPreviewHtml = computed(() => {
  const city = phonesCity.value
  const list = cityPreview(city)?.people ? (cityPreview(city)?.list ?? '') : NO_PHONES_HTML
  return [cardHtml(phonesTexts.value[`${city}_before`]?.trim()), list,
    cardHtml(phonesTexts.value[`${city}_after`]?.trim())].filter(Boolean).join('\n\n')
})
// Telegram counts the caption after the tags, in UTF-16 units — as String.length does.
const phonesCaptionLen = computed(() => htmlText(phonesPreviewHtml.value).length)

function showPhones(data: { is_enabled: boolean; days_before: number; send_time: string;
  cities: CityPreview[]; caption_limit: number } & Record<string, any>) {
  phonesEnabled.value = data.is_enabled
  phonesDays.value = data.days_before
  phonesTime.value = data.send_time
  for (const key of Object.keys(phonesTexts.value)) phonesTexts.value[key] = data[key] || ''
  phonesCities.value = data.cities || []
  phonesCaptionLimit.value = data.caption_limit || 1024
  loadCollages()
}

async function loadCollages() {
  // The picture exactly as the groups get it; behind the login, so read as a blob.
  for (const c of PHONE_CITIES) {
    const old = collageUrls.value[c.value]
    let url = ''
    if (cityPreview(c.value)?.with_photo) {
      try {
        const { data } = await api.get(`/staff-phones/collage/${c.value}`, { responseType: 'blob' })
        url = URL.createObjectURL(data)
      } catch { /* the text preview still shows */ }
    }
    if (old) URL.revokeObjectURL(old)
    collageUrls.value = { ...collageUrls.value, [c.value]: url }
  }
}
onBeforeUnmount(() => Object.values(collageUrls.value).forEach(u => u && URL.revokeObjectURL(u)))

async function loadPhones() {
  try {
    const { data } = await api.get('/staff-phones')
    showPhones(data)
    phonesLoaded.value = true
  } catch (e: any) {
    if (e?.response?.status === 404) {
      phonesAvailable.value = false
      return
    }
    phonesMessage.value = "Yuklab bo'lmadi"
    phonesMessageType.value = 'error'
  }
}

async function savePhones() {
  phonesSaving.value = true
  phonesMessage.value = ''
  try {
    const { data } = await api.put('/staff-phones', {
      is_enabled: phonesEnabled.value,
      days_before: phonesDays.value,
      send_time: phonesTime.value,
      ...phonesTexts.value,
    })
    showPhones(data)
    phonesMessage.value = 'Saqlandi'
    phonesMessageType.value = 'success'
    setTimeout(() => (phonesMessage.value = ''), 3000)
  } catch (e: any) {
    const detail = e?.response?.data?.detail
    phonesMessage.value = typeof detail === 'string' ? detail : 'Xatolik yuz berdi'
    phonesMessageType.value = 'error'
  } finally {
    phonesSaving.value = false
  }
}

// The channel pilgrims' thanks are forwarded to (bot services/thanks_channel.py). Offered:
// the channels the bot was made an admin of with the right to post.
interface ThanksChannel { chat_id: number; title: string | null }
const thanksEnabled = ref(true)
const thanksChat = ref<number | null>(null)
const thanksChannels = ref<ThanksChannel[]>([])
const thanksSavedChat = ref<ThanksChannel | null>(null)
const thanksLoaded = ref(false)
const thanksSaving = ref(false)
const thanksMessage = ref('')
const thanksMessageType = ref<'success' | 'error'>('success')
const thanksChoices = computed(() => {
  const saved = thanksSavedChat.value
  return saved && !thanksChannels.value.some((c) => c.chat_id === saved.chat_id)
    ? [saved, ...thanksChannels.value]
    : thanksChannels.value
})

function showThanks(data: { is_enabled: boolean; chat_id: number | null; chat_title: string | null }) {
  thanksEnabled.value = data.is_enabled
  thanksChat.value = data.chat_id
  thanksSavedChat.value = data.chat_id ? { chat_id: data.chat_id, title: data.chat_title } : null
}

async function loadThanks() {
  try {
    const [settings, channels] = await Promise.all([
      api.get('/thanks-channel'),
      api.get('/thanks-channel/channels'),
    ])
    thanksChannels.value = channels.data
    showThanks(settings.data)
    thanksLoaded.value = true
  } catch {
    thanksMessage.value = 'Yuklab bo\'lmadi'
    thanksMessageType.value = 'error'
  }
}

async function saveThanks() {
  thanksSaving.value = true
  thanksMessage.value = ''
  try {
    const { data } = await api.put('/thanks-channel', {
      is_enabled: thanksEnabled.value,
      chat_id: thanksChat.value,
    })
    showThanks(data)
    thanksMessage.value = 'Saqlandi'
    thanksMessageType.value = 'success'
    setTimeout(() => (thanksMessage.value = ''), 3000)
  } catch (e: any) {
    const detail = e?.response?.data?.detail
    thanksMessage.value = typeof detail === 'string' ? detail : 'Xatolik yuz berdi'
    thanksMessageType.value = 'error'
  } finally {
    thanksSaving.value = false
  }
}

const promptContent = ref('')
const saving = ref(false)
const message = ref('')
const messageType = ref<'success' | 'error'>('success')
const savedAt = ref('')

async function loadPrompt() {
  try {
    const { data } = await api.get('/prompt')
    promptContent.value = data.content
    if (data.updated_at) {
      savedAt.value = new Date(data.updated_at).toLocaleString('uz')
    }
  } catch {
    message.value = 'Prompt yuklab bo\'lmadi'
    messageType.value = 'error'
  }
}

async function savePrompt() {
  saving.value = true
  message.value = ''
  try {
    const { data } = await api.put('/prompt', { content: promptContent.value })
    message.value = 'Saqlandi'
    messageType.value = 'success'
    savedAt.value = new Date(data.updated_at).toLocaleString('uz')
    setTimeout(() => (message.value = ''), 3000)
  } catch {
    message.value = 'Xatolik yuz berdi'
    messageType.value = 'error'
  } finally {
    saving.value = false
  }
}

// The pre-flight meeting the bot plans from the CRM and announces itself (bot
// services/majlis_auto.py, owner 29.11.2026). The plan itself: the Majlislar page.
const majlis = ref({
  is_enabled: true,
  slots: '',
  max_people: 65,
  max_afternoon: 70,
  announce_days: 2,
  early_days: 3,
  early_fill_pct: 90,
  announce_time: '10:00',
  needs_confirm: true,
  confirm_admin_ids: [] as number[],
})
const majlisLoaded = ref(false)
// Who gets the list to confirm (owner 05.12.2026): the active Adminlar, plus a ticked
// one switched off since — so it can be unticked.
const majlisAdmins = ref<{ telegram_id: number; name: string | null; username: string | null }[]>([])

async function loadMajlisAdmins() {
  try {
    const { data } = await api.get('/admins')
    majlisAdmins.value = (data || []).filter(
      (a: any) => a.is_active || majlis.value.confirm_admin_ids.includes(a.telegram_id))
  } catch {
    majlisAdmins.value = []
  }
}

function toggleMajlisAdmin(id: number) {
  const ids = majlis.value.confirm_admin_ids
  majlis.value.confirm_admin_ids = ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id]
}
const majlisSaving = ref(false)
const majlisMessage = ref('')
const majlisMessageType = ref<'success' | 'error'>('success')

async function loadMajlis() {
  try {
    const { data } = await api.get('/majlis/settings')
    majlis.value = { ...majlis.value, ...data }
    majlisLoaded.value = true
  } catch {
    majlisMessage.value = 'Yuklab bo\'lmadi'
    majlisMessageType.value = 'error'
  }
}

async function saveMajlis() {
  majlisSaving.value = true
  majlisMessage.value = ''
  try {
    const { data } = await api.put('/majlis/settings', majlis.value)
    majlis.value = { ...majlis.value, ...data }
    majlisMessage.value = 'Saqlandi'
    majlisMessageType.value = 'success'
    setTimeout(() => (majlisMessage.value = ''), 3000)
  } catch (e: any) {
    majlisMessage.value = e?.response?.data?.detail || 'Xatolik yuz berdi'
    majlisMessageType.value = 'error'
  } finally {
    majlisSaving.value = false
  }
}

// Only the open section's cards are fetched. The three routes share this component, so
// moving between them keeps it mounted: the section is watched, not just mounted.
watch(() => props.section, (section) => {
  if (section === 'safar') {
    loadMajlis().then(loadMajlisAdmins)
    loadLink()
    loadPrayer()
    loadLeave()
  } else if (section === 'bot') {
    if (canPrompt.value) loadPrompt()
    loadWait()
    loadThanks()
  } else {
    loadNotice()
    loadPhones()
  }
}, { immediate: true })
</script>
