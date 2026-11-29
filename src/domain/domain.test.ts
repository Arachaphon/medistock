import { describe, expect, it, vi } from 'vitest'
import { addSku, removeLot, removeSku } from './catalog.ts'
import { runDailyRound, visibleMessages } from './alerts.ts'
import { parseDeepLink } from './deeplink.ts'
import { roleOf } from './permissions.ts'
import { formatQr, parseQr, QR_SET } from './qr.ts'
import { expiryRows, issuedRows, lowRows, paginate, sortRows, stockRows } from './report.ts'
import { createSeedState, OWNER, SKUS } from './seed.ts'
import {
  checkPickedLot,
  expiryTier,
  fefoLots,
  issue,
  planIssue,
  receive,
  searchSkus,
  skuStatuses,
  totalQty,
  usableQty,
  writeOffExpired,
} from './stock.ts'
import type { Result, State } from './types.ts'
import { chooseUser, setRecipient, setRole } from './users.ts'

// The seed data is written around this day.
vi.hoisted(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 10, 29, 10, 0))
})

const seed = () => chooseUser(createSeedState(), OWNER)

function unwrap(result: Result): State {
  if (!result.ok) throw new Error(result.error)
  return result.state
}

const take = (state: State, sku: string, qty: number) => unwrap(issue(state, { sku, qty, actor: OWNER }, '10:00'))

const put = (state: State, sku: string, lot: string, expiry: string, qty: number, reason?: string) =>
  unwrap(receive(state, { sku, lot, expiry, qty, actor: OWNER, reason }, '10:00'))

const lotQty = (state: State, lot: string) => state.lots.find((l) => l.lot === lot)?.qty

describe('receive', () => {
  it('#4 creates a new lot and records the actor', () => {
    const before = seed()
    const after = put(before, 'MED-001', 'L001C', '2028-02-28', 10)
    expect(totalQty(after, 'MED-001')).toBe(totalQty(before, 'MED-001') + 10)
    expect(after.lots.find((l) => l.lot === 'L001C')?.received).toBe('2026-11-29')
    expect(after.history.at(-1)).toMatchObject({ type: 'receive', actor: OWNER, lot: 'L001C', qty: 10 })
  })

  it('#5 adds to an existing lot and keeps its received date', () => {
    const after = put(seed(), 'MED-001', 'l001a', '2027-08-31', 5)
    const lots = after.lots.filter((l) => l.lot === 'L001A')
    expect(lots).toHaveLength(1)
    expect(lots[0]).toMatchObject({ qty: 20, received: '2026-06-10' })
  })

  it('#27 rejects an expired lot but accepts one expiring today', () => {
    const input = { sku: 'MED-001', lot: 'L001X', qty: 1, actor: OWNER }
    expect(receive(seed(), { ...input, expiry: '2026-11-28' }, '10:00').ok).toBe(false)
    expect(receive(seed(), { ...input, expiry: '2026-11-29' }, '10:00').ok).toBe(true)
  })

  it('#28 needs a reason to change the expiry date', () => {
    const input = { sku: 'MED-001', lot: 'L001A', expiry: '2027-09-30', qty: 5, actor: OWNER }
    expect(receive(seed(), input, '10:00').ok).toBe(false)
    expect(receive(seed(), { ...input, reason: '   ' }, '10:00').ok).toBe(false)
    const after = unwrap(receive(seed(), { ...input, reason: 'อันเก่ากรอกผิด' }, '10:00'))
    expect(after.lots.find((l) => l.lot === 'L001A')).toMatchObject({ expiry: '2027-09-30', qty: 20 })
    expect(after.history.at(-1)?.correction).toEqual({
      oldExpiry: '2027-08-31',
      newExpiry: '2027-09-30',
      reason: 'อันเก่ากรอกผิด',
    })
  })

  it('rejects bad input', () => {
    const base = { sku: 'MED-001', lot: 'L001C', expiry: '2028-02-28', qty: 1, actor: OWNER }
    for (const bad of [{ sku: 'X' }, { lot: ' ' }, { lot: 'A|B' }, { expiry: '2028-02-30' }, { qty: 0 }, { qty: 1.5 }]) {
      expect(receive(seed(), { ...base, ...bad }, '10:00').ok).toBe(false)
    }
  })
})

