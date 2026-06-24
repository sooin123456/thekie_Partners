import { createHash } from 'node:crypto'
import { extname } from 'node:path'
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3'
import type { FileBucket, StoredUpload } from '../../app/features/partner-hub/src/server/fileBucket'

export type S3CommandClient = {
  send: (command: PutObjectCommand | GetObjectCommand | DeleteObjectCommand) => Promise<{ Body?: unknown }>
}

export type S3PrivateFileBucketConfig = {
  bucketName: string
  client: S3CommandClient
}

export class S3PrivateFileBucket implements FileBucket {
  private readonly bucketName: string
  private readonly client: S3CommandClient

  constructor(config: S3PrivateFileBucketConfig) {
    this.bucketName = config.bucketName
    this.client = config.client
  }

  async put(input: { fileName: string; content: Uint8Array }): Promise<StoredUpload> {
    const body = Buffer.from(input.content)
    const sha256 = createHash('sha256').update(body).digest('hex')
    const extension = safeExtension(input.fileName)
    const storageKey = `review-files/${sha256}${extension}`

    await this.client.send(new PutObjectCommand({
      Bucket: this.bucketName,
      Key: storageKey,
      Body: body,
      ContentType: contentType(extension),
      ServerSideEncryption: 'AES256',
    }))

    return { storageKey, sha256 }
  }

  async get(storageKey: string): Promise<Uint8Array> {
    const result = await this.client.send(new GetObjectCommand({
      Bucket: this.bucketName,
      Key: safeStorageKey(storageKey),
    }))
    const body = result.Body
    if (!body || typeof body !== 'object' || !('transformToByteArray' in body)) {
      throw new Error('파일 내용을 읽을 수 없습니다.')
    }
    return (body as { transformToByteArray: () => Promise<Uint8Array> }).transformToByteArray()
  }

  async delete(storageKey: string): Promise<void> {
    await this.client.send(new DeleteObjectCommand({
      Bucket: this.bucketName,
      Key: safeStorageKey(storageKey),
    }))
  }
}

function safeExtension(fileName: string) {
  const extension = extname(fileName).toLowerCase().replace(/[^.a-z0-9]/g, '')
  return extension || '.bin'
}

function safeStorageKey(storageKey: string) {
  const trimmed = storageKey.replace(/^\/+/, '')
  if (!trimmed.startsWith('review-files/') || trimmed.includes('..')) {
    throw new Error('허용되지 않는 파일 경로입니다.')
  }
  return trimmed
}

function contentType(extension: string) {
  if (extension === '.pdf') return 'application/pdf'
  if (extension === '.png') return 'image/png'
  if (extension === '.jpg' || extension === '.jpeg') return 'image/jpeg'
  if (extension === '.xlsx') return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  if (extension === '.xls') return 'application/vnd.ms-excel'
  if (extension === '.docx') return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  if (extension === '.hwp') return 'application/x-hwp'
  return 'application/octet-stream'
}
