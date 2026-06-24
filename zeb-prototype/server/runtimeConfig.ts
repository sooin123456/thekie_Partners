import { resolve } from 'node:path'

export type RuntimeMode = 'rehearsal' | 'production'

export type RuntimeConfig = {
  mode: RuntimeMode
  port: number
  runtimeStorePath: string
  fileBucketPath: string
  databaseUrl?: string
  sessionSecret?: string
  fileBucket?: string
  fileBucketRegion?: string
  fileBucketEndpoint?: string
  fileBucketAccessKeyId?: string
  fileBucketSecretAccessKey?: string
  emailFrom?: string
  emailProvider?: string
  emailApiKey?: string
  emailPreflightTo?: string
}

type Env = Record<string, string | undefined>

const defaultPort = 4173
const minSessionSecretLength = 32

export function resolveRuntimeConfig(env: Env = process.env): RuntimeConfig {
  const mode = env.THEKIE_RUNTIME_MODE === 'production' ? 'production' : 'rehearsal'

  return {
    mode,
    port: Number(env.PORT ?? defaultPort),
    runtimeStorePath: resolve(process.cwd(), env.THEKIE_RUNTIME_STORE ?? '.thekie/runtime.json'),
    fileBucketPath: resolve(process.cwd(), env.THEKIE_FILE_BUCKET_PATH ?? '.thekie/private-files'),
    databaseUrl: clean(env.THEKIE_DATABASE_URL),
    sessionSecret: clean(env.THEKIE_SESSION_SECRET),
    fileBucket: clean(env.THEKIE_FILE_BUCKET),
    fileBucketRegion: clean(env.THEKIE_FILE_BUCKET_REGION),
    fileBucketEndpoint: clean(env.THEKIE_FILE_BUCKET_ENDPOINT),
    fileBucketAccessKeyId: clean(env.THEKIE_FILE_BUCKET_ACCESS_KEY_ID),
    fileBucketSecretAccessKey: clean(env.THEKIE_FILE_BUCKET_SECRET_ACCESS_KEY),
    emailFrom: clean(env.THEKIE_EMAIL_FROM),
    emailProvider: clean(env.THEKIE_EMAIL_PROVIDER),
    emailApiKey: clean(env.THEKIE_EMAIL_API_KEY),
    emailPreflightTo: clean(env.THEKIE_EMAIL_PREFLIGHT_TO),
  }
}

export function validateRuntimeConfig(config: RuntimeConfig): { ok: boolean; missing: string[] } {
  if (config.mode !== 'production') {
    return { ok: true, missing: [] }
  }

  const missing = [
    isRealValue(config.databaseUrl) && !hasAnyPlaceholder(config.databaseUrl, ['USER', 'PASSWORD', 'HOST', 'DATABASE']) ? '' : 'THEKIE_DATABASE_URL',
    isRealValue(config.sessionSecret) && config.sessionSecret.length >= minSessionSecretLength ? '' : 'THEKIE_SESSION_SECRET',
    config.fileBucket ? '' : 'THEKIE_FILE_BUCKET',
    config.fileBucketRegion ? '' : 'THEKIE_FILE_BUCKET_REGION',
    isRealValue(config.fileBucketAccessKeyId) ? '' : 'THEKIE_FILE_BUCKET_ACCESS_KEY_ID',
    isRealValue(config.fileBucketSecretAccessKey) ? '' : 'THEKIE_FILE_BUCKET_SECRET_ACCESS_KEY',
    isRealValue(config.emailFrom) && !config.emailFrom.includes('example.com') ? '' : 'THEKIE_EMAIL_FROM',
    !config.emailProvider
      ? 'THEKIE_EMAIL_PROVIDER'
      : config.emailProvider === 'resend'
        ? ''
        : 'THEKIE_EMAIL_PROVIDER=resend',
    isRealValue(config.emailApiKey) ? '' : 'THEKIE_EMAIL_API_KEY',
  ].filter(Boolean)

  return { ok: missing.length === 0, missing }
}

export function assertRuntimeConfig(config: RuntimeConfig): void {
  const validation = validateRuntimeConfig(config)
  if (!validation.ok) {
    throw new Error(`Production runtime configuration is incomplete: ${validation.missing.join(', ')}`)
  }
}

function clean(value: string | undefined): string | undefined {
  const trimmed = value?.trim()
  return trimmed ? trimmed : undefined
}

function isRealValue(value: string | undefined): value is string {
  return Boolean(value && !value.includes('replace-with'))
}

function hasAnyPlaceholder(value: string, placeholders: string[]) {
  return placeholders.some((placeholder) => value.includes(placeholder))
}
