import { useCallback, useEffect, useState } from 'react'
import { Search, RefreshCw, Hash, SearchX, MousePointerClick } from 'lucide-react'
import { api } from '../lib/api'
import { card, btnGhost, th, td, PageHeader, SectionTitle, StatTile, DailyBars, Spinner, ErrorBox, shortDay } from '../components/ui'
import { timeAgo } from '../../../src/utils/practiceStats'

const PERIODS = [7, 30, 90, 365]
const BRANCH_OPTIONS = ['all', 'CS', 'EE', 'EC', 'ME', 'CE', 'DA']
const selectCls = 'px-3 py-2 rounded-xl text-xs font-bold bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark text-slate-700 dark:text-slate-200 focus:outline-none focus:border-primary'
const pct = (part, whole) => (whole ? `${Math.round((part / whole) * 100)}%` : '–')

function TermTable({ rows, empty, zero }) {
  if (!rows.length) return <p className="text-xs text-slate-400 py-6 text-center">{empty}</p>
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs">
        <thead>
          <tr>
            <th className={`${th} pl-0 w-8`}>#</th>
            <th className={th}>Term</th>
            <th className={`${th} text-right`}>{zero ? 'No results' : 'Searches'}</th>
            {!zero && <th className={`${th} text-right`}>Opened</th>}
            {!zero && <th className={`${th} text-right`}>No results</th>}
            <th className={th}>Branches</th>
            <th className={`${th} pr-0 text-right`}>Last</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border-light dark:divide-border-dark">
          {rows.map((r, i) => (
            <tr key={r.term}>
              <td className={`${td} pl-0 text-slate-400 tabular-nums`}>{i + 1}</td>
              <td className={`${td} font-semibold text-slate-800 dark:text-slate-200 break-all`}>{r.term}</td>
              <td className={`${td} text-right tabular-nums font-bold`}>{zero ? r.noResults : r.count}</td>
              {!zero && <td className={`${td} text-right tabular-nums`}>{pct(r.opened, r.count)}</td>}
              {!zero && <td className={`${td} text-right tabular-nums ${r.noResults ? 'text-rose-600 dark:text-rose-400' : 'text-slate-400'}`}>{r.noResults || '–'}</td>}
              <td className={`${td} text-slate-500`}>{r.branches.join(', ')}</td>
              <td className={`${td} pr-0 text-right text-slate-500 whitespace-nowrap`}>{shortDay(r.lastDay)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function SearchesPage() {
  const [days, setDays] = useState(30)
  const [branch, setBranch] = useState('all')
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setData(await api(`/api/admin/searches?days=${days}&branch=${branch}`))
      setError('')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [days, branch])
  useEffect(() => { load() }, [load])

  if (!data) return error ? <ErrorBox>{error}</ErrorBox> : <Spinner />
  const t = data.totals
  const periodLabel = `last ${data.period} days`
  return (
    <div className="space-y-6">
      <PageHeader
        icon={Search}
        title="Searches"
        subtitle={`What students type into the search bar · updated ${timeAgo(data.generatedAt)} · dates in India time`}
        right={<>
          <select className={selectCls} value={days} onChange={e => setDays(Number(e.target.value))} aria-label="Period">
            {PERIODS.map(p => <option key={p} value={p}>Last {p} days</option>)}
          </select>
          <select className={selectCls} value={branch} onChange={e => setBranch(e.target.value)} aria-label="Branch">
            {BRANCH_OPTIONS.map(b => <option key={b} value={b}>{b === 'all' ? 'All branches' : b}</option>)}
          </select>
          <button className={btnGhost} onClick={load} disabled={loading}><RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> Refresh</button>
        </>}
      />
      <ErrorBox>{error}</ErrorBox>

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        <StatTile icon={Search} label="Searches" value={t.searches.toLocaleString('en-IN')} sub={periodLabel} />
        <StatTile icon={Hash} label="Different terms" value={t.distinctTerms.toLocaleString('en-IN')} sub={periodLabel} />
        <StatTile icon={MousePointerClick} label="Result opened" value={`${t.openedPct}%`} sub="Searches where a result was clicked" />
        <StatTile icon={SearchX} label="No results" value={`${t.noResultsPct}%`} sub="Searches that found nothing" />
      </div>

      <div className={`${card} p-6`}>
        <SectionTitle title="Searches per day" subtitle={`Finished searches, ${periodLabel}`} />
        <DailyBars days={data.daily} valueKey="searches" detail={d => `${d.searches} search${d.searches === 1 ? '' : 'es'}, ${d.noResults} with no results`} />
      </div>

      <div className="grid grid-cols-1 2xl:grid-cols-2 gap-6">
        <div className={`${card} p-6`}>
          <SectionTitle title="Most searched" subtitle="Top 100 terms. Opened is the share of searches where a result was clicked" />
          <TermTable rows={data.topTerms} empty="No searches logged in this period yet." />
        </div>
        <div className={`${card} p-6`}>
          <SectionTitle title="Searches with no results" subtitle="What students look for and don't find: likely content gaps or missing keywords" />
          <TermTable rows={data.zeroResultTerms} empty="Every search found something." zero />
        </div>
      </div>
    </div>
  )
}
