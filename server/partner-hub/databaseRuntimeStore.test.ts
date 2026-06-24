import { describe, expect, it } from 'vitest'
import { createProductionRuntime } from '../../app/features/partner-hub/src/server/productionWorkflow'
import type { ProductionRuntime } from '../../app/features/partner-hub/src/server/productionTypes'
import { DatabaseRuntimeStore, type DatabaseClient } from './databaseRuntimeStore'

class FakeDatabaseClient implements DatabaseClient {
  readonly calls: Array<{ text: string; values?: unknown[] }> = []
  nextRows: Array<Record<string, unknown>> = []

  async query<T extends Record<string, unknown> = Record<string, unknown>>(text: string, values?: unknown[]) {
    this.calls.push({ text, values })
    return { rows: this.nextRows as T[] }
  }
}

describe('DatabaseRuntimeStore', () => {
  it('returns undefined when the runtime snapshot does not exist', async () => {
    const client = new FakeDatabaseClient()
    const store = new DatabaseRuntimeStore(client)

    await expect(store.load()).resolves.toBeUndefined()
    expect(client.calls[0]?.text).toContain('from runtime_snapshots')
  })

  it('loads the runtime payload from the launch snapshot row', async () => {
    const runtime = createProductionRuntime()
    const client = new FakeDatabaseClient()
    client.nextRows = [{ payload: runtime }]
    const store = new DatabaseRuntimeStore(client)

    await expect(store.load()).resolves.toEqual(runtime)
  })

  it('upserts a cloned runtime snapshot for the launch key', async () => {
    const runtime = createProductionRuntime()
    const client = new FakeDatabaseClient()
    const store = new DatabaseRuntimeStore(client)

    await store.save(runtime)
    runtime.partners = []

    const saveCall = client.calls[0]
    expect(saveCall?.text).toContain('insert into runtime_snapshots')
    expect(saveCall?.text).toContain('on conflict')
    expect(saveCall?.values?.[0]).toBe('launch')
    expect((saveCall?.values?.[1] as ProductionRuntime).partners).toHaveLength(2)
  })
})
