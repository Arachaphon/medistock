import { canManageUsers, isStockStaff } from './permissions.ts'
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

/** Only the owner may change recipients. This is a simulation, not real access control. */
export function setRecipient(state: State, name: string, selected: boolean): State {
  if (!canManageUsers(state) || !state.users.includes(name)) return state
  if (selected && !isStockStaff(state, name)) return state
  const others = state.recipients.filter((r) => r !== name)
  return { ...state, recipients: selected ? [...others, name] : others }
}

/** Only the owner may assign roles. Moving a user to issue-only also stops their alerts. */
export function setRole(state: State, name: string, role: StaffRole): State {
  if (!canManageUsers(state) || name === OWNER || !state.users.includes(name)) return state
  const recipients = role === 'issuer' ? state.recipients.filter((r) => r !== name) : state.recipients
  return { ...state, roles: { ...state.roles, [name]: role }, recipients }
}
