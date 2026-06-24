import { pathToFileURL } from 'node:url'
import { createFileBucket } from './nodeServer'
import { verifyPrivateFileBucket } from './privateFileBucketPreflight'
import { resolveRuntimeConfig, validateRuntimeConfig } from './runtimeConfig'

export async function runPrivateFileBucketPreflightCli(env = process.env) {
  const config = resolveRuntimeConfig({
    ...env,
    THEKIE_RUNTIME_MODE: 'production',
  })
  const validation = validateRuntimeConfig(config)
  if (!validation.ok) {
    throw new Error(`Cannot verify private file bucket until runtime env is valid: ${validation.missing.join(', ')}`)
  }

  const bucket = createFileBucket(config)
  if (!bucket.get || !bucket.delete) {
    throw new Error('Private file bucket adapter must support get and delete.')
  }

  return verifyPrivateFileBucket({
    put: bucket.put,
    get: bucket.get,
    delete: bucket.delete,
  })
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  runPrivateFileBucketPreflightCli()
    .then((report) => {
      console.log(`Private file bucket preflight OK: ${report.storageKey}`)
    })
    .catch((error) => {
      console.error(error instanceof Error ? error.message : 'Private file bucket preflight failed.')
      process.exitCode = 1
    })
}
