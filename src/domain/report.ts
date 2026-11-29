import { daysUntil } from './date.ts'
import { expiryTier, findSku, isLow, totalQty, usableQty, type Tier } from './stock.ts'
import type { ExpiryItem, IssuedItem, LowItem, State, StockItem } from './types.ts'

export const PAGE_SIZE = 10

export type SortKey = 'code' | 'name' | 'qty' | 'expiry' | 'date'
export type SortDir = 'asc' | 'desc'

export const SORT_LABELS: Record<SortKey, string> = {
  code: 'รหัส',
  name: 'ชื่อ',
  qty: 'จำนวน',
  expiry: 'วันหมดอายุ',
  date: 'วันที่ทำรายการ',
}

export type StockRow = StockItem & { qty: number }
export type LowRow = LowItem & { qty: number; shortfall: number }
export type IssuedRow = IssuedItem & { id: string; date: string; time: string }

export function stockRows(state: State): StockRow[] {
  return state.skus.map((s) => {
    const total = totalQty(state, s.code)
    return { sku: s.code, name: s.name, unit: s.unit, total, usable: usableQty(state, s.code), qty: total }
  })
}

export function lowRows(state: State): LowRow[] {
  return state.skus.filter((s) => isLow(state, s.code)).map((s) => {
    const usable = usableQty(state, s.code)
    return {
      sku: s.code,
      name: s.name,
      unit: s.unit,
      usable,
      reorderPoint: s.reorderPoint,
      qty: usable,
      shortfall: s.reorderPoint - usable,
    }
  })
}

/** Lots within 90 days of expiry and expired lots, ordered by SKU code then expiry. */
export function expiryRows(state: State): (ExpiryItem & { tier: Tier })[] {
  return state.lots
    .flatMap((l) => {
      const tier = expiryTier(l.expiry)
      if (l.qty <= 0 || !tier) return []
      const item = findSku(state, l.sku)!
      return [
        {
          sku: l.sku,
          name: item.name,
          unit: item.unit,
          lot: l.lot,
          expiry: l.expiry,
          days: daysUntil(l.expiry),
          qty: l.qty,
          tier,
        },
      ]
    })
    .sort((a, b) => a.sku.localeCompare(b.sku) || a.expiry.localeCompare(b.expiry))
}

export function issuedRows(state: State, from: string, to: string): IssuedRow[] {
  return state.history
    .filter((t) => t.type === 'issue' && t.date >= from && t.date <= to)
    .map((t) => {
      // History of a deleted product stays readable.
      const item = findSku(state, t.sku) ?? { name: '(ลบแล้ว)', unit: '' }
      return {
        id: t.id,
        date: t.date,
        time: t.time,
        sku: t.sku,
        name: item.name,
        unit: item.unit,
        lot: t.lot,
        qty: t.qty,
        actor: t.actor,
      }
    })
    .sort((a, b) => a.sku.localeCompare(b.sku) || a.date.localeCompare(b.date))
}

type Sortable = { sku: string; name: string; qty: number; expiry?: string; date?: string; time?: string }

export function sortRows<T extends Sortable>(rows: T[], key: SortKey, dir: SortDir): T[] {
  const compare = (a: T, b: T): number => {
    switch (key) {
      case 'code':
        return a.sku.localeCompare(b.sku)
      case 'name':
        return a.name.localeCompare(b.name, 'th')
      case 'qty':
        return a.qty - b.qty
      case 'expiry':
        return (a.expiry ?? '').localeCompare(b.expiry ?? '')
      case 'date':
        return `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)
    }
  }
  const sign = dir === 'asc' ? 1 : -1
  return [...rows].sort((a, b) => sign * compare(a, b) || a.sku.localeCompare(b.sku))
}

export function paginate<T>(rows: T[], page: number, size: number = PAGE_SIZE) {
  const pages = Math.max(1, Math.ceil(rows.length / size))
  const current = Math.min(Math.max(1, page), pages)
  return { rows: rows.slice((current - 1) * size, current * size), page: current, pages }
}
