import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/login',
      name: 'Login',
      component: () => import('../views/Login.vue'),
      meta: { guest: true },
    },
    {
      path: '/',
      name: 'Home',
      component: () => import('../views/Home.vue'),
    },

    {
      path: '/ai',
      name: 'AiDashboard',
      component: () => import('../apps/ai/views/Dashboard.vue'),
    },
    {
      path: '/ai/messages',
      name: 'AiMessages',
      component: () => import('../apps/ai/views/Messages.vue'),
    },
    // Settings live in their own menu section (owner 16.12.2026); the old address leads
    // to the first of them, so a saved link still opens settings.
    { path: '/ai/settings', name: 'AiSettings', redirect: '/ai/safar-sozlamalari' },
    {
      path: '/ai/safar-sozlamalari',
      name: 'AiSettingsSafar',
      component: () => import('../apps/ai/views/Settings.vue'),
      props: { section: 'safar' },
    },
    {
      path: '/ai/bot-sozlamalari',
      name: 'AiSettingsBot',
      component: () => import('../apps/ai/views/Settings.vue'),
      props: { section: 'bot' },
    },
    {
      path: '/ai/xodimlar-sozlamalari',
      name: 'AiSettingsXodimlar',
      component: () => import('../apps/ai/views/Settings.vue'),
      props: { section: 'xodimlar' },
    },
    {
      path: '/ai/templates',
      name: 'AiTemplates',
      component: () => import('../apps/ai/views/Templates.vue'),
    },
    {
      path: '/ai/qa',
      name: 'AiQa',
      component: () => import('../apps/ai/views/Qa.vue'),
    },
    {
      path: '/ai/reyslar',
      name: 'AiReyslar',
      component: () => import('../apps/ai/views/Reyslar.vue'),
    },
    {
      path: '/ai/majlis',
      name: 'AiMajlis',
      component: () => import('../apps/ai/views/Majlislar.vue'),
    },
    {
      path: '/ai/staff',
      name: 'AiStaff',
      component: () => import('../apps/ai/views/Staff.vue'),
    },
    {
      path: '/ai/ellikboshi',
      name: 'AiEllikboshi',
      component: () => import('../apps/ai/views/Ellikboshi.vue'),
    },
    {
      path: '/ai/groups',
      name: 'AiGroups',
      component: () => import('../apps/ai/views/Groups.vue'),
    },
    {
      path: '/ai/hotels',
      name: 'AiHotels',
      component: () => import('../apps/ai/views/Hotels.vue'),
    },
    {
      path: '/ai/telegram-guruhlar',
      name: 'AiTelegramGroups',
      component: () => import('../apps/ai/views/TelegramGuruhlar.vue'),
    },
    {
      path: '/ai/umra-dasturi',
      name: 'AiUmraDasturi',
      component: () => import('../apps/ai/views/UmraDasturi.vue'),
    },
    {
      path: '/ai/admins',
      name: 'AiAdmins',
      component: () => import('../apps/ai/views/Admins.vue'),
    },
    {
      path: '/ai/yonaltirish',
      name: 'AiInquiryRouting',
      component: () => import('../apps/ai/views/InquiryRouting.vue'),
    },
    {
      path: '/ai/qora-royxat',
      name: 'AiBlacklist',
      component: () => import('../apps/ai/views/Blacklist.vue'),
    },
    {
      path: '/ai/videos',
      name: 'AiVideos',
      component: () => import('../apps/ai/views/Videos.vue'),
    },
    {
      path: '/ai/redis',
      name: 'AiRedis',
      component: () => import('../apps/ai/views/Redis.vue'),
    },
    {
      path: '/ai/audit-log',
      name: 'AiAuditLog',
      component: () => import('../apps/ai/views/AuditLog.vue'),
    },
    // The Nazorat panel is four screens behind one shell (bottom tab bar on a phone,
    // one scroll on a desktop) plus a per-person screen. They are real routes rather
    // than local state so the phone's back gesture works and a screen can be linked.
    {
      path: '/ai/nazorat',
      component: () => import('../apps/ai/views/Nazorat.vue'),
      children: [
        { path: '', name: 'AiNazorat', component: () => import('../apps/ai/views/nazorat/Holat.vue') },
        { path: 'reyting', name: 'AiNazoratReyting', component: () => import('../apps/ai/views/nazorat/Reyting.vue') },
        { path: 'kpi', name: 'AiNazoratKpi', component: () => import('../apps/ai/views/nazorat/Kpi.vue') },
        { path: 'qiymatlar', name: 'AiNazoratQiymatlar', component: () => import('../apps/ai/views/nazorat/Qiymatlar.vue') },
        // Ishchi guruh KPI — the airport / Makka ziyorati trips the workers' controller
        // enters (owner, 26.09.2026). The API admits admin + the full and the workers'
        // nazoratchi; the panel offers the link to the same logins.
        { path: 'chiqishlar', name: 'AiNazoratChiqishlar', component: () => import('../apps/ai/views/nazorat/Chiqishlar.vue') },
        // §13 — closing the month. Admin + the full nazoratchi only; the API enforces
        // it, and the panel only offers the link to the same accounts.
        { path: 'yopish', name: 'AiNazoratYopish', component: () => import('../apps/ai/views/nazorat/Yopish.vue') },
        { path: 'jurnal', name: 'AiNazoratJurnal', component: () => import('../apps/ai/views/nazorat/Jurnal.vue') },
        { path: 'guruhlar', name: 'AiNazoratGuruhlar', component: () => import('../apps/ai/views/nazorat/Guruhlar.vue') },
        { path: 'suhbat', name: 'AiNazoratSuhbat', component: () => import('../apps/ai/views/nazorat/Suhbat.vue') },
        { path: 'xodim/:id', name: 'AiNazoratXodim', component: () => import('../apps/ai/views/nazorat/Xodim.vue') },
        // A Tashkiliy guruh member's month — by staff id (a crew member may have no Telegram id).
        { path: 'xodim/tashkiliy/:id', name: 'AiNazoratCrewXodim', component: () => import('../apps/ai/views/nazorat/CrewXodim.vue') },
      ],
    },

    // «Etihad Jamoasi» (remade 2026-11-10): the trips list is its first screen; a post is
    // added and edited in a dialog on its trip's page, so the old post pages lead there.
    { path: '/team', redirect: '/team/trips' },
    {
      path: '/team/trips',
      name: 'TeamTrips',
      component: () => import('../apps/team/views/trips/TripsList.vue'),
    },
    {
      path: '/team/trips/:id',
      name: 'TeamTripDetail',
      component: () => import('../apps/team/views/trips/TripDetail.vue'),
    },
    { path: '/team/trips/:id/posts/:rest(.*)*', redirect: to => `/team/trips/${to.params.id}` },
    {
      path: '/team/templates',
      name: 'TeamTemplates',
      component: () => import('../apps/team/views/templates/TemplatesList.vue'),
    },
    {
      path: '/team/templates/:id',
      name: 'TeamTemplateDetail',
      component: () => import('../apps/team/views/templates/TemplateDetail.vue'),
    },
    // «Paketlar» (owner, 2026-11-30): which templates each CRM package carries; a new
    // trip of the package gets them by itself (Turon's package_templates.py).
    {
      path: '/team/paketlar',
      name: 'TeamPackages',
      component: () => import('../apps/team/views/Packages.vue'),
    },
    // «Shaxsiy kabinet» (user, 2026-11-14): what the pilgrim cabinet bot was sent, each
    // one deleted from there.
    {
      path: '/team/kabinet',
      name: 'TeamCabinet',
      component: () => import('../apps/team/views/Cabinet.vue'),
    },
    {
      path: '/team/polls',
      name: 'TeamPolls',
      component: () => import('../apps/team/views/polls/PollsList.vue'),
    },
    // The answers are on each trip's page now («Javoblar»).
    { path: '/team/polls/responses', redirect: '/team/trips' },
    {
      path: '/team/export',
      name: 'TeamExport',
      component: () => import('../apps/team/views/Export.vue'),
    },
    // ANY unmatched path. Without this the router matched nothing and rendered nothing —
    // a white screen, with the console's «No match found for location» as the only clue.
    //
    // That is survivable in a browser, where the address bar is right there. It is not on
    // a phone: this panel is installed to the home screen (see index.html's
    // apple-touch-icon), which opens standalone with NO address bar and no back target,
    // so one stale or mistyped path left the app permanently blank with no way out of it
    // (owner, 2026-08-07). A wrong URL must always land somewhere real.
    //
    // Redirecting to '/' rather than to a 404 page on purpose: beforeEach below then does
    // the rest of the thinking — unauthenticated goes to /login, and a role that may not
    // see '/' is sent on to its own ROLE_HOME. One rule, no second copy of it here.
    {
      // The §6 survey panel — standalone (its own layout and login role), not part
      // of the dashboard chrome. Admin can open it too, as everywhere.
      path: '/survey',
      name: 'Survey',
      component: () => import('../apps/survey/Survey.vue'),
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'NotFound',
      redirect: '/',
    },
  ],
})

