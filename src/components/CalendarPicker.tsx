import { getAllDigestDates } from '#/lib/digest'
import { useNavigate } from '@tanstack/react-router'
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

interface CalendarPickerProps {
  currentDate?: string
  buttonClassName?: string
  align?: 'left' | 'right' | 'center'
}

function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate()
}

// 0 = Sunday, 1 = Monday, ... convert so Monday is first (0)
function getFirstDayOfWeek(year: number, month: number): number {
  const day = new Date(year, month, 1).getDay()
  return day === 0 ? 6 : day - 1
}

function formatDayString(year: number, month: number, day: number): string {
  const m = String(month + 1).padStart(2, '0')
  const d = String(day).padStart(2, '0')
  return `${year}-${m}-${d}`
}

export function CalendarPicker({
  currentDate,
  buttonClassName,
  align = 'right',
}: CalendarPickerProps) {
  const navigate = useNavigate()
  const availableDates = getAllDigestDates()
  const availableSet = new Set(availableDates)
  const latestDate = availableDates[0]

  const activeDate = currentDate || latestDate || '2026-11-12'

  // Parse active date to set initial calendar view
  const initialDate = new Date(
    activeDate.includes('T') ? activeDate : `${activeDate}T00:00:00`,
  )
  const [viewYear, setViewYear] = useState(
    Number.isNaN(initialDate.getFullYear()) ? 2026 : initialDate.getFullYear(),
  )
  const [viewMonth, setViewMonth] = useState(
    Number.isNaN(initialDate.getMonth()) ? 10 : initialDate.getMonth(),
  )
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  // Sync view year/month when currentDate changes
  useEffect(() => {
    if (currentDate) {
      const d = new Date(
        currentDate.includes('T') ? currentDate : `${currentDate}T00:00:00`,
      )
      if (!Number.isNaN(d.getFullYear())) {
        setViewYear(d.getFullYear())
        setViewMonth(d.getMonth())
      }
    }
  }, [currentDate])

  // Click outside to close
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false)
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  function prevMonth() {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1)
      setViewMonth(11)
    } else {
      setViewMonth((m) => m - 1)
    }
  }

  function nextMonth() {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1)
      setViewMonth(0)
    } else {
      setViewMonth((m) => m + 1)
    }
  }

  function handleSelectDate(dateStr: string) {
    if (!availableSet.has(dateStr)) return
    setIsOpen(false)
    navigate({
      to: '/digest/$slug',
      params: { slug: dateStr },
    })
  }

  const daysInMonth = getDaysInMonth(viewYear, viewMonth)
  const firstDayOfWeek = getFirstDayOfWeek(viewYear, viewMonth)

  const weekLabels = ['一', '二', '三', '四', '五', '六', '日']

  const alignClass =
    align === 'left'
      ? 'left-0'
      : align === 'center'
        ? 'left-1/2 -translate-x-1/2'
        : 'right-0'

  return (
    <div className="relative z-30 inline-block" ref={containerRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={
          buttonClassName ||
          'inline-flex items-center gap-1.5 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-3 py-1.5 text-xs font-medium text-emerald-900 shadow-xs transition hover:bg-emerald-100/80 sm:text-sm'
        }
        title="点击展开历史日历"
        aria-expanded={isOpen}
      >
        <CalendarIcon size={15} className="text-emerald-700" />
        <span>{activeDate}</span>
        <span className="text-[10px] text-emerald-600/80">日历</span>
      </button>

      {isOpen ? (
        <div
          className={`absolute top-full z-999 mt-2 w-72 rounded-2xl border border-emerald-100 bg-white p-4 shadow-2xl ring-1 ring-black/10 ${alignClass} animate-in fade-in zoom-in-95 duration-150`}
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <button
              type="button"
              onClick={prevMonth}
              className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition"
              title="上一月"
            >
              <ChevronLeft size={16} />
            </button>

            <span className="font-mono text-sm font-semibold text-slate-800">
              {viewYear}年 {viewMonth + 1}月
            </span>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={nextMonth}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition"
                title="下一月"
              >
                <ChevronRight size={16} />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
                title="关闭"
              >
                <X size={15} />
              </button>
            </div>
          </div>

          {/* Quick jump to latest */}
          {latestDate && latestDate !== activeDate ? (
            <div className="mt-2 text-center">
              <button
                type="button"
                onClick={() => handleSelectDate(latestDate)}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 hover:text-emerald-900 hover:underline"
              >
                <Sparkles size={11} />
                <span>返回最新今日（{latestDate}）</span>
              </button>
            </div>
          ) : null}

          {/* Weekday headers */}
          <div className="mt-3 grid grid-cols-7 gap-1 text-center font-mono text-[11px] text-slate-400">
            {weekLabels.map((lbl) => (
              <span key={lbl}>{lbl}</span>
            ))}
          </div>

          {/* Day Grid */}
          <div className="mt-2 grid grid-cols-7 gap-1">
            {/* Empty slots for days before 1st of month */}
            {Array.from({ length: firstDayOfWeek }).map((_, i) => (
              <span key={`empty-${i}`} className="h-8 w-8" />
            ))}

            {/* Days in month */}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const dayNum = i + 1
              const dateStr = formatDayString(viewYear, viewMonth, dayNum)
              const hasDigest = availableSet.has(dateStr)
              const isCurrent = dateStr === activeDate

              return (
                <button
                  key={dateStr}
                  type="button"
                  disabled={!hasDigest}
                  onClick={() => handleSelectDate(dateStr)}
                  className={`group relative flex h-8 w-8 items-center justify-center rounded-xl font-mono text-xs transition ${
                    isCurrent
                      ? 'bg-emerald-700 font-bold text-white shadow-sm ring-2 ring-emerald-500/40'
                      : hasDigest
                        ? 'bg-emerald-50/80 font-semibold text-emerald-900 hover:bg-emerald-600 hover:text-white'
                        : 'cursor-not-allowed text-slate-300'
                  }`}
                  title={
                    hasDigest
                      ? `${dateStr} 速览（点击查看）`
                      : `${dateStr} 暂无发布`
                  }
                >
                  <span>{dayNum}</span>
                  {hasDigest && !isCurrent ? (
                    <span className="absolute bottom-1 h-1 w-1 rounded-full bg-emerald-600 group-hover:bg-white" />
                  ) : null}
                </button>
              )
            })}
          </div>

          {/* Footer note */}
          <div className="mt-3.5 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-600 inline-block" />
              <span>有速览发布</span>
            </span>
            <span className="font-mono text-slate-400">
              共收录 {availableDates.length} 期
            </span>
          </div>
        </div>
      ) : null}
    </div>
  )
}
