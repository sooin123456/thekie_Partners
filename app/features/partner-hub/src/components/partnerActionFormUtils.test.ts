import { describe, expect, it } from 'vitest'
import { appendLine, parseOptionalNumber } from './partnerActionFormUtils'

describe('partner action form utils', () => {
  it('parses partner-entered currency and percentage strings into optional positive numbers', () => {
    expect(parseOptionalNumber('420,000,000원')).toBe(420000000)
    expect(parseOptionalNumber(' 62% ')).toBe(62)
    expect(parseOptionalNumber('')).toBeUndefined()
  })

  it('appends quick questions as bullet lines without keeping surrounding whitespace', () => {
    expect(appendLine('', '다음 액션은 무엇인가요?')).toBe('- 다음 액션은 무엇인가요?')
    expect(appendLine('고객 반응은 긍정입니다.\n', '현재 수주 확률은 몇 %인가요?')).toBe('고객 반응은 긍정입니다.\n- 현재 수주 확률은 몇 %인가요?')
  })
})