// Where each role lands, and which paths it may reach. Managers (flight/qa) are
// confined to their one panel; admin (and team-only/legacy, role null) unchanged.
const ROLE_HOME: Record<string, string> = { flight: '/ai/reyslar', qa: '/ai/qa', mingboshi: '/ai/ellikboshi', nazoratchi: '/ai/nazorat', nazoratchi_staff: '/ai/nazorat', nazoratchi_ellikboshi: '/ai/nazorat', sifat_nazorati: '/survey', ofis: '/', admin: '/' }

// The three controller logins are identical to the router — same single panel; they
// differ only in WHICH population the API lets each of them read.
const NAZORATCHI_ROLES = ['nazoratchi', 'nazoratchi_staff', 'nazoratchi_ellikboshi']

// The mingboshi manages leaders, staff, inquiry routing, and the hotels list.
const MINGBOSHI_PATHS = ['/ai/ellikboshi', '/ai/staff', '/ai/yonaltirish', '/ai/hotels']
// The qa manager owns the knowledge base, the per-group hotel/tier setup
// (/ai/groups), AND the main Guruhlar page ('/') where the bots are started per
// group (needs a Turon team token — the login posts to both APIs to obtain one).
const QA_PATHS = ['/', '/ai/qa', '/ai/groups', '/ai/templates']

