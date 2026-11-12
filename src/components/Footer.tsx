import { Link } from '@tanstack/react-router'
import {
  Bookmark,
  Compass,
  Cpu,
  ExternalLink,
  Globe,
  Layers,
  Sparkles,
} from 'lucide-react'
import {
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_NAME_EN,
  SITE_SUBTITLE,
} from '#/lib/site'

export default function Footer() {
  const year = new Date().getFullYear()

  const categories = [
    { label: 'AI 前沿', icon: Sparkles, desc: '大模型与智能系统' },
    { label: '开源开发', icon: Cpu, desc: '技术架构与工程' },
    { label: '商业科技', icon: Globe, desc: '产业格局与财报' },
    { label: '创新产品', icon: Compass, desc: 'Product Hunt 精选' },
    { label: '深度观察', icon: Layers, desc: '一线深度剖析' },
  ]

  return (
    <footer className="mx-auto mt-14 w-full max-w-5xl px-4 pb-12 sm:px-6 lg:px-8">
      {/* Brand & Overview Section */}
      <section className="relative overflow-hidden rounded-3xl border border-emerald-200/60 bg-gradient-to-br from-white via-emerald-50/30 to-teal-50/40 p-6 shadow-sm sm:p-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          <div className="max-w-md">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-sm">
                <Bookmark size={16} />
              </span>
              <h3 className="font-serif text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                {SITE_NAME}
                <span className="ml-2 font-mono text-xs font-normal text-emerald-700">
                  {SITE_NAME_EN}
                </span>
              </h3>
            </div>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
              {SITE_DESCRIPTION}
            </p>
            <p className="mt-1 text-xs text-slate-400">{SITE_SUBTITLE}</p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {categories.map((cat) => {
              const Icon = cat.icon
              return (
                <div
                  key={cat.label}
                  className="flex items-center gap-2 rounded-xl border border-emerald-100/80 bg-white/80 px-3 py-2 text-xs shadow-xs"
                >
                  <Icon size={14} className="text-emerald-700 shrink-0" />
                  <div>
                    <p className="font-medium text-slate-800">{cat.label}</p>
                    <p className="text-[10px] text-slate-400">{cat.desc}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-emerald-100/70 pt-4 text-xs text-slate-500">
          <div className="flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>信源每日自动化采集去重 · 保持客观中立</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/digest" className="transition hover:text-emerald-800">
              往期速览
            </Link>
            <Link to="/about" className="transition hover:text-emerald-800">
              筛选方法论
            </Link>
            <a
              href="https://github.com"
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex items-center gap-1 transition hover:text-emerald-800"
            >
              <span>信源库</span>
              <ExternalLink size={11} />
            </a>
          </div>
        </div>
      </section>

      {/* Copyright */}
      <p className="mt-6 text-center font-mono text-xs text-slate-400">
        © {year} {SITE_NAME} · 一手信源如实呈现
      </p>
    </footer>
  )
}
