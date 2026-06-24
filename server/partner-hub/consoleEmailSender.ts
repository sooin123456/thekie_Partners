import type { EmailOutboxItem, EmailSender } from '../../app/features/partner-hub/src/server/productionWorkflow'

export class ConsoleEmailSender implements EmailSender {
  async send(item: EmailOutboxItem): Promise<{ ok: true; providerMessageId: string }> {
    const providerMessageId = `console-${item.id}-${Date.now()}`
    console.log(JSON.stringify({
      event: 'email.sent',
      providerMessageId,
      to: item.to,
      subject: item.subject,
      template: item.template,
    }))
    return { ok: true, providerMessageId }
  }
}
