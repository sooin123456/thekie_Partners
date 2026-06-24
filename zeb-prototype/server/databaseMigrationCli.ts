import { pathToFileURL } from 'node:url'
import { Client } from 'pg'
import { migrateProductionDatabase } from './databaseMigration'
import { resolveRuntimeConfig, validateRuntimeConfig } from './runtimeConfig'

export async function runDatabaseMigrationCli(env = process.env) {
  const config = resolveRuntimeConfig({
    ...env,
    THEKIE_RUNTIME_MODE: 'production',
  })
  const validation = validateRuntimeConfig(config)
  if (!validation.ok) {
    throw new Error(`Cannot migrate production database until runtime env is valid: ${validation.missing.join(', ')}`)
  }

  const client = new Client({ connectionString: config.databaseUrl })
  await client.connect()
  try {
    await migrateProductionDatabase(client)
  } finally {
    await client.end()
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  runDatabaseMigrationCli()
    .then(() => {
      console.log('Production database schema is ready.')
    })
    .catch((error) => {
      console.error(error instanceof Error ? error.message : 'Production database migration failed.')
      process.exitCode = 1
    })
}
