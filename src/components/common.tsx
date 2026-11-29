import { useState, type ReactNode } from 'react'
import { paginate } from '../domain/report.ts'
import { expiryTier, searchSkus, skuStatuses, type Status } from '../domain/stock.ts'
import type { State } from '../domain/types.ts'

const STATUS_TEXT: Record<Status, string> = {
  expired: 'หมดอายุ',
  near: 'ใกล้หมดอายุ',
  low: 'ใกล้หมด',
}

export function Badge({ status }: { status: Status | 'ok' }) {
  return <span className={`badge ${status}`}>{status === 'ok' ? 'ปกติ' : STATUS_TEXT[status]}</span>
}

export function SkuBadges({ state, sku }: { state: State; sku: string }) {
  const statuses = skuStatuses(state, sku)
  return (
    <span className="badges">
      {statuses.length === 0 ? <Badge status="ok" /> : statuses.map((s) => <Badge key={s} status={s} />)}
    </span>
  )
}

export function LotBadge({ expiry }: { expiry: string }) {
  const tier = expiryTier(expiry)
  if (!tier) return null
  return <Badge status={tier === 'expired' ? 'expired' : 'near'} />
}

export function Disclaimer() {
  return (
    <p className="disclaimer">
      <strong>ต้นแบบ (MVP)</strong> ข้อมูลเก็บในเครื่องนี้เท่านั้น ยังไม่พร้อมใช้งานจริงในโรงพยาบาล · แชตในแอปเป็นการจำลอง
    </p>
  )
}

export function Alert({ tone, children }: { tone: 'error' | 'warn' | 'success' | 'info'; children: ReactNode }) {
  return (
    <div className={`alert ${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
      {children}
    </div>
  )
}

/** Search by partial name or code, as the fallback to scanning. */
export function SkuSearch({ state, onSelect }: { state: State; onSelect: (sku: string) => void }) {
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const results = searchSkus(state, query)
  const view = paginate(results, page, 50)
  return (
    <>
      <input
        className="input"
        type="search"
        placeholder="ค้นหาชื่อหรือรหัสสินค้า"
        aria-label="ค้นหาชื่อหรือรหัสสินค้า"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value)
          setPage(1)
        }}
      />
      {results.length === 0 && <p className="empty">ไม่พบสินค้า</p>}
      <ul className="list">
        {view.rows.map((s) => {
          const lots = state.lots.filter((l) => l.sku === s.code && l.qty > 0)
          const total = lots.reduce((n, l) => n + l.qty, 0)
          return (
            <li key={s.code}>
              <button className="row" onClick={() => onSelect(s.code)}>
                <span className="row-main">
                  <small>{s.code}</small>
                  <strong>{s.name}</strong>
                  <SkuBadges state={state} sku={s.code} />
                </span>
                <span className="row-qty">
                  <strong>{total}</strong>
                  <small>{s.unit}</small>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </>
  )
}
