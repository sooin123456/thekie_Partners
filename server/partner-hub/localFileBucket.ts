import { createHash } from 'node:crypto'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { extname, join, normalize, resolve } from 'node:path'
import type { FileBucket, StoredUpload } from '../../app/features/partner-hub/src/server/fileBucket'

export class LocalFileBucket implements FileBucket {
  private readonly rootDir: string

  constructor(rootDir: string) {
    this.rootDir = rootDir
  }

  async put(input: { fileName: string; content: Uint8Array }): Promise<StoredUpload> {
    const sha256 = createHash('sha256').update(input.content).digest('hex')
    const extension = safeExtension(input.fileName)
    const storageKey = `review-files/${sha256}${extension}`
    const targetPath = join(this.rootDir, storageKey)

    await mkdir(join(this.rootDir, 'review-files'), { recursive: true })
    await writeFile(targetPath, input.content)

    return { storageKey, sha256 }
  }

  async get(storageKey: string): Promise<Uint8Array> {
    return readFile(this.safePath(storageKey))
  }

  async delete(storageKey: string): Promise<void> {
    await rm(this.safePath(storageKey), { force: true })
  }

  private safePath(storageKey: string) {
    const safeKey = normalize(storageKey).replace(/^(\.\.(\/|\\|$))+/, '')
    const filePath = resolve(this.rootDir, safeKey)
    const rootPath = resolve(this.rootDir)
    if (!filePath.startsWith(rootPath)) {
      throw new Error('허용되지 않는 파일 경로입니다.')
    }
    return filePath
  }
}

function safeExtension(fileName: string) {
  const extension = extname(fileName).toLowerCase().replace(/[^.a-z0-9]/g, '')
  return extension || '.bin'
}
