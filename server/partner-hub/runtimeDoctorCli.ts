import { pathToFileURL } from 'node:url'
import { createRuntimeDoctorReport, formatRuntimeDoctorReport } from './runtimeDoctor'

export function runRuntimeDoctorCli(env = process.env): number {
  const report = createRuntimeDoctorReport(env)
  console.log(formatRuntimeDoctorReport(report))
  return report.ok ? 0 : 1
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  process.exitCode = runRuntimeDoctorCli()
}
