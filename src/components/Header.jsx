import React, { useState, useEffect, useRef } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { Menu, Calculator, Sun, Moon, Maximize, Minimize, User, LogIn, LogOut, Flag, ChevronDown } from 'lucide-react'
import { useAppStore } from '../store/useAppStore'
import { useAuthStore } from '../store/useAuthStore'
import HeaderSearch from './HeaderSearch'
import BrandLogo from './BrandLogo'

export default function Header() {
  const navigate = useNavigate()
  const { theme, toggleTheme, setCalculatorOpen, calculatorOpen, toggleSidebar } = useAppStore()
  const { user, isAuthenticated, logout } = useAuthStore()
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef(null)
  const location = useLocation()
  // iPhones can't put a page in full screen, so the button is left out there
  const canFullscreen = typeof document !== 'undefined' && !!document.fullscreenEnabled

  // The profile menu closes on a click outside it, on Escape, and on a new page
  useEffect(() => { setMenuOpen(false) }, [location.pathname])
  useEffect(() => {
    if (!menuOpen) return
    const onDown = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false) }
    const onKey = (e) => { if (e.key === 'Escape') setMenuOpen(false) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
  }, [menuOpen])

  // Track fullscreen changes to toggle icon
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement)
    }
    document.addEventListener('fullscreenchange', handleFullscreenChange)
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange)
  }, [])

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(err => {
        console.error(`Error attempting to enable fullscreen: ${err.message}`)
      })
    } else {
      document.exitFullscreen()
    }
  }

  const handleLogout = () => {
    setMenuOpen(false)
    logout()
    navigate('/login')
  }

  return (
    <header className="sticky top-0 z-40 flex items-center justify-between gap-2 h-16 px-4 border-b border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark shadow-soft transition-colors duration-200">
      {/* Left side: Logo & Mobile Toggle */}
      <div className="flex items-center gap-3">
        <button
          onClick={toggleSidebar}
          className="p-2 rounded-btn hover:bg-slate-100 dark:hover:bg-slate-800 text-text-secondary-light dark:text-text-secondary-dark md:hidden focus:outline-none"
          aria-label="Toggle Sidebar"
        >
          <Menu size={20} className="text-primary" />
        </button>

        <Link to="/" className="flex items-center gap-2 font-bold text-lg tracking-tight text-text-primary-light dark:text-text-primary-dark">
          <BrandLogo size={30} textClass="text-base sm:text-lg" />
        </Link>
      </div>

      {/* Center: Search Bar */}
      <div className="hidden sm:flex items-center flex-1 max-w-md mx-8">
        <HeaderSearch />
      </div>

      {/* Right side: Tools, Theme, Fullscreen, Auth */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        {/* Report an Issue: here on tablets and laptops; on phones it stays in the menu */}
        <Link
          to="/report"
          className={`hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-btn text-xs font-semibold border transition-colors ${
            location.pathname === '/report'
              ? 'text-primary border-primary/40 bg-indigo-50 dark:bg-indigo-950/40'
              : 'text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
          title="Report an Issue"
        >
          <Flag size={15} />
          <span className="lg:hidden">Report</span>
          <span className="hidden lg:inline">Report an Issue</span>
        </Link>

        {/* Scientific Calculator Button */}
        <button
          onClick={() => setCalculatorOpen(!calculatorOpen)}
          className={`p-2 sm:p-2.5 rounded-btn transition-colors hover:bg-slate-100 dark:hover:bg-slate-800 ${
            calculatorOpen ? 'text-primary bg-indigo-50 dark:bg-indigo-950/40' : 'text-slate-600 dark:text-slate-400'
          }`}
          title="Scientific Calculator"
        >
          <Calculator size={19} />
        </button>

        {/* Theme Toggle Button */}
        <button
          onClick={toggleTheme}
          className="p-2 sm:p-2.5 rounded-btn text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
        >
          {theme === 'light' ? <Moon size={19} /> : <Sun size={19} />}
        </button>

        {/* Fullscreen Button */}
        {canFullscreen && (
          <button
            onClick={toggleFullscreen}
            className="flex p-2 sm:p-2.5 rounded-btn text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
            aria-label={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
          >
            {isFullscreen ? <Minimize size={19} /> : <Maximize size={19} />}
          </button>
        )}

        <div className="h-6 w-px bg-slate-200 dark:bg-slate-800 mx-1"></div>

        {/* User Auth Section */}
        {isAuthenticated && user ? (
          <div className="relative" ref={menuRef}>
            <button
              onClick={() => setMenuOpen(o => !o)}
              className={`flex items-center gap-1 p-1 rounded-full border transition-all ${
                menuOpen ? 'border-primary/50 bg-slate-100 dark:bg-slate-800' : 'border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800/80'
              }`}
              title={user.name}
              aria-label="Account menu"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
            >
              <img
                src={user.avatar || `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(user.name)}`}
                alt=""
                className="w-7 h-7 rounded-full border border-primary/30 object-cover bg-slate-100 dark:bg-slate-800"
              />
              <ChevronDown size={14} className={`hidden sm:block mr-0.5 text-slate-400 transition-transform ${menuOpen ? 'rotate-180' : ''}`} />
            </button>

            {menuOpen && (
              <div role="menu" className="absolute right-0 top-full mt-2 w-60 rounded-card border border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark shadow-lg py-1.5 z-50">
                <div className="px-4 py-2.5 border-b border-border-light dark:border-border-dark">
                  <p className="text-sm font-semibold text-text-primary-light dark:text-text-primary-dark truncate">{user.name}</p>
                  {user.email && <p className="text-xs text-text-secondary-light dark:text-text-secondary-dark truncate">{user.email}</p>}
                </div>
                <Link
                  to="/profile"
                  role="menuitem"
                  className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <User size={16} /> Profile &amp; Settings
                </Link>
                <button
                  onClick={handleLogout}
                  role="menuitem"
                  className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                >
                  <LogOut size={16} /> Log Out
                </button>
              </div>
            )}
          </div>
        ) : (
          <Link
            to="/login"
            className="flex items-center gap-1.5 px-3 py-1.5 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-btn transition-all shadow-xs active:scale-95"
          >
            <LogIn size={14} />
            <span>Sign In</span>
          </Link>
        )}
      </div>
    </header>
  )
}
