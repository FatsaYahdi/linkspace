export type SavedUrl = {
  id: string
  name: string
  url: string
  category: string
  tags: string[]
  preview: string
  createdAt: string
}

export function isSavedUrl(value: unknown): value is SavedUrl {
  if (!value || typeof value !== 'object') return false
  const item = value as Partial<SavedUrl>
  return typeof item.id === 'string' && typeof item.name === 'string' && typeof item.url === 'string' && typeof item.category === 'string' && Array.isArray(item.tags) && item.tags.every((tag) => typeof tag === 'string') && typeof item.preview === 'string'
}

export function normalizeUrl(value: string) {
  const trimmed = value.trim()
  if (!trimmed) throw new Error('URL is required')
  const parsed = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`)
  if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('Use an HTTP or HTTPS URL')
  return parsed.toString()
}

export function createId() {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`
}

export const starterUrls: SavedUrl[] = [
  { id: 'starter-1', name: 'Linear', url: 'https://linear.app', category: 'Work', tags: ['project-management', 'design'], preview: 'https://images.unsplash.com/photo-1558655146-9f40138edfeb?auto=format&fit=crop&w=900&q=80', createdAt: '2026-08-12T10:00:00.000Z' },
  { id: 'starter-2', name: 'Are.na', url: 'https://www.are.na', category: 'Inspiration', tags: ['research', 'visual'], preview: 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=900&q=80', createdAt: '2026-08-10T10:00:00.000Z' },
  { id: 'starter-3', name: 'MDN Web Docs', url: 'https://developer.mozilla.org', category: 'Reference', tags: ['development', 'docs'], preview: 'https://images.unsplash.com/photo-1515879218367-8466d910aaa4?auto=format&fit=crop&w=900&q=80', createdAt: '2026-08-07T10:00:00.000Z' },
]
