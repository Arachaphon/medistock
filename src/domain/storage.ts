import { createSeedState } from './seed.ts'
import type { State } from './types.ts'

export const STORAGE_KEY = 'medistock-v4'

export function loadState(): State {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const saved = JSON.parse(raw) as State
      if (saved.version === 4 && Array.isArray(saved.skus) && Array.isArray(saved.lots) && Array.isArray(saved.messages)) return saved
    }
  } catch {
    // Unreadable or blocked storage falls back to the seed data.
  }
  return createSeedState()
}

export function saveState(state: State): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // The app keeps working in memory if storage is unavailable.
  }
}
