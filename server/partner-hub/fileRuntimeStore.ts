import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import type { ProductionRuntime } from '../../app/features/partner-hub/src/server/productionWorkflow'
import { cloneProductionRuntime } from '../../app/features/partner-hub/src/server/seedRuntime'
import type { RuntimeStore } from '../../app/features/partner-hub/src/server/persistentApi'

export class FileRuntimeStore implements RuntimeStore {
  private readonly filePath: string

  constructor(filePath: string) {
    this.filePath = filePath
  }

  async load(): Promise<ProductionRuntime | undefined> {
    try {
      const raw = await readFile(this.filePath, 'utf8')
      return JSON.parse(raw) as ProductionRuntime
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return undefined
      throw error
    }
  }

  async save(runtime: ProductionRuntime): Promise<void> {
    await mkdir(dirname(this.filePath), { recursive: true })
    await writeFile(this.filePath, `${JSON.stringify(cloneProductionRuntime(runtime), null, 2)}\n`, 'utf8')
  }
}
