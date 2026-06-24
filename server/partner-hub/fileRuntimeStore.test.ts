import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { createProductionRuntime } from '../../app/features/partner-hub/src/server/productionWorkflow'
import { FileRuntimeStore } from './fileRuntimeStore'

describe('file runtime store', () => {
  it('round-trips runtime snapshots as JSON files', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'thekie-runtime-'))
    const filePath = join(dir, 'runtime.json')

    try {
      const store = new FileRuntimeStore(filePath)
      const runtime = createProductionRuntime()
      runtime.materials.push({
        id: 1,
        title: '런칭 자료',
        type: '고객 설명용',
        desc: '파일 저장소 검증',
        published: true,
      })

      await store.save(runtime)
      const loaded = await store.load()
      const raw = await readFile(filePath, 'utf8')

      expect(loaded?.materials[0].title).toBe('런칭 자료')
      expect(JSON.parse(raw).materials[0].published).toBe(true)
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })
})
