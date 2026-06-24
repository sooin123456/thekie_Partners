import { describe, expect, it } from 'vitest'
import type { DeleteObjectCommand, GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3'
import { S3PrivateFileBucket, type S3CommandClient } from './s3PrivateFileBucket'

class FakeS3Client implements S3CommandClient {
  readonly commands: Array<{ name: string; input: Record<string, unknown> }> = []
  nextBody?: { transformToByteArray: () => Promise<Uint8Array> }

  async send(command: PutObjectCommand | GetObjectCommand | DeleteObjectCommand) {
    this.commands.push({ name: command.constructor.name, input: command.input as unknown as Record<string, unknown> })
    if (command.constructor.name === 'GetObjectCommand') {
      return { Body: this.nextBody }
    }
    return {}
  }
}

describe('S3PrivateFileBucket', () => {
  it('uploads bytes to a private review-files key with sha256 metadata', async () => {
    const client = new FakeS3Client()
    const bucket = new S3PrivateFileBucket({ bucketName: 'thekie-review-files', client })

    const stored = await bucket.put({
      fileName: '../건축개요.PDF',
      content: Buffer.from('zeb-review-file'),
    })

    expect(stored.storageKey).toMatch(/^review-files\/[a-f0-9]{64}\.pdf$/)
    expect(stored.sha256).toHaveLength(64)
    expect(client.commands[0]).toMatchObject({
      name: 'PutObjectCommand',
      input: {
        Bucket: 'thekie-review-files',
        Key: stored.storageKey,
        Body: Buffer.from('zeb-review-file'),
        ContentType: 'application/pdf',
        ServerSideEncryption: 'AES256',
      },
    })
  })

  it('downloads bytes from the configured private bucket', async () => {
    const client = new FakeS3Client()
    client.nextBody = { transformToByteArray: async () => new TextEncoder().encode('downloaded') }
    const bucket = new S3PrivateFileBucket({ bucketName: 'thekie-review-files', client })

    const content = await bucket.get('review-files/file.pdf')

    expect(new TextDecoder().decode(content)).toBe('downloaded')
    expect(client.commands[0]).toMatchObject({
      name: 'GetObjectCommand',
      input: {
        Bucket: 'thekie-review-files',
        Key: 'review-files/file.pdf',
      },
    })
  })

  it('deletes by private storage key', async () => {
    const client = new FakeS3Client()
    const bucket = new S3PrivateFileBucket({ bucketName: 'thekie-review-files', client })

    await bucket.delete('review-files/file.pdf')

    expect(client.commands[0]).toMatchObject({
      name: 'DeleteObjectCommand',
      input: {
        Bucket: 'thekie-review-files',
        Key: 'review-files/file.pdf',
      },
    })
  })
})
