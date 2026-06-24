import type { FileBucket } from '../../app/features/partner-hub/src/server/fileBucket'

const preflightContent = 'thekie-private-file-bucket-preflight'

export type PrivateFileBucketPreflightReport = {
  ok: true
  storageKey: string
  sha256: string
}

export async function verifyPrivateFileBucket(bucket: Required<Pick<FileBucket, 'put' | 'get' | 'delete'>>): Promise<PrivateFileBucketPreflightReport> {
  const content = new TextEncoder().encode(preflightContent)
  const stored = await bucket.put({
    fileName: 'thekie-bucket-preflight.txt',
    content,
  })

  try {
    const downloaded = await bucket.get(stored.storageKey)
    if (new TextDecoder().decode(downloaded) !== preflightContent) {
      throw new Error('Private file bucket preflight content mismatch.')
    }
  } finally {
    await bucket.delete(stored.storageKey)
  }

  return {
    ok: true,
    storageKey: stored.storageKey,
    sha256: stored.sha256,
  }
}
