import { useRef } from 'react'

const net = (p) => (p.upvotes || 0) - (p.downvotes || 0)
const byVotes = (a, b) => (net(b) - net(a)) || ((b.timestamp || 0) - (a.timestamp || 0))

// Solutions sorted by votes, but in an order that holds still while the list is
// open. Re-sorting on every vote moved the post under the pointer, so a second
// click landed on a different solution (the count seemed to jump +1, +2, +3, 0).
// The order is worked out again when `key` (the question) changes; posts added
// while it is open go on top, newest first.
export function useStableSolutionOrder(key, posts) {
  const memo = useRef({ key: undefined, ids: [] })
  const list = Array.isArray(posts) ? posts : []
  const byId = new Map(list.map(p => [String(p.id), p]))

  if (memo.current.key !== key || memo.current.ids.length === 0) {
    memo.current = { key, ids: list.slice().sort(byVotes).map(p => String(p.id)) }
  } else {
    const known = memo.current.ids.filter(id => byId.has(id))
    const seen = new Set(known)
    const added = list.filter(p => !seen.has(String(p.id)))
      .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0))
      .map(p => String(p.id))
    memo.current = { key, ids: [...added, ...known] }
  }
  return memo.current.ids.map(id => byId.get(id))
}
