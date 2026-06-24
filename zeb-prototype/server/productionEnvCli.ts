import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { createRuntimeDoctorReport, formatRuntimeDoctorReport } from './runtimeDoctor'

type Env = Record<string, string | undefined>

export function parseEnvFile(content: string): Env {
  return Object.fromEntries(
    content
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith('#'))
      .map((line) => {
        const separatorIndex = line.indexOf('=')
        if (separatorIndex === -1) return [line, '']
        const key = line.slice(0, separatorIndex).trim()
        const value = line.slice(separatorIndex + 1).trim()
        return [key, value]
      }),
  )
}

export function createProductionEnvReport(filePath?: string, env: Env = process.env) {
  const fileEnv = filePath ? parseEnvFile(readFileSync(filePath, 'utf8')) : {}
  return createRuntimeDoctorReport({
    ...env,
    ...fileEnv,
    THEKIE_RUNTIME_MODE: 'production',
  })
}

export function runProductionEnvCli(argv = process.argv) {
  const report = createProductionEnvReport(argv[2])
  console.log(formatRuntimeDoctorReport(report))
  return report.ok ? 0 : 1
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  process.exitCode = runProductionEnvCli()
}
