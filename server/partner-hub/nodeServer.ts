import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { extname, join, normalize, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { Client } from 'pg'
import { S3Client } from '@aws-sdk/client-s3'
import { handlePersistentApiRequest } from '../../app/features/partner-hub/src/server/persistentApi'
import type { RuntimeStore } from '../../app/features/partner-hub/src/server/persistentApi'
import { createSeededProductionRuntime } from '../../app/features/partner-hub/src/server/seedRuntime'
import { FileRuntimeStore } from './fileRuntimeStore'
import { LocalFileBucket } from './localFileBucket'
import { ConsoleEmailSender } from './consoleEmailSender'
import { assertRuntimeConfig, resolveRuntimeConfig, type RuntimeConfig } from './runtimeConfig'
import { DatabaseRuntimeStore, type DatabaseClient } from './databaseRuntimeStore'
import { ProviderEmailSender } from './providerEmailSender'
import type { EmailSender } from '../../app/features/partner-hub/src/server/productionEmailWorkflow'
import type { FileBucket } from '../../app/features/partner-hub/src/server/fileBucket'
import { S3PrivateFileBucket, type S3CommandClient } from './s3PrivateFileBucket'
import { createRuntimeDoctorReport } from './runtimeDoctor'

const distDir = resolve(process.cwd(), 'dist/partner-hub')

export function createRuntimeStore(config: RuntimeConfig, databaseClient?: DatabaseClient): RuntimeStore {
  assertRuntimeConfig(config)

  if (config.mode === 'production') {
    return new DatabaseRuntimeStore(databaseClient ?? new PostgresRuntimeClient(config.databaseUrl))
  }

  return new FileRuntimeStore(config.runtimeStorePath)
}

export function createEmailSender(config: RuntimeConfig): EmailSender {
  assertRuntimeConfig(config)

  if (config.mode === 'production') {
    return new ProviderEmailSender({
      provider: 'resend',
      from: config.emailFrom ?? '',
      apiKey: config.emailApiKey ?? '',
    })
  }

  return new ConsoleEmailSender()
}

export function createFileBucket(config: RuntimeConfig): FileBucket {
  assertRuntimeConfig(config)

  if (config.mode === 'production') {
    return new S3PrivateFileBucket({
      bucketName: config.fileBucket ?? '',
      client: new S3Client({
        region: config.fileBucketRegion,
        endpoint: config.fileBucketEndpoint,
        credentials: {
          accessKeyId: config.fileBucketAccessKeyId ?? '',
          secretAccessKey: config.fileBucketSecretAccessKey ?? '',
        },
      }) as unknown as S3CommandClient,
    })
  }

  return new LocalFileBucket(config.fileBucketPath)
}

export function createThekieServer(config = resolveRuntimeConfig(), databaseClient?: DatabaseClient) {
  const store = createRuntimeStore(config, databaseClient)
  const fileBucket = createFileBucket(config)
  const emailSender = createEmailSender(config)

  return createServer(async (message, response) => {
    try {
      if (message.url?.startsWith('/api/')) {
        const request = await toFetchRequest(message)
        const apiResponse = await handlePersistentApiRequest(store, createSeededProductionRuntime, request, { fileBucket, emailSender, runtimeDoctor: createRuntimeDoctorReport })
        await sendFetchResponse(response, apiResponse)
        return
      }

      await serveStaticAsset(message, response)
    } catch (error) {
      const messageText = error instanceof Error ? error.message : 'Internal server error'
      response.writeHead(500, { 'content-type': 'application/json; charset=utf-8' })
      response.end(JSON.stringify({ error: messageText }))
    }
  })
}

export function startThekieServer(config: RuntimeConfig = resolveRuntimeConfig()) {
  const server = createThekieServer(config)
  server.listen(config.port, () => {
    console.log(`THEKIE Partner Hub (${config.mode}) running on http://127.0.0.1:${config.port}`)
  })
  return server
}

class PostgresRuntimeClient implements DatabaseClient {
  private readonly client: Client
  private connection?: Promise<void>

  constructor(connectionString: string | undefined) {
    this.client = new Client({ connectionString })
  }

  async query<T extends Record<string, unknown> = Record<string, unknown>>(text: string, values?: unknown[]) {
    await this.connectOnce()
    return this.client.query<T>(text, values)
  }

  private connectOnce() {
    this.connection ??= this.client.connect().then(() => undefined)
    return this.connection
  }
}

async function toFetchRequest(message: IncomingMessage): Promise<Request> {
  const chunks: Buffer[] = []
  for await (const chunk of message) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
  }

  const body = chunks.length > 0 ? Buffer.concat(chunks) : undefined
  const headers = new Headers()
  for (const [key, value] of Object.entries(message.headers)) {
    if (Array.isArray(value)) {
      value.forEach((item) => headers.append(key, item))
    } else if (value !== undefined) {
      headers.set(key, value)
    }
  }

  return new Request(`http://127.0.0.1${message.url ?? '/'}`, {
    method: message.method,
    headers,
    body: body && !['GET', 'HEAD'].includes(message.method ?? 'GET') ? body : undefined,
  })
}

async function sendFetchResponse(response: ServerResponse, apiResponse: Response) {
  response.writeHead(apiResponse.status, Object.fromEntries(apiResponse.headers.entries()))
  response.end(Buffer.from(await apiResponse.arrayBuffer()))
}

async function serveStaticAsset(message: IncomingMessage, response: ServerResponse) {
  const requestPath = new URL(`http://127.0.0.1${message.url ?? '/'}`).pathname
  const candidatePath = requestPath === '/' ? 'index.html' : requestPath.slice(1)
  const safePath = normalize(candidatePath).replace(/^(\.\.(\/|\\|$))+/, '')
  const filePath = join(distDir, safePath)
  const fallbackPath = join(distDir, 'index.html')
  const resolvedFilePath = resolve(filePath)
  const targetPath = resolvedFilePath.startsWith(distDir) ? resolvedFilePath : fallbackPath

  try {
    const fileStat = await stat(targetPath)
    if (!fileStat.isFile()) throw new Error('Not a file')
    response.writeHead(200, { 'content-type': contentType(targetPath) })
    createReadStream(targetPath).pipe(response)
  } catch {
    response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
    createReadStream(fallbackPath).pipe(response)
  }
}

function contentType(filePath: string) {
  const extension = extname(filePath)
  if (extension === '.html') return 'text/html; charset=utf-8'
  if (extension === '.js') return 'text/javascript; charset=utf-8'
  if (extension === '.css') return 'text/css; charset=utf-8'
  if (extension === '.svg') return 'image/svg+xml'
  if (extension === '.png') return 'image/png'
  if (extension === '.json') return 'application/json; charset=utf-8'
  return 'application/octet-stream'
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  startThekieServer()
}
