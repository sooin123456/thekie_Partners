import { describe, expect, it } from 'vitest'
import type { EmailOutboxItem } from '../../app/features/partner-hub/src/server/productionWorkflow'
import { ProviderEmailSender } from './providerEmailSender'

const email: EmailOutboxItem = {
  id: 7,
  to: 'partner@example.com',
  template: 'memo.shared',
  subject: '[THEKIE] 공유 메모가 접수되었습니다',
  payload: { memoId: 3, title: 'ZEB 검토 요청' },
  sendStatus: 'pending',
  attempts: 0,
}

describe('ProviderEmailSender', () => {
  it('sends Resend email with configured sender and api key', async () => {
    const calls: Array<{ url: string; init: RequestInit }> = []
    const sender = new ProviderEmailSender(
      {
        provider: 'resend',
        from: 'THEKIE <no-reply@thekie.co.kr>',
        apiKey: 're_test_key',
      },
      async (url, init) => {
        calls.push({ url: String(url), init: init ?? {} })
        return Response.json({ id: 'email_123' })
      },
    )

    await expect(sender.send(email)).resolves.toEqual({ ok: true, providerMessageId: 'email_123' })
    expect(calls[0]?.url).toBe('https://api.resend.com/emails')
    expect(calls[0]?.init.headers).toEqual({
      authorization: 'Bearer re_test_key',
      'content-type': 'application/json',
    })
    expect(JSON.parse(String(calls[0]?.init.body))).toMatchObject({
      from: 'THEKIE <no-reply@thekie.co.kr>',
      to: ['partner@example.com'],
      subject: '[THEKIE] 공유 메모가 접수되었습니다',
    })
  })

  it('returns provider error details without throwing', async () => {
    const sender = new ProviderEmailSender(
      {
        provider: 'resend',
        from: 'THEKIE <no-reply@thekie.co.kr>',
        apiKey: 're_test_key',
      },
      async () => Response.json({ message: 'domain is not verified' }, { status: 403 }),
    )

    await expect(sender.send(email)).resolves.toEqual({
      ok: false,
      errorMessage: 'domain is not verified',
    })
  })
})
