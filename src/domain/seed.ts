import type { Lot, Sku, State, Tx } from './types.ts'

export const OWNER = 'เจ้าของ'
export const DEFAULT_USERS = [OWNER, 'พนักงาน A', 'พนักงาน B']

const sku = (code: string, name: string, unit: string, reorderPoint: number): Sku => ({
  code,
  name,
  unit,
  reorderPoint,
})

/** One product per case to demonstrate. Expiry labels are written around 2026-11-29. */
export const SKUS: Sku[] = [
  // Normal. Used for receiving and for correcting an expiry date.
  sku('MED-001', 'ถุงมือตรวจโรค M', 'กล่อง', 20),
  // Expires within 30 days. Both lots share a date, so the first received goes first.
  sku('MED-002', 'หน้ากากอนามัยทางการแพทย์', 'กล่อง', 30),
  // Expires in 61-90 days. The lot received later expires first.
  sku('MED-005', 'ผ้าก๊อซปลอดเชื้อ', 'ห่อ', 50),
  // Low, and expires in 31-60 days.
  sku('MED-009', 'ชุดให้สารน้ำ', 'ชุด', 40),
  // Has an expired lot.
  sku('MED-011', 'สายสวนปัสสาวะ 16Fr', 'ชิ้น', 10),
]

const lot = (code: string, lotCode: string, expiry: string, received: string, qty: number): Lot => ({
  sku: code,
  lot: lotCode,
  expiry,
  received,
  qty,
})

/** Quantities are the balances after the seeded issue history below. */
export const SEED_LOTS: Lot[] = [
  lot('MED-001', 'L001A', '2027-08-31', '2026-06-10', 15),
  lot('MED-001', 'L001B', '2027-11-30', '2026-09-05', 10),
  lot('MED-002', 'L002A', '2026-12-19', '2026-05-12', 40),
  lot('MED-002', 'L002B', '2026-12-19', '2026-08-20', 30),
  lot('MED-005', 'L005A', '2027-12-31', '2026-04-15', 60),
  lot('MED-005', 'L005B', '2027-02-12', '2026-10-02', 40),
  lot('MED-009', 'L009A', '2027-01-13', '2026-05-20', 8),
  lot('MED-009', 'L009B', '2027-10-31', '2026-10-10', 10),
  lot('MED-011', 'L011A', '2026-10-31', '2025-11-15', 5),
  lot('MED-011', 'L011B', '2027-07-31', '2026-08-01', 14),
]

const issued = (n: number, date: string, code: string, lotCode: string, qty: number, actor: string): Tx => ({
  id: `seed-${n}`,
  type: 'issue',
  date,
  time: '',
  actor,
  sku: code,
  lot: lotCode,
  qty,
})

/** Eleven rows, so the issued report has a second page. */
export const SEED_HISTORY: Tx[] = [
  issued(1, '2026-11-18', 'MED-001', 'L001A', 5, 'พนักงาน A'),
  issued(2, '2026-11-19', 'MED-002', 'L002A', 4, 'พนักงาน B'),
  issued(3, '2026-11-20', 'MED-005', 'L005B', 6, OWNER),
  issued(4, '2026-11-21', 'MED-011', 'L011B', 1, 'พนักงาน A'),
  issued(5, '2026-11-22', 'MED-009', 'L009A', 4, 'พนักงาน B'),
  issued(6, '2026-11-23', 'MED-001', 'L001A', 3, 'พนักงาน A'),
  issued(7, '2026-11-24', 'MED-005', 'L005B', 10, 'พนักงาน B'),
  issued(8, '2026-11-25', 'MED-009', 'L009A', 12, 'พนักงาน A'),
  issued(9, '2026-11-26', 'MED-001', 'L001A', 2, 'พนักงาน B'),
  issued(10, '2026-11-27', 'MED-002', 'L002A', 8, OWNER),
  issued(11, '2026-11-28', 'MED-011', 'L011B', 2, 'พนักงาน A'),
]

export function createSeedState(): State {
  return {
    version: 5,
    skus: SKUS.map((s) => ({ ...s })),
    users: [...DEFAULT_USERS],
    currentUser: null,
    roles: { 'พนักงาน A': 'manager', 'พนักงาน B': 'issuer' },
    lots: SEED_LOTS.map((l) => ({ ...l })),
    history: SEED_HISTORY.map((t) => ({ ...t })),
  }
}
