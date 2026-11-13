import { Link } from '@tanstack/react-router'
import {
  Bookmark,
  Calendar,
  Compass,
  Cpu,
  ExternalLink,
  Github,
  Globe,
  Layers,
  Sparkles,
  Terminal,
} from 'lucide-react'
import {
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_NAME_EN,
  SITE_SUBTITLE,
} from '#/lib/site'

const GITHUB_REPO = 'https://github.com/xu756/day-news'

export default function Footer() {
  const year = new Date().getFullYear()

  const categories = [
    { label: 'AI 前沿', icon: Sparkles, desc: '大模型与智能系统' },
    { label: '开源开发', icon: Cpu, desc: '技术架构与工程' },
    { label: '商业科技', icon: Globe, desc: '产业格局与趋势' },
    { label: '创新产品', icon: Compass, desc: 'Product Hunt 精选' },
    { label: '深度观察', icon: Layers, desc: '一手深度剖析' },
    { label: '技术雷达', icon: Terminal, desc: '全天高频快讯流' },
  ]

  return (
    <footer className="mx-auto mt-14 w-full max-w-5xl px-4 pb-12 sm:px-6 lg:px-8">
      {/* Brand & Overview Section */}
      <section className="relative overflow-hidden rounded-3xl border border-emerald-200/70 bg-gradient-to-br from-white via-emerald-50/40 to-teal-50/50 p-6 shadow-sm sm:p-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          <div className="max-w-md">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-xs">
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

            {/* GitHub Open Source Banner */}
            <div className="mt-4 inline-flex items-center gap-2 rounded-2xl border border-emerald-200 bg-white/90 px-3 py-1.5 shadow-2xs">
              <Github size={15} className="text-slate-700" />
              <span className="text-xs font-medium text-slate-700">
                代码完全开源：
              </span>
              <a
                href={GITHUB_REPO}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-emerald-700 transition hover:text-emerald-900 hover:underline"
              >
                <span>xu756/day-news</span>
                <ExternalLink size={11} />
              </a>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {categories.map((cat) => {
              const Icon = cat.icon
              return (
                <div
                  key={cat.label}
                  className="flex items-center gap-2 rounded-xl border border-emerald-100 bg-white/80 px-3 py-2 text-xs shadow-2xs transition hover:border-emerald-200 hover:bg-white"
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

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-emerald-100/80 pt-4 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span className="inline-block h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>每日多维信源自动化采集与交叉验证 · 坚持一手客观</span>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <Link
              to="/digest"
              className="inline-flex items-center gap-1 font-medium transition hover:text-emerald-800"
            >
              <Calendar size={13} className="text-emerald-700" />
              <span>历史速览归档</span>
            </Link>
            <a
              href={GITHUB_REPO}
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex items-center gap-1 font-medium transition hover:text-emerald-800"
            >
              <Github size={13} className="text-slate-700" />
              <span>GitHub 仓库</span>
              <ExternalLink size={10} />
            </a>
          </div>
        </div>
      </section>

      {/* Bottom Copyright */}
      <div className="mt-6 flex flex-col items-center justify-between gap-2 text-center sm:flex-row">
        <p className="font-mono text-xs text-slate-400">
          © {year} {SITE_NAME} ({SITE_NAME_EN}) · 全球科技与一手信源如实呈现
        </p>
        <p className="font-mono text-[11px] text-slate-400">
          Powered by TanStack Router · Cloudflare Workers & R2
        </p>
      </div>
    </footer>
  )
}
