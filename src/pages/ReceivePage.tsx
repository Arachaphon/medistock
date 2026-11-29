import { useState } from 'react'
import { Alert, LotBadge } from '../components/common.tsx'
import ScanButton from '../components/Scanner.tsx'
import { clockTime } from '../domain/date.ts'
import { checkReceive, findSku, receive, totalQty } from '../domain/stock.ts'
import type { PageProps } from './props.ts'

const EMPTY = { sku: '', lot: '', expiry: '', qty: '', reason: '' }

export default function ReceivePage({ state, setState, notify }: PageProps) {
  const [form, setForm] = useState(EMPTY)
  const [done, setDone] = useState('')
  const [error, setError] = useState('')

  const change = (patch: Partial<typeof EMPTY>) => {
    setForm((f) => ({ ...f, ...patch }))
    setDone('')
    setError('')
  }

  const item = findSku(state, form.sku)
  const filled = !!(form.sku && form.lot && form.expiry)
  const check = checkReceive(state, form)
  const qty = Number(form.qty)
  const ready =
    filled && !check.error && Number.isInteger(qty) && qty > 0 && (!check.expiryChanged || !!form.reason.trim())

  const submit = () => {
    const result = receive(state, { ...form, qty, actor: state.currentUser ?? '' }, clockTime())
    if (!result.ok) return setError(result.error)
    setState(result.state)
    setDone(
      `รับเข้า ${item!.code} Lot ${form.lot.trim().toUpperCase()} จำนวน ${qty} ${item!.unit} แล้ว ` +
        `ยอดรวมตอนนี้ ${totalQty(result.state, item!.code)} ${item!.unit}`,
    )
    setForm(EMPTY)
    notify('บันทึกการรับเข้าแล้ว')
  }

  return (
    <>
      <h2>รับเข้าสินค้า</h2>
      <ScanButton onScan={(d) => change({ ...EMPTY, ...d })} />
      {done && <Alert tone="success">{done}</Alert>}

      <form
        className="card form"
        onSubmit={(e) => {
          e.preventDefault()
          if (ready) submit()
        }}
      >
        <p className="hint">สแกนไม่ได้? พิมพ์รหัสหรือเลือกจากรายการด้านล่าง</p>
        <label>
          รหัสสินค้า
          <input
            className="input"
            name="sku"
            list="sku-options"
            placeholder="เช่น MED-001"
            value={form.sku}
            onChange={(e) => change({ sku: e.target.value })}
          />
        </label>
        <datalist id="sku-options">
          {state.skus.map((s) => (
            <option key={s.code} value={s.code}>
              {s.name}
            </option>
          ))}
        </datalist>
        {item && <p className="sku-name">{item.name}</p>}

        <label>
          Lot
          <input
            className="input"
            name="lot"
            list="lot-options"
            value={form.lot}
            onChange={(e) => change({ lot: e.target.value })}
          />
        </label>
        <datalist id="lot-options">
          {state.lots
            .filter((l) => l.sku === item?.code)
            .map((l) => (
              <option key={l.lot} value={l.lot} />
            ))}
        </datalist>

        <label>
          วันหมดอายุ (ค.ศ.)
          <input
            className="input"
            name="expiry"
            type="date"
            value={form.expiry}
            onChange={(e) => change({ expiry: e.target.value })}
          />
        </label>

        {filled && check.error && <Alert tone="error">{check.error}</Alert>}
        {filled && !check.error && (
          <Alert tone="info">
            {check.existing
              ? `Lot เดิม มีอยู่ ${check.existing.qty} ${item!.unit} จะเพิ่มยอดใน Lot นี้`
              : 'Lot ใหม่ จะสร้างรายการ Lot ใหม่'}{' '}
            <LotBadge expiry={form.expiry} />
          </Alert>
        )}

        {filled && !check.error && check.expiryChanged && (
          <>
            <Alert tone="warn">
              วันหมดอายุไม่ตรงกับที่บันทึกไว้ ({check.existing!.expiry}) เมื่อยืนยัน ระบบจะแก้เป็น {form.expiry}{' '}
              ทั้ง Lot
            </Alert>
            <label>
              เหตุผลที่แก้วันหมดอายุ (ต้องกรอก)
              <textarea
                className="input"
                name="reason"
                rows={2}
                maxLength={200}
                placeholder="เช่น อันเก่ากรอกผิด"
                value={form.reason}
                onChange={(e) => change({ reason: e.target.value })}
              />
            </label>
          </>
        )}

        <label>
          จำนวน{item && ` (${item.unit})`}
          <input
            className="input big"
            name="qty"
            type="number"
            inputMode="numeric"
            min={1}
            step={1}
            value={form.qty}
            onChange={(e) => change({ qty: e.target.value })}
          />
        </label>
        {error && <Alert tone="error">{error}</Alert>}
        <button className="btn primary block" disabled={!ready}>
          ยืนยันรับเข้า
        </button>
      </form>
    </>
  )
}
