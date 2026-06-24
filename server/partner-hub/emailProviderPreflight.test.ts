import { describe, expect, it } from 'vitest'
import type { EmailSender } from '../../app/features/partner-hub/src/server/productionEmailWorkflow'
import type { EmailOutboxItem } from '../../app/features/partner-hub/src/server/productionTypes'
import { createEmailProviderPreflightItem, verifyEmailProvider } from './emailProviderPreflight'

class FakeEmailSender implements EmailSender {
  sent?: EmailOutboxItem
  result: Awaited<ReturnType<EmailSender['send']>> = { ok: true, providerMessageId: 'email_preflight_123' }

  async send(item: EmailOutboxItem) {
    this.sent = item
    return this.result
  }
}

describe('email provider preflight', () => {
  it('sends a marked preflight email to the configured recipient', async () => {
    const sender = new FakeEmailSender()

    const report = await verifyEmailProvider(sender, 'ops@thekie.co.kr')

    expect(report).toEqual({ ok: true, providerMessageId: 'email_preflight_123' })
    expect(sender.sent).toMatchObject({
      to: 'ops@thekie.co.kr',
      template: 'provider.preflight',
      subject: '[THEKIE] Production email preflight',
      sendStatus: 'pending',
      attempts: 0,
    })
    expect(sender.sent?.payload).toMatchObject({
      purpose: 'production-email-provider-preflight',
    })
  })

  it('fails before sending when the recipient is missing', async () => {
    const sender = new FakeEmailSender()

    await expect(verifyEmailProvider(sender, '')).rejects.toThrow('THEKIE_EMAIL_PREFLIGHT_TO is required.')
    expect(sender.sent).toBeUndefined()
  })

  it('returns provider failures as thrown preflight errors', async () => {
    const sender = new FakeEmailSender()
    sender.result = { ok: false, errorMessage: 'domain is not verified' }

    await expect(verifyEmailProvider(sender, 'ops@thekie.co.kr')).rejects.toThrow('domain is not verified')
  })

  it('creates the same item shape used by provider senders', () => {
    expect(createEmailProviderPreflightItem('ops@thekie.co.kr')).toMatchObject({
      id: 0,
      to: 'ops@thekie.co.kr',
      template: 'provider.preflight',
    })
  })
})
