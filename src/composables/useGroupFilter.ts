import { computed, watchEffect } from 'vue'
import { useListQuery } from './useListQuery'

const PHASES = ['upcoming', 'ontrip', 'over']

/** Search, trip phase and «needs something» over a list of groups. `sticky` keeps a row in
 *  the list whatever the filter says: a card must not vanish while it is being filled in. */
export function useGroupFilter<T>(rows: () => T[], of: {
  text: (row: T) => string
  phase: (row: T) => string
  todo: (row: T) => boolean
  sticky?: (row: T) => boolean
}) {
  const f = useListQuery('q', 'holat', 'kamchilik')
  // A phase the address misspells means no phase, not an empty list.
  watchEffect(() => { if (f.holat && !PHASES.includes(f.holat)) f.holat = '' })
  const found = computed(() => {
    const words = f.q.toLowerCase().split(/\s+/).filter(Boolean)
    if (!words.length) return rows()
    return rows().filter((r) => {
      const text = of.text(r).toLowerCase()
      return words.every(w => text.includes(w))
    })
  })
  const passes = (r: T) => !f.kamchilik || of.todo(r) || !!of.sticky?.(r)
  const shown = computed(() => found.value.filter(r => (!f.holat || of.phase(r) === f.holat) && passes(r)))
  const counts = computed(() => {
    const n: Record<string, number> = { '': 0, upcoming: 0, ontrip: 0, over: 0 }
    for (const r of found.value) if (passes(r)) { n['']++; n[of.phase(r)]++ }
    return n
  })
  const todoCount = computed(() => found.value.filter(r => (!f.holat || of.phase(r) === f.holat) && of.todo(r)).length)
  function reset() { f.q = f.holat = f.kamchilik = '' }
  return { f, shown, counts, todoCount, reset }
}
