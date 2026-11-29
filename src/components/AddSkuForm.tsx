import { useState } from 'react'
import { addSku } from '../domain/catalog.ts'
import type { PageProps } from '../pages/props.ts'
import { Alert } from './common.tsx'

const EMPTY = { code: '', name: '', unit: '', reorderPoint: '' }
const FIELDS: { key: keyof typeof EMPTY; label: string; placeholder: string }[] = [
  { key: 'code', label: 'รหัสสินค้า', placeholder: 'เช่น MED-016' },
  { key: 'name', label: 'ชื่อสินค้า', placeholder: 'เช่น แอลกอฮอล์ล้างมือ' },
  { key: 'unit', label: 'หน่วย', placeholder: 'เช่น ขวด' },
  { key: 'reorderPoint', label: 'จุดสั่งซื้อ', placeholder: 'เช่น 10' },
]

export default function AddSkuForm({ state, setState, notify, onAdded }: PageProps & { onAdded: (code: string) => void }) {
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState(EMPTY)
  const [error, setError] = useState('')

  if (!open) {
    return (
      <button type="button" className="btn block" onClick={() => setOpen(true)}>
        + เพิ่มสินค้า
      </button>
    )
  }

  const submit = () => {
    const reorderPoint = form.reorderPoint.trim() === '' ? NaN : Number(form.reorderPoint)
    const result = addSku(state, { ...form, reorderPoint })
    if (!result.ok) return setError(result.error)
    setState(result.state)
    notify('เพิ่มสินค้าแล้ว รับเข้า Lot ได้ที่เมนูรับเข้า')
    onAdded(form.code.trim().toUpperCase())
  }

  return (
    <form
      className="card form"
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
    >
      {FIELDS.map((f) => (
        <label key={f.key}>
          {f.label}
          <input
            className="input"
            name={f.key}
            placeholder={f.placeholder}
            inputMode={f.key === 'reorderPoint' ? 'numeric' : 'text'}
            maxLength={80}
            value={form[f.key]}
            onChange={(e) => {
              setForm({ ...form, [f.key]: e.target.value })
              setError('')
            }}
          />
        </label>
      ))}
      {error && <Alert tone="error">{error}</Alert>}
      <button className="btn primary block">บันทึกสินค้า</button>
      <button type="button" className="btn block" onClick={() => setOpen(false)}>
        ยกเลิก
      </button>
    </form>
  )
}
