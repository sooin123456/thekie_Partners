import { describe, expect, it } from 'vitest'
import { createThekieServer } from './nodeServer'
import { resolveRuntimeConfig, validateRuntimeConfig } from './runtimeConfig'

describe('runtime configuration', () => {
  it('allows rehearsal mode to run with local file and console adapters', () => {
    const config = resolveRuntimeConfig({
      PORT: '4190',
      THEKIE_RUNTIME_MODE: 'rehearsal',
      THEKIE_RUNTIME_STORE: '.thekie/test-runtime.json',
      THEKIE_FILE_BUCKET_PATH: '.thekie/test-files',
    })

    expect(config.mode).toBe('rehearsal')
    expect(config.port).toBe(4190)
    expect(config.runtimeStorePath).toContain('test-runtime.json')
    expect(validateRuntimeConfig(config)).toEqual({ ok: true, missing: [] })
  })

  it('blocks production startup when durable storage and email settings are missing', () => {
    const config = resolveRuntimeConfig({
      THEKIE_RUNTIME_MODE: 'production',
      THEKIE_SESSION_SECRET: 'short',
    })

    expect(validateRuntimeConfig(config)).toEqual({
      ok: false,
      missing: [
        'THEKIE_DATABASE_URL',
        'THEKIE_SESSION_SECRET',
        'THEKIE_FILE_BUCKET',
        'THEKIE_FILE_BUCKET_REGION',
        'THEKIE_FILE_BUCKET_ACCESS_KEY_ID',
        'THEKIE_FILE_BUCKET_SECRET_ACCESS_KEY',
        'THEKIE_EMAIL_FROM',
        'THEKIE_EMAIL_PROVIDER',
        'THEKIE_EMAIL_API_KEY',
      ],
    })
  })

  it('accepts production mode when every launch-critical setting is present', () => {
    const config = resolveRuntimeConfig({
      THEKIE_RUNTIME_MODE: 'production',
      THEKIE_DATABASE_URL: 'postgres://user:pass@db.example.com:5432/thekie',
      THEKIE_SESSION_SECRET: '0123456789abcdef0123456789abcdef',
      THEKIE_FILE_BUCKET: 'thekie-review-files',
      THEKIE_FILE_BUCKET_REGION: 'ap-northeast-2',
      THEKIE_FILE_BUCKET_ACCESS_KEY_ID: 'access-key',
      THEKIE_FILE_BUCKET_SECRET_ACCESS_KEY: 'secret-key',
      THEKIE_EMAIL_FROM: 'THEKIE <no-reply@thekie.co.kr>',
      THEKIE_EMAIL_PROVIDER: 'resend',
      THEKIE_EMAIL_API_KEY: 're_0123456789abcdef',
    })

    expect(validateRuntimeConfig(config)).toEqual({ ok: true, missing: [] })
  })

  it('rejects unsupported production email providers', () => {
    const config = resolveRuntimeConfig({
      THEKIE_RUNTIME_MODE: 'production',
      THEKIE_DATABASE_URL: 'postgres://user:pass@db.example.com:5432/thekie',
      THEKIE_SESSION_SECRET: '0123456789abcdef0123456789abcdef',
      THEKIE_FILE_BUCKET: 'thekie-review-files',
      THEKIE_FILE_BUCKET_REGION: 'ap-northeast-2',
      THEKIE_FILE_BUCKET_ACCESS_KEY_ID: 'access-key',
      THEKIE_FILE_BUCKET_SECRET_ACCESS_KEY: 'secret-key',
      THEKIE_EMAIL_FROM: 'THEKIE <no-reply@thekie.co.kr>',
      THEKIE_EMAIL_PROVIDER: 'smtp',
      THEKIE_EMAIL_API_KEY: 'smtp-key',
    })

    expect(validateRuntimeConfig(config)).toEqual({
      ok: false,
      missing: ['THEKIE_EMAIL_PROVIDER=resend'],
    })
  })

  it('rejects placeholder production values from the env example', () => {
    const config = resolveRuntimeConfig({
      THEKIE_RUNTIME_MODE: 'production',
      THEKIE_DATABASE_URL: 'postgres://USER:PASSWORD@HOST:5432/DATABASE?sslmode=require',
      THEKIE_SESSION_SECRET: 'replace-with-at-least-32-random-characters',
      THEKIE_FILE_BUCKET: 'thekie-private-review-files',
      THEKIE_FILE_BUCKET_REGION: 'ap-northeast-2',
      THEKIE_FILE_BUCKET_ACCESS_KEY_ID: 'replace-with-private-bucket-access-key',
      THEKIE_FILE_BUCKET_SECRET_ACCESS_KEY: 'replace-with-private-bucket-secret-key',
      THEKIE_EMAIL_FROM: 'THEKIE Partner Hub <no-reply@example.com>',
      THEKIE_EMAIL_PROVIDER: 'resend',
      THEKIE_EMAIL_API_KEY: 'replace-with-resend-api-key',
    })

    expect(validateRuntimeConfig(config)).toEqual({
      ok: false,
      missing: [
        'THEKIE_DATABASE_URL',
        'THEKIE_SESSION_SECRET',
        'THEKIE_FILE_BUCKET_ACCESS_KEY_ID',
        'THEKIE_FILE_BUCKET_SECRET_ACCESS_KEY',
        'THEKIE_EMAIL_FROM',
        'THEKIE_EMAIL_API_KEY',
      ],
    })
  })

  it('prevents server creation in production mode until launch-critical settings exist', () => {
    const config = resolveRuntimeConfig({
      THEKIE_RUNTIME_MODE: 'production',
    })

    expect(() => createThekieServer(config)).toThrow(
      'Production runtime configuration is incomplete: THEKIE_DATABASE_URL',
    )
  })
})
