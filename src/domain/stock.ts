import { APP_DATE, daysUntil, isIsoDate } from './date.ts'
import { isStockStaff } from './permissions.ts'
import type { Lot, Result, Sku, State, Tx } from './types.ts'

export const NEAR_EXPIRY_DAYS = 90

export type Status = 'expired' | 'near' | 'low'
export type Tier = 'expired' | '0-30' | '31-60' | '61-90'

export function findSku(state: State, code: string): Sku | undefined {
  const wanted = code.trim().toUpperCase()
  return state.skus.find((s) => s.code === wanted)
}

export function searchSkus(state: State, query: string): Sku[] {
  const text = query.trim().toLowerCase()
  if (!text) return state.skus
  const compact = text.replace(/[\s-]/g, '')
  return state.skus.filter(
    (s) => s.name.toLowerCase().includes(text) || s.code.toLowerCase().replace(/-/g, '').includes(compact),
  )
}

export const isExpired = (expiry: string) => daysUntil(expiry) < 0

export function expiryTier(expiry: string): Tier | null {
  const days = daysUntil(expiry)
  if (days < 0) return 'expired'
  if (days <= 30) return '0-30'
  if (days <= 60) return '31-60'
  if (days <= NEAR_EXPIRY_DAYS) return '61-90'
  return null
}

/** Lots that still hold stock. Empty lots are kept in state but never shown or labelled. */
export function lotsOf(state: State, sku: string): Lot[] {
  return state.lots.filter((l) => l.sku === sku && l.qty > 0)
}

const sum = (lots: Lot[]) => lots.reduce((total, l) => total + l.qty, 0)

export const totalQty = (state: State, sku: string) => sum(lotsOf(state, sku))

export const usableQty = (state: State, sku: string) => sum(lotsOf(state, sku).filter((l) => !isExpired(l.expiry)))

export function isLow(state: State, sku: string): boolean {
  const item = findSku(state, sku)
  return !!item && usableQty(state, sku) < item.reorderPoint
}

export function skuStatuses(state: State, sku: string): Status[] {
  const tiers = lotsOf(state, sku).map((l) => expiryTier(l.expiry))
  const statuses: Status[] = []
  if (tiers.includes('expired')) statuses.push('expired')
  if (tiers.some((t) => t !== null && t !== 'expired')) statuses.push('near')
  if (isLow(state, sku)) statuses.push('low')
  return statuses
}

/** Issuable lots in order: earliest expiry first, then earliest received. */
export function fefoLots(state: State, sku: string): Lot[] {
  return lotsOf(state, sku)
    .filter((l) => !isExpired(l.expiry))
    .sort(
      (a, b) =>
        a.expiry.localeCompare(b.expiry) || a.received.localeCompare(b.received) || a.lot.localeCompare(b.lot),
    )
}

export type PickCheck = { ok: true } | { ok: false; reason: 'expired' | 'not-found' | 'not-recommended' }

export function checkPickedLot(state: State, sku: string, lotCode: string): PickCheck {
  const picked = lotsOf(state, sku).find((l) => l.lot === lotCode.trim().toUpperCase())
  if (!picked) return { ok: false, reason: 'not-found' }
  if (isExpired(picked.expiry)) return { ok: false, reason: 'expired' }
  if (fefoLots(state, sku)[0]?.lot !== picked.lot) return { ok: false, reason: 'not-recommended' }
  return { ok: true }
}

export type Allocation = { lot: string; expiry: string; qty: number }

const isQty = (qty: number) => Number.isSafeInteger(qty) && qty > 0

export type IssuePlan = { ok: true; allocations: Allocation[] } | { ok: false; error: string }

export function planIssue(state: State, sku: string, qty: number): IssuePlan {
  const item = findSku(state, sku)
  if (!item) return { ok: false, error: 'ไม่พบสินค้า' }
  if (!isQty(qty)) return { ok: false, error: 'จำนวนต้องเป็นจำนวนเต็มมากกว่า 0' }
  const usable = usableQty(state, item.code)
  if (qty > usable) return { ok: false, error: `เบิกเกินยอด มีที่เบิกได้จริง ${usable} ${item.unit}` }

  const allocations: Allocation[] = []
  let remaining = qty
  for (const l of fefoLots(state, item.code)) {
    if (remaining === 0) break
    const take = Math.min(l.qty, remaining)
    allocations.push({ lot: l.lot, expiry: l.expiry, qty: take })
    remaining -= take
  }
  return { ok: true, allocations }
}

export type IssueInput = { sku: string; qty: number; actor: string; pickedLot?: string | null }

