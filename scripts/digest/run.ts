import { mkdir, readdir, unlink, writeFile } from 'node:fs/promises'
import path from 'node:path'
import yaml from 'js-yaml'
import { generateAndSaveDailyBanner } from './lib/dailyBanner'
import { clusterCandidates, dedupeCandidates, normalizeUrl } from './lib/dedupe'
import type { PickedStory, RelatedStoryContext, WrittenStory } from './lib/llm'
import { assertLlmConfigured, writeMdx } from './lib/llm'
import { findFirstOgImage, generateCoverImageIfEnabled } from './lib/ogImage'
import { selectStoriesByAttention } from './lib/picker'
import { fetchArticleContext } from './lib/parse'
import { scoreCandidates } from './lib/score'
import type { CandidateItem, SourceType } from './lib/types'
import { fetchAllSources } from './sources'

const DEFAULT_TIMEZONE = process.env.DIGEST_TIMEZONE || 'Asia/Shanghai'
const STORIES_PER_DAY = Math.max(
  1,
  Number.parseInt(process.env.DIGEST_STORIES_PER_DAY || '', 10) || 3,
)

type DigestSource = {
  name: string
  url: string
  sourceType?: SourceType
}

type DigestCandidateItem = {
  title: string
  url: string
  sourceName?: string
  sourceType?: SourceType
  score?: number
}

function getTodayInTimezone(timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
}

function slugify(value: string): string {
  const slug = value
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60)

  return slug || 'ai-digest-story'
}

function uniqueUrls(urls: string[]): string[] {
  const seen = new Set<string>()
  const result: string[] = []

  for (const url of urls) {
    const normalized = normalizeUrl(url)
    if (seen.has(normalized)) continue
    seen.add(normalized)
    result.push(url)
  }

  return result
}

function toYamlString(value: string): string {
  return JSON.stringify(value)
}

function sourceNameFromUrl(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return 'Unknown Source'
  }
}

function buildFallbackArticle(
  story: PickedStory,
  contexts: RelatedStoryContext[],
): WrittenStory {
  const summaryItems = contexts.slice(0, 4).map((context) => {
    const publishedAt = new Date(context.publishedAt).toLocaleDateString(
      'zh-CN',
    )
    const snippet = context.snippet || context.text || '原文未提供摘要。'
    return `- **${context.sourceName}**（${publishedAt}）：${snippet.slice(0, 180)}`
  })

  const sourceUrls = uniqueUrls([
    ...story.relatedUrls,
    ...contexts.map((item) => item.url),
  ]).slice(0, 8)

  return {
    title: story.headline,
    description: `${story.headline}：基于多源一手信源的当日资讯速览。`,
    category: story.category,
    sourceUrls,
    bodyMarkdown: [
      '## 核心信息',
      story.why,
      '',
      '## 关键信号',
      ...(summaryItems.length > 0
        ? summaryItems
        : ['- 暂无可用摘要，建议查看来源原文。']),
    ].join('\n'),
  }
}

function toDigestSources(params: {
  sourceUrls: string[]
  contexts: RelatedStoryContext[]
  candidateByUrl: Map<string, CandidateItem>
}): DigestSource[] {
  const contextByUrl = new Map<string, RelatedStoryContext>()
  for (const item of params.contexts) {
    contextByUrl.set(normalizeUrl(item.url), item)
  }

  return params.sourceUrls.map((url) => {
    const normalized = normalizeUrl(url)
    const context = contextByUrl.get(normalized)
    const candidate = params.candidateByUrl.get(normalized)

    return {
      name:
        context?.sourceName || candidate?.sourceName || sourceNameFromUrl(url),
      url,
      sourceType: context?.sourceType || candidate?.sourceType,
    }
  })
}

function toDigestCandidateItems(items: CandidateItem[]): DigestCandidateItem[] {
  return items.slice(0, 150).map((item) => ({
    title: item.title,
    url: item.url,
    sourceName: item.sourceName,
    sourceType: item.sourceType,
    score: item.score,
  }))
}

