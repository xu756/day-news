import {
  S3Client,
  PutObjectCommand,
  HeadObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3'
import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import { saveDigestImage } from '../../scripts/digest/lib/storage'

function getR2Env() {
  const accountId = process.env.R2_ACCOUNT_ID?.trim()
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim()
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim()
  const bucketName = process.env.R2_BUCKET_NAME?.trim()
  const rawPublicUrl = process.env.R2_PUBLIC_URL?.trim()
  const publicUrl = rawPublicUrl ? rawPublicUrl.replace(/\/$/, '') : ''

  const isConfigured = Boolean(
    accountId && accessKeyId && secretAccessKey && bucketName,
  )

  return {
    accountId,
    accessKeyId,
    secretAccessKey,
    bucketName,
    publicUrl,
    isConfigured,
  }
}

describe('Cloudflare R2 Storage Upload Test', () => {
  it('validates environment credentials format', () => {
    const env = getR2Env()
    if (!env.isConfigured) {
      console.warn(
        '⚠️ 未在 .env 中检测到完整的 R2 配置 (R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME)。将测试本地回退存储。',
      )
      return
    }

    expect(env.accountId, 'R2_ACCOUNT_ID 不能为空').toBeDefined()
    expect(env.bucketName, 'R2_BUCKET_NAME 不能为空').toBeDefined()

    // Cloudflare R2 的 Access Key ID 必须为 32 位十六进制字符串
    expect(
      env.accessKeyId?.length,
      `R2_ACCESS_KEY_ID 长度必须为 32 位（当前长度为 ${env.accessKeyId?.length}）。提示：如果长度约为 64，可能是填成了 Secret Access Key；如果有 65 位，通常是前后带了多余的空格或换行。`,
    ).toBe(32)

    // Cloudflare R2 的 Secret Access Key 必须为 64 位十六进制字符串
    expect(
      env.secretAccessKey?.length,
      `R2_SECRET_ACCESS_KEY 长度必须为 64 位（当前长度为 ${env.secretAccessKey?.length}）。提示：如果长度为 32，可能是填成了 Access Key ID。`,
    ).toBe(64)
  })

  it('connects to R2 and uploads/deletes a probe object', async () => {
    const env = getR2Env()
    if (!env.isConfigured) {
      console.log('跳过 R2 联通性测试：R2 凭证未配置')
      return
    }

    const endpoint = `https://${env.accountId}.r2.cloudflarestorage.com`
    const client = new S3Client({
      region: 'auto',
      endpoint,
      credentials: {
        accessKeyId: env.accessKeyId!,
        secretAccessKey: env.secretAccessKey!,
      },
    })

    const probeKey = `test/probe-${Date.now()}.txt`
    const probeBody = `R2 probe test at ${new Date().toISOString()}`

    // 1. 上传测试探针文件
    await client.send(
      new PutObjectCommand({
        Bucket: env.bucketName!,
        Key: probeKey,
        Body: Buffer.from(probeBody, 'utf-8'),
        ContentType: 'text/plain; charset=utf-8',
      }),
    )

    // 2. 检查探针文件状态
    const headResult = await client.send(
      new HeadObjectCommand({
        Bucket: env.bucketName!,
        Key: probeKey,
      }),
    )
    expect(headResult.ContentLength).toBe(Buffer.byteLength(probeBody))

    // 3. 清理探针文件，保持存储桶干净
    await client.send(
      new DeleteObjectCommand({
        Bucket: env.bucketName!,
        Key: probeKey,
      }),
    )
  }, 30_000)

  it('uploads a real WebP image via saveDigestImage()', async () => {
    const env = getR2Env()

    // 生成一张真实的测试 WebP 图片
    const svg = `<svg width="400" height="200" xmlns="http://www.w3.org/2000/svg">
      <rect width="400" height="200" fill="#064e3b"/>
      <circle cx="200" cy="100" r="40" fill="#10b981"/>
      <text x="200" y="105" font-size="16" fill="#ffffff" text-anchor="middle" font-family="sans-serif">R2 Upload Test</text>
    </svg>`

    const webpBuffer = await sharp(Buffer.from(svg))
      .webp({ quality: 90 })
      .toBuffer()

    const today = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Shanghai',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date())

    const testFilename = `test-verify-${Date.now()}.webp`

    const uploadedUrl = await saveDigestImage({
      buffer: webpBuffer,
      date: today,
      filename: testFilename,
      contentType: 'image/webp',
    })

    expect(uploadedUrl).toBeDefined()
    expect(uploadedUrl.length).toBeGreaterThan(0)

    if (env.isConfigured) {
      expect(
        uploadedUrl,
        '图片上传到 R2 失败，系统已回退到本地存储路径。请根据上方控制台的报错排查 R2 密钥与配置。',
      ).not.toMatch(/^\/images\/digest\//)

      if (env.publicUrl) {
        expect(uploadedUrl.startsWith(env.publicUrl)).toBe(true)

        // 验证公网 HTTP 访问
        const res = await fetch(uploadedUrl, { method: 'GET' })
        expect(
          res.status,
          `图片上传成功，但公网访问返回 ${res.status}。请确认 R2 控制台是否开启了 r2.dev 公网访问或绑定了自定义域名。`,
        ).toBe(200)

        const contentType = res.headers.get('content-type')
        expect(contentType).toContain('image/webp')
      } else {
        expect(uploadedUrl).toContain(`images/digest/${today}/${testFilename}`)
      }

      // 清理测试上传的图片，保持存储桶干净
      try {
        const s3 = new S3Client({
          region: 'auto',
          endpoint: `https://${env.accountId}.r2.cloudflarestorage.com`,
          credentials: {
            accessKeyId: env.accessKeyId!,
            secretAccessKey: env.secretAccessKey!,
          },
        })
        await s3.send(
          new DeleteObjectCommand({
            Bucket: env.bucketName!,
            Key: `images/digest/${today}/${testFilename}`,
          }),
        )
      } catch {
        // ignore probe cleanup error
      }
    } else {
      // 未配置 R2 时应回退到本地 /images/digest/
      expect(uploadedUrl.startsWith('/images/digest/')).toBe(true)
    }
  }, 30_000)
})
