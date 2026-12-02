// The AI API passes the CRM's refusal on as `detail` (a code); these are the words for it.
const TEXTS: Record<string, string> = {
  CRM_NOT_CONFIGURED: "CRM bilan aloqa sozlanmagan",
  CRM_UNREACHABLE: 'CRM javob bermadi',
  CRM_KEY_REJECTED: 'CRM kalitni qabul qilmadi',
  CRM_ROUTE_MISSING: "CRM'da bu bo'lim hali yo'q",
  CRM_NOT_XLSX: "Faylni yuklab bo'lmadi",
  TELEGRAM_GROUPS_SERVICE_UNAVAILABLE: 'Telegram xizmati javob bermadi',
  TELEGRAM_GROUPS_RUNNER_BUSY: "Hozir guruhlar tekshirilmoqda. Bir necha daqiqadan keyin qayta bosing",
  TELEGRAM_GROUPS_RUNNER_OUTDATED: 'Telegram xizmati eski. Dasturchiga ayting',
  NO_GROUPS_SELECTED: "Tanlangan guruhlar endi kutilmayapti. Ro'yxatni yangilang",
  GAP_BELOW_SAFETY_FLOOR: "Minimal vaqt xavfsizlik chegarasidan kam bo'la olmaydi",
  MAX_GAP_BELOW_MIN: "Maksimal vaqt minimaldan kam bo'la olmaydi",
  CRM_VALIDATION: "CRM qiymatlarni qabul qilmadi",
}

export function crmErrorText(err: unknown, fallback: string): string {
  const detail = (err as { response?: { data?: { detail?: unknown } } })?.response?.data?.detail
  return typeof detail === 'string' && TEXTS[detail] ? TEXTS[detail] : fallback
}
