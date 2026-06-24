import { mkdtemp, readFile, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { LocalFileBucket } from './localFileBucket'

describe('local file bucket', () => {
  it('stores upload bytes under a safe storage key and returns sha256', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'thekie-files-'))

    try {
      const bucket = new LocalFileBucket(dir)
      const stored = await bucket.put({
        fileName: '../건축개요.pdf',
        content: Buffer.from('zeb-review-file'),
      })
      const saved = await readFile(join(dir, stored.storageKey), 'utf8')
      const loaded = await bucket.get(stored.storageKey)

      expect(stored.storageKey).toMatch(/^review-files\/[a-f0-9]{64}\.pdf$/)
      expect(stored.sha256).toHaveLength(64)
      expect(saved).toBe('zeb-review-file')
      expect(new TextDecoder().decode(loaded)).toBe('zeb-review-file')
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('deletes stored files by safe storage key', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'thekie-files-'))

    try {
      const bucket = new LocalFileBucket(dir)
      const stored = await bucket.put({
        fileName: '건축개요.pdf',
        content: Buffer.from('delete-me'),
      })

      await bucket.delete(stored.storageKey)

      await expect(stat(join(dir, stored.storageKey))).rejects.toThrow()
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })
})
