import { pathToFileURL } from 'node:url'
import { runDatabaseMigrationCli } from './databaseMigrationCli'
import { runEmailProviderPreflightCli } from './emailProviderPreflightCli'
import { runPrivateFileBucketPreflightCli } from './privateFileBucketPreflightCli'
import { createProductionEnvReport } from './productionEnvCli'
import { formatRuntimeDoctorReport } from './runtimeDoctor'
import { formatProductionLaunchGateReport, runProductionLaunchGate } from './productionLaunchGate'

export async function runProductionLaunchGateCli(env = process.env) {
  return runProductionLaunchGate([
    {
      name: 'Production runtime env',
      run: async () => {
        const report = createProductionEnvReport(undefined, env)
        console.log(formatRuntimeDoctorReport(report))
        if (!report.ok) throw new Error('Production runtime env is incomplete or contains placeholders.')
      },
    },
    { name: 'Production database migration', run: async () => { await runDatabaseMigrationCli(env) } },
    { name: 'Private file bucket preflight', run: async () => { await runPrivateFileBucketPreflightCli(env) } },
    { name: 'Email provider preflight', run: async () => { await runEmailProviderPreflightCli(env) } },
  ])
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  runProductionLaunchGateCli()
    .then((report) => {
      console.log(formatProductionLaunchGateReport(report))
      process.exitCode = report.ok ? 0 : 1
    })
    .catch((error) => {
      console.error(error instanceof Error ? error.message : 'Production launch gate failed.')
      process.exitCode = 1
    })
}
