import sharp from 'sharp'
import { saveDigestImage } from './storage'

export type DailyBannerOptions = {
  date: string // e.g. "2026-11-13"
  storyTitles: string[]
  categories?: string[]
}

function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function truncateText(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text
  return `${text.slice(0, maxLen - 1)}…`
}

/**
 * Generates an elegant SVG tech editorial banner for the day.
 */
export function buildDailyBannerSvg(options: DailyBannerOptions): string {
  const { date, storyTitles, categories = [] } = options

  // Format date display: e.g. 2026.11.13
  const dotDate = date.replace(/-/g, '.')
  const categoryLabels = categories.filter(Boolean).slice(0, 4)
  if (categoryLabels.length === 0) {
    categoryLabels.push('全球科技', 'AI前沿', '开源生态', '商业创新')
  }

  const stories = storyTitles.slice(0, 3).map((title, i) => ({
    num: String(i + 1).padStart(2, '0'),
    title: escapeXml(truncateText(title, 28)),
  }))

  return `<svg width="1200" height="520" viewBox="0 0 1200 520" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <!-- Background Gradient -->
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#04120f" />
      <stop offset="50%" stop-color="#06221c" />
      <stop offset="100%" stop-color="#091b17" />
    </linearGradient>

    <!-- Mesh Glows -->
    <radialGradient id="glowTopRight" cx="85%" cy="15%" r="55%">
      <stop offset="0%" stop-color="#10b981" stop-opacity="0.32" />
      <stop offset="100%" stop-color="#10b981" stop-opacity="0" />
    </radialGradient>
    <radialGradient id="glowBottomLeft" cx="15%" cy="85%" r="50%">
      <stop offset="0%" stop-color="#059669" stop-opacity="0.22" />
      <stop offset="100%" stop-color="#059669" stop-opacity="0" />
    </radialGradient>

    <!-- Grid Pattern -->
    <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
      <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#10b981" stroke-width="0.75" stroke-opacity="0.08" />
      <circle cx="0" cy="0" r="1.2" fill="#10b981" fill-opacity="0.25" />
    </pattern>

    <!-- Linear accent line -->
    <linearGradient id="accentLine" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#059669" />
      <stop offset="50%" stop-color="#34d399" />
      <stop offset="100%" stop-color="#10b981" stop-opacity="0" />
    </linearGradient>
  </defs>

  <!-- Background Base -->
  <rect width="1200" height="520" fill="url(#bg)" />
  <rect width="1200" height="520" fill="url(#glowTopRight)" />
  <rect width="1200" height="520" fill="url(#glowBottomLeft)" />
  <rect width="1200" height="520" fill="url(#grid)" />

  <!-- Top Geometric Accent Circles -->
  <circle cx="1060" cy="110" r="140" stroke="#10b981" stroke-width="1.2" stroke-opacity="0.12" fill="none" stroke-dasharray="6 6" />
  <circle cx="1060" cy="110" r="80" stroke="#34d399" stroke-width="1" stroke-opacity="0.18" fill="none" />
  <circle cx="1060" cy="110" r="6" fill="#34d399" fill-opacity="0.6" />

  <!-- Top Brand Tag -->
  <g transform="translate(70, 60)">
    <rect width="210" height="34" rx="17" fill="#064e3b" fill-opacity="0.6" stroke="#10b981" stroke-width="1" stroke-opacity="0.5" />
    <circle cx="18" cy="17" r="4" fill="#34d399" />
    <text x="32" y="22" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="12" font-weight="700" fill="#a7f3d0" letter-spacing="2">QUICKDIGEST</text>
    <text x="145" y="22" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="12" font-weight="500" fill="#6ee7b7">· 快知速览</text>
  </g>

  <!-- Big Date Display -->
  <text x="70" y="160" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'SF Pro Display', sans-serif" font-size="44" font-weight="800" fill="#ffffff" letter-spacing="-1">${dotDate}</text>
  <text x="360" y="152" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="14" font-weight="600" fill="#34d399" letter-spacing="3">DAILY FRONTIER INTELLIGENCE</text>

  <!-- Main Headline -->
  <text x="70" y="215" font-family="'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif" font-size="34" font-weight="700" fill="#f0fdf4" letter-spacing="1">全球科技与前沿资讯·今日精萃</text>

  <!-- Separator Line -->
  <rect x="70" y="242" width="600" height="2" fill="url(#accentLine)" rx="1" />

  <!-- Category Badges -->
  <g transform="translate(70, 265)">
    ${categoryLabels
      .map((cat, idx) => {
        const xOffset = idx * 135
        return `<g transform="translate(${xOffset}, 0)">
        <rect width="120" height="28" rx="14" fill="#064e3b" fill-opacity="0.4" stroke="#10b981" stroke-width="0.8" stroke-opacity="0.4" />
        <text x="60" y="18" font-family="-apple-system, BlinkMacSystemFont, 'PingFang SC', sans-serif" font-size="12" font-weight="500" fill="#a7f3d0" text-anchor="middle">${escapeXml(cat)}</text>
      </g>`
      })
      .join('\n    ')}
  </g>

  <!-- Stories Highlights Container -->
  <g transform="translate(70, 325)">
    <rect width="1060" height="135" rx="18" fill="#041f19" fill-opacity="0.75" stroke="#10b981" stroke-width="1" stroke-opacity="0.25" />

    ${stories
      .map((item, idx) => {
        const yPos = 32 + idx * 36
        return `<g transform="translate(25, ${yPos})">
        <text x="0" y="0" font-family="monospace" font-size="14" font-weight="700" fill="#34d399">${item.num}</text>
        <circle cx="28" cy="-5" r="2.5" fill="#10b981" fill-opacity="0.5" />
        <text x="42" y="0" font-family="-apple-system, BlinkMacSystemFont, 'PingFang SC', sans-serif" font-size="14" font-weight="500" fill="#e2e8f0">${item.title}</text>
      </g>`
      })
      .join('\n    ')}

    <!-- Right Side Stamp -->
    <g transform="translate(900, 25)">
      <rect width="130" height="85" rx="12" fill="#064e3b" fill-opacity="0.5" stroke="#34d399" stroke-width="0.8" stroke-opacity="0.4" />
      <text x="65" y="32" font-family="-apple-system, BlinkMacSystemFont, sans-serif" font-size="11" font-weight="700" fill="#34d399" text-anchor="middle" letter-spacing="1">STATUS</text>
      <text x="65" y="52" font-family="-apple-system, BlinkMacSystemFont, 'PingFang SC', sans-serif" font-size="13" font-weight="700" fill="#ffffff" text-anchor="middle">已交叉审计</text>
      <text x="65" y="70" font-family="monospace" font-size="10" font-weight="500" fill="#a7f3d0" text-anchor="middle">VERIFIED</text>
    </g>
  </g>

  <!-- Bottom Brand Slogan -->
  <text x="70" y="490" font-family="-apple-system, BlinkMacSystemFont, 'PingFang SC', sans-serif" font-size="12" fill="#6ee7b7" fill-opacity="0.7">✦ 多维一手信源每日采集与交叉验证 · 去粗取精 · 如实呈现</text>
  <text x="1130" y="490" font-family="monospace" font-size="11" fill="#6ee7b7" fill-opacity="0.7" text-anchor="end">AUTONOMOUS CURATION</text>
</svg>`
}

/**
 * Generates and uploads the daily tech cover banner to Cloudflare R2 (or local public/images).
 * Returns the public image URL.
 */
export async function generateAndSaveDailyBanner(
  options: DailyBannerOptions,
): Promise<string> {
  const svg = buildDailyBannerSvg(options)

  // Render SVG to WebP using sharp
  const buffer = await sharp(Buffer.from(svg))
    .webp({ quality: 92, effort: 4 })
    .toBuffer()

  const filename = `daily-cover.webp`

  const publicUrl = await saveDigestImage({
    buffer,
    date: options.date,
    filename,
    contentType: 'image/webp',
  })

  console.log(`[digest] Programmatic daily banner generated: ${publicUrl}`)
  return publicUrl
}
