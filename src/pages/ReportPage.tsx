import { useState, type ReactNode } from 'react'
import { Alert, Badge, LotBadge, SkuBadges } from '../components/common.tsx'
import SendExpiryButton from '../components/SendExpiryButton.tsx'
import WriteOffButton from '../components/WriteOffButton.tsx'
import { APP_DATE } from '../domain/date.ts'
import {
  expiryRows,
  issuedRows,
  lowRows,
  paginate,
  SORT_LABELS,
  sortRows,
  stockRows,
  type SortDir,
  type SortKey,
} from '../domain/report.ts'
import { isLow, type Tier } from '../domain/stock.ts'
import type { PageProps } from './props.ts'

export type SectionId = 'stock' | 'issued' | 'low' | 'expiry'

/** Each section offers only the sort keys its data has. */
const SECTIONS: Record<SectionId, { label: string; sorts: SortKey[] }> = {
  stock: { label: 'คงเหลือ', sorts: ['code', 'name', 'qty'] },
  issued: { label: 'ถูกเบิก', sorts: ['code', 'name', 'qty', 'date'] },
  low: { label: 'ใกล้หมด', sorts: ['code', 'name', 'qty'] },
  expiry: { label: 'ใกล้หมดอายุ', sorts: ['code', 'name', 'qty', 'expiry'] },
}

const TIERS: { id: Tier; label: string }[] = [
  { id: 'expired', label: 'หมดอายุแล้ว' },
  { id: '0-30', label: '0–30 วัน' },
  { id: '31-60', label: '31–60 วัน' },
  { id: '61-90', label: '61–90 วัน' },
]

type TableProps<T> = { rows: T[]; head: string[]; render: (row: T) => ReactNode }

function Table<T>({ rows, head, render }: TableProps<T>) {
  const [page, setPage] = useState(1)
  const view = paginate(rows, page)
  if (rows.length === 0) return <p className="empty">ไม่มีรายการ</p>
  return (
    <>
      <table>
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>{view.rows.map(render)}</tbody>
      </table>
      <div className="pager">
        <button className="btn" disabled={view.page === 1} onClick={() => setPage(view.page - 1)}>
          ก่อนหน้า
        </button>
        <span>
          หน้า {view.page} / {view.pages} · {rows.length} แถว
        </span>
        <button className="btn" disabled={view.page === view.pages} onClick={() => setPage(view.page + 1)}>
          ถัดไป
        </button>
      </div>
    </>
  )
}

type ProductProps = { sku: string; name: string; extra?: ReactNode; badges: ReactNode }

function Product({ sku, name, extra, badges }: ProductProps) {
  return (
    <td>
      <small>{sku}</small>
      <strong>{name}</strong>
      {extra}
      {badges}
    </td>
  )
}

