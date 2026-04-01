export const load = <T>(key: string, fallback: T): T => {
  if (typeof window === 'undefined') return fallback
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

export const save = <T>(key: string, value: T): void => {
  if (typeof window === 'undefined') return
  localStorage.setItem(key, JSON.stringify(value))
}
