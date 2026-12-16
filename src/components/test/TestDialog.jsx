import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'

// A dialog over the running test (which is a fixed z-50 overlay): a bottom
// sheet on phones and a centred card from sm up. Escape and the backdrop call
// onClose (unless dismissable is false); focus moves into the dialog on open
// and back to where it was on close.
export default function TestDialog({ open, onClose, title, titleId, icon, children, footer, maxWidth = 'sm:max-w-md', dismissable = true, z = 'z-[200]' }) {
  const panelRef = useRef(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    if (!open) return
    const previous = document.activeElement
    const panel = panelRef.current
    const first = panel?.querySelector('[data-autofocus]') || panel?.querySelector('button, [href], input, textarea, select, [tabindex]:not([tabindex="-1"])')
    first?.focus()
    const onKey = (e) => {
      if (e.key === 'Escape' && dismissable) {
        e.stopPropagation()
        onCloseRef.current?.()
      }
      // Keep Tab inside the dialog
      if (e.key === 'Tab' && panel) {
        const items = [...panel.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), textarea:not([disabled]), select, [tabindex]:not([tabindex="-1"])')]
        if (!items.length) return
        const firstItem = items[0]
        const lastItem = items[items.length - 1]
        if (e.shiftKey && document.activeElement === firstItem) { e.preventDefault(); lastItem.focus() }
        else if (!e.shiftKey && document.activeElement === lastItem) { e.preventDefault(); firstItem.focus() }
      }
    }
    document.addEventListener('keydown', onKey, true)
    return () => {
      document.removeEventListener('keydown', onKey, true)
      if (previous && typeof previous.focus === 'function') previous.focus()
    }
  }, [open, dismissable])

  if (!open) return null
  const headingId = titleId || 'test-dialog-title'

  return (
    <div
      className={`fixed inset-0 ${z} flex items-end sm:items-center justify-center sm:p-4 bg-black/50 backdrop-blur-sm`}
      onMouseDown={(e) => { if (dismissable && e.target === e.currentTarget) onClose?.() }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
        className={`w-full ${maxWidth} max-h-[88vh] flex flex-col rounded-t-2xl sm:rounded-card border border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark shadow-2xl`}
      >
        <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-3 border-b border-border-light dark:border-border-dark shrink-0">
          <h3 id={headingId} className="font-extrabold text-base text-slate-800 dark:text-slate-100 flex items-center gap-2 min-w-0">
            {icon}
            <span className="truncate">{title}</span>
          </h3>
          {dismissable && (
            <button type="button" onClick={onClose} className="p-1.5 rounded-btn text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Close">
              <X size={16} />
            </button>
          )}
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4 custom-scrollbar">
          {children}
        </div>
        {footer && (
          <div className="px-5 py-3 border-t border-border-light dark:border-border-dark shrink-0 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            {footer}
          </div>
        )}
      </div>
    </div>
  )
}
