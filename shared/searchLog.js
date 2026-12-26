// Search-bar logging: what students type into the header search, counted per
// day, branch and term. No user ids are kept, only counts.

export const SEARCH_TERM_MAX = 80
export const SEARCH_LOG_KEEP_DAYS = 400

// Lower-case, single spaces, trimmed and capped; null for anything too short
export const normalizeSearchTerm = (raw) => {
  if (typeof raw !== 'string') return null
  const term = raw.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim().slice(0, SEARCH_TERM_MAX).trim()
  return term.length >= 2 ? term : null
}

export const searchStatKey = (day, branch, term) => `${day}|${branch}|${term}`

// records: [{ day, branch, term, count, noResults, opened }]
// Returns totals, top terms, top zero-result terms and per-day totals for `days`
export const summarizeSearches = (records, { days, branch = 'all', limit = 50 } = {}) => {
  const daySet = new Set(days)
  const byDay = Object.fromEntries(days.map(d => [d, { date: d, searches: 0, noResults: 0 }]))
  const terms = new Map()
  let searches = 0, noResults = 0, opened = 0
  for (const r of records) {
    if (!r || !daySet.has(r.day)) continue
    if (branch !== 'all' && r.branch !== branch) continue
    const count = r.count || 0
    searches += count
    noResults += r.noResults || 0
    opened += r.opened || 0
    byDay[r.day].searches += count
    byDay[r.day].noResults += r.noResults || 0
    const t = terms.get(r.term) || { term: r.term, count: 0, noResults: 0, opened: 0, lastDay: '', branches: {} }
    t.count += count
    t.noResults += r.noResults || 0
    t.opened += r.opened || 0
    t.branches[r.branch] = (t.branches[r.branch] || 0) + count
    if (r.day > t.lastDay) t.lastDay = r.day
    terms.set(r.term, t)
  }
  const all = [...terms.values()].map(t => ({
    ...t,
    branches: Object.entries(t.branches).sort((a, b) => b[1] - a[1]).map(([b]) => b)
  }))
  const byCount = (a, b) => b.count - a.count || (a.term < b.term ? -1 : 1)
  return {
    totals: {
      searches,
      distinctTerms: all.length,
      noResultsPct: searches ? Math.round((noResults / searches) * 100) : 0,
      openedPct: searches ? Math.round((opened / searches) * 100) : 0
    },
    topTerms: [...all].sort(byCount).slice(0, limit),
    zeroResultTerms: all.filter(t => t.noResults > 0)
      .sort((a, b) => b.noResults - a.noResults || byCount(a, b)).slice(0, limit),
    daily: days.map(d => byDay[d])
  }
}
