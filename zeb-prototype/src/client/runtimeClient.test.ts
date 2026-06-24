import { describe, expect, it } from 'vitest'
import { createRuntimeApiClient } from './runtimeClient'

describe('runtime API client selection', () => {
  it('uses the live API client when VITE_API_MODE is live', async () => {
    const requests: string[] = []
    const client = createRuntimeApiClient({
      apiMode: 'live',
      baseUrl: 'https://partner.thekie.test',
      transport: async (request) => {
        requests.push(request.url)
        return new Response(JSON.stringify([]), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        })
      },
    })

    await client.listMaterials()

    expect(requests[0]).toBe('https://partner.thekie.test/api/materials')
  })
})
