import type { ProductionRuntime } from '../../app/features/partner-hub/src/server/productionWorkflow'
import { cloneProductionRuntime } from '../../app/features/partner-hub/src/server/seedRuntime'
import type { RuntimeStore } from '../../app/features/partner-hub/src/server/persistentApi'

export type DatabaseClient = {
  query: <T extends Record<string, unknown> = Record<string, unknown>>(
    text: string,
    values?: unknown[],
  ) => Promise<{ rows: T[] }>
}

type RuntimeSnapshotRow = {
  payload: ProductionRuntime
}

const launchRuntimeKey = 'launch'

export class DatabaseRuntimeStore implements RuntimeStore {
  private readonly client: DatabaseClient

  constructor(client: DatabaseClient) {
    this.client = client
  }

  async load(): Promise<ProductionRuntime | undefined> {
    const result = await this.client.query<RuntimeSnapshotRow>(
      'select payload from runtime_snapshots where runtime_key = $1 limit 1',
      [launchRuntimeKey],
    )

    return result.rows[0]?.payload
  }

  async save(runtime: ProductionRuntime): Promise<void> {
    await this.client.query(
      `
        insert into runtime_snapshots (runtime_key, payload, updated_at)
        values ($1, $2, now())
        on conflict (runtime_key)
        do update set payload = excluded.payload, updated_at = now()
      `,
      [launchRuntimeKey, cloneProductionRuntime(runtime)],
    )
  }
}
