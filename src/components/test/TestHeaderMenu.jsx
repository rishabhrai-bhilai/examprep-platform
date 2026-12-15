import { useEffect, useRef, useState } from 'react'
import { EllipsisVertical } from 'lucide-react'

// The ⋮ menu in a running test's header (phones), for the less used tools:
// calculator, instructions and so on. items: [{ label, icon: Icon, onClick, active }]
export default function TestHeaderMenu({ items = [], className = '' }) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef(null)
  const buttonRef = useRef(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false) }
    const onKey = (e) => { if (e.key === 'Escape') { setOpen(false); buttonRef.current?.focus() } }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('touchstart', onDown)
    document.addEventListener('keydown', onKey)
    wrapRef.current?.querySelector('[role="menuitem"]')?.focus()
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('touchstart', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={wrapRef} className={`relative ${className}`}>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="More options"
        className="p-2 rounded-btn text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
      >
        <EllipsisVertical size={18} />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full mt-1 z-[60] min-w-48 py-1 rounded-btn border border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark shadow-xl">
          {items.map(({ label, icon: Icon, onClick, active }) => (
            <button
              key={label}
              type="button"
              role="menuitem"
              onClick={() => { setOpen(false); onClick?.() }}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-sm text-left hover:bg-slate-50 dark:hover:bg-slate-800 ${active ? 'text-primary font-semibold' : 'text-slate-700 dark:text-slate-200'}`}
            >
              {Icon && <Icon size={16} aria-hidden="true" />}
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
