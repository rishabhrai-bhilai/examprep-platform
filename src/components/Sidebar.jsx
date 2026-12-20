import React, { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { NavLink, Link, useLocation, useNavigate } from 'react-router-dom'
import { LayoutDashboard, FileText, Bookmark, BookOpen, User, Settings, ChevronLeft, ChevronRight, Clock, MessageSquare, NotebookPen, Flag, BookText, BarChart2, Library, GraduationCap, ChevronsUpDown, LogOut, LogIn, BookOpenText } from 'lucide-react'
import { useAppStore } from '../store/useAppStore'
import { useAuthStore } from '../store/useAuthStore'
import { findBranch } from '../utils/exams'

export default function Sidebar() {
  const location = useLocation()
  const navigate = useNavigate()
  const { isAuthenticated, logout } = useAuthStore()
  const { 
    sidebarOpen, 
    setSidebarOpen, 
    sidebarCollapsed, 
    toggleSidebarCollapsed, 
    isPracticeActive, 
    questions,
    exam,
    branch,
    questionNotes,
    bookmarks,
    bookmarkFolders 
  } = useAppStore()

  // Local override so user can still manually toggle
  const [manualOverride, setManualOverride] = React.useState(null)
  const [hoveredTooltip, setHoveredTooltip] = useState(null)

  const isDiscussion = location.pathname === '/discussion'
  const isBooklet = location.pathname.startsWith('/booklet')
  const isPracticingOrDiscussion = isPracticeActive || isDiscussion || isBooklet

  // Reset manual toggle when navigation or practice mode switches
  React.useEffect(() => {
    setManualOverride(null)
  }, [location.pathname, isPracticeActive])

  // Phones: the menu closes on a new page and on Escape
  useEffect(() => { setSidebarOpen(false) }, [location.pathname, setSidebarOpen])
  useEffect(() => {
    if (!sidebarOpen) return
    const onKey = (e) => { if (e.key === 'Escape') setSidebarOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [sidebarOpen, setSidebarOpen])

  // Phones: swiping the open menu to the left closes it
  const swipe = useRef(null)
  const [swipeX, setSwipeX] = useState(0)
  const onTouchStart = (e) => {
    if (!sidebarOpen || !window.matchMedia('(max-width: 767px)').matches) return
    swipe.current = { x: e.touches[0].clientX, y: e.touches[0].clientY, sideways: null }
  }
  const onTouchMove = (e) => {
    const s = swipe.current
    if (!s) return
    const dx = e.touches[0].clientX - s.x
    const dy = e.touches[0].clientY - s.y
    if (s.sideways === null && Math.abs(dx) + Math.abs(dy) > 8) s.sideways = Math.abs(dx) > Math.abs(dy)
    if (s.sideways) { s.dx = Math.min(0, dx); setSwipeX(s.dx) }
  }
  const onTouchEnd = () => {
    if (swipe.current?.sideways && swipe.current.dx < -70) setSidebarOpen(false)
    swipe.current = null
    setSwipeX(0)
  }

  // Phones: the menu's rows come in one after another as it opens
  const cascade = (i) => ({
    style: { '--d': sidebarOpen ? `${90 + i * 28}ms` : '0ms' },
    className: `max-md:[transition-delay:var(--d)] max-md:duration-300 ${sidebarOpen ? '' : 'max-md:opacity-0 max-md:-translate-x-4'}`
  })

  // If in practice or discussion mode, default to collapsed (icons only)
  // All tabs start in collapsed mode by default
  const isCollapsed = manualOverride !== null ? manualOverride : true

  const handleToggle = () => {
    setManualOverride(!isCollapsed)
    toggleSidebarCollapsed()
    setHoveredTooltip(null)
  }

  const availableQuestions = questions || []

  // Count only notes that belong to actual available questions and have content
  const notesCount = availableQuestions.filter(q => {
    const n = questionNotes?.[q.id] || questionNotes?.[String(q.id)]
    if (!n) return false
    if (typeof n === 'string') return n.trim().length > 0
    if (typeof n === 'object') {
      const hasSheets = Array.isArray(n.sheets) && n.sheets.length > 0
      const hasStrokes = Array.isArray(n.strokes) && n.strokes.length > 0
      const hasData = !!n.data
      const hasText = !!n.content || !!n.text
      return hasSheets || hasStrokes || hasData || hasText || !!n.name
    }
    return true
  }).length

  // Count only bookmarks that belong to actual available questions
  const rawBookmarkIds = Array.isArray(bookmarks) && bookmarks.length > 0
    ? bookmarks
    : (bookmarkFolders ? Array.from(new Set(Object.values(bookmarkFolders).flat())) : [])
  const bookmarksCount = availableQuestions.filter(q =>
    rawBookmarkIds.some(id => String(id) === String(q.id))
  ).length

  const navItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'PYQ Practice', path: '/pyq', icon: FileText },
    { name: 'PYQ Papers', path: '/pyq-mock', icon: Clock },
    { name: 'Mock Tests', path: '/mock-tests', icon: BookOpen },
    { name: 'PYQ Booklet', path: '/booklet', icon: BookText },
    { name: 'Books', path: '/books', icon: BookOpenText },
    { name: 'Analytics', path: '/analytics', icon: BarChart2 },
    { name: 'Bookmarks', path: '/bookmarks', icon: Bookmark, badge: bookmarksCount },
    { name: 'Notes', path: '/notes', icon: NotebookPen, badge: notesCount },
    { name: 'Resources', path: '/resources', icon: Library },
    { name: 'Discuss', path: '/discussion', icon: MessageSquare },
    { name: 'Report Issue', path: '/report', icon: Flag, phoneOnly: true }, // in the header from tablet size up
    { name: 'Profile', path: '/profile', icon: User },
  ]

  const handleLinkClick = () => {
    // Close sidebar on mobile after clicking
    setSidebarOpen(false)
    setHoveredTooltip(null)
  }

  const handleItemMouseEnter = (e, name, badge) => {
    if (!isCollapsed) return
    const rect = e.currentTarget.getBoundingClientRect()
    setHoveredTooltip({
      name,
      badge,
      top: rect.top + rect.height / 2
    })
  }

  const handleItemMouseLeave = () => {
    setHoveredTooltip(null)
  }

  return (
    <>
      {/* Phones: the page dims under the open menu (the header stays clear, so
          its logo, now a ×, can close the menu) */}
      <div
        aria-hidden="true"
        onClick={() => setSidebarOpen(false)}
        className={`md:hidden fixed inset-x-0 top-16 bottom-0 z-50 bg-slate-950/45 backdrop-blur-[2px] transition-opacity duration-300 ${sidebarOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
      />

      {/* Phones: a drawer that slides out under the header. Wider screens: a plain
          column that fills the row under the header (it used to be sticky 64px
          down, which left a gap at the top whenever that row got scrolled) */}
      <aside
        id="app-menu"
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onTouchCancel={onTouchEnd}
        style={swipeX ? { transform: `translateX(${swipeX}px)`, transition: 'none' } : undefined}
        className={`fixed md:relative top-16 md:top-0 left-0 z-50 h-[calc(100dvh-4rem)] md:h-full flex-shrink-0 flex flex-col border-r border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] overflow-visible ${
          isCollapsed ? 'md:w-20' : 'md:w-64'
        } ${
          sidebarOpen ? 'translate-x-0 w-72 max-w-[85vw] max-md:shadow-2xl max-md:rounded-r-modal md:max-w-none' : '-translate-x-full w-72 max-w-[85vw] md:max-w-none md:translate-none md:transform-none'
        }`}
      >
        {/* Toggle Button for collapsing/expanding desktop sidebar */}
        <button
          onClick={handleToggle}
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"} title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"} className="hidden md:flex absolute top-7 -right-3.5 h-7 w-7 rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 items-center justify-center text-slate-700 dark:text-slate-200 hover:text-primary hover:border-primary shadow-md hover:scale-110 active:scale-95 transition-all z-[70]"
        >
          {isCollapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
        </button>

        {/* Exam / branch switcher */}
        <div style={cascade(0).style} className={`px-3 pt-4 transition-all ${cascade(0).className}`}>
          <NavLink
            to="/exams"
            onClick={handleLinkClick}
            onMouseEnter={(e) => handleItemMouseEnter(e, `${exam} · ${findBranch(exam, branch)?.name || branch} (change)`)}
            onMouseLeave={handleItemMouseLeave}
            title={isCollapsed ? `${exam} ${findBranch(exam, branch)?.short || branch}: change exam or branch` : undefined}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-btn border px-3 py-2.5 transition-all ${
                isCollapsed ? 'md:justify-center md:px-0' : ''
              } ${
                isActive
                  ? 'border-primary bg-indigo-50 dark:bg-indigo-950/40'
                  : 'border-border-light dark:border-border-dark hover:border-primary/60'
              }`
            }
          >
            <span className="h-8 w-8 shrink-0 rounded-btn bg-primary text-white text-[10px] font-extrabold flex items-center justify-center">
              {findBranch(exam, branch)?.short || <GraduationCap size={16} />}
            </span>
            <span className={`flex-1 min-w-0 ${isCollapsed ? 'md:hidden' : ''}`}>
              <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">{exam}</span>
              <span className="block text-sm font-semibold truncate text-text-primary-light dark:text-text-primary-dark">
                {findBranch(exam, branch)?.name || branch}
              </span>
            </span>
            <ChevronsUpDown size={16} className={`shrink-0 text-slate-400 ${isCollapsed ? 'md:hidden' : ''}`} />
          </NavLink>
        </div>

        {/* Sidebar Links */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto overflow-x-hidden no-scrollbar">
          {navItems.map((item, index) => {
            const Icon = item.icon
            const isActive = location.pathname === item.path || location.pathname.startsWith(item.path + '/')

            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={handleLinkClick}
                onMouseEnter={(e) => handleItemMouseEnter(e, item.name, item.badge)}
                onMouseLeave={handleItemMouseLeave}
                aria-label={item.badge > 0 ? `${item.name} (${item.badge})` : item.name}
                title={isCollapsed ? `${item.name}${item.badge !== undefined && item.badge > 0 ? ` (${item.badge})` : ''}` : undefined}
                style={cascade(index + 1).style}
                className={({ isActive }) =>
                  `${item.phoneOnly ? 'md:hidden ' : ''}${cascade(index + 1).className} group relative flex items-center gap-3 px-4 py-3 rounded-btn text-sm font-medium transition-all ${
                    isCollapsed ? 'md:justify-center md:px-0' : ''
                  } ${
                    isActive
                      ? 'text-primary bg-indigo-50 dark:bg-indigo-950/40'
                      : 'text-slate-600 dark:text-slate-400 hover:text-text-primary-light dark:hover:text-text-primary-dark hover:bg-slate-50 dark:hover:bg-slate-900/60'
                  }`
                }
              >
                <div className="relative flex items-center justify-center">
                  <Icon size={20} className={isActive ? 'text-primary' : 'text-slate-400 dark:text-slate-500'} />
                  {isCollapsed && item.badge !== undefined && item.badge > 0 && (
                    <span className="hidden md:flex absolute -top-1.5 -right-2 text-[9px] font-extrabold min-w-[15px] h-[15px] px-1 rounded-full bg-primary text-white items-center justify-center shadow-xs">
                      {item.badge > 99 ? '99+' : item.badge}
                    </span>
                  )}
                </div>
                <span className={`transition-opacity duration-300 flex-1 flex items-center justify-between ${isCollapsed ? 'md:hidden' : 'flex'}`}>
                  <span>{item.name}</span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="text-[10px] font-extrabold px-1.5 py-0.2 rounded-full bg-primary/15 text-primary">
                      {item.badge}
                    </span>
                  )}
                </span>
              </NavLink>
            )
          })}
        </nav>

        {/* Phones: sign out (or in) from the menu; desktop has it in the header */}
        <div className="md:hidden p-3 border-t border-border-light dark:border-border-dark">
          {isAuthenticated ? (
            <button
              type="button"
              onClick={() => { setSidebarOpen(false); logout(); navigate('/login') }}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-btn text-sm font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
            >
              <LogOut size={20} />
              <span>Log Out</span>
            </button>
          ) : (
            <Link
              to="/login"
              onClick={() => setSidebarOpen(false)}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-btn text-sm font-semibold text-primary hover:bg-primary/10 transition-colors"
            >
              <LogIn size={20} />
              <span>Sign In</span>
            </Link>
          )}
        </div>

        </aside>

      {/* Floating Tooltip for Collapsed Sidebar rendered into document.body */}
      {isCollapsed && hoveredTooltip && typeof document !== 'undefined' && createPortal(
        <div
          style={{ top: `${hoveredTooltip.top}px` }}
          className="hidden md:flex fixed left-20 -translate-y-1/2 ml-3 px-2.5 py-1 bg-slate-900/95 dark:bg-slate-800/95 text-white text-[10px] font-bold uppercase tracking-wider rounded shadow-lg pointer-events-none whitespace-nowrap border border-white/10 z-[9999] items-center gap-1.5 animate-in fade-in duration-150"
        >
          <span>{hoveredTooltip.name}</span>
          {hoveredTooltip.badge !== undefined && hoveredTooltip.badge > 0 && (
            <span className="text-[9px] font-extrabold px-1.5 py-0.2 rounded-full bg-primary/20 text-indigo-300">
              {hoveredTooltip.badge}
            </span>
          )}
        </div>,
        document.body
      )}
    </>
  )
}