export default function ReportPage({ initialSection = 'stock', ...page }: PageProps & { initialSection?: SectionId }) {
  const { state } = page
  const [section, setSection] = useState<SectionId>(initialSection)
  const [sort, setSort] = useState<SortKey>('code')
  const [dir, setDir] = useState<SortDir>('asc')
  const [from, setFrom] = useState(APP_DATE)
  const [to, setTo] = useState(APP_DATE)

  // A changed key remounts the table, which returns it to page 1.
  const tableKey = `${section}-${sort}-${dir}-${from}-${to}`

  return (
    <>
      <h2>รายงานประจำวัน</h2>
      <div className="segmented">
        {(Object.keys(SECTIONS) as SectionId[]).map((id) => (
          <button
            key={id}
            className={section === id ? 'active' : ''}
            onClick={() => {
              setSection(id)
              if (!SECTIONS[id].sorts.includes(sort)) setSort('code')
            }}
          >
            {SECTIONS[id].label}
          </button>
        ))}
      </div>

      <div className="sortbar">
        <label>
          เรียงตาม
          <select className="input" name="sort" value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
            {SECTIONS[section].sorts.map((key) => (
              <option key={key} value={key}>
                {SORT_LABELS[key]}
              </option>
            ))}
          </select>
        </label>
        <button className="btn" onClick={() => setDir(dir === 'asc' ? 'desc' : 'asc')}>
          {dir === 'asc' ? 'น้อยไปมาก ↑' : 'มากไปน้อย ↓'}
        </button>
      </div>

      {section === 'stock' && (
        <Table
          key={tableKey}
          rows={sortRows(stockRows(state), sort, dir)}
          head={['สินค้า', 'ยอดรวม', 'ใช้ได้']}
          render={(r) => (
            <tr key={r.sku}>
              <Product
                sku={r.sku}
                name={r.name}
                extra={<small>หน่วย: {r.unit}</small>}
                badges={<SkuBadges state={state} sku={r.sku} />}
              />
              <td className="num">{r.total}</td>
              <td className="num">{r.usable}</td>
            </tr>
          )}
        />
      )}

      {section === 'issued' && (
        <>
          <div className="daterange">
            <label>
              ตั้งแต่
              <input className="input" name="from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            </label>
            <label>
              ถึง
              <input className="input" name="to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
            </label>
          </div>
          {!from || !to || from > to ? (
            <Alert tone="warn">กรุณาเลือกช่วงวันที่ให้ถูกต้อง</Alert>
          ) : (
            <Table
              key={tableKey}
              rows={sortRows(issuedRows(state, from, to), sort, dir)}
              head={['สินค้า', 'วันที่', 'จำนวน']}
              render={(r) => (
                <tr key={r.id}>
                  <Product
                    sku={r.sku}
                    name={r.name}
                    extra={
                      <small>
                        Lot {r.lot} · {r.actor}
                      </small>
                    }
                    badges={<SkuBadges state={state} sku={r.sku} />}
                  />
                  <td className="date">
                    {r.date}
                    <small>{r.time}</small>
                  </td>
                  <td className="num">{r.qty}</td>
                </tr>
              )}
            />
          )}
        </>
      )}

      {section === 'low' && (
        <Table
          key={tableKey}
          rows={sortRows(lowRows(state), sort, dir)}
          head={['สินค้า', 'คงเหลือ', 'จุดสั่งซื้อ', 'ขาด']}
          render={(r) => (
            <tr key={r.sku}>
              <Product
                sku={r.sku}
                name={r.name}
                extra={<small>หน่วย: {r.unit}</small>}
                badges={<SkuBadges state={state} sku={r.sku} />}
              />
              <td className="num">{r.usable}</td>
              <td className="num">{r.reorderPoint}</td>
              <td className="num shortfall">{r.shortfall}</td>
            </tr>
          )}
        />
      )}

      {section === 'expiry' && <SendExpiryButton items={expiryRows(state)} />}

      {section === 'expiry' &&
        TIERS.map((tier) => (
          <section key={tier.id} data-tier={tier.id}>
            <h3>{tier.label}</h3>
            <Table
              key={`${tableKey}-${tier.id}`}
              rows={sortRows(
                expiryRows(state).filter((r) => r.tier === tier.id),
                sort,
                dir,
              )}
              head={['สินค้า', 'หมดอายุ', 'จำนวน']}
              render={(r) => (
                <tr key={`${r.sku}-${r.lot}`}>
                  <Product
                    sku={r.sku}
                    name={r.name}
                    extra={
                      <>
                        <small>Lot {r.lot}</small>
                        {r.tier === 'expired' && <WriteOffButton {...page} lot={r} unit={r.unit} />}
                      </>
                    }
                    badges={
                      // The row is a lot, so label that lot, plus the SKU's low-stock state.
                      <span className="badges">
                        <LotBadge expiry={r.expiry} />
                        {isLow(state, r.sku) && <Badge status="low" />}
                      </span>
                    }
                  />
                  <td className="date">
                    {r.expiry}
                    <small>{r.days < 0 ? `เกินมา ${-r.days} วัน` : `เหลือ ${r.days} วัน`}</small>
                  </td>
                  <td className="num">{r.qty}</td>
                </tr>
              )}
            />
          </section>
        ))}
    </>
  )
}
