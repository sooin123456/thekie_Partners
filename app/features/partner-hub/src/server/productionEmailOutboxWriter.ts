import type { EmailOutboxItem, ProductionRuntime } from './productionTypes'
import { nextId } from './productionWorkflowUtils'

export type EmailOutboxInput = Omit<EmailOutboxItem, 'id' | 'sendStatus' | 'attempts'>

export function appendEmailOutboxItem(
  runtime: ProductionRuntime,
  input: EmailOutboxInput,
): EmailOutboxItem {
  const item: EmailOutboxItem = {
    id: nextId(runtime.emailOutbox),
    ...input,
    sendStatus: 'pending',
    attempts: 0,
  }

  runtime.emailOutbox.push(item)
  return item
}
