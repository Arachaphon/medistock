import { canManageUsers } from './permissions.ts'
import { OWNER } from './seed.ts'
import type { StaffRole, State } from './types.ts'

/** Selects an existing name, or adds the typed name and selects it. */
export function chooseUser(state: State, name: string): State {
  const trimmed = name.trim().replace(/\s+/g, ' ')
  if (!trimmed) return state
  const existing = state.users.find((u) => u.toLowerCase() === trimmed.toLowerCase())
  if (existing) return { ...state, currentUser: existing }
  return { ...state, users: [...state.users, trimmed], currentUser: trimmed }
}

/** Only the owner may assign roles. */
export function setRole(state: State, name: string, role: StaffRole): State {
  if (!canManageUsers(state) || name === OWNER || !state.users.includes(name)) return state
  return { ...state, roles: { ...state.roles, [name]: role } }
}
