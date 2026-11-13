import {
  findDigestDayBySlug,
  formatZhDateLabel,
  getSourcesForDay,
} from '#/lib/digest'
import { RevealOnScroll } from '#/components/RevealOnScroll'
import { SITE_NAME, SITE_URL } from '#/lib/site'
import { Link, createFileRoute, notFound } from '@tanstack/react-router'

export const Route = createFileRoute('/digest/$slug/sources')({
  loader: ({ params }) => {
    const digestDay = findDigestDayBySlug(params.slug)
    if (!digestDay) throw notFound()

    const sources = getSourcesForDay(digestDay.day, digestDay.posts)

    return {
      digestDay,
      sources,
    }
  },
  head: ({ loaderData, params }) => {
    const day = loaderData?.digestDay.day ?? ''
    const title = `${formatZhDateLabel(day)}信息源`

    return {
      links: [
        {
          rel: 'canonical',
          href: `${SITE_URL}/digest/${encodeURIComponent(params.slug)}/sources`,
        },
      ],
      meta: [{ title: `${title} | ${SITE_NAME}` }],
    }
  },
  component: DigestSourcesPage,
})

function SourceSection(props: {
  title: string
  items: Array<{
    title: string
    url: string
    sourceNames: string[]
    sourceTypes: string[]
    score?: number
    mentions: number
  }>
  delayBase?: number
}) {
  return (
    <RevealOnScroll
      className="mb-8 will-change-transform"
      delayMs={props.delayBase ?? 0}
    >
      <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-7">
        <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 className="text-base font-bold text-emerald-800">
            {props.title}
          </h2>
          <span className="font-mono text-xs text-slate-400">
            共 {props.items.length} 条
          </span>
        </div>
        <div className="space-y-3">
          {props.items.map((item) => (
            <article
              key={item.url}
              className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4 transition hover:-translate-y-0.5 hover:border-emerald-200 hover:bg-white hover:shadow-md"
            >
              <a
                href={item.url}
                target="_blank"
                rel="noreferrer noopener"
                className="text-base font-medium leading-7 text-slate-900 transition hover:text-emerald-700"
              >
                {item.title}
              </a>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {item.sourceNames.map((name) => (
                  <span
                    key={`${item.url}-${name}`}
                    className="rounded-md bg-white border border-slate-200 px-2 py-0.5 font-mono text-[11px] text-slate-600 shadow-2xs"
                  >
                    {name}
                  </span>
                ))}
                {item.sourceTypes.map((type) => (
                  <span
                    key={`${item.url}-${type}`}
                    className="rounded-md bg-slate-200/70 px-2 py-0.5 font-mono text-[11px] text-slate-500"
                  >
                    {type}
                  </span>
                ))}
                {item.mentions > 1 ? (
                  <span className="rounded-md bg-amber-50 px-2 py-0.5 font-mono text-[11px] font-medium text-amber-800">
                    交叉 ×{item.mentions}
                  </span>
                ) : null}
                {typeof item.score === 'number' ? (
                  <span className="ml-auto rounded-md bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-700">
                    热度 {item.score.toFixed(1)}
                  </span>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      </section>
    </RevealOnScroll>
  )
}

function DigestSourcesPage() {
  const { digestDay, sources } = Route.useLoaderData()

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-12 pt-8 sm:px-6 lg:px-8">
      <RevealOnScroll className="will-change-transform" delayMs={20}>
        <section className="py-6 text-center sm:py-10">
          <Link
            to="/digest/$slug"
            params={{ slug: digestDay.day }}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 shadow-2xs transition hover:border-emerald-300 hover:text-emerald-800"
          >
            ← 返回 {formatZhDateLabel(digestDay.day)} 速览
          </Link>

          <h1 className="mt-4 font-serif text-3xl font-bold text-slate-900 sm:text-4xl">
            {formatZhDateLabel(digestDay.day)} 候选信源清单
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            全网采集候选 {sources.candidateCount} 条 · 精选入围{' '}
            {sources.featured.length} 条重点报道
          </p>
        </section>
      </RevealOnScroll>

      <SourceSection
        title="重点关注资讯"
        items={sources.featured}
        delayBase={50}
      />
      <SourceSection
        title="全网候选资讯池"
        items={sources.all}
        delayBase={80}
      />
    </main>
  )
}
