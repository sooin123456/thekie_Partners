import { describe, expect, it } from 'vitest'
import { createRuntimeDoctorReport, formatRuntimeDoctorReport } from './runtimeDoctor'

const productionEnv = {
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
}

describe('runtime doctor', () => {
  it('reports production launch blockers from runtime validation', () => {
    const report = createRuntimeDoctorReport({
      THEKIE_RUNTIME_MODE: 'production',
      THEKIE_SESSION_SECRET: 'short',
    })

    expect(report.ok).toBe(false)
    expect(report.mode).toBe('production')
    expect(report.checks[0]).toMatchObject({
      name: 'Production runtime configuration',
      ok: false,
    })
    expect(report.checks[0]?.detail).toContain('THEKIE_DATABASE_URL')
    expect(report.checks[0]?.detail).toContain('THEKIE_SESSION_SECRET')
    expect(report.checks[0]?.detail).toContain('THEKIE_FILE_BUCKET_SECRET_ACCESS_KEY')
  })

  it('reports ready adapters when production configuration is complete', () => {
    const report = createRuntimeDoctorReport(productionEnv)

    expect(report.ok).toBe(true)
    expect(report.checks).toEqual([
      { name: 'Production runtime configuration', ok: true, detail: 'All required production settings are present.' },
      { name: 'Database adapter', ok: true, detail: 'PostgreSQL runtime snapshot storage selected.' },
      { name: 'File bucket adapter', ok: true, detail: 'S3-compatible private file storage selected.' },
      { name: 'Email adapter', ok: true, detail: 'Resend email dispatch selected.' },
    ])
  })

  it('formats the report for CLI output', () => {
    const output = formatRuntimeDoctorReport(createRuntimeDoctorReport(productionEnv))

    expect(output).toContain('THEKIE Runtime Doctor: OK')
    expect(output).toContain('[ok] Database adapter - PostgreSQL runtime snapshot storage selected.')
  })

  it('describes rehearsal mode separately from production checks', () => {
    const report = createRuntimeDoctorReport({})

    expect(report).toMatchObject({
      ok: true,
      mode: 'rehearsal',
      checks: [
        {
          name: 'Rehearsal runtime configuration',
          ok: true,
          detail: 'Local file-backed rehearsal runtime is ready.',
        },
      ],
    })
  })
})
