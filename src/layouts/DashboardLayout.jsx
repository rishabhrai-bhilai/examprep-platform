import React, { Suspense, useEffect, useRef, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Header from '../components/Header'
import Sidebar from '../components/Sidebar'
import BottomNav from '../components/BottomNav'
import { useAppStore } from '../store/useAppStore'
import { PageLoader } from '../components/QuestionsGate'
import { Sparkles } from 'lucide-react'
import AskAiPanel from '../components/AskAiPanel'

// <main> is the one scrolling area for every page in here. Full-height pages
// (PYQ practice, Notes, Discussions) use h-full and scroll inside themselves.
export default function DashboardLayout() {
  const { pathname } = useLocation()
  const { isPracticeActive, aiChat, openAiChat } = useAppStore()
  const mainRef = useRef(null)
  // On phones the Ask AI button steps aside while scrolling down, so it does not
  // sit on what is being read, and comes back on scrolling up
  const [fabAway, setFabAway] = useState(false)
  const lastTop = useRef(0)
  const onMainScroll = (e) => {
    const top = e.currentTarget.scrollTop
    if (Math.abs(top - lastTop.current) < 12) return
    setFabAway(top > lastTop.current && top > 80)
    lastTop.current = top
  }

  // A new page starts at the top instead of where the last one was scrolled to
  useEffect(() => {
    mainRef.current?.scrollTo(0, 0)
    lastTop.current = 0
    setFabAway(false)
  }, [pathname])

  return (
    // dvh: on phones 100vh is taller than the visible screen while the browser bar shows
    <div className="h-dvh w-full flex flex-col overflow-hidden bg-bg-light dark:bg-bg-dark text-slate-800 dark:text-slate-100 transition-colors duration-200">
      <Header />
      <div className="flex flex-1 min-h-0 overflow-hidden relative">
        <Sidebar />
        {/* Room for the phone bottom bar, which practice mode hides */}
        <main ref={mainRef} onScroll={onMainScroll} className={`flex-1 min-w-0 overflow-y-auto overflow-x-hidden ${isPracticeActive ? '' : 'pb-16 md:pb-0'}`}>
          {/* Pages are loaded on demand; the header and sidebar stay while one loads */}
          <Suspense fallback={<PageLoader />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
      <BottomNav />
      {/* Ask AI: practice pages open it with the current question; elsewhere this button opens a general chat */}
      {!isPracticeActive && !aiChat.open && (
        <button
          onClick={() => openAiChat()}
          title="Ask AI"
          aria-label="Ask AI"
          className={`fixed z-40 right-3 sm:right-4 bottom-[4.75rem] md:bottom-6 h-11 w-11 sm:w-auto sm:h-12 justify-center sm:pl-3.5 sm:pr-4 rounded-full bg-primary hover:bg-primary-hover text-white shadow-lg flex items-center gap-2 text-sm font-bold transition-all duration-200 active:scale-95 ${fabAway ? 'max-md:translate-x-20 max-md:opacity-0 max-md:pointer-events-none' : ''}`}
        >
          <Sparkles size={18} /> <span className="hidden sm:inline">Ask AI</span>
        </button>
      )}
      <AskAiPanel />
    </div>
  )
}
