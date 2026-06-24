import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

export type MigrationDatabaseClient = {
  query: <T extends Record<string, unknown> = Record<string, unknown>>(text: string) => Promise<{ rows: T[] }>
}

type RuntimeSnapshotProbe = {
  table_name: string | null
}

export function createProductionDatabaseMigrationSql() {
  return readFileSync(resolve(process.cwd(), 'docs/partner-hub/architecture/database-schema.sql'), 'utf8')
}

export async function migrateProductionDatabase(client: MigrationDatabaseClient, schemaSql = createProductionDatabaseMigrationSql()) {
  await client.query('begin')
  try {
    await client.query(schemaSql)
    await client.query('commit')
  } catch (error) {
    await client.query('rollback')
    throw error
  }

  const result = await client.query<RuntimeSnapshotProbe>("select to_regclass('public.runtime_snapshots') as table_name")
  if (result.rows[0]?.table_name !== 'runtime_snapshots') {
    throw new Error('Production database migration did not create runtime_snapshots.')
  }
}