export function issue(state: State, input: IssueInput, time: string): Result {
  if (!input.actor) return { ok: false, error: 'กรุณาเลือกชื่อผู้ทำรายการ' }
  if (input.pickedLot && !checkPickedLot(state, input.sku, input.pickedLot).ok) {
    return { ok: false, error: 'Lot ที่สแกนไม่ใช่ Lot ที่แนะนำ' }
  }
  const plan = planIssue(state, input.sku, input.qty)
  if (!plan.ok) return plan
  const code = findSku(state, input.sku)!.code

  const lots = state.lots.map((l) => {
    const used = l.sku === code ? plan.allocations.find((a) => a.lot === l.lot) : undefined
    return used ? { ...l, qty: l.qty - used.qty } : l
  })
  const records: Tx[] = plan.allocations.map((a, i) => ({
    id: `tx-${state.history.length + i + 1}`,
    type: 'issue',
    date: APP_DATE,
    time,
    actor: input.actor,
    sku: code,
    lot: a.lot,
    qty: a.qty,
  }))
  return { ok: true, state: { ...state, lots, history: [...state.history, ...records] } }
}

export type WriteOffInput = { sku: string; lot: string; actor: string }

/** Removes the whole balance of an expired lot, recorded separately from issues. */
export function writeOffExpired(state: State, input: WriteOffInput, time: string): Result {
  if (!input.actor) return { ok: false, error: 'กรุณาเลือกชื่อผู้ทำรายการ' }
  if (!isStockStaff(state, input.actor)) return { ok: false, error: 'ไม่มีสิทธิ์นำสินค้าออก' }
  const target = lotsOf(state, input.sku).find((l) => l.lot === input.lot)
  if (!target) return { ok: false, error: 'ไม่พบ Lot ที่มียอดคงเหลือ' }
  if (!isExpired(target.expiry)) return { ok: false, error: 'นำออกได้เฉพาะ Lot ที่หมดอายุแล้ว' }

  const lots = state.lots.map((l) => (l === target ? { ...l, qty: 0 } : l))
  const record: Tx = {
    id: `tx-${state.history.length + 1}`,
    type: 'expired',
    date: APP_DATE,
    time,
    actor: input.actor,
    sku: target.sku,
    lot: target.lot,
    qty: target.qty,
  }
  return { ok: true, state: { ...state, lots, history: [...state.history, record] } }
}

export type ReceiveInput = {
  sku: string
  lot: string
  expiry: string
  qty: number
  actor: string
  reason?: string
}

export type ReceiveCheck = {
  existing?: Lot
  /** The lot exists with another expiry date, so a typed reason is required. */
  expiryChanged: boolean
  error?: string
}

export function checkReceive(state: State, input: Pick<ReceiveInput, 'sku' | 'lot' | 'expiry'>): ReceiveCheck {
  const item = findSku(state, input.sku)
  const lotCode = input.lot.trim().toUpperCase()
  const existing = item && state.lots.find((l) => l.sku === item.code && l.lot === lotCode)
  const expiryChanged = !!existing && isIsoDate(input.expiry) && existing.expiry !== input.expiry
  const fail = (error: string) => ({ existing, expiryChanged, error })

  if (!item) return fail('ไม่พบรหัสสินค้า')
  if (!lotCode) return fail('กรุณาระบุ Lot')
  if (lotCode.includes('|')) return fail('Lot ห้ามมีเครื่องหมาย |')
  if (!isIsoDate(input.expiry)) return fail('กรุณาระบุวันหมดอายุ')
  if (isExpired(input.expiry)) return fail('ห้ามรับเข้า Lot ที่หมดอายุแล้ว')
  return { existing, expiryChanged }
}

export function receive(state: State, input: ReceiveInput, time: string): Result {
  if (!input.actor) return { ok: false, error: 'กรุณาเลือกชื่อผู้ทำรายการ' }
  if (!isStockStaff(state, input.actor)) return { ok: false, error: 'ไม่มีสิทธิ์รับเข้าสินค้า' }
  const check = checkReceive(state, input)
  if (check.error) return { ok: false, error: check.error }
  if (!isQty(input.qty)) return { ok: false, error: 'จำนวนต้องเป็นจำนวนเต็มมากกว่า 0' }
  const reason = input.reason?.trim() ?? ''
  if (check.expiryChanged && !reason) return { ok: false, error: 'กรุณาพิมพ์เหตุผลที่แก้วันหมดอายุ' }

  const code = findSku(state, input.sku)!.code
  const lotCode = input.lot.trim().toUpperCase()
  const { existing } = check
  const lots = existing
    ? state.lots.map((l) => (l === existing ? { ...l, expiry: input.expiry, qty: l.qty + input.qty } : l))
    : [...state.lots, { sku: code, lot: lotCode, expiry: input.expiry, received: APP_DATE, qty: input.qty }]

  const record: Tx = {
    id: `tx-${state.history.length + 1}`,
    type: 'receive',
    date: APP_DATE,
    time,
    actor: input.actor,
    sku: code,
    lot: lotCode,
    qty: input.qty,
    ...(check.expiryChanged && existing
      ? { correction: { oldExpiry: existing.expiry, newExpiry: input.expiry, reason } }
      : {}),
  }
  return { ok: true, state: { ...state, lots, history: [...state.history, record] } }
}
