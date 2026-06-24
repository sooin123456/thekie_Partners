import { createApiClient, type ApiClientConfig } from './apiClient'

type ApiClient = ReturnType<typeof createApiClient>

type RuntimeClientConfig = {
  apiMode?: string
  baseUrl?: string
  transport?: ApiClientConfig['transport']
  demoClient?: ApiClient
}

export function createRuntimeApiClient(config: RuntimeClientConfig) {
  if (config.apiMode === 'live') {
    return createApiClient({
      baseUrl: config.baseUrl ?? '',
      transport: config.transport,
    })
  }

  return config.demoClient ?? createLazyDemoApiClient()
}

export const runtimeApiClient = createRuntimeApiClient({
  apiMode: import.meta.env.VITE_API_MODE,
  baseUrl: import.meta.env.VITE_API_BASE_URL,
})

let demoClientPromise: Promise<ApiClient> | null = null

function createLazyDemoApiClient(): ApiClient {
  return new Proxy({}, {
    get(_target, property) {
      return async (...args: unknown[]) => {
        const demoClient = await loadDemoApiClient()
        const method = demoClient[property as keyof ApiClient]
        if (typeof method !== 'function') {
          throw new Error(`지원하지 않는 demo API 메서드입니다: ${String(property)}`)
        }
        return (method as (...methodArgs: unknown[]) => unknown)(...args)
      }
    },
  }) as ApiClient
}

async function loadDemoApiClient(): Promise<ApiClient> {
  demoClientPromise ??= import('./demoApi').then((module) => module.demoApiClient)
  return demoClientPromise
}