function buildFrontmatter(params: {
  title: string
  description: string
  pubDate: string
  category: string
  why: string
  candidateCount: number
  sourceUrls: string[]
  sources: DigestSource[]
  candidateItems: DigestCandidateItem[]
  heroImage?: string
  heroImageOriginal?: string
}): string {
  const sourceUrlBlock = params.sourceUrls.length
    ? [
        'sourceUrls:',
        ...params.sourceUrls.map((url) => `  - ${toYamlString(url)}`),
      ]
    : ['sourceUrls: []']

  const sourcesBlock = params.sources.length
    ? [
        'sources:',
        ...params.sources.flatMap((source) => {
          const lines = [
            `  - name: ${toYamlString(source.name)}`,
            `    url: ${toYamlString(source.url)}`,
          ]

          if (source.sourceType) {
            lines.push(`    sourceType: ${toYamlString(source.sourceType)}`)
          }

          return lines
        }),
      ]
    : []

  const candidateItemsBlock = params.candidateItems.length
    ? [
        'candidateItems:',
        ...params.candidateItems.flatMap((item) => {
          const lines = [
            `  - title: ${toYamlString(item.title)}`,
            `    url: ${toYamlString(item.url)}`,
          ]

          if (item.sourceName) {
            lines.push(`    sourceName: ${toYamlString(item.sourceName)}`)
          }
          if (item.sourceType) {
            lines.push(`    sourceType: ${toYamlString(item.sourceType)}`)
          }
          if (typeof item.score === 'number') {
            lines.push(`    score: ${item.score}`)
          }

          return lines
        }),
      ]
    : []

  return [
    '---',
    `title: ${toYamlString(params.title)}`,
    `description: ${toYamlString(params.description)}`,
    `pubDate: ${toYamlString(params.pubDate)}`,
    `category: ${toYamlString(params.category)}`,
    `why: ${toYamlString(params.why)}`,
    `candidateCount: ${params.candidateCount}`,
    ...sourceUrlBlock,
    ...sourcesBlock,
    ...candidateItemsBlock,
    params.heroImage ? `heroImage: ${toYamlString(params.heroImage)}` : '',
    params.heroImageOriginal
      ? `heroImageOriginal: ${toYamlString(params.heroImageOriginal)}`
      : '',
    '---',
  ]
    .filter(Boolean)
    .join('\n')
}

function buildMdxFile(params: {
  title: string
  description: string
  pubDate: string
  category: string
  why: string
  candidateCount: number
  sourceUrls: string[]
  sources: DigestSource[]
  candidateItems: DigestCandidateItem[]
  heroImage?: string
  heroImageOriginal?: string
  bodyMarkdown: string
}): string {
  return `${buildFrontmatter(params)}\n\n${params.bodyMarkdown.trim()}\n`
}

async function getContextForStory(
  story: PickedStory,
  candidateByUrl: Map<string, CandidateItem>,
): Promise<RelatedStoryContext[]> {
  const relatedCandidates = story.relatedUrls
    .map((url) => candidateByUrl.get(normalizeUrl(url)))
    .filter((item): item is CandidateItem => item !== undefined)

  const contexts = await Promise.all(
    relatedCandidates.map(async (item) => {
      try {
        const extracted = await fetchArticleContext(item.url, {
          maxChars: 6000,
          allowBrowserFallback: true,
        })

        return {
          title: item.title,
          url: item.url,
          sourceName: item.sourceName,
          sourceType: item.sourceType,
          publishedAt: item.publishedAt,
          snippet: extracted.excerpt ?? item.snippet,
          text: extracted.text,
        } satisfies RelatedStoryContext
      } catch {
        return {
          title: item.title,
          url: item.url,
          sourceName: item.sourceName,
          sourceType: item.sourceType,
          publishedAt: item.publishedAt,
          snippet: item.snippet,
          text: item.snippet,
        } satisfies RelatedStoryContext
      }
    }),
  )

  return contexts
}

