import { OWNER } from './seed.ts'
import type { State } from './types.ts'

export type Role = 'owner' | 'manager' | 'issuer'

/** Simulated roles for the demo. Anyone can switch names, so this is not real access control. */
export function roleOf(state: State, name: string | null): Role {
  if (name === OWNER) return 'owner'
  // Compared by value so a typed name such as "constructor" never gains a role.
  return name && state.roles[name] === 'manager' ? 'manager' : 'issuer'
}

/** May receive stock, read reports, remove expired lots and get alerts. */
export const isStockStaff = (state: State, name: string | null = state.currentUser) =>
  roleOf(state, name) !== 'issuer'

/** May assign roles and choose alert recipients. */
export const canManageUsers = (state: State) => roleOf(state, state.currentUser) === 'owner'
