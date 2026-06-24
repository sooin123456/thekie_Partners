import { resolveRuntimeConfig, validateRuntimeConfig } from './runtimeConfig'
import type { RuntimeDoctorCheck, RuntimeDoctorReport } from '../../app/features/partner-hub/src/types/runtimeDoctor'
export type { RuntimeDoctorCheck, RuntimeDoctorReport } from '../../app/features/partner-hub/src/types/runtimeDoctor'

type Env = Record<string, string | undefined>

export function createRuntimeDoctorReport(env: Env = process.env): RuntimeDoctorReport {
  const config = resolveRuntimeConfig(env)
  const validation = validateRuntimeConfig(config)
  const checks: RuntimeDoctorCheck[] = [
    {
      name: config.mode === 'production' ? 'Production runtime configuration' : 'Rehearsal runtime configuration',
      ok: validation.ok,
      detail: validation.ok
        ? config.mode === 'production'
          ? 'All required production settings are present.'
          : 'Local file-backed rehearsal runtime is ready.'
        : `Missing or invalid: ${validation.missing.join(', ')}`,
    },
  ]

  if (config.mode === 'production' && validation.ok) {
    checks.push(
      { name: 'Database adapter', ok: true, detail: 'PostgreSQL runtime snapshot storage selected.' },
      { name: 'File bucket adapter', ok: true, detail: 'S3-compatible private file storage selected.' },
      { name: 'Email adapter', ok: true, detail: 'Resend email dispatch selected.' },
    )
  }

  return {
    ok: checks.every((check) => check.ok),
    mode: config.mode,
    checks,
  }
}

export function formatRuntimeDoctorReport(report: RuntimeDoctorReport): string {
  const headline = `THEKIE Runtime Doctor: ${report.ok ? 'OK' : 'BLOCKED'} (${report.mode})`
  const checks = report.checks.map((check) => {
    const status = check.ok ? 'ok' : 'fail'
    return `[${status}] ${check.name} - ${check.detail}`
  })

  return [headline, ...checks].join('\n')
}