function buildDayDataYaml(params: {
  date: string
  candidates: CandidateItem[]
  coverImage?: string
  coverAlt?: string
}): string {
  const byUrl = new Map<
    string,
    {
      title: string
      url: string
      sourceNames: string[]
      sourceTypes: string[]
      score?: number
      mentions: number
    }
  >()

  for (const candidate of params.candidates) {
    const key = candidate.normalizedUrl || normalizeUrl(candidate.url)
    const existing = byUrl.get(key)

    if (!existing) {
      byUrl.set(key, {
        title: candidate.title,
        url: candidate.url,
        sourceNames: [candidate.sourceName || sourceNameFromUrl(candidate.url)],
        sourceTypes: [candidate.sourceType],
        score: candidate.score,
        mentions: 1,
      })
      continue
    }

    const preferred =
      (candidate.score ?? -1) > (existing.score ?? -1) ? candidate : existing
    existing.title = preferred.title
    existing.url = preferred.url

    const sourceName = candidate.sourceName || sourceNameFromUrl(candidate.url)
    if (!existing.sourceNames.includes(sourceName)) {
      existing.sourceNames.push(sourceName)
    }

    if (!existing.sourceTypes.includes(candidate.sourceType)) {
      existing.sourceTypes.push(candidate.sourceType)
    }

    existing.mentions += 1
    if (typeof candidate.score === 'number') {
      existing.score = Math.max(
        existing.score ?? candidate.score,
        candidate.score,
      )
    }
  }

  const all = Array.from(byUrl.values()).sort((a, b) => {
    const scoreA = typeof a.score === 'number' ? a.score : -1
    const scoreB = typeof b.score === 'number' ? b.score : -1
    if (scoreA !== scoreB) return scoreB - scoreA
    if (a.mentions !== b.mentions) return b.mentions - a.mentions
    return a.title.localeCompare(b.title, 'zh-CN')
  })

  const payload = {
    date: params.date,
    coverImage: params.coverImage || '',
    coverAlt: params.coverAlt || `${params.date} 快知速览封面`,
    candidateCount: Math.max(params.candidates.length, all.length),
    featured: all.slice(0, 9),
    all,
  }

  return yaml.dump(payload, { lineWidth: -1 })
}

async function shouldSkip(targetDir: string, force: boolean): Promise<boolean> {
  if (force) return false

  try {
    const files = await readdir(targetDir)
    const count = files.filter((file) =>
      /^[0-9]{2}-.+\.mdx?$/.test(file),
    ).length
    const hasDataYaml = files.includes('data.yaml')
    return count >= STORIES_PER_DAY && hasDataYaml
  } catch {
    return false
  }
}

async function cleanupExistingDailyFiles(targetDir: string): Promise<void> {
  try {
    const files = await readdir(targetDir)
    const targets = files.filter(
      (file) => /^[0-9]{2}-.+\.mdx?$/.test(file) || file === 'data.yaml',
    )

    await Promise.all(
      targets.map(async (file) => {
        await unlink(path.join(targetDir, file))
      }),
    )
  } catch {
    // Ignore missing directory.
  }
}

