import { useState } from 'react'
import { Alert, LotBadge, SkuBadges, SkuSearch } from '../components/common.tsx'
import AddSkuForm from '../components/AddSkuForm.tsx'
import ConfirmButton from '../components/ConfirmButton.tsx'
import ScanButton, { QrSvg } from '../components/Scanner.tsx'
import WriteOffButton from '../components/WriteOffButton.tsx'
import { removeLot, removeSku } from '../domain/catalog.ts'
import { daysUntil } from '../domain/date.ts'
import { isStockStaff } from '../domain/permissions.ts'
import { formatQr } from '../domain/qr.ts'
import { fefoLots, findSku, isExpired, lotsOf, totalQty, usableQty } from '../domain/stock.ts'
import type { State, Tx } from '../domain/types.ts'
import type { PageProps } from './props.ts'

const TX_LABELS: Record<Tx['type'], string> = { receive: 'รับเข้า', issue: 'เบิก', expired: 'หมดอายุ' }

function History({ state }: { state: State }) {
  return (
    <ul className="list">
      {[...state.history].reverse().map((t) => (
        <li key={t.id} className="card history">
          <span className="row-main">
            <span className={`tag ${t.type}`}>{TX_LABELS[t.type]}</span>
            <strong>
              {t.sku} {findSku(state, t.sku)?.name ?? '(ลบแล้ว)'}
            </strong>
            <small>
              Lot {t.lot} · {t.actor}
            </small>
            <small>
              {t.date} {t.time}
            </small>
            {t.correction && (
              <small className="correction">
                แก้วันหมดอายุ {t.correction.oldExpiry} เป็น {t.correction.newExpiry} · เหตุผล: {t.correction.reason} ·
                ผู้แก้: {t.actor}
              </small>
            )}
          </span>
          <span className="row-qty">
            <strong>
              {t.type === 'receive' ? '+' : '−'}
              {t.qty}
            </strong>
            <small>{findSku(state, t.sku)?.unit}</small>
          </span>
        </li>
      ))}
    </ul>
  )
}

function Detail({ code, onBack, ...page }: PageProps & { code: string; onBack: () => void }) {
  const { state, setState, notify } = page
  const staff = isStockStaff(state)
  const item = findSku(state, code)!
  const order = fefoLots(state, code).map((l) => l.lot)
  const lots = lotsOf(state, code).sort((a, b) => a.expiry.localeCompare(b.expiry) || a.received.localeCompare(b.received))
  return (
    <>
      <button className="link" onClick={onBack}>
        ‹ กลับรายการสินค้า
      </button>
      <div className="card sku-head">
        <small>{item.code}</small>
        <h2>{item.name}</h2>
        <SkuBadges state={state} sku={code} />
        <div className="stats">
          <div>
            <strong>{totalQty(state, code)}</strong>
            <small>ยอดรวม ({item.unit})</small>
          </div>
          <div>
            <strong>{usableQty(state, code)}</strong>
            <small>ยอดที่ใช้ได้</small>
          </div>
          <div>
            <strong>{item.reorderPoint}</strong>
            <small>จุดสั่งซื้อ</small>
          </div>
        </div>
      </div>
      <h3>แยกตาม Lot</h3>
      {lots.length === 0 && <p className="empty">ไม่มีสินค้าคงเหลือ</p>}
      <ul className="list">
        {lots.map((l) => (
          <li key={l.lot} className={`card lot ${isExpired(l.expiry) ? 'is-expired' : ''}`}>
            <span className="row-main">
              <strong>
                {l.lot} <LotBadge expiry={l.expiry} />
              </strong>
              <small>
                หมดอายุ {l.expiry}
                {!isExpired(l.expiry) && ` (เหลือ ${daysUntil(l.expiry)} วัน)`}
              </small>
              <small>รับเข้า {l.received}</small>
              <small>{isExpired(l.expiry) ? 'ห้ามเบิก' : `ลำดับเบิกที่ ${order.indexOf(l.lot) + 1}`}</small>
              {isExpired(l.expiry) && <WriteOffButton {...page} lot={l} unit={item.unit} />}
              <details>
                <summary>QR ของ Lot นี้</summary>
                <QrSvg text={formatQr(l)} />
              </details>
              {staff && (
                <ConfirmButton
                  label="ลบ Lot"
                  question={`ลบ Lot ${l.lot} จำนวน ${l.qty} ${item.unit}? กู้คืนไม่ได้`}
                  onConfirm={() => {
                    const result = removeLot(state, code, l.lot)
                    if (!result.ok) return notify(result.error)
                    setState(result.state)
                    notify('ลบ Lot แล้ว')
                  }}
                />
              )}
            </span>
            <span className="row-qty">
              <strong>{l.qty}</strong>
              <small>{item.unit}</small>
            </span>
          </li>
        ))}
      </ul>
      {staff && (
        <ConfirmButton
          label="ลบสินค้านี้"
          question={`ลบ ${item.code} ${item.name} และทุก Lot? กู้คืนไม่ได้`}
          onConfirm={() => {
            const result = removeSku(state, code)
            if (!result.ok) return notify(result.error)
            onBack()
            setState(result.state)
            notify('ลบสินค้าแล้ว')
          }}
        />
      )}
    </>
  )
}

export default function StockPage(page: PageProps) {
  const { state } = page
  const [view, setView] = useState<'items' | 'history'>('items')
  const [selected, setSelected] = useState<string | null>(null)
  const [error, setError] = useState('')

  const select = (code: string) => {
    setError('')
    setSelected(code)
  }

  if (selected && findSku(state, selected)) return <Detail {...page} code={selected} onBack={() => setSelected(null)} />

  return (
    <>
      <h2>สินค้าคงเหลือ</h2>
      <div className="segmented">
        <button className={view === 'items' ? 'active' : ''} onClick={() => setView('items')}>
          สินค้า
        </button>
        <button className={view === 'history' ? 'active' : ''} onClick={() => setView('history')}>
          ประวัติ
        </button>
      </div>
      {view === 'history' ? (
        <History state={state} />
      ) : (
        <>
          <ScanButton onScan={(d) => (findSku(state, d.sku) ? select(d.sku) : setError(`ไม่พบสินค้า ${d.sku}`))} />
          {error && <Alert tone="error">{error}</Alert>}
          {isStockStaff(state) && <AddSkuForm {...page} onAdded={select} />}
          <SkuSearch state={state} onSelect={select} />
        </>
      )}
    </>
  )
}
