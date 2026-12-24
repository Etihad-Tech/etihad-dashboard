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

        <GroupLinkSendCard />

        <GroupInviteCard />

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
          <div v-if="majlisScheduleShown" class="flex flex-wrap items-end gap-x-6 gap-y-3">
            <div class="w-full sm:w-72">
              <label class="label" for="majlis-chat">Tasdiqlangan jadval boradigan guruh</label>
              <select id="majlis-chat" v-model="majlis.schedule_chat_id" class="input" :disabled="!majlisLoaded">
                <option :value="null">Tanlanmagan</option>
                <option v-for="c in majlisChoices" :key="c.chat_id" :value="c.chat_id">
                  {{ c.title || c.chat_id }}
                </option>
              </select>
            </div>
            <div>
              <label class="label" for="majlis-topic">Mavzu (topic) ID</label>
              <input id="majlis-topic" v-model.trim="majlisTopic" type="text" inputmode="numeric"
                placeholder="ixtiyoriy" class="input w-32" :disabled="!majlisLoaded || !majlis.schedule_chat_id"
                @change="takeMajlisTopicLink" />
            </div>
          </div>
          <p v-if="!majlisTopicValid" class="error-text">Mavzu ID son bo'lsin</p>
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
            <button class="btn btn-primary" :disabled="majlisSaving || !majlisLoaded || !majlisTopicValid" @click="saveMajlis">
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

        <ContactsPostCard />
      </template>
    </div>
  </AppShell>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import ComplaintsGroupCard from '../components/ComplaintsGroupCard.vue'
import ContactsPostCard from '../components/ContactsPostCard.vue'
import GroupGuardCard from '../components/GroupGuardCard.vue'
import GroupInviteCard from '../components/GroupInviteCard.vue'
import GroupLinkSendCard from '../components/GroupLinkSendCard.vue'
import GroupOpenCard from '../components/GroupOpenCard.vue'
import AppShell from '../../../components/AppShell.vue'
import ToggleSwitch from '../../../components/ToggleSwitch.vue'
import api from '../../../api'
import { useAuthStore } from '../../../stores/auth'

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
  schedule_chat_id: null as number | null,
})
const majlisLoaded = ref(false)
// Where the confirmed plan is posted as a schedule (bot services/majlis_schedule.py, owner
// 22.12.2026). The same choice as the links card; hidden against an older API without it.
const majlisHasSchedule = ref(false)
const majlisScheduleShown = computed(() => majlisHasSchedule.value && majlis.value.needs_confirm)
const majlisTopic = ref('')
const majlisSavedChat = ref<LinkChat | null>(null)
const majlisTopicValid = computed(() => !majlisScheduleShown.value || !majlis.value.schedule_chat_id
  || majlisTopic.value === '' || /^[1-9]\d{0,9}$/.test(majlisTopic.value))
const majlisChoices = computed(() => {
  const saved = majlisSavedChat.value
  return saved && !linkChats.value.some((c) => c.chat_id === saved.chat_id)
    ? [saved, ...linkChats.value]
    : linkChats.value
})

function takeMajlisTopicLink() {
  const m = TOPIC_LINK.exec(majlisTopic.value)
  if (!m) return
  majlisTopic.value = m[2]
  const chat = Number(`-100${m[1]}`)
  if (majlisChoices.value.some((c) => c.chat_id === chat)) majlis.value.schedule_chat_id = chat
}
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

function showMajlis(data: any) {
  const { schedule_chat_title, schedule_topic_id, ...rest } = data
  majlis.value = { ...majlis.value, ...rest }
  majlisHasSchedule.value = 'schedule_chat_id' in data
  majlisTopic.value = schedule_topic_id ? String(schedule_topic_id) : ''
  majlisSavedChat.value = data.schedule_chat_id
    ? { chat_id: data.schedule_chat_id, title: schedule_chat_title }
    : null
}

async function loadMajlis() {
  try {
    const { data } = await api.get('/majlis/settings')
    showMajlis(data)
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
    const { schedule_chat_id, ...rest } = majlis.value
    const { data } = await api.put('/majlis/settings', {
      ...rest,
      // Sent only while they are on the screen; left out = kept as stored.
      ...(majlisScheduleShown.value ? {
        schedule_chat_id,
        schedule_topic_id: schedule_chat_id && majlisTopic.value ? Number(majlisTopic.value) : null,
      } : {}),
    })
    showMajlis(data)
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
  }
}, { immediate: true })
</script>