async function main(): Promise<void> {
  const force = process.argv.includes('--force')
  assertLlmConfigured()

  const date = getTodayInTimezone(DEFAULT_TIMEZONE)
  const targetDir = path.join(process.cwd(), 'content', 'digest', date)

  if (await shouldSkip(targetDir, force)) {
    console.log(
      `[digest] ${date} already has ${STORIES_PER_DAY} files, skipping (use --force to regenerate)`,
    )
    return
  }

  if (force) {
    await cleanupExistingDailyFiles(targetDir)
  }

  const rawItems = await fetchAllSources()
  if (rawItems.length === 0) {
    throw new Error('No source items fetched from configured sources')
  }

  const deduped = dedupeCandidates(rawItems)
  const clustered = clusterCandidates(deduped)
  const scored = scoreCandidates(clustered.items)

  if (scored.length === 0) {
    throw new Error('No candidates left after dedupe and scoring')
  }

  const selectedStories = selectStoriesByAttention(scored, STORIES_PER_DAY)
  const candidateItemsForDay = toDigestCandidateItems(scored)

  const candidateByUrl = new Map<string, CandidateItem>()
  for (const item of scored) {
    candidateByUrl.set(item.normalizedUrl, item)
  }

  await mkdir(targetDir, { recursive: true })
  const usedNames = new Set<string>()
  const storyTitles: string[] = []
  const storyCategories: string[] = []
  let leadCoverImage = ''

  for (const [index, story] of selectedStories.entries()) {
    const contexts = await getContextForStory(story, candidateByUrl)
    let article: WrittenStory

    try {
      article = await writeMdx(story, contexts)
    } catch (error) {
      console.warn(
        `[digest] writeMdx fallback for "${story.headline}": ${error instanceof Error ? error.message : String(error)}`,
      )
      article = buildFallbackArticle(story, contexts)
    }

    storyTitles.push(article.title)
    if (article.category || story.category) {
      storyCategories.push(article.category || story.category)
    }

    const sourceUrls = uniqueUrls([
      ...article.sourceUrls,
      ...story.relatedUrls,
    ]).slice(0, 8)
    const sources = toDigestSources({
      sourceUrls,
      contexts,
      candidateByUrl,
    })

    const coverByModel = await generateCoverImageIfEnabled({
      title: article.title,
      category: article.category || story.category,
      why: story.why,
      date,
      index,
    })

    const heroImage =
      coverByModel?.compressedUrl ??
      article.heroImage ??
      (await findFirstOgImage(sourceUrls))
    const heroImageOriginal = coverByModel?.originalUrl

    if (index === 0 && heroImage) {
      leadCoverImage = heroImage
    }

    const baseSlug = slugify(article.title)
    let finalSlug = baseSlug
    let suffix = 2

    while (usedNames.has(finalSlug)) {
      finalSlug = `${baseSlug}-${suffix}`
      suffix += 1
    }
    usedNames.add(finalSlug)

    const filename = `${String(index + 1).padStart(2, '0')}-${finalSlug}.mdx`
    const outputPath = path.join(targetDir, filename)
    const mdx = buildMdxFile({
      title: article.title,
      description: article.description,
      pubDate: date,
      category: article.category || story.category,
      why: story.why,
      candidateCount: scored.length,
      sourceUrls,
      sources,
      candidateItems: candidateItemsForDay,
      heroImage,
      heroImageOriginal,
      bodyMarkdown: article.bodyMarkdown,
    })

    await writeFile(outputPath, mdx, 'utf-8')
    console.log(`[digest] wrote ${path.relative(process.cwd(), outputPath)}`)
  }

  // Generate unique programmatic editorial daily banner
  let dailyCoverUrl = ''
  try {
    dailyCoverUrl = await generateAndSaveDailyBanner({
      date,
      storyTitles,
      categories: Array.from(new Set(storyCategories)),
    })
  } catch (bannerError) {
    console.warn(
      `[digest] daily banner generation fallback: ${bannerError instanceof Error ? bannerError.message : String(bannerError)}`,
    )
  }

  const dataYamlContent = buildDayDataYaml({
    date,
    candidates: scored,
    coverImage: dailyCoverUrl || leadCoverImage,
    coverAlt: `${date} 快知速览封面`,
  })
  const dataYamlPath = path.join(targetDir, 'data.yaml')
  await writeFile(dataYamlPath, dataYamlContent, 'utf-8')
  console.log(`[digest] wrote ${path.relative(process.cwd(), dataYamlPath)}`)

  console.log(`[digest] completed ${date} with ${STORIES_PER_DAY} stories`)
}

void main().catch((error) => {
  console.error('[digest] failed', error)
  process.exit(1)
})
