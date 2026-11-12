import { load } from 'cheerio'
import sharp from 'sharp'
import { fetchText, fetchWithRetry } from './fetch'
import { saveDigestImage } from './storage'

function toAbsoluteUrl(url: string, baseUrl: string): string | null {
  try {
    return new URL(url, baseUrl).toString()
  } catch {
    return null
  }
}

export function extractOgImageFromHtml(
  html: string,
  pageUrl: string,
): string | null {
  const $ = load(html)

  const candidate =
    $('meta[property="og:image"]').attr('content') ||
    $('meta[name="og:image"]').attr('content') ||
    $('meta[name="twitter:image"]').attr('content') ||
    $('link[rel="image_src"]').attr('href')

  if (!candidate) return null
  return toAbsoluteUrl(candidate, pageUrl)
}

export async function findOgImage(url: string): Promise<string | null> {
  try {
    const html = await fetchText(url, undefined, {
      timeoutMs: 18000,
      retries: 2,
    })
    return extractOgImageFromHtml(html, url)
  } catch {
    return null
  }
}

export async function findFirstOgImage(
  urls: string[],
): Promise<string | undefined> {
  for (const url of urls) {
    const image = await findOgImage(url)
    if (image) {
      return image
    }
  }
  return undefined
}

function isCoverModelEnabled(): boolean {
  const raw = (process.env.DIGEST_ENABLE_COVER_MODEL || '').trim().toLowerCase()
  return raw === '1' || raw === 'true' || raw === 'yes' || raw === 'on'
}

function sanitizeFilename(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, ' ')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 48) || 'story'
  )
}

type DecodedImageResult = {
  buffer: Buffer
  contentType: string
}

export type CoverImageResult = {
  originalUrl: string
  compressedUrl: string
}

async function decodeImageFromSource(
  source: string,
): Promise<DecodedImageResult | null> {
  const trimmed = source.trim()

  // 1. Data URI: data:image/png;base64,xxxx
  const dataUriMatch = trimmed.match(
    /^data:image\/([a-zA-Z0-9+.-]+);base64,(.+)$/,
  )
  if (dataUriMatch) {
    const mimeSubtype = dataUriMatch[1]
    const base64Data = dataUriMatch[2]
    return {
      buffer: Buffer.from(base64Data, 'base64'),
      contentType: `image/${mimeSubtype}`,
    }
  }

  // 2. HTTP/HTTPS URL
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    const response = await fetchWithRetry(
      trimmed,
      { method: 'GET' },
      { timeoutMs: 45000, retries: 1 },
    )
    const arrayBuffer = await response.arrayBuffer()
    const contentType = response.headers.get('content-type') || 'image/png'
    return {
      buffer: Buffer.from(arrayBuffer),
      contentType,
    }
  }

  // 3. Raw Base64 string (starts with common image magic headers or length > 100)
  if (trimmed.length > 100 && /^[A-Za-z0-9+/=]+$/.test(trimmed)) {
    return {
      buffer: Buffer.from(trimmed, 'base64'),
      contentType: 'image/png',
    }
  }

  return null
}

function extractImageFromChatResponse(payload: any): string | null {
  const choice = payload?.choices?.[0]
  if (!choice) return null

  // Check message.images array (common in Gemini & multimodal OpenAI proxies)
  const images = choice.message?.images
  if (Array.isArray(images) && images.length > 0) {
    const firstImage = images[0]
    if (typeof firstImage === 'string') return firstImage
    if (firstImage?.image_url?.url) return firstImage.image_url.url
    if (firstImage?.url) return firstImage.url
    if (firstImage?.b64_json)
      return `data:image/png;base64,${firstImage.b64_json}`
  }

  // Check message.content
  const content = choice.message?.content
  if (typeof content === 'string') {
    // Markdown image ![...](...)
    const mdMatch = content.match(
      /!\[.*?\]\((data:image\/[^)]+|https?:\/\/[^)]+)\)/,
    )
    if (mdMatch) return mdMatch[1]

    // Raw data URI
    const dataMatch = content.match(
      /data:image\/[a-zA-Z0-9+.-]+;base64,[A-Za-z0-9+/=]+/,
    )
    if (dataMatch) return dataMatch[0]

    // Plain URL
    const urlMatch = content.match(
      /https?:\/\/[^\s"'<>]+\.(?:png|jpg|jpeg|webp)/i,
    )
    if (urlMatch) return urlMatch[0]
  }

  return null
}

/**
 * Generates an image using Gemini chat/completions multimodal interface.
 */
