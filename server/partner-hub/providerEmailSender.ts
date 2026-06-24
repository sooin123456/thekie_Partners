import type { EmailSender } from '../../app/features/partner-hub/src/server/productionEmailWorkflow'
import type { EmailOutboxItem } from '../../app/features/partner-hub/src/server/productionTypes'

export type ProviderEmailConfig = {
  provider: 'resend'
  from: string
  apiKey: string
}

type Fetcher = typeof fetch

export class ProviderEmailSender implements EmailSender {
  private readonly config: ProviderEmailConfig
  private readonly fetcher: Fetcher

  constructor(config: ProviderEmailConfig, fetcher: Fetcher = fetch) {
    this.config = config
    this.fetcher = fetcher
  }

  async send(item: EmailOutboxItem): Promise<{ ok: true; providerMessageId: string } | { ok: false; errorMessage: string }> {
    const response = await this.fetcher('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        authorization: `Bearer ${this.config.apiKey}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        from: this.config.from,
        to: [item.to],
        subject: item.subject,
        text: emailText(item),
        html: emailHtml(item),
      }),
    })

    const payload = await response.json().catch(() => ({})) as { id?: string; message?: string; error?: string }
    if (!response.ok) {
      return { ok: false, errorMessage: payload.message ?? payload.error ?? `Email provider failed with ${response.status}` }
    }

    return { ok: true, providerMessageId: payload.id ?? `resend-${item.id}` }
  }
}

function emailText(item: EmailOutboxItem) {
  return [
    item.subject,
    '',
    `Template: ${item.template}`,
    ...Object.entries(item.payload).map(([key, value]) => `${key}: ${value}`),
  ].join('\n')
}

function emailHtml(item: EmailOutboxItem) {
  const rows = Object.entries(item.payload)
    .map(([key, value]) => `<li><strong>${escapeHtml(key)}</strong>: ${escapeHtml(String(value))}</li>`)
    .join('')

  return `<p>${escapeHtml(item.subject)}</p><ul>${rows}</ul>`
}

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;')
}
