import { useConfirm } from './useConfirm'

// Two messages follow an ellikboshi put on a group: his card to the pilgrims («когда в
// группу назначают элликбоши или переназначение, то пусть спросит, отправить ли пост об
// элликбоши или нет», owner, 30.12.2026) and «Ellikboshi tayinlandi» to the staff chat
// («чтобы бот спрашивал, отправить ли сообщение о назначении элликбоши в группу
// работников», 31.12.2026). Both screens that assign a leader ask about them in one window
// and save the answers with the assignment (`send_intro`, `send_notice`).

export interface AssignGroup {
  title: string | null
  /** From the server. True = the group gets no such post any more; absent = a server that
   *  does not take the answer yet. Nothing to ask in either case. */
  trip_over?: boolean
  /** From the server: the staff chat is told of a leader put on this group. */
  staff_notice?: boolean
}

export interface AssignAnswers { send_intro?: boolean; send_notice?: boolean }

const same = (a: string, b: string) =>
  a.trim().replace(/^@/, '').toLowerCase() === b.trim().replace(/^@/, '').toLowerCase()

export function useAssignPosts() {
  const { choose, ask } = useConfirm()

  /** What to save with the assignment: {} when there is nothing to ask, the answers, or
   *  null when the window was closed — then the assignment is not saved either.
   *  `leadersNow` leads the group today, `replaced` in the cities this save sets: a leader
   *  who takes the second city too has had his post, but the staff do not know yet. */
  async function askPosts(g: AssignGroup, leader: string, leadersNow: string[], replaced: string[],
    label: string): Promise<AssignAnswers | null> {
    if (!leader.trim()) return {}
    const intro = g.trip_over === false && !leadersNow.some(u => same(u, leader))
    const notice = g.staff_notice === true && replaced.some(u => !same(u, leader))
    const message = [label, g.title].filter(Boolean).join(' → ')
    if (intro && notice) {
      const answers = await ask({
        title: 'Ellikboshi haqida xabar yuborilsinmi?',
        message,
        confirmText: 'Saqlash',
        icon: 'paper-plane',
        checks: [
          { key: 'send_intro', label: 'Ziyoratchilar guruhiga' },
          { key: 'send_notice', label: 'Xodimlar guruhiga' },
        ],
      })
      return answers
    }
    if (!intro && !notice) return {}
    const answer = await choose({
      title: intro ? 'Ellikboshi haqidagi post guruhga yuborilsinmi?'
        : 'Tayinlangani haqida xodimlar guruhiga xabar yuborilsinmi?',
      message,
      confirmText: 'Yuborish',
      cancelText: 'Yubormaslik',
      icon: 'paper-plane',
      tone: 'primary',
    })
    if (answer === null) return null
    return intro ? { send_intro: answer } : { send_notice: answer }
  }

  return { askPosts }
}
