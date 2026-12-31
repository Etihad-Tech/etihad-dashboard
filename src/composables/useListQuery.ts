import { reactive, watch } from 'vue'
import { useRoute, useRouter, type LocationQueryRaw } from 'vue-router'

// The address on its way: two lists of filters changed in the same moment each add to it
// instead of the second one writing over the first.
let pending: LocationQueryRaw | null = null

/** A list's search and filters, kept in the page's address: «back» and a sent link return
 *  to the same list, and the page's own menu link shows all of it again. A filter at its
 *  empty value ('') leaves the address clean. */
export function useListQuery<K extends string>(...names: K[]): Record<K, string> {
  const route = useRoute()
  const router = useRouter()
  const page = route.path
  const asked = (n: K) => (typeof route.query[n] === 'string' ? (route.query[n] as string) : '')
  const values = reactive(Object.fromEntries(names.map(n => [n, asked(n)]))) as Record<K, string>

  watch(() => names.map(n => values[n]), () => {
    const now: LocationQueryRaw = pending ?? route.query
    if (route.path !== page || names.every(n => values[n] === (now[n] ?? ''))) return
    const query: LocationQueryRaw = { ...now }
    for (const n of names) {
      if (values[n]) query[n] = values[n]
      else delete query[n]
    }
    pending = query
    router.replace({ query }).finally(() => { if (pending === query) pending = null })
  })
  watch(() => route.query, () => {
    if (route.path !== page || pending) return
    for (const n of names) values[n] = asked(n) as (typeof values)[K]
  })
  return values
}
