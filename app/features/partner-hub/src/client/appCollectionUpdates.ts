type Identified = {
  id: number
}

export function prependUniqueById<T extends Identified>(items: T[], item: T): T[] {
  return [item, ...items.filter((current) => current.id !== item.id)]
}

export function replaceById<T extends Identified>(items: T[], item: T): T[] {
  return items.map((current) => (current.id === item.id ? item : current))
}
