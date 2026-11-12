import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3'

export type SaveImageOptions = {
  buffer: Buffer
  date: string
  filename: string
  contentType?: string
}

function getR2Config() {
  const accountId = process.env.R2_ACCOUNT_ID?.trim()
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim()
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim()
  const bucketName = process.env.R2_BUCKET_NAME?.trim()
  const publicUrl = (
    process.env.R2_PUBLIC_URL?.trim() ||
    (accountId && bucketName
      ? `https://${bucketName}.${accountId}.r2.cloudflarestorage.com`
      : '')
  ).replace(/\/$/, '')

  if (accountId && accessKeyId && secretAccessKey && bucketName) {
    return {
      accountId,
      accessKeyId,
      secretAccessKey,
      bucketName,
      publicUrl,
    }
  }

  return null
}

let s3ClientInstance: S3Client | null = null

function getS3Client(
  config: NonNullable<ReturnType<typeof getR2Config>>,
): S3Client {
  if (!s3ClientInstance) {
    s3ClientInstance = new S3Client({
      region: 'auto',
      endpoint: `https://${config.accountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
      },
    })
  }
  return s3ClientInstance
}

/**
 * Saves an image to Cloudflare R2 if configured, or falls back to public/images/ directory.
 * Returns the public URL / path to the image.
 */
export async function saveDigestImage(
  options: SaveImageOptions,
): Promise<string> {
  const { buffer, date, filename, contentType = 'image/png' } = options
  const r2Config = getR2Config()

  if (r2Config) {
    try {
      const key = `images/digest/${date}/${filename}`
      const client = getS3Client(r2Config)

      await client.send(
        new PutObjectCommand({
          Bucket: r2Config.bucketName,
          Key: key,
          Body: buffer,
          ContentType: contentType,
        }),
      )

      const finalUrl = r2Config.publicUrl
        ? `${r2Config.publicUrl}/${key}`
        : `/${key}`

      console.log(
        `[storage] Uploaded cover image to Cloudflare R2: ${finalUrl}`,
      )
      return finalUrl
    } catch (error) {
      console.warn(
        `[storage] Failed to upload to Cloudflare R2, falling back to local filesystem: ${
          error instanceof Error ? error.message : String(error)
        }`,
      )
    }
  }

  // Local fallback: save to public/images/digest/${date}/${filename}
  const relativeDir = path.join('images', 'digest', date)
  const absoluteDir = path.join(process.cwd(), 'public', relativeDir)
  const absolutePath = path.join(absoluteDir, filename)

  await mkdir(absoluteDir, { recursive: true })
  await writeFile(absolutePath, buffer)

  return `/${relativeDir.replaceAll(path.sep, '/')}/${filename}`
}