describe('issue', () => {
  it('#6 uses FEFO and #7 FIFO on equal expiry', () => {
    expect(fefoLots(seed(), 'MED-005')[0].lot).toBe('L005B')
    expect(fefoLots(seed(), 'MED-002')[0].lot).toBe('L002A')
  })

  it('#8 never recommends or issues an expired lot', () => {
    expect(fefoLots(seed(), 'MED-011')[0].lot).toBe('L011B')
    expect(checkPickedLot(seed(), 'MED-011', 'L011A')).toEqual({ ok: false, reason: 'expired' })
    expect(planIssue(seed(), 'MED-011', 15).ok).toBe(false)
  })

  it('#9 splits across lots in order', () => {
    const after = take(seed(), 'MED-005', 50)
    expect(lotQty(after, 'L005B')).toBe(0)
    expect(lotQty(after, 'L005A')).toBe(50)
    expect(after.history).toHaveLength(8)
  })

  it('#10 blocks a lot that is not recommended', () => {
    expect(checkPickedLot(seed(), 'MED-005', 'L005A')).toEqual({ ok: false, reason: 'not-recommended' })
    expect(issue(seed(), { sku: 'MED-005', qty: 1, actor: OWNER, pickedLot: 'L005A' }, '10:00').ok).toBe(false)
    expect(issue(seed(), { sku: 'MED-005', qty: 1, actor: OWNER, pickedLot: 'L005B' }, '10:00').ok).toBe(true)
  })

  it('#11 rejects more than the usable quantity and states it', () => {
    const result = issue(seed(), { sku: 'MED-011', qty: 15, actor: OWNER }, '10:00')
    expect(result.ok ? '' : result.error).toContain('14')
  })

  it('#12 keeps balances equal to a manual ledger over 10 transactions', () => {
    let state = seed()
    const expected = new Map(SKUS.map((s) => [s.code, totalQty(state, s.code)]))
    const moves: [string, number][] = [
      ['MED-001', -16], ['MED-002', -41], ['MED-004', 3], ['MED-005', -70], ['MED-006', -13],
      ['MED-007', 8], ['MED-009', -18], ['MED-010', -1], ['MED-014', 8], ['MED-001', 4],
    ]
    for (const [sku, delta] of moves) {
      state =
        delta < 0
          ? take(state, sku, -delta)
          : put(state, sku, `NEW-${sku}`, '2028-12-31', delta)
      expected.set(sku, expected.get(sku)! + delta)
    }
    for (const s of SKUS) expect(totalQty(state, s.code)).toBe(expected.get(s.code))
    expect(state.lots.every((l) => l.qty >= 0)).toBe(true)
  })
})

describe('status', () => {
  it('uses 0-30, 31-60 and 61-90 day tiers', () => {
    expect(expiryTier('2026-11-28')).toBe('expired')
    expect(expiryTier('2026-11-29')).toBe('0-30')
    expect(expiryTier('2026-12-29')).toBe('0-30')
    expect(expiryTier('2026-12-30')).toBe('31-60')
    expect(expiryTier('2027-01-29')).toBe('61-90')
    expect(expiryTier('2027-02-27')).toBe('61-90')
    expect(expiryTier('2027-02-28')).toBeNull()
  })

  it('#29 labels the seeded SKUs', () => {
    const labels = (sku: string) => skuStatuses(seed(), sku)
    expect(labels('MED-011')).toEqual(['expired'])
    expect(labels('MED-009')).toEqual(['near', 'low'])
    expect(labels('MED-006')).toEqual(['near'])
    expect(labels('MED-010')).toEqual(['near'])
    expect(labels('MED-003')).toEqual(['low'])
    expect(labels('MED-014')).toEqual(['low'])
    expect(labels('MED-001')).toEqual([])
  })

  it('treats a quantity equal to the reorder point as normal', () => {
    expect(skuStatuses(take(seed(), 'MED-001', 5), 'MED-001')).toEqual([])
    expect(skuStatuses(take(seed(), 'MED-001', 6), 'MED-001')).toEqual(['low'])
    expect(usableQty(seed(), 'MED-011')).toBe(14)
  })

  it('#13 searches by partial name or code', () => {
    expect(searchSkus(seed(), 'ผ้าก๊อซ').map((s) => s.code)).toEqual(['MED-005'])
    expect(searchSkus(seed(), 'med005').map((s) => s.code)).toEqual(['MED-005'])
  })
})

