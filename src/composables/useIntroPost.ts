import { useConfirm } from './useConfirm'

// «когда в группу назначают элликбоши или переназначение, то пусть спросит, отправить ли
// пост об элликбоши или нет» (owner, 30.12.2026). The bot posts the leader's card to the
// group he is put on; both screens that assign a leader ask first and save the answer
// with the assignment (`send_intro`).

export interface IntroGroup {
  title: string | null
  /** From the server. True = the group gets no such post any more; absent = a server that
   *  does not take the answer yet. Nothing to ask in either case. */
  trip_over?: boolean
}

const same = (a: string, b: string) =>
  a.trim().replace(/^@/, '').toLowerCase() === b.trim().replace(/^@/, '').toLowerCase()

export function useIntroPost() {
  const { choose } = useConfirm()

  /** What to save with the assignment: {} when there is nothing to ask (nobody new is put
   *  on the group), { send_intro } with the answer, null when the question was closed —
   *  then the assignment is not saved either. */
  async function askIntro(g: IntroGroup, leader: string, leadersNow: string[], label: string,
    ): Promise<{ send_intro?: boolean } | null> {
    if (g.trip_over !== false || !leader.trim() || leadersNow.some(u => same(u, leader))) return {}
    const answer = await choose({
      title: 'Ellikboshi haqidagi post guruhga yuborilsinmi?',
      message: [label, g.title].filter(Boolean).join(' → '),
      confirmText: 'Yuborish',
      cancelText: 'Yubormaslik',
      icon: 'paper-plane',
      tone: 'primary',
    })
    return answer === null ? null : { send_intro: answer }
  }

  return { askIntro }
}
