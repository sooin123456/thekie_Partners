import type { EmailSender } from '../../app/features/partner-hub/src/server/productionEmailWorkflow'
import type { EmailOutboxItem } from '../../app/features/partner-hub/src/server/productionTypes'

export type EmailProviderPreflightReport = {
  ok: true
  providerMessageId: string
}

export function createEmailProviderPreflightItem(to: string): EmailOutboxItem {
  return {
    id: 0,
    to,
    template: 'provider.preflight',
    subject: '[THEKIE] Production email preflight',
    payload: {
      purpose: 'production-email-provider-preflight',
      checkedAt: new Date(0).toISOString(),
    },
    sendStatus: 'pending',
    attempts: 0,
  }
}

export async function verifyEmailProvider(sender: EmailSender, recipient: string): Promise<EmailProviderPreflightReport> {
  const to = recipient.trim()
  if (!to) throw new Error('THEKIE_EMAIL_PREFLIGHT_TO is required.')

  const result = await sender.send(createEmailProviderPreflightItem(to))
  if (!result.ok) throw new Error(result.errorMessage)

  return {
    ok: true,
    providerMessageId: result.providerMessageId,
  }
}
