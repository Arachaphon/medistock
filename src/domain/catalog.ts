import { isStockStaff } from './permissions.ts'
import { findSku } from './stock.ts'
import type { Result, Sku, State } from './types.ts'

const denied: Result = { ok: false, error: 'ไม่มีสิทธิ์แก้ไขรายการสินค้า' }

export function addSku(state: State, input: Sku): Result {
  if (!isStockStaff(state)) return denied
  const code = input.code.trim().toUpperCase()
  const name = input.name.trim()
  const unit = input.unit.trim()
  if (!code || !name || !unit) return { ok: false, error: 'กรุณากรอกรหัส ชื่อ และหน่วย' }
  if (code.includes('|')) return { ok: false, error: 'รหัสห้ามมีเครื่องหมาย |' }
  if (findSku(state, code)) return { ok: false, error: `มีรหัส ${code} อยู่แล้ว` }
  if (!Number.isSafeInteger(input.reorderPoint) || input.reorderPoint < 0) {
    return { ok: false, error: 'จุดสั่งซื้อต้องเป็นจำนวนเต็มตั้งแต่ 0' }
  }
  const sku = { code, name, unit, reorderPoint: input.reorderPoint }
  const skus = [...state.skus, sku].sort((a, b) => a.code.localeCompare(b.code))
  return { ok: true, state: { ...state, skus } }
}

/** Removes the product and its lots. Past transactions are kept. */
export function removeSku(state: State, code: string): Result {
  if (!isStockStaff(state)) return denied
  if (!findSku(state, code)) return { ok: false, error: 'ไม่พบสินค้า' }
  const skus = state.skus.filter((s) => s.code !== code)
  return { ok: true, state: { ...state, skus, lots: state.lots.filter((l) => l.sku !== code) } }
}

export function removeLot(state: State, sku: string, lot: string): Result {
  if (!isStockStaff(state)) return denied
  const lots = state.lots.filter((l) => !(l.sku === sku && l.lot === lot))
  if (lots.length === state.lots.length) return { ok: false, error: 'ไม่พบ Lot' }
  return { ok: true, state: { ...state, lots } }
}
