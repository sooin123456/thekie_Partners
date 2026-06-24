import type { IncomingMessage, ServerResponse } from 'node:http'
import { Buffer } from 'node:buffer'
import { handlePersistentApiRequest } from '../app/features/partner-hub/src/server/persistentApi'
import { createSeededProductionRuntime } from '../app/features/partner-hub/src/server/seedRuntime'
import { createRuntimeDoctorReport } from '../server/partner-hub/runtimeDoctor'
import { createEmailSender, createFileBucket, createRuntimeStore } from '../server/partner-hub/nodeServer'
import { resolveRuntimeConfig } from '../server/partner-hub/runtimeConfig'

const runtimeConfig = resolveRuntimeConfig()
const runtimeStore = createRuntimeStore(runtimeConfig)
const fileBucket = createFileBucket(runtimeConfig)
const emailSender = createEmailSender(runtimeConfig)

export default async function handler(message: IncomingMessage, response: ServerResponse) {
  try {
    const apiResponse = await handlePersistentApiRequest(
      runtimeStore,
      createSeededProductionRuntime,
      await toFetchRequest(message),
      {
        fileBucket,
        emailSender,
        runtimeDoctor: createRuntimeDoctorReport,
      },
    )
    await sendFetchResponse(response, apiResponse)
  } catch (error) {
    const messageText = error instanceof Error ? error.message : 'Internal server error'
    response.writeHead(500, { 'content-type': 'application/json; charset=utf-8' })
    response.end(JSON.stringify({ error: messageText }))
  }
}

async function toFetchRequest(message: IncomingMessage): Promise<Request> {
  const chunks: Buffer[] = []
  for await (const chunk of message) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
  }

  const headers = new Headers()
  for (const [key, value] of Object.entries(message.headers)) {
    if (Array.isArray(value)) {
      value.forEach((item) => headers.append(key, item))
    } else if (value !== undefined) {
      headers.set(key, value)
    }
  }

  const protocol = headers.get('x-forwarded-proto') ?? 'https'
  const host = headers.get('host') ?? 'localhost'
  const body = chunks.length > 0 ? Buffer.concat(chunks) : undefined

  return new Request(`${protocol}://${host}${message.url ?? '/api'}`, {
    method: message.method,
    headers,
    body: body && !['GET', 'HEAD'].includes(message.method ?? 'GET') ? body : undefined,
  })
}

async function sendFetchResponse(response: ServerResponse, apiResponse: Response) {
  response.writeHead(apiResponse.status, Object.fromEntries(apiResponse.headers.entries()))
  response.end(Buffer.from(await apiResponse.arrayBuffer()))
}
