import type { Lot, Sku, State, Tx } from './types.ts'

export const OWNER = 'เจ้าของ'
export const DEFAULT_USERS = [OWNER, 'พนักงาน A', 'พนักงาน B']

const sku = (code: string, name: string, unit: string, reorderPoint: number): Sku => ({
  code,
  name,
  unit,
  reorderPoint,
})

export const SKUS: Sku[] = [
  sku('MED-001', 'ถุงมือตรวจโรค M', 'กล่อง', 20),
  sku('MED-002', 'หน้ากากอนามัยทางการแพทย์', 'กล่อง', 30),
  sku('MED-003', 'กระบอกฉีดยา 3 mL', 'กล่อง', 15),
  sku('MED-004', 'เข็มฉีดยา 23G', 'กล่อง', 10),
  sku('MED-005', 'ผ้าก๊อซปลอดเชื้อ', 'ห่อ', 50),
  sku('MED-006', 'สำลีก้อนปลอดเชื้อ', 'ห่อ', 20),
  sku('MED-007', 'พลาสเตอร์ใยกระดาษ', 'ม้วน', 20),
  sku('MED-008', 'ผ้าพันแผลยืด', 'ม้วน', 15),
  sku('MED-009', 'ชุดให้สารน้ำ', 'ชุด', 40),
  sku('MED-010', 'เข็มให้สารน้ำ 22G', 'ชิ้น', 50),
  sku('MED-011', 'สายสวนปัสสาวะ 16Fr', 'ชิ้น', 10),
  sku('MED-012', 'สายออกซิเจนทางจมูก', 'ชิ้น', 20),
  sku('MED-013', 'ไม้กดลิ้น', 'กล่อง', 5),
  sku('MED-014', 'แถบตรวจน้ำตาลในเลือด', 'กล่อง', 12),
  sku('MED-015', 'ชุดทำแผลปลอดเชื้อ', 'ชุด', 25),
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
  lot('MED-002', 'L002A', '2027-06-30', '2026-05-12', 40),
  lot('MED-002', 'L002B', '2027-06-30', '2026-08-20', 30),
  lot('MED-003', 'L003A', '2028-01-31', '2026-07-01', 6),
  lot('MED-004', 'L004A', '2028-03-31', '2026-07-01', 25),
  lot('MED-005', 'L005A', '2027-12-31', '2026-04-15', 60),
  lot('MED-005', 'L005B', '2027-05-31', '2026-10-02', 40),
  lot('MED-006', 'L006A', '2026-12-19', '2026-03-10', 12),
  lot('MED-006', 'L006B', '2027-09-30', '2026-09-15', 30),
  lot('MED-007', 'L007A', '2028-02-28', '2026-08-05', 45),
  lot('MED-008', 'L008A', '2028-05-31', '2026-08-05', 30),
  lot('MED-009', 'L009A', '2027-01-13', '2026-05-20', 8),
  lot('MED-009', 'L009B', '2027-10-31', '2026-10-10', 10),
  lot('MED-010', 'L010A', '2027-02-12', '2026-06-01', 25),
  lot('MED-010', 'L010B', '2028-04-30', '2026-10-15', 80),
  lot('MED-011', 'L011A', '2026-10-31', '2025-11-15', 5),
  lot('MED-011', 'L011B', '2027-07-31', '2026-08-01', 14),
  lot('MED-012', 'L012A', '2028-06-30', '2026-09-01', 35),
  lot('MED-013', 'L013A', '2029-01-31', '2026-07-20', 12),
  lot('MED-014', 'L014A', '2027-04-30', '2026-08-25', 4),
  lot('MED-015', 'L015A', '2027-08-31', '2026-09-20', 50),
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

export const SEED_HISTORY: Tx[] = [
  issued(1, '2026-11-23', 'MED-001', 'L001A', 5, 'พนักงาน A'),
  issued(2, '2026-11-24', 'MED-005', 'L005B', 10, 'พนักงาน B'),
  issued(3, '2026-11-25', 'MED-009', 'L009A', 12, 'พนักงาน A'),
  issued(4, '2026-11-26', 'MED-003', 'L003A', 10, 'พนักงาน B'),
  issued(5, '2026-11-27', 'MED-002', 'L002A', 8, OWNER),
  issued(6, '2026-11-28', 'MED-006', 'L006A', 4, 'พนักงาน A'),
]

export function createSeedState(): State {
  return {
    version: 4,
    skus: SKUS.map((s) => ({ ...s })),
    users: [...DEFAULT_USERS],
    currentUser: null,
    roles: { 'พนักงาน A': 'manager', 'พนักงาน B': 'issuer' },
    recipients: [OWNER],
    lots: SEED_LOTS.map((l) => ({ ...l })),
    history: SEED_HISTORY.map((t) => ({ ...t })),
    messages: [],
  }
}
