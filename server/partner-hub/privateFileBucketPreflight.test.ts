import { describe, expect, it } from 'vitest'
import { verifyPrivateFileBucket } from './privateFileBucketPreflight'
import type { FileBucket, StoredUpload } from '../../app/features/partner-hub/src/server/fileBucket'

class FakeFileBucket implements FileBucket {
  readonly actions: string[] = []
  stored?: Uint8Array

  async put(input: { fileName: string; content: Uint8Array }): Promise<StoredUpload> {
    this.actions.push(`put:${input.fileName}:${new TextDecoder().decode(input.content)}`)
    this.stored = input.content
    return { storageKey: 'review-files/preflight.txt', sha256: 'a'.repeat(64) }
  }

  async get(storageKey: string): Promise<Uint8Array> {
    this.actions.push(`get:${storageKey}`)
    return this.stored ?? new Uint8Array()
  }

  async delete(storageKey: string): Promise<void> {
    this.actions.push(`delete:${storageKey}`)
  }
}

describe('private file bucket preflight', () => {
  it('uploads, downloads, verifies, and deletes a tiny review file', async () => {
    const bucket = new FakeFileBucket()

    const report = await verifyPrivateFileBucket(bucket)

    expect(report).toEqual({
      ok: true,
      storageKey: 'review-files/preflight.txt',
      sha256: 'a'.repeat(64),
    })
    expect(bucket.actions).toEqual([
      'put:thekie-bucket-preflight.txt:thekie-private-file-bucket-preflight',
      'get:review-files/preflight.txt',
      'delete:review-files/preflight.txt',
    ])
  })

  it('fails when the bucket cannot download uploaded bytes', async () => {
    const bucket = new FakeFileBucket()
    bucket.get = async (storageKey: string) => {
      bucket.actions.push(`get:${storageKey}`)
      return new TextEncoder().encode('wrong-content')
    }

    await expect(verifyPrivateFileBucket(bucket)).rejects.toThrow('Private file bucket preflight content mismatch.')
  })
})
