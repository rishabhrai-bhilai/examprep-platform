import React, { useState, useEffect, useRef } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { Calculator, Sun, Moon, Maximize, Minimize, User, LogIn, LogOut, Flag, ChevronDown, X } from 'lucide-react'
import { installMode, onInstallChange, promptInstall } from '../utils/installApp'
import PlatformIcon from './PlatformIcon'
import { useAppStore } from '../store/useAppStore'
import { useAuthStore } from '../store/useAuthStore'
import HeaderSearch from './HeaderSearch'
import BrandLogo from './BrandLogo'
import BrandMenuMark from './BrandMenuMark'

export default function Header() {
  const navigate = useNavigate()
  const { theme, toggleTheme, setCalculatorOpen, calculatorOpen, toggleSidebar, sidebarOpen } = useAppStore()
  const { user, isAuthenticated, logout } = useAuthStore()
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [installHow, setInstallHow] = useState(installMode)
  const [installSteps, setInstallSteps] = useState(null) // 'ios' | 'mac-safari' while their steps are shown
  useEffect(() => onInstallChange(() => setInstallHow(installMode())), [])
  const installApp = async () => {
    setMenuOpen(false)
    if (installHow === 'prompt') await promptInstall()
    else if (installHow) setInstallSteps(installHow)
  }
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
    <header className="sticky top-0 z-40 flex items-center justify-between gap-2 h-16 px-3 sm:px-4 border-b border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark shadow-soft transition-colors duration-200">
      {/* Left side: the brand. On phones the logo is also the menu button (it
          turns into a × while the menu is open); wider screens link it home. */}
      <div className="flex items-center min-w-0">
        <button
          type="button"
          onClick={toggleSidebar}
          aria-controls="app-menu"
          aria-expanded={sidebarOpen}
          aria-label={sidebarOpen ? 'Close menu' : 'Open menu'}
          className="md:hidden flex items-center gap-2.5 max-[359px]:gap-2 -ml-1.5 pl-1.5 pr-2 h-12 rounded-btn select-none active:scale-[0.97] transition-transform focus-visible:outline-2 focus-visible:outline-primary"
        >
          <BrandMenuMark open={sidebarOpen} size={34} dark={theme === 'dark'} />
          <span className="font-display font-bold tracking-tight text-lg max-[359px]:text-base leading-none text-[#312E81] dark:text-white">Pareekshaa</span>
        </button>
        <Link to="/" className="hidden md:flex items-center">
          <BrandLogo size={34} textClass="text-xl" />
        </Link>
      </div>

      {/* Center: Search Bar */}
      <div className="hidden sm:flex items-center flex-1 max-w-md mx-8">
        <HeaderSearch />
      </div>

      {/* Right side: Tools, Theme, Fullscreen, Auth */}
      <div className="flex items-center gap-0.5 sm:gap-2 shrink-0">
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
          className={`max-[359px]:p-1 p-1.5 sm:p-2.5 rounded-btn transition-colors hover:bg-slate-100 dark:hover:bg-slate-800 ${
            calculatorOpen ? 'text-primary bg-indigo-50 dark:bg-indigo-950/40' : 'text-slate-600 dark:text-slate-400'
          }`}
          title="Scientific Calculator"
        >
          <Calculator size={19} />
        </button>

        {/* Theme Toggle Button */}
        <button
          onClick={toggleTheme}
          className="max-[359px]:p-1 p-1.5 sm:p-2.5 rounded-btn text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
        >
          {theme === 'light' ? <Moon size={19} /> : <Sun size={19} />}
        </button>

        {/* Fullscreen Button (iPhones have no fullscreen for pages, so it doesn't show there) */}
        {canFullscreen && (
          <button
            onClick={toggleFullscreen}
            className="flex max-[359px]:p-1 p-1.5 sm:p-2.5 rounded-btn text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
            aria-label={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
          >
            {isFullscreen ? <Minimize size={19} /> : <Maximize size={19} />}
          </button>
        )}

        <div className="hidden md:block h-6 w-px bg-slate-200 dark:bg-slate-800 mx-1"></div>

        {/* Install as an app: on phones it takes the avatar's place (the profile is in the bottom bar) */}
        {installHow && (
          <button
            onClick={installApp}
            className="flex items-center justify-center h-8 w-8 sm:h-10 sm:w-10 rounded-btn bg-primary/10 text-primary hover:bg-primary/15 transition-colors"
            title="Install Pareekshaa as an app"
            aria-label="Install the app"
          >
            <PlatformIcon size={19} />
          </button>
        )}

        {/* User Auth Section */}
        {isAuthenticated && user ? (
          <div className="relative shrink-0 hidden md:block" ref={menuRef}>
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
                className="w-7 h-7 shrink-0 rounded-full border border-primary/30 object-cover bg-slate-100 dark:bg-slate-800"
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
            aria-label="Sign In"
            title="Sign In"
            className="flex items-center justify-center gap-1.5 h-8 w-8 min-[400px]:w-auto min-[400px]:px-3 sm:h-auto sm:py-1.5 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-btn transition-all shadow-xs active:scale-95"
          >
            <LogIn size={15} />
            {/* On narrow phones the brand needs the room: the icon alone */}
            <span className="max-[399px]:hidden">Sign In</span>
          </Link>
        )}
      </div>
      {/* iPhone, iPad and Safari on a Mac can't install from a button, so show the steps */}
      {installSteps && (
        <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/50 p-4" onClick={() => setInstallSteps(null)}>
          <div role="dialog" aria-label="Install Pareekshaa" className="w-full max-w-sm rounded-card bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark p-5 shadow-xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-bold text-text-primary-light dark:text-text-primary-dark">Install Pareekshaa</h2>
              <button onClick={() => setInstallSteps(null)} className="p-1 rounded text-slate-400 hover:text-slate-600" aria-label="Close"><X size={18} /></button>
            </div>
            {installSteps === 'ios' ? (
              <ol className="list-decimal pl-5 space-y-2 text-sm text-text-secondary-light dark:text-text-secondary-dark">
                <li>Tap the <b>Share</b> button in Safari&apos;s toolbar.</li>
                <li>Choose <b>Add to Home Screen</b>.</li>
                <li>Tap <b>Add</b>. Pareekshaa then opens from its own icon, like an app.</li>
              </ol>
            ) : (
              <ol className="list-decimal pl-5 space-y-2 text-sm text-text-secondary-light dark:text-text-secondary-dark">
                <li>In Safari&apos;s menu bar, open <b>File</b>.</li>
                <li>Choose <b>Add to Dock</b>.</li>
                <li>Click <b>Add</b>. Pareekshaa then opens from the Dock in its own window.</li>
              </ol>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
