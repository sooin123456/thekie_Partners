export function parseOptionalNumber(value: string) {
  if (!value.trim()) return undefined
  const parsed = Number(value.replace(/[^0-9]/g, ''))
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined
}

export function appendLine(current: string, nextLine: string) {
  return current.trim() ? `${current.trim()}\n- ${nextLine}` : `- ${nextLine}`
}
