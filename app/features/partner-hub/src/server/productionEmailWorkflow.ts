import type { AuditLogItem, EmailOutboxItem } from './productionTypes'

export type EmailSendResult =
  | { ok: true; providerMessageId: string }
  | { ok: false; errorMessage: string }

export type EmailSender = {
  send: (item: EmailOutboxItem) => Promise<EmailSendResult>
}

export type EmailOutboxRuntime = {
  emailOutbox: EmailOutboxItem[]
  auditLogs: AuditLogItem[]
}

function isEmailSendFailure(result: EmailSendResult): result is Extract<EmailSendResult, { ok: false }> {
  return result.ok === false
}

export async function dispatchEmailOutbox(runtime: EmailOutboxRuntime, sender: EmailSender): Promise<{ sent: number; failed: number }> {
  let sent = 0
  let failed = 0

  for (const item of runtime.emailOutbox.filter((email) => email.sendStatus === 'pending' || email.sendStatus === 'failed')) {
    const result = await sender.send(item)

    if (isEmailSendFailure(result)) {
      const nextItem: EmailOutboxItem = {
        ...item,
        attempts: item.attempts + 1,
        sendStatus: 'failed',
        providerMessageId: item.providerMessageId,
        lastError: result.errorMessage,
      }
      runtime.emailOutbox = runtime.emailOutbox.map((email) => (email.id === item.id ? nextItem : email))
      failed += 1
      runtime.auditLogs.push({
        actorId: 0,
        action: 'email.failed',
        targetType: 'email',
        targetId: item.id,
        metadata: { template: item.template, errorMessage: result.errorMessage },
      })
    } else {
      const nextItem: EmailOutboxItem = {
        ...item,
        attempts: item.attempts + 1,
        sendStatus: 'sent',
        providerMessageId: result.providerMessageId,
        lastError: undefined,
      }
      runtime.emailOutbox = runtime.emailOutbox.map((email) => (email.id === item.id ? nextItem : email))
      sent += 1
      runtime.auditLogs.push({
        actorId: 0,
        action: 'email.sent',
        targetType: 'email',
        targetId: item.id,
        metadata: { template: item.template, providerMessageId: result.providerMessageId },
      })
    }
  }

  return { sent, failed }
}