// The OFFICE login (owner, 2026-09-17, restated the same day: «абсолютно ко всему
// кроме блока Tizim, Sifat nazorati, Nazorat»): everything the admin sees EXCEPT
// Audit jurnali, Redis, the Nazorat panel and the Sifat nazorati survey panel.
// Adminlar sits in the Xodimlar block, so it is OPEN — a first cut closed it, and the
// owner sent it back. Sozlamalar opened on 2026-12-04 («выводи все настройки кроме
// системного промта … чтобы к акку офису было видно»; see and change): the page hides
// its System prompt card from the office, and the API keeps /prompt closed. Denied as
// PREFIXES so a new tab under /ai/nazorat is closed by default. The API denies the
// same routers.
const OFIS_DENIED = ['/ai/audit-log', '/ai/redis', '/ai/nazorat', '/survey']
export function ofisAllows(path: string): boolean {
  return !OFIS_DENIED.some((p) => path === p || path.startsWith(p + '/'))
}

/** May this role open this path — the guard below and the sidebar both ask this one
 *  function, so a link is shown exactly when following it would not bounce. */
export function roleAllows(path: string, role: string | null): boolean {
  if (role === 'ofis') return ofisAllows(path)
  if (role === 'flight') return path === '/ai/reyslar'
  if (role === 'qa') return QA_PATHS.includes(path)
  if (role === 'mingboshi') return MINGBOSHI_PATHS.includes(path)
  // A nazoratchi (controller) sees ONLY the Nazorat panel — but that panel is now
  // several routes (its tabs and the per-person screen), so this must match the whole
  // subtree. An exact match bounced the controller back home on the first tab tap.
  if (role && NAZORATCHI_ROLES.includes(role)) return path.startsWith('/ai/nazorat')
  // The survey specialist (§6) — its OWN panel and nothing else: they call returned
  // pilgrims and enter the so'rovnoma; the accountability screens are not theirs.
  if (role === 'sifat_nazorati') return path.startsWith('/survey')
  return true
}

router.beforeEach((to) => {
  const auth = useAuthStore()
  if (!to.meta.guest && !auth.isAuthenticated) {
    return '/login'
  }
  const home = ROLE_HOME[auth.role || ''] || '/'
  if (to.meta.guest && auth.isAuthenticated) {
    return home
  }
  const gated = ['flight', 'qa', 'mingboshi', 'sifat_nazorati', 'ofis', ...NAZORATCHI_ROLES]
  if (auth.isAuthenticated && auth.role && gated.includes(auth.role) && !roleAllows(to.path, auth.role)) {
    return home
  }
})

export default router
