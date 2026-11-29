import { useState } from 'react'
import { Alert, LotBadge, SkuBadges, SkuSearch } from '../components/common.tsx'
import ScanButton from '../components/Scanner.tsx'
import WriteOffButton from '../components/WriteOffButton.tsx'
import { clockTime } from '../domain/date.ts'
import type { QrData } from '../domain/qr.ts'
import {
  checkPickedLot,
  fefoLots,
  findSku,
  isExpired,
  issue,
  lotsOf,
  planIssue,
  usableQty,
  type PickCheck,
} from '../domain/stock.ts'
import type { PageProps } from './props.ts'

type Picked = { sku: string; lot: string }

export default function IssuePage({ state, setState, notify }: PageProps) {
  const [code, setCode] = useState<string | null>(null)
  const [picked, setPicked] = useState<Picked | null>(null)
  const [qtyText, setQtyText] = useState('')
  const [done, setDone] = useState<string[]>([])
  const [error, setError] = useState('')

  const clearEntry = () => {
    setPicked(null)
    setQtyText('')
    setDone([])
    setError('')
  }

  const selectSku = (sku: string) => {
    clearEntry()
    setCode(sku)
  }

  const scan = ({ sku, lot }: QrData) => {
    if (!findSku(state, sku)) return setError(`ไม่พบสินค้า ${sku}`)
    setError('')
    setDone([])
    if (!code) setCode(sku)
    setPicked({ sku, lot })
  }

  const item = code ? (findSku(state, code) ?? null) : null

  if (!item) {
    return (
      <>
        <h2>เบิกสินค้า</h2>
        <ScanButton onScan={scan} />
        {error && <Alert tone="error">{error}</Alert>}
        <SkuSearch state={state} onSelect={selectSku} />
      </>
    )
  }

  const order = fefoLots(state, item.code)
  const recommended = order[0]
  const usable = usableQty(state, item.code)
  const lots = lotsOf(state, item.code)
  const expired = lots.filter((l) => isExpired(l.expiry))
  const wrongSku = !!picked && picked.sku !== item.code
  const check: PickCheck | null = picked && !wrongSku ? checkPickedLot(state, item.code, picked.lot) : null
  const blocked = wrongSku || check?.ok === false

  const qty = Number(qtyText)
  const plan = qtyText ? planIssue(state, item.code, qty) : null

  const submit = () => {
    const result = issue(
      state,
      { sku: item.code, qty, actor: state.currentUser ?? '', pickedLot: picked?.lot },
      clockTime(),
    )
    if (!result.ok || !plan?.ok) return setError(result.ok ? 'ไม่สามารถเบิกได้' : result.error)
    setState(result.state)
    clearEntry()
    setDone([
      ...plan.allocations.map((a) => `Lot ${a.lot} จำนวน ${a.qty} ${item.unit}`),
      `ยอดที่ใช้ได้คงเหลือ ${usableQty(result.state, item.code)} ${item.unit}`,
    ])
    notify('บันทึกการเบิกแล้ว')
  }

  const blockedReason = wrongSku
    ? `QR นี้เป็นของ ${picked!.sku} ไม่ใช่สินค้าที่เลือก`
    : check?.ok === false &&
      {
        expired: `Lot ${picked!.lot} หมดอายุแล้ว ห้ามเบิก`,
        'not-found': `Lot ${picked!.lot} ไม่มียอดคงเหลือในคลัง`,
        'not-recommended': `Lot ${picked!.lot} ยังไม่ถึงลำดับเบิก`,
      }[check.reason]

  return (
    <>
      <button
        className="link"
        onClick={() => {
          clearEntry()
          setCode(null)
        }}
      >
        ‹ เลือกสินค้าอื่น
      </button>
      <div className="card sku-head">
        <small>{item.code}</small>
        <h2>{item.name}</h2>
        <SkuBadges state={state} sku={item.code} />
        <p>
          เบิกได้ <strong>{usable}</strong> {item.unit}
        </p>
      </div>

      {done.length > 0 && (
        <Alert tone="success">
          <strong>เบิกสำเร็จ</strong>
          {done.map((line) => (
            <div key={line}>{line}</div>
          ))}
        </Alert>
      )}

      {expired.map((l) => (
        <Alert key={l.lot} tone="error">
          <LotBadge expiry={l.expiry} /> Lot {l.lot} หมดอายุ {l.expiry} จำนวน {l.qty} {item.unit} ห้ามเบิก
          <WriteOffButton
            state={state}
            setState={setState}
            notify={notify}
            lot={l}
            unit={item.unit}
            onDone={() => {
              if (picked?.lot === l.lot) setPicked(null)
              setDone([])
              setError('')
            }}
          />
        </Alert>
      ))}

      {!recommended ? (
        <Alert tone="warn">ไม่มีสินค้าที่เบิกได้</Alert>
      ) : (
        <>
          <div className="card recommended">
            <small>Lot ที่ต้องเบิกก่อน</small>
            <strong>{recommended.lot}</strong>
            <span>
              หมดอายุ {recommended.expiry} · มี {recommended.qty} {item.unit} <LotBadge expiry={recommended.expiry} />
            </span>
          </div>

          {order.length > 1 && (
            <ol className="order">
              {order.map((l) => (
                <li key={l.lot}>
                  {l.lot} · หมดอายุ {l.expiry} · {l.qty} {item.unit}
                </li>
              ))}
            </ol>
          )}

          <ScanButton label="สแกน Lot ที่หยิบ" onScan={scan} />
          <label>
            หรือเลือก Lot ที่หยิบ
            <select
              className="input"
              name="picked"
              value={picked && !wrongSku ? picked.lot : ''}
              onChange={(e) => {
                setDone([])
                setPicked(e.target.value ? { sku: item.code, lot: e.target.value } : null)
              }}
            >
              <option value="">ไม่ระบุ (เบิกตามลำดับที่แนะนำ)</option>
              {lots.map((l) => (
                <option key={l.lot} value={l.lot}>
                  {l.lot} · หมดอายุ {l.expiry}
                </option>
              ))}
            </select>
          </label>

          {blocked ? (
            <Alert tone="error">
              <strong>เบิกไม่ได้</strong>
              <div>{blockedReason}</div>
              <div>
                Lot ที่แนะนำ: <strong>{recommended.lot}</strong> (หมดอายุ {recommended.expiry})
              </div>
              <button className="btn" onClick={() => setPicked(null)}>
                ใช้ Lot ที่แนะนำ
              </button>
            </Alert>
          ) : (
            check?.ok && <Alert tone="success">Lot {picked!.lot} ถูกต้องตามลำดับ</Alert>
          )}

          <form
            className="card form"
            onSubmit={(e) => {
              e.preventDefault()
              if (plan?.ok && !blocked) submit()
            }}
          >
            <label>
              จำนวนที่เบิก ({item.unit})
              <input
                className="input big"
                name="qty"
                type="number"
                inputMode="numeric"
                min={1}
                step={1}
                value={qtyText}
                onChange={(e) => {
                  setQtyText(e.target.value)
                  setDone([])
                  setError('')
                }}
              />
            </label>
            {plan?.ok === false && <Alert tone="error">{plan.error}</Alert>}
            {plan?.ok && !blocked && (
              <div className="plan">
                <small>{plan.allocations.length > 1 ? 'แบ่งตัดจากหลาย Lot ตามลำดับ' : 'ตัดจาก'}</small>
                {plan.allocations.map((a) => (
                  <div key={a.lot}>
                    <span>Lot {a.lot}</span>
                    <strong>
                      {a.qty} {item.unit}
                    </strong>
                  </div>
                ))}
              </div>
            )}
            {error && <Alert tone="error">{error}</Alert>}
            <button className="btn primary block" disabled={!plan?.ok || blocked}>
              ยืนยันเบิก
            </button>
          </form>
        </>
      )}
    </>
  )
}
