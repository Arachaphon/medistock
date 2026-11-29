import { useState } from 'react'
import { clockTime } from '../domain/date.ts'
import { isStockStaff } from '../domain/permissions.ts'
import { writeOffExpired } from '../domain/stock.ts'
import type { Lot } from '../domain/types.ts'
import type { PageProps } from '../pages/props.ts'
import { Alert } from './common.tsx'

type Props = PageProps & {
  lot: Pick<Lot, 'sku' | 'lot' | 'qty'>
  unit: string
  onDone?: () => void
}

/** Removes a whole expired lot after one confirmation. Hidden from users without permission. */
export default function WriteOffButton({ state, setState, notify, lot, unit, onDone }: Props) {
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState('')

  if (!isStockStaff(state)) return null

  const confirm = () => {
    const result = writeOffExpired(
      state,
      { sku: lot.sku, lot: lot.lot, actor: state.currentUser ?? '' },
      clockTime(),
    )
    if (!result.ok) return setError(result.error)
    setState(result.state)
    notify('นำสินค้าหมดอายุออกจากสต็อกแล้ว')
    onDone?.()
  }

  return (
    <span className="writeoff">
      {confirming ? (
        <>
          <span>
            นำ Lot {lot.lot} ออกทั้ง {lot.qty} {unit}?
          </span>
          <button type="button" className="btn danger" onClick={confirm}>
            ยืนยันนำออก
          </button>
          <button type="button" className="btn" onClick={() => setConfirming(false)}>
            ยกเลิก
          </button>
        </>
      ) : (
        <button type="button" className="btn danger" onClick={() => setConfirming(true)}>
          นำออก (หมดอายุ)
        </button>
      )}
      {error && <Alert tone="error">{error}</Alert>}
    </span>
  )
}
