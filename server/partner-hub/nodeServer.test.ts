import { describe, expect, it } from 'vitest'
import { DatabaseRuntimeStore, type DatabaseClient } from './databaseRuntimeStore'
import { FileRuntimeStore } from './fileRuntimeStore'
import { createEmailSender, createFileBucket, createRuntimeStore } from './nodeServer'
import { resolveRuntimeConfig } from './runtimeConfig'
import { ConsoleEmailSender } from './consoleEmailSender'
import { ProviderEmailSender } from './providerEmailSender'
import { LocalFileBucket } from './localFileBucket'
import { S3PrivateFileBucket } from './s3PrivateFileBucket'

const fakeDatabaseClient: DatabaseClient = {
  async query() {
    return { rows: [] }
  },
}

describe('node server runtime store selection', () => {
  it('uses file-backed storage in rehearsal mode', () => {
    const config = resolveRuntimeConfig({
      THEKIE_RUNTIME_MODE: 'rehearsal',
      THEKIE_RUNTIME_STORE: '.thekie/rehearsal.json',
    })

    expect(createRuntimeStore(config)).toBeInstanceOf(FileRuntimeStore)
  })

  it('uses database-backed storage in production mode', () => {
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

    expect(createRuntimeStore(config, fakeDatabaseClient)).toBeInstanceOf(DatabaseRuntimeStore)
  })
})

describe('node server email sender selection', () => {
  it('uses console email in rehearsal mode', () => {
    const config = resolveRuntimeConfig({
      THEKIE_RUNTIME_MODE: 'rehearsal',
    })

    expect(createEmailSender(config)).toBeInstanceOf(ConsoleEmailSender)
  })

  it('uses provider email in production mode', () => {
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

    expect(createEmailSender(config)).toBeInstanceOf(ProviderEmailSender)
  })
})

describe('node server file bucket selection', () => {
  it('uses local private file storage in rehearsal mode', () => {
    const config = resolveRuntimeConfig({
      THEKIE_RUNTIME_MODE: 'rehearsal',
      THEKIE_FILE_BUCKET_PATH: '.thekie/rehearsal-files',
    })

    expect(createFileBucket(config)).toBeInstanceOf(LocalFileBucket)
  })

  it('uses S3 private file storage in production mode', () => {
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

    expect(createFileBucket(config)).toBeInstanceOf(S3PrivateFileBucket)
  })
})
