export type Sku = {
  code: string
  name: string
  unit: string
  reorderPoint: number
}

export type Lot = {
  sku: string
  lot: string
  expiry: string
  received: string
  qty: number
}

export type Correction = {
  oldExpiry: string
  newExpiry: string
  reason: string
}

export type Tx = {
  id: string
  type: 'receive' | 'issue' | 'expired'
  date: string
  /** Machine clock time (HH:MM). Empty for seeded history. */
  time: string
  actor: string
  sku: string
  lot: string
  qty: number
  correction?: Correction
}

export type StockItem = { sku: string; name: string; unit: string; total: number; usable: number }
export type IssuedItem = { sku: string; name: string; unit: string; lot: string; qty: number; actor: string }
export type LowItem = { sku: string; name: string; unit: string; usable: number; reorderPoint: number }
export type ExpiryItem = {
  sku: string
  name: string
  unit: string
  lot: string
  expiry: string
  days: number
  qty: number
}

/** The level the owner assigns to other users. The owner's own role is fixed. */
export type StaffRole = 'manager' | 'issuer'

export type State = {
  version: 4
  skus: Sku[]
  users: string[]
  currentUser: string | null
  /** Users without an entry are issue-only. */
  roles: Record<string, StaffRole>
  lots: Lot[]
  history: Tx[]
}

export type Result = { ok: true; state: State } | { ok: false; error: string }
