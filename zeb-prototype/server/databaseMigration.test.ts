import { describe, expect, it } from 'vitest'
import { createProductionDatabaseMigrationSql, migrateProductionDatabase, type MigrationDatabaseClient } from './databaseMigration'

class FakeMigrationClient implements MigrationDatabaseClient {
  readonly calls: string[] = []

  async query<T extends Record<string, unknown> = Record<string, unknown>>(text: string): Promise<{ rows: T[] }> {
    this.calls.push(text)
    if (text.includes("to_regclass('public.runtime_snapshots')")) {
      return { rows: [{ table_name: 'runtime_snapshots' } as unknown as T] }
    }
    return { rows: [] }
  }
}

describe('production database migration', () => {
  it('wraps the schema in a transaction and verifies runtime_snapshots exists', async () => {
    const client = new FakeMigrationClient()

    await migrateProductionDatabase(client, 'create table runtime_snapshots (runtime_key text primary key);')

    expect(client.calls).toEqual([
      'begin',
      'create table runtime_snapshots (runtime_key text primary key);',
      'commit',
      "select to_regclass('public.runtime_snapshots') as table_name",
    ])
  })

  it('rolls back when schema application fails', async () => {
    const client = new FakeMigrationClient()
    client.query = async (text: string) => {
      client.calls.push(text)
      if (text.includes('create table')) throw new Error('schema failed')
      return { rows: [] }
    }

    await expect(migrateProductionDatabase(client, 'create table runtime_snapshots (runtime_key text primary key);')).rejects.toThrow('schema failed')
    expect(client.calls).toEqual([
      'begin',
      'create table runtime_snapshots (runtime_key text primary key);',
      'rollback',
    ])
  })

  it('loads the production schema sql used by the CLI', () => {
    const schemaSql = createProductionDatabaseMigrationSql()

    expect(schemaSql).toContain('create table runtime_snapshots')
    expect(schemaSql).toContain('create index idx_audit_logs_target')
  })
})
