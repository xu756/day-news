import type { DigestSourceItem } from '#/lib/digest'
import { Link } from '@tanstack/react-router'
import {
  Cpu,
  ExternalLink,
  Flame,
  Globe,
  Layers,
  Radio,
  Rocket,
  Sparkles,
  Terminal,
} from 'lucide-react'
import { useState } from 'react'

interface FrontierRadarProps {
  candidates: DigestSourceItem[]
  slug: string
  totalCount: number
}

type CategoryKey = 'all' | 'ai' | 'dev' | 'product' | 'hardware'

interface CategoryTab {
  key: CategoryKey
  label: string
  icon: typeof Sparkles
}

const CATEGORIES: CategoryTab[] = [
  { key: 'all', label: '全部雷达', icon: Radio },
  { key: 'ai', label: 'AI与前沿模型', icon: Sparkles },
  { key: 'dev', label: '开源与开发者', icon: Terminal },
  { key: 'product', label: '产品与创投', icon: Rocket },
  { key: 'hardware', label: '数码与芯片', icon: Cpu },
]

function matchesCategory(item: DigestSourceItem, cat: CategoryKey): boolean {
  if (cat === 'all') return true

  const text =
    `${item.title} ${item.sourceNames.join(' ')} ${item.sourceTypes.join(' ')}`.toLowerCase()

  switch (cat) {
    case 'ai':
      return /ai|llm|gpt|gemini|claude|openai|anthropic|deepmind|model|transformer|machine learning|智能|大模型|算法|hugging/i.test(
        text,
      )
    case 'dev':
      return /github|git|rust|python|golang|javascript|typescript|linux|kernel|code|framework|release|developer|open source|开源|架构|编程/i.test(
        text,
      )
    case 'product':
      return /product|hunt|startup|funding|launch|acquire|deal|coupon|discount|brand|commercial|创投|融资|应用/i.test(
        text,
      )
    case 'hardware':
      return /chip|nvidia|intel|amd|apple|qualcomm|phone|mac|camera|hardware|robot|芯片|半导体|硬件|数码|机器人/i.test(
        text,
      )
    default:
      return true
  }
}

function domainFromUrl(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

export function FrontierRadar({
  candidates,
  slug,
  totalCount,
}: FrontierRadarProps) {
  const [activeCategory, setActiveCategory] = useState<CategoryKey>('all')

  const filtered = candidates
    .filter((item) => matchesCategory(item, activeCategory))
    .slice(0, 20)

  // Fallback to all if category has no matches
  const displayItems = filtered.length > 0 ? filtered : candidates.slice(0, 15)

  return (
    <section className="mt-8 overflow-hidden rounded-3xl border border-emerald-200/70 bg-white p-5 shadow-sm sm:p-7">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-800">
              <Radio size={16} className="animate-pulse" />
            </span>
            <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">
              全球科技前沿雷达
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-500 sm:text-sm">
            基于全网一手信源打分与去重聚类，快速扫描今日科技界更多高价值动态
          </p>
        </div>

        <Link
          to="/digest/$slug/sources"
          params={{ slug }}
          className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-xl border border-emerald-200/80 bg-emerald-50/50 px-3 py-1.5 text-xs font-medium text-emerald-900 transition hover:bg-emerald-100 hover:text-emerald-950"
        >
          <Layers size={13} className="text-emerald-700" />
          <span>查看全部 {totalCount} 条一手信源 →</span>
        </Link>
      </div>

      {/* Category Tabs */}
      <div className="mt-4 flex flex-wrap gap-1.5 border-b border-slate-100 pb-3">
        {CATEGORIES.map((cat) => {
          const Icon = cat.icon
          const isActive = activeCategory === cat.key

          return (
            <button
              key={cat.key}
              type="button"
              onClick={() => setActiveCategory(cat.key)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                isActive
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'bg-slate-100/80 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
              }`}
            >
              <Icon size={13} />
              <span>{cat.label}</span>
            </button>
          )
        })}
      </div>

      {/* Radar Items List */}
      <div className="mt-4 divide-y divide-slate-100">
        {displayItems.map((item, idx) => {
          const domain = domainFromUrl(item.url)
          const hasScore = typeof item.score === 'number'

          return (
            <article
              key={`${item.url}-${idx}`}
              className="group flex items-start gap-3 py-3.5 transition hover:bg-slate-50/80 -mx-2 px-2 rounded-xl"
            >
              <span className="mt-0.5 w-7 shrink-0 font-mono text-sm font-semibold text-slate-300 group-hover:text-emerald-700">
                {String(idx + 1).padStart(2, '0')}
              </span>

              <div className="min-w-0 flex-1">
                <a
                  href={item.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex items-center gap-1 text-sm font-medium leading-6 text-slate-800 transition group-hover:text-emerald-800 sm:text-base"
                >
                  <span className="line-clamp-2">{item.title}</span>
                  <ExternalLink
                    size={12}
                    className="shrink-0 text-slate-400 opacity-0 transition group-hover:opacity-100"
                  />
                </a>

                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                  <span className="font-medium text-emerald-800">
                    {item.sourceNames.join(' / ') || '一手信源'}
                  </span>
                  <span className="text-slate-300">·</span>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-500">
                    {domain}
                  </span>

                  {item.mentions > 1 ? (
                    <span className="rounded bg-amber-50 px-1.5 py-0.5 font-medium text-amber-800">
                      多源交叉 ×{item.mentions}
                    </span>
                  ) : null}

                  {hasScore ? (
                    <span className="inline-flex items-center gap-0.5 font-mono text-slate-400">
                      <Flame size={10} className="text-amber-600" />
                      <span>{item.score?.toFixed(1)}</span>
                    </span>
                  ) : null}
                </div>
              </div>
            </article>
          )
        })}
      </div>

      {/* Footer link */}
      <div className="mt-6 border-t border-slate-100 pt-4 text-center">
        <Link
          to="/digest/$slug/sources"
          params={{ slug }}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 transition hover:text-emerald-900 hover:underline"
        >
          <Globe size={13} />
          <span>查看该期全部候选信源审计清单（共 {totalCount} 条）</span>
        </Link>
      </div>
    </section>
  )
}
