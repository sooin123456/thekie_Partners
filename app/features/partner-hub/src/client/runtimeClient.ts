import { createApiClient, type ApiClientConfig } from './apiClient'
import { demoApiClient } from './demoApi'

type RuntimeClientConfig = {
  apiMode?: string
  baseUrl?: string
  transport?: ApiClientConfig['transport']
}

export function createRuntimeApiClient(config: RuntimeClientConfig) {
  if (config.apiMode === 'live') {
    return createApiClient({
      baseUrl: config.baseUrl ?? '',
      transport: config.transport,
    })
  }

  return demoApiClient
}

export const runtimeApiClient = createRuntimeApiClient({
  apiMode: import.meta.env.VITE_API_MODE,
  baseUrl: import.meta.env.VITE_API_BASE_URL,
})
