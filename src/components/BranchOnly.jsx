import React from 'react'
import { Link } from 'react-router-dom'
import { Clock } from 'lucide-react'
import { useAppStore } from '../store/useAppStore'
import { findBranch, selectionLabel } from '../utils/exams'

// Shows a page only for the branches that have its content (e.g. the original
// mock tests and the PYQ booklet are GATE CS only for now); other branches get a
// short note with a way to practise or switch instead.
export default function BranchOnly({ branches = ['CS'], what, children }) {
  const { exam, branch } = useAppStore()
  if (branches.includes(branch)) return children
  const available = branches.map(b => findBranch(exam, b)?.short || b).join(', ')
  return (
    <div className="flex-1 min-h-[60vh] flex items-center justify-center px-4">
      <div className="max-w-md w-full text-center rounded-card border border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark p-8 space-y-4 shadow-soft">
        <span className="mx-auto h-12 w-12 rounded-full bg-primary/10 text-primary flex items-center justify-center">
          <Clock size={22} />
        </span>
        <h1 className="text-lg font-bold text-text-primary-light dark:text-text-primary-dark">
          {what} for {selectionLabel(exam, branch)} are coming soon
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Right now these are only available for {exam} {available}. You can still practise every past paper and take them as timed mocks.
        </p>
        <div className="flex flex-col sm:flex-row gap-2 justify-center pt-2">
          <Link to="/pyq" className="px-4 py-2 text-sm font-bold text-white bg-primary hover:bg-primary-hover rounded-btn transition-colors">Practice PYQs</Link>
          <Link to="/pyq-mock" className="px-4 py-2 text-sm font-bold rounded-btn border border-border-light dark:border-border-dark hover:border-primary/60 transition-colors">PYQ Mock Tests</Link>
          <Link to="/exams" className="px-4 py-2 text-sm font-bold rounded-btn border border-border-light dark:border-border-dark hover:border-primary/60 transition-colors">Change branch</Link>
        </div>
      </div>
    </div>
  )
}
