import { describe, expect, it } from 'vitest'
import { buildReviewFileInput, validateReviewFiles } from './fileSelection'

describe('file selection validation', () => {
  it('accepts PDF, image, spreadsheet, office, and hwp files under 30MB', () => {
    const result = validateReviewFiles([
      { name: '건축개요.pdf', size: 1_200_000 },
      { name: '옥상사진.JPG', size: 900_000 },
      { name: '전기사용량.xlsx', size: 2_000_000 },
      { name: '상담메모.hwp', size: 300_000 },
    ])

    expect(result.accepted).toHaveLength(4)
    expect(result.rejected).toHaveLength(0)
  })

  it('rejects unsafe extensions and oversized files with user-facing reasons', () => {
    const result = validateReviewFiles([
      { name: 'script.exe', size: 10_000 },
      { name: '큰도면.pdf', size: 31 * 1024 * 1024 },
    ])

    expect(result.accepted).toHaveLength(0)
    expect(result.rejected[0].reason).toBe('허용되지 않는 파일 형식입니다.')
    expect(result.rejected[1].reason).toBe('파일 용량은 30MB 이하만 허용됩니다.')
  })

  it('builds API register payloads for accepted ZEB files', () => {
    const payload = buildReviewFileInput({ name: '건축개요.pdf', size: 1_200_000 }, 'zeb_case', 12)

    expect(payload).toEqual({
      fileName: '건축개요.pdf',
      byteSize: 1_200_000,
      linkedType: 'zeb_case',
      linkedId: 12,
    })
  })
})