describe('alerts', () => {
  const lowSkus = (state: State) => runDailyRound(state).sent[0].low.items.map((i) => i.sku)

  it('#16 sends one card with all current items every round', () => {
    const first = runDailyRound(seed())
    expect(first.sent.map((m) => m.kind)).toEqual(['daily'])
    expect(lowSkus(first.state)).toEqual(['MED-003', 'MED-009', 'MED-014'])
    expect(runDailyRound(first.state).state.messages).toHaveLength(2)
    expect(lowSkus(put(first.state, 'MED-014', 'L014A', '2027-04-30', 8))).toEqual(['MED-003', 'MED-009'])
  })

  it('#25 limits each section to 5 items ordered by code and counts them all', () => {
    const state = take(take(take(seed(), 'MED-001', 6), 'MED-004', 16), 'MED-005', 51)
    const [card] = runDailyRound(state).sent
    expect(card.low.items.map((i) => i.sku)).toEqual(['MED-001', 'MED-003', 'MED-004', 'MED-005', 'MED-009'])
    expect(card.low.total).toBe(6)
  })

  it('#14 #15 lists near-expiry and expired lots in separate sections', () => {
    const [card] = runDailyRound(take(seed(), 'MED-001', 6)).sent
    expect(card.low.items.find((i) => i.sku === 'MED-001')).toMatchObject({ usable: 19, reorderPoint: 20 })
    expect(card.near.items.map((i) => i.lot)).toEqual(['L006A', 'L009A', 'L010A'])
    expect(card.expired.items.map((i) => i.lot)).toEqual(['L011A'])
  })

  it('#22 #26 shows messages only to selected recipients of that message', () => {
    const sent = runDailyRound(seed()).state
    expect(visibleMessages(sent)).toHaveLength(1)
    expect(visibleMessages(chooseUser(sent, 'พนักงาน A'))).toHaveLength(0)
    const addedLater = setRecipient(sent, 'พนักงาน A', true)
    expect(visibleMessages(chooseUser(addedLater, 'พนักงาน A'))).toHaveLength(0)
    const unticked = setRecipient(sent, OWNER, false)
    expect(visibleMessages(unticked)).toHaveLength(0)
  })

  it('sends nothing when nobody receives it', () => {
    const none = setRecipient(seed(), OWNER, false)
    expect(runDailyRound(none).state).toBe(none)
  })

  it('lets only the owner change recipients', () => {
    const staff = chooseUser(seed(), 'พนักงาน A')
    expect(setRecipient(staff, 'พนักงาน A', true)).toBe(staff)
  })
})

describe('permissions', () => {
  const input = { sku: 'MED-001', lot: 'L001C', expiry: '2028-02-28', qty: 1 }

  it('gives the seeded users their roles and new names issue-only', () => {
    const roles = [OWNER, 'พนักงาน A', 'พนักงาน B', 'คนใหม่', 'constructor'].map((name) => roleOf(seed(), name))
    expect(roles).toEqual(['owner', 'manager', 'issuer', 'issuer', 'issuer'])
  })

  it('lets stock staff receive and everyone issue', () => {
    expect(receive(seed(), { ...input, actor: 'พนักงาน A' }, '10:00').ok).toBe(true)
    expect(receive(seed(), { ...input, actor: 'พนักงาน B' }, '10:00').ok).toBe(false)
    expect(issue(seed(), { sku: 'MED-001', qty: 1, actor: 'พนักงาน B' }, '10:00').ok).toBe(true)
  })

  it('never makes an issue-only user an alert recipient', () => {
    const state = seed()
    expect(setRecipient(state, 'พนักงาน B', true)).toBe(state)
    const added = setRecipient(state, 'พนักงาน A', true)
    expect(setRole(added, 'พนักงาน A', 'issuer').recipients).toEqual([OWNER])
  })

  it('lets only the owner assign roles and keeps the owner role fixed', () => {
    const state = seed()
    expect(roleOf(setRole(state, 'พนักงาน B', 'manager'), 'พนักงาน B')).toBe('manager')
    expect(setRole(state, OWNER, 'issuer')).toBe(state)
    const manager = chooseUser(state, 'พนักงาน A')
    expect(setRole(manager, 'พนักงาน B', 'manager')).toBe(manager)
  })
})

describe('write-off', () => {
  const input = { sku: 'MED-011', lot: 'L011A', actor: OWNER }

  it('empties an expired lot and records it apart from issues', () => {
    const after = unwrap(writeOffExpired(seed(), input, '10:00'))
    expect(lotQty(after, 'L011A')).toBe(0)
    expect(after.history.at(-1)).toMatchObject({ type: 'expired', lot: 'L011A', qty: 5, actor: OWNER })
    expect(issuedRows(after, '2026-11-29', '2026-11-29')).toEqual([])
    expect(runDailyRound(after).sent[0].expired.total).toBe(0)
    expect(writeOffExpired(after, input, '10:01').ok).toBe(false)
  })

  it('rejects usable lots and issue-only users', () => {
    expect(writeOffExpired(seed(), { ...input, lot: 'L011B' }, '10:00').ok).toBe(false)
    expect(writeOffExpired(seed(), { ...input, actor: 'พนักงาน B' }, '10:00').ok).toBe(false)
  })
})

