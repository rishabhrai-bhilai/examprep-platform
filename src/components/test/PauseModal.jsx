import { Pause, Play, LogOut } from 'lucide-react'
import TestDialog from './TestDialog'
import { formatClock } from './testUtils'

// Shown while a running test is paused (the clock is stopped). Resume carries
// on; Save & exit leaves the test saved so it can be resumed from the list.
export default function PauseModal({ open, timeLeft, attempted, unattempted, marked, onResume, onExit }) {
  const stats = [
    { label: 'Time left', value: formatClock(timeLeft), tone: 'text-primary bg-primary/10' },
    { label: 'Attempted', value: attempted, tone: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10' },
    { label: 'Unattempted', value: unattempted, tone: 'text-rose-600 dark:text-rose-400 bg-rose-500/10' },
    { label: 'Marked for review', value: marked, tone: 'text-amber-600 dark:text-amber-400 bg-amber-500/10' }
  ]
  return (
    <TestDialog
      open={open}
      onClose={onResume}
      title="Test paused"
      titleId="pause-test-title"
      icon={<Pause size={18} className="text-primary" />}
      footer={
        <div className="flex flex-col-reverse sm:flex-row gap-2 sm:justify-end">
          <button type="button" onClick={onExit} className="h-11 sm:h-10 px-4 rounded-btn text-sm font-bold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center justify-center gap-2">
            <LogOut size={15} /> Save &amp; exit
          </button>
          <button type="button" data-autofocus onClick={onResume} className="h-11 sm:h-10 px-5 rounded-btn text-sm font-bold bg-primary hover:bg-primary-hover text-white inline-flex items-center justify-center gap-2">
            <Play size={15} /> Resume test
          </button>
        </div>
      }
    >
      <div className="grid grid-cols-2 gap-2">
        {stats.map(s => (
          <div key={s.label} className={`p-3 rounded-btn text-center ${s.tone}`}>
            <p className="text-xl font-black tabular-nums">{s.value}</p>
            <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>
      <p className="text-xs text-slate-500 leading-relaxed mt-3">
        The clock is stopped and the questions are hidden. Save &amp; exit keeps your answers and the time left; open the test again from the list to carry on.
      </p>
    </TestDialog>
  )
}