async function generateViaChatCompletions(params: {
  baseUrl: string
  apiKey: string
  model: string
  prompt: string
}): Promise<DecodedImageResult | null> {
  const response = await fetchWithRetry(
    `${params.baseUrl}/chat/completions`,
    {
      method: 'POST',
      headers: {
        authorization: `Bearer ${params.apiKey}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: params.model,
        messages: [
          {
            role: 'user',
            content: params.prompt,
          },
        ],
      }),
    },
    {
      timeoutMs: 90000,
      retries: 1,
    },
  )

  const payload = await response.json()
  const rawImage = extractImageFromChatResponse(payload)
  if (!rawImage) return null

  return decodeImageFromSource(rawImage)
}

/**
 * Generates an image using standard OpenAI /images/generations endpoint.
 */
async function generateViaImageGenerations(params: {
  baseUrl: string
  apiKey: string
  model: string
  prompt: string
}): Promise<DecodedImageResult | null> {
  const response = await fetchWithRetry(
    `${params.baseUrl}/images/generations`,
    {
      method: 'POST',
      headers: {
        authorization: `Bearer ${params.apiKey}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: params.model,
        prompt: params.prompt,
        size: '1536x1024',
        quality: 'medium',
        response_format: 'b64_json',
      }),
    },
    {
      timeoutMs: 90000,
      retries: 1,
    },
  )

  const payload = (await response.json()) as {
    data?: Array<{ b64_json?: string; url?: string }>
  }
  const first = payload.data?.[0]
  if (!first) return null

  if (first.b64_json) {
    return {
      buffer: Buffer.from(first.b64_json, 'base64'),
      contentType: 'image/png',
    }
  }

  if (first.url) {
    return decodeImageFromSource(first.url)
  }

  return null
}

export async function generateCoverImageIfEnabled(params: {
  title: string
  category: string
  why: string
  date: string
  index: number
}): Promise<CoverImageResult | undefined> {
  if (!isCoverModelEnabled()) return undefined

  const apiKey = process.env.LLM_API_KEY?.trim()
  if (!apiKey) return undefined

  const baseUrl = (
    process.env.LLM_BASE_URL?.trim() || 'https://api.openai.com/v1'
  ).replace(/\/$/, '')
  const model =
    process.env.DIGEST_COVER_MODEL?.trim() ||
    process.env.LLM_MODEL?.trim() ||
    'gemini-3.1-flash-image'

  const prompt = [
    'Create an elegant editorial cover illustration for a technology news digest.',
    'Requirements: No brand logos, no text words, no human faces.',
    `Category: ${params.category}`,
    `Topic: ${params.title}`,
    `Context: ${params.why}`,
    'Visual style: Modern minimalist editorial aesthetic, clean geometry, soft sophisticated lighting, high-tech abstract elegance, landscape 16:9 ratio.',
  ].join('\n')

  const isGeminiModel = /gemini/i.test(model)
  let result: DecodedImageResult | null = null

  try {
    if (isGeminiModel) {
      // Gemini models primarily use /chat/completions on modern OpenAI-compatible proxies
      result = await generateViaChatCompletions({
        baseUrl,
        apiKey,
        model,
        prompt,
      })

      // Fallback to /images/generations if /chat/completions didn't return an image
      if (!result) {
        result = await generateViaImageGenerations({
          baseUrl,
          apiKey,
          model,
          prompt,
        })
      }
    } else {
      // GPT / DALL-E models use /images/generations
      result = await generateViaImageGenerations({
        baseUrl,
        apiKey,
        model,
        prompt,
      })

      // Fallback to /chat/completions if /images/generations fails
      if (!result) {
        result = await generateViaChatCompletions({
          baseUrl,
          apiKey,
          model,
          prompt,
        })
      }
    }

    if (!result) return undefined

    const extension =
      result.contentType.includes('jpeg') || result.contentType.includes('jpg')
        ? 'jpg'
        : 'png'
    const baseName = `${String(params.index + 1).padStart(2, '0')}-${sanitizeFilename(params.title)}`
    const originalFilename = `${baseName}.${extension}`
    const compressedFilename = `${baseName}-thumb.webp`

    // 1. Upload original image (原图)
    const originalUrl = await saveDigestImage({
      buffer: result.buffer,
      date: params.date,
      filename: originalFilename,
      contentType: result.contentType,
    })

    // 2. Compress image with sharp (WebP 80% quality, 1200px max width)
    let compressedBuffer: Buffer
    try {
      compressedBuffer = await sharp(result.buffer)
        .resize({ width: 1200, withoutEnlargement: true })
        .webp({ quality: 80, effort: 4 })
        .toBuffer()
    } catch {
      compressedBuffer = result.buffer
    }

    // 3. Upload compressed image (压缩图)
    const compressedUrl = await saveDigestImage({
      buffer: compressedBuffer,
      date: params.date,
      filename: compressedFilename,
      contentType: 'image/webp',
    })

    console.log(
      `[digest] Cover image generated for story #${params.index + 1}:`,
    )
    console.log(`   - Original:   ${originalUrl}`)
    console.log(`   - Compressed: ${compressedUrl}`)

    return {
      originalUrl,
      compressedUrl,
    }
  } catch (error) {
    console.warn(
      `[digest] cover model generation skipped: ${
        error instanceof Error ? error.message : String(error)
      }`,
    )
    return undefined
  }
}
