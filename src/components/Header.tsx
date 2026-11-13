import { Link } from '@tanstack/react-router'
import { Archive, Newspaper, Sparkles } from 'lucide-react'
import { CalendarPicker } from '#/components/CalendarPicker'
import { SITE_NAME, SITE_NAME_EN } from '#/lib/site'

export default function Header() {
  return (
    <header className="mx-auto w-full max-w-5xl px-4 pt-5 sm:px-6 lg:px-8">
      <nav className="relative flex items-center justify-between rounded-2xl border border-emerald-200/70 bg-white/85 px-4 py-3 shadow-sm backdrop-blur sm:px-5">
        <Link
          to="/"
          className="flex items-center gap-2 transition hover:opacity-90"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-xs">
            <Newspaper size={17} />
          </span>
          <div className="flex flex-col">
            <span className="font-serif text-lg font-bold tracking-tight text-emerald-900 sm:text-xl">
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
