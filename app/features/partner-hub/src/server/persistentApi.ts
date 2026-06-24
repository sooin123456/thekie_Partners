import { handleApiRequest } from './httpApi'
import type { EmailSender } from './productionEmailWorkflow'
import type { ProductionRuntime } from './productionTypes'
import type { FileBucket } from './fileBucket'
import type { RuntimeDoctorReport } from '../types/runtimeDoctor'

export type RuntimeStore = {
  load: () => ProductionRuntime | undefined | Promise<ProductionRuntime | undefined>
  save: (runtime: ProductionRuntime) => void | Promise<void>
}

export async function handlePersistentApiRequest(
  store: RuntimeStore,
  createRuntime: () => ProductionRuntime,
  request: Request,
  options: { fileBucket?: FileBucket; emailSender?: EmailSender; runtimeDoctor?: () => RuntimeDoctorReport } = {},
): Promise<Response> {
  const runtime = await store.load() ?? createRuntime()
  const auditLogCountBeforeRequest = runtime.auditLogs.length
  const response = await handleApiRequest(runtime, request, options)

  if ((response.ok && request.method !== 'GET') || runtime.auditLogs.length > auditLogCountBeforeRequest) {
    await store.save(runtime)
  }

  return response
}
