import { Link } from '@tanstack/react-router'
import { Archive, Newspaper, Sparkles } from 'lucide-react'
import { CalendarPicker } from '#/components/CalendarPicker'
import { SITE_NAME, SITE_NAME_EN } from '#/lib/site'
import { useEffect, useState } from 'react'

export default function Header() {
  const [isScrolled, setIsScrolled] = useState(false)

  useEffect(() => {
    function handleScroll() {
      setIsScrolled(window.scrollY > 25)
    }

    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  return (
    <header
      className={`sticky top-0 z-50 mx-auto w-full px-4 transition-all duration-300 ease-out sm:px-6 lg:px-8 ${
        isScrolled ? 'max-w-4xl pt-2 sm:pt-2.5' : 'max-w-5xl pt-4 sm:pt-5'
      }`}
    >
      <nav
        className={`relative flex items-center justify-between rounded-2xl border transition-all duration-300 ease-out ${
          isScrolled
            ? 'border-emerald-300/90 bg-white/95 px-3.5 py-2 shadow-md backdrop-blur-md sm:px-4.5'
            : 'border-emerald-200/70 bg-white/85 px-4 py-3 shadow-xs backdrop-blur sm:px-5'
        }`}
      >
        <Link
          to="/"
          className="flex items-center gap-2 transition hover:opacity-90"
        >
          <span
            className={`flex items-center justify-center rounded-xl bg-emerald-700 text-white shadow-xs transition-all duration-300 ${
              isScrolled ? 'h-7 w-7' : 'h-8 w-8'
            }`}
          >
            <Newspaper size={isScrolled ? 15 : 17} />
          </span>
          <div className="flex flex-col">
            <span
              className={`font-serif font-bold tracking-tight text-emerald-900 transition-all duration-300 ${
                isScrolled ? 'text-base sm:text-lg' : 'text-lg sm:text-xl'
              }`}
            >
              {SITE_NAME}
            </span>
            <span className="hidden -mt-1 font-mono text-[10px] tracking-wider text-emerald-600/80 sm:inline">
              {SITE_NAME_EN} · 全球科技前沿
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-2 text-xs sm:gap-3 sm:text-sm text-slate-600">
          <Link
            to="/"
            className="hidden items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition hover:bg-slate-100 hover:text-slate-900 sm:inline-flex"
          >
            <Sparkles size={14} className="text-emerald-700" />
            <span>今日速览</span>
          </Link>

          <Link
            to="/digest"
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <Archive size={14} className="text-emerald-700" />
            <span>往期归档</span>
          </Link>

          {/* Calendar Picker dropdown */}
          <CalendarPicker align="right" />
        </div>
      </nav>
    </header>
  )
}
