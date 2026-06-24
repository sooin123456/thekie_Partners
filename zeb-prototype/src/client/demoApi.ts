import { handleApiRequest } from '../server/httpApi'
import { createSeededProductionRuntime } from '../server/seedRuntime'
import { createApiClient } from './apiClient'

export const demoRuntime = createSeededProductionRuntime()

export const demoApiClient = createApiClient({
  baseUrl: 'https://partner.thekie.local',
  transport: (request) => handleApiRequest(demoRuntime, request, {
    fileBucket: {
      put: async ({ fileName, content }) => ({
        storageKey: `demo-review-files/${Date.now()}-${fileName}`,
        sha256: await hashDemoContent(content),
      }),
    },
  }),
})

async function hashDemoContent(content: Uint8Array) {
  let hash = 0
  content.forEach((byte) => {
    hash = (hash * 31 + byte) >>> 0
  })
  return hash.toString(16).padStart(8, '0').repeat(8).slice(0, 64)
}
