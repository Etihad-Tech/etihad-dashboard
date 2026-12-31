import { reactive, readonly } from 'vue'

export interface ConfirmOptions {
  /** Heading, e.g. "Savolni o'chirish". */
  title?: string
  /** Sub-text under the heading. */
  message?: string
  /** Label of the confirming (red) button. */
  confirmText?: string
  /** Label of the dismissing button. */
  cancelText?: string
  /** The icon beside the heading; a delete shows the bin. */
  icon?: string
  /** Colour of the icon and the confirming button: red unless it is only a question. */
  tone?: 'danger' | 'primary'
}

export interface ConfirmCheck {
  key: string
  label: string
  on: boolean
}

interface ConfirmState extends Required<ConfirmOptions> {
  visible: boolean
  /** Boxes to tick between the text and the buttons. */
  checks: ConfirmCheck[]
}

// A single, module-level dialog state shared by every caller. One global
// <ConfirmDialog/> (mounted in App.vue) renders it, so any page can just await
// a confirmation instead of hand-rolling its own modal + refs:
//
//   const { confirm } = useConfirm()
//   if (!(await confirm({ title: "Savolni o'chirish" }))) return
//   await api.delete(...)
//
// Defaults are the destructive-delete wording the dashboard already used, so a
// bare confirm() reads as "O'chirish / Bu amalni ortga qaytarib bo'lmaydi".
const state = reactive<ConfirmState>({
  visible: false,
  title: "O'chirish",
  message: "Bu amalni ortga qaytarib bo'lmaydi",
  confirmText: "O'chirish",
  cancelText: 'Bekor qilish',
  icon: 'trash',
  tone: 'danger',
  checks: [],
})

let resolver: ((value: boolean | null) => void) | null = null

function confirm(opts: ConfirmOptions = {}): Promise<boolean> {
  return choose(opts).then(v => v === true)
}

/** A question whose second button is an answer, not «cancel»: true / false for the two
 *  buttons, null when the dialog was closed (Escape, a click beside it) unanswered. */
function choose(opts: ConfirmOptions = {}): Promise<boolean | null> {
  return open(opts, [])
}

/** Several yes/no questions in one window, every box ticked at first: { key: ticked } once
 *  confirmed, null when the window was closed or cancelled. */
async function ask(opts: ConfirmOptions & { checks: Omit<ConfirmCheck, 'on'>[] },
  ): Promise<Record<string, boolean> | null> {
  const checks = reactive(opts.checks.map(c => ({ ...c, on: true })))
  const confirmed = await open({ tone: 'primary', ...opts }, checks)
  return confirmed ? Object.fromEntries(checks.map(c => [c.key, c.on])) : null
}

function open(opts: ConfirmOptions, checks: ConfirmCheck[]): Promise<boolean | null> {
  // If a prompt is somehow already open, treat it as closed before reopening.
  resolver?.(null)
  state.title = opts.title ?? "O'chirish"
  state.message = opts.message ?? "Bu amalni ortga qaytarib bo'lmaydi"
  state.confirmText = opts.confirmText ?? "O'chirish"
  state.cancelText = opts.cancelText ?? 'Bekor qilish'
  state.icon = opts.icon ?? 'trash'
  state.tone = opts.tone ?? 'danger'
  state.checks = checks
  state.visible = true
  return new Promise<boolean | null>(resolve => { resolver = resolve })
}

export function useConfirm() {
  return { confirm, choose, ask }
}

// --- internal wiring for the host component only ---
export const confirmState = readonly(state)
export function _setCheck(key: string, on: boolean) {
  const check = state.checks.find(c => c.key === key)
  if (check) check.on = on
}
export function _settleConfirm(value: boolean | null) {
  if (!state.visible) return
  state.visible = false
  const resolve = resolver
  resolver = null
  resolve?.(value)
}
