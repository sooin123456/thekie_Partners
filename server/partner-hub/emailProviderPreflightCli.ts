import { pathToFileURL } from 'node:url'
import { createEmailSender } from './nodeServer'
import { verifyEmailProvider } from './emailProviderPreflight'
import { resolveRuntimeConfig, validateRuntimeConfig } from './runtimeConfig'

export async function runEmailProviderPreflightCli(env = process.env) {
  const config = resolveRuntimeConfig({
    ...env,
    THEKIE_RUNTIME_MODE: 'production',
  })
  const validation = validateRuntimeConfig(config)
  if (!validation.ok) {
    throw new Error(`Cannot verify email provider until runtime env is valid: ${validation.missing.join(', ')}`)
  }

  return verifyEmailProvider(createEmailSender(config), config.emailPreflightTo ?? '')
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  runEmailProviderPreflightCli()
    .then((report) => {
      console.log(`Email provider preflight OK: ${report.providerMessageId}`)
    })
    .catch((error) => {
      console.error(error instanceof Error ? error.message : 'Email provider preflight failed.')
      process.exitCode = 1
    })
}