describe('deep link', () => {
  it('reads the page from a plain or LIFF-wrapped query', () => {
    expect(parseDeepLink('?tab=issue')).toEqual({ tab: 'issue' })
    expect(parseDeepLink('?tab=report&section=low')).toEqual({ tab: 'report', section: 'low' })
    const wrapped = `?liff.state=${encodeURIComponent('?tab=report&section=expiry')}`
    expect(parseDeepLink(wrapped)).toEqual({ tab: 'report', section: 'expiry' })
  })

  it('ignores unknown values', () => {
    expect(parseDeepLink('')).toEqual({})
    expect(parseDeepLink('?tab=admin&section=x&liff.state=%2F')).toEqual({})
  })
})

describe('report', () => {
  it('#20 removes a SKU from low stock after receiving enough', () => {
    expect(lowRows(seed()).map((r) => r.sku)).toEqual(['MED-003', 'MED-009', 'MED-014'])
    const after = put(seed(), 'MED-014', 'L014A', '2027-04-30', 8)
    expect(lowRows(after).map((r) => r.sku)).toEqual(['MED-003', 'MED-009'])
  })

  it('#21 groups near-expiry lots', () => {
    expect(expiryRows(seed()).map((r) => [r.lot, r.tier])).toEqual([
      ['L006A', '0-30'],
      ['L009A', '31-60'],
      ['L010A', '61-90'],
      ['L011A', 'expired'],
    ])
  })

  it('#23 pages by 10 and sorts both ways', () => {
    const rows = sortRows(stockRows(seed()), 'qty', 'desc')
    expect(rows[0].qty).toBeGreaterThanOrEqual(rows[1].qty)
    expect(paginate(rows, 1).rows).toHaveLength(10)
    expect(paginate(rows, 2).rows).toHaveLength(5)
    expect(paginate(rows, 9).page).toBe(2)
  })

  it('#24 filters issued rows by date range', () => {
    expect(issuedRows(seed(), '2026-11-24', '2026-11-26').map((r) => r.date).sort()).toEqual([
      '2026-11-24',
      '2026-11-25',
      '2026-11-26',
    ])
  })
})

describe('qr', () => {
  it('round-trips every sticker', () => {
    expect(QR_SET).toHaveLength(23)
    for (const data of QR_SET) expect(parseQr(formatQr(data))).toEqual(data)
  })

  it('rejects foreign or broken codes', () => {
    for (const text of ['', 'hello', 'MS2|A|B|2027-01-01', 'MS1|A|B', 'MS1|A|B|2027-13-01']) {
      expect(parseQr(text)).toBeNull()
    }
  })
})

describe('catalog', () => {
  const item = { code: 'med-016', name: 'แอลกอฮอล์', unit: 'ขวด', reorderPoint: 5 }

  it('adds a product that can then be received', () => {
    const added = unwrap(addSku(seed(), item))
    expect(lowRows(added).map((r) => r.sku)).toContain('MED-016')
    expect(totalQty(put(added, 'MED-016', 'A1', '2028-01-01', 8), 'MED-016')).toBe(8)
    expect(addSku(added, item).ok).toBe(false)
    expect(addSku(seed(), { ...item, reorderPoint: NaN }).ok).toBe(false)
  })

  it('removes a product and its lots but keeps history readable', () => {
    const after = unwrap(removeSku(take(seed(), 'MED-001', 1), 'MED-001'))
    expect(after.skus.some((s) => s.code === 'MED-001')).toBe(false)
    expect(after.lots.some((l) => l.sku === 'MED-001')).toBe(false)
    expect(issuedRows(after, '2026-11-29', '2026-11-29')[0]?.name).toBe('(ลบแล้ว)')
  })

  it('removes one lot, only for stock staff', () => {
    expect(unwrap(removeLot(seed(), 'MED-001', 'L001A')).lots.some((l) => l.lot === 'L001A')).toBe(false)
    expect(removeLot(chooseUser(seed(), 'พนักงาน B'), 'MED-001', 'L001A').ok).toBe(false)
  })
})
